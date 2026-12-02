import CheckoutForm from './CheckoutForm';
import { eventDetails, eventEndedLabel, eventSlug, hasEventEnded } from '@/lib/eventData';

export default function CheckoutPage() {
  if (!hasEventEnded(eventSlug)) return <CheckoutForm />;

  return (
    <main>
      <header className="header">
        <nav className="container nav">
          <a className="logo" href="/">Owanbe in Europe</a>
        </nav>
      </header>
      <section className="section checkout-section">
        <div className="container">
          <p className="kicker">{eventDetails.shortTitle} · {eventDetails.dateLabel}</p>
          <h1 className="section-title checkout-title">{eventEndedLabel}</h1>
          <p className="muted">New reservations are closed for the August 2026 event. You can still look up an existing order or ticket.</p>
          <div className="actions">
            <a className="button primary" href="/my-orders">My Orders</a>
            <a className="button secondary" href="/my-ticket">Find My Ticket</a>
            <a className="button secondary" href="/programme">View Programme</a>
          </div>
        </div>
      </section>
    </main>
  );
}
