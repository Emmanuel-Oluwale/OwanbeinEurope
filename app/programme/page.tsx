import { eventDetails } from '@/lib/eventData';

const programmeImage = '/images/programme-order.jpg';

export default function ProgrammePage() {
  return (
    <main>
      <header className="header">
        <nav className="container nav">
          <a className="logo" href="/">Owanbe in Europe</a>
          <div className="nav-links">
            <a href="/events/naija-to-prague-2026">Event</a>
            <a href="/my-ticket">Find Ticket</a>
            <a href={eventDetails.instagramUrl}>Instagram</a>
          </div>
        </nav>
      </header>

      <section className="section programme-section">
        <div className="container programme-wrap">
          <div className="programme-head">
            <p className="kicker">Naija to Prague 2026</p>
            <h1 className="section-title">Order of Programme</h1>
            <p className="muted">Use this page during the event to follow the schedule from arrival experience to the final dance.</p>
            <div className="actions compact-actions">
              <a className="button primary" href={programmeImage} target="_blank" rel="noreferrer">Open Image</a>
              <a className="button secondary" href={programmeImage} download="Owanbe-in-Europe-Order-of-Programme.jpg">Download</a>
            </div>
          </div>

          <a className="programme-poster" href={programmeImage} target="_blank" rel="noreferrer" aria-label="Open order of programme image full size">
            <img src={programmeImage} alt="Owanbe in Europe order of programme for Naija to Prague 2026" />
          </a>
        </div>
      </section>
    </main>
  );
}
