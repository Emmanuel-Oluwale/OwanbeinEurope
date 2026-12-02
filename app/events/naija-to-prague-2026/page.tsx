import { eventDetails, eventEndedLabel } from '@/lib/eventData';

export default function EventPage() {
  return (
    <main>
      <header className="header">
        <nav className="container nav">
          <a className="logo" href="/">Owanbe in Europe</a>
          <div className="nav-links">
            <a href="/#tickets">Tickets</a>
            <a href="/programme">Programme</a>
            <a href="/my-orders">My Orders</a>
            <a href="/my-ticket">Find My Ticket</a>
            <a href={eventDetails.instagramUrl}>Instagram</a>
          </div>
          <a className="button primary compact" href="/programme">View Programme</a>
        </nav>
      </header>

      <section className="hero event-hero">
        <div className="container grid two hero-grid">
          <div>
            <p className="badge">{eventDetails.shortTitle} · {eventEndedLabel}</p>
            <h1 className="title">Owanbe in Europe</h1>
            <p className="subtitle">Naija to Prague brought Nigerian music, dancing, food and fashion to Prague on August 15, 2026.</p>
            <div className="actions">
              <a className="button primary" href="/programme">View Programme</a>
              <a className="button secondary" href={eventDetails.instagramUrl}>Instagram</a>
            </div>
          </div>
          <aside className="card event-panel">
            <p className="kicker">Gathering Details</p>
            <h2>{eventDetails.dateLabel}</h2>
            <p className="muted">{eventDetails.redCarpetLabel}</p>
            <p className="muted">{eventDetails.mainTimeLabel}</p>
            <p className="muted">{eventDetails.venueName}</p>
            <p className="muted">{eventDetails.venueAddress}</p>
            <p className="muted"><strong>Dress Code:</strong> {eventDetails.dressCode}</p>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="kicker">Tickets</p>
          <h2 className="section-title">{eventEndedLabel}</h2>
          <p className="muted">New reservations are closed. Existing orders and tickets are still available to look up.</p>
          <div className="actions">
            <a className="button primary" href="/my-orders">My Orders</a>
            <a className="button secondary" href="/my-ticket">Find My Ticket</a>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-grid">
          <span>Owanbe in Europe</span>
          <a href={`mailto:${eventDetails.email}`}>{eventDetails.email}</a>
          <a href={eventDetails.instagramUrl}>Instagram</a>
        </div>
      </footer>
    </main>
  );
}
