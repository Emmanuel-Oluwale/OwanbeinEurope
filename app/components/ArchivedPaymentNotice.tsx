import { eventDetails, eventEndedLabel } from '@/lib/eventData';

export function ArchivedPaymentNotice() {
  return (
    <div className="notice">
      <p><strong>{eventEndedLabel}.</strong> Please do not send a new payment for this reservation.</p>
      <p>If you already paid, <a href={`mailto:${eventDetails.email}`}>contact us</a> with your order number so we can check your payment.</p>
    </div>
  );
}
