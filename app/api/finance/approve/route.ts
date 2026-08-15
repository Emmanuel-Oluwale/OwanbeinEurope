import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { sendBrevoEmail, ticketReadyHtml } from '@/lib/brevo';
import { canAccessFinanceOrder } from '@/lib/financeAccess';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { makeTicketCode } from '@/lib/orderUtils';
import { requireOrganizerRole } from '@/lib/organizerAuth';
import { safeFilePart, uploadQrDataUrl } from '@/lib/qrStorage';

export async function POST(request: Request) {
  const auth = await requireOrganizerRole(['finance']);
  if (!auth.authorized) return auth.response;

  const payload = await request.json() as { orderId?: string };

  if (!payload.orderId) {
    return NextResponse.json({ error: 'Order ID is required.' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('id, order_number, full_name, email, payment_status, payment_account_label, order_attendees(id, ticket_type_id, attendee_name, attendee_email, ticket_id)')
    .eq('id', payload.orderId)
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  if (!canAccessFinanceOrder({
    organizerEmail: auth.organizer.email,
    organizerRole: auth.organizer.role,
    orderHandler: order.payment_account_label
  })) {
    return NextResponse.json({
      error: `You cannot approve this order because it is assigned to ${order.payment_account_label || 'another handler'}.`
    }, { status: 403 });
  }

  const attendees = order.order_attendees || [];
  if (!attendees.length) {
    return NextResponse.json({ error: 'Order has no attendee records.' }, { status: 400 });
  }

  const { data: existingTickets, error: existingTicketsError } = await supabase
    .from('tickets')
    .select('id, ticket_code, ticket_type_id')
    .eq('order_id', order.id);

  if (existingTicketsError) {
    return NextResponse.json({ error: 'Could not check existing tickets.' }, { status: 500 });
  }

  const hasExistingTickets = Boolean(existingTickets && existingTickets.length > 0);

  if (hasExistingTickets) {
    if (order.payment_status !== 'paid') {
      await supabase
        .from('orders')
        .update({ payment_status: 'paid', approved_by: auth.organizer.email, approved_at: new Date().toISOString() })
        .eq('id', order.id);
    }

    return NextResponse.json({ ok: true, tickets: existingTickets || [] });
  }

  const ticketRows = await Promise.all(attendees.map(async (attendee, index) => {
    const ticketCode = await makeAvailableTicketCode(supabase, order.order_number, order.id, index);
    const qrCode = await QRCode.toDataURL(ticketCode, { margin: 1, width: 320 });
    let qrImageUrl: string | null = null;
    try {
      qrImageUrl = await uploadQrDataUrl(qrCode, `qr/tickets/${safeFilePart(ticketCode)}.png`);
    } catch (qrError) {
      console.error('Ticket QR storage failed', qrError);
    }
    return {
      order_id: order.id,
      ticket_type_id: attendee.ticket_type_id,
      attendee_name: attendee.attendee_name,
      attendee_email: attendee.attendee_email,
      ticket_code: ticketCode,
      qr_code: qrCode,
      qr_image_url: qrImageUrl,
      status: 'valid'
    };
  }));

  let { data: tickets, error: ticketError } = await supabase
    .from('tickets')
    .insert(ticketRows)
    .select('id, ticket_code, ticket_type_id, attendee_name, qr_image_url');

  if (ticketError && ticketError.message.includes('qr_image_url')) {
    const fallbackTicketRows = ticketRows.map(({ qr_image_url: _qrImageUrl, ...ticketRow }) => ticketRow);
    const fallbackResult = await supabase
      .from('tickets')
      .insert(fallbackTicketRows)
      .select('id, ticket_code, ticket_type_id, attendee_name');

    tickets = fallbackResult.data?.map((ticket) => ({ ...ticket, qr_image_url: null })) || null;
    ticketError = fallbackResult.error;
  }

  if (ticketError || !tickets) {
    console.error('Ticket insert failed', ticketError);
    return NextResponse.json({ error: `Could not issue tickets: ${ticketError?.message || 'Unknown ticket insert error'}` }, { status: 500 });
  }

  await Promise.all(tickets.map((ticket, index) => supabase
    .from('order_attendees')
    .update({ ticket_id: ticket.id })
    .eq('id', attendees[index].id)));

  const soldByTicketType = attendees.reduce<Record<string, number>>((acc, attendee) => {
    acc[attendee.ticket_type_id] = (acc[attendee.ticket_type_id] || 0) + 1;
    return acc;
  }, {});

  for (const [ticketTypeId, soldCount] of Object.entries(soldByTicketType)) {
    const { data: ticketType, error: ticketTypeError } = await supabase
      .from('ticket_types')
      .select('quantity_sold')
      .eq('id', ticketTypeId)
      .single();

    if (ticketTypeError || !ticketType) {
      return NextResponse.json({ error: 'Tickets were issued, but inventory could not be loaded.' }, { status: 500 });
    }

    const { error: inventoryError } = await supabase
      .from('ticket_types')
      .update({ quantity_sold: Number(ticketType.quantity_sold || 0) + soldCount })
      .eq('id', ticketTypeId);

    if (inventoryError) {
      return NextResponse.json({ error: 'Tickets were issued, but inventory could not be updated.' }, { status: 500 });
    }
  }

  const { error: updateError } = await supabase
    .from('orders')
    .update({ payment_status: 'paid', approved_by: auth.organizer.email, approved_at: new Date().toISOString() })
    .eq('id', order.id);

  if (updateError) {
    return NextResponse.json({ error: 'Tickets were created, but order approval status could not be saved.' }, { status: 500 });
  }

  try {
    await sendBrevoEmail({
      to: order.email,
      toName: order.full_name,
      subject: `Your Owanbe in Europe ticket is ready`,
      emailType: 'ticket_ready',
      orderId: order.id,
      html: ticketReadyHtml({
        name: order.full_name,
        orderNumber: order.order_number,
        ticketCodes: tickets.map((ticket) => ticket.ticket_code),
        attendeeNames: tickets.map((ticket) => ticket.attendee_name),
        ticketQrUrls: tickets.map((ticket) => ticket.qr_image_url),
        ticketLinks: tickets.map((ticket) => `https://owanbeineurope.cz/my-ticket?ticket=${encodeURIComponent(ticket.ticket_code)}`)
      })
    });
  } catch (emailError) {
    console.error('Ticket-ready email failed', emailError);
  }

  return NextResponse.json({ ok: true, tickets });
}

async function makeAvailableTicketCode(supabase: ReturnType<typeof getSupabaseAdmin>, orderNumber: string, orderId: string, index: number) {
  const baseCode = makeTicketCode(orderNumber, index);
  const { data: existingTicket } = await supabase
    .from('tickets')
    .select('order_id')
    .eq('ticket_code', baseCode)
    .maybeSingle();

  if (!existingTicket || existingTicket.order_id === orderId) {
    return baseCode;
  }

  const compactOrder = orderNumber.replace(/[^A-Z0-9]/gi, '');
  const orderSuffix = orderId.replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase();
  return `OIE-TICKET-${compactOrder}-${orderSuffix}-${String(index + 1).padStart(2, '0')}`;
}
