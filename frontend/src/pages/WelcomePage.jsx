import { useNavigate } from 'react-router-dom';

export function WelcomePage() {
  const navigate = useNavigate();

  function handleExplore() {
    navigate('/navigate');
  }

  return (
    <main className="welcome-page page-transition">
      <section className="welcome-card" aria-labelledby="welcome-title">
        <div className="welcome-mosaic" aria-hidden="true">
          <div className="mosaic-row">
            <span className="mosaic-tile faded" />
            <span className="mosaic-tile soft" />
            <span className="mosaic-tile faded" />
          </div>
          <div className="mosaic-row">
            <span className="mosaic-tile faded" />
            <span className="mosaic-tile gold pulse-tile-1" />
            <span className="mosaic-tile soft" />
          </div>
          <div className="mosaic-row">
            <span className="mosaic-tile warm-fade" />
            <span className="mosaic-tile soft" />
            <span className="mosaic-tile soft" />
            <span className="mosaic-tile faded" />
          </div>
          <div className="mosaic-row">
            <span className="mosaic-tile faded" />
            <span className="mosaic-tile soft" />
            <span className="mosaic-tile soft" />
            <span className="mosaic-tile gold pulse-tile-2" />
            <span className="mosaic-tile faded" />
          </div>
        </div>

        <span className="welcome-eyebrow">Aditya University, Surampalem</span>
        <h1 id="welcome-title" className="welcome-heading">
          Welcome to
          <br />
          Campus Navigator!
        </h1>
        <p className="welcome-tagline">Your intelligent campus guide.</p>

        <button
          type="button"
          className="explore-btn"
          onClick={handleExplore}
        >
          Explore Campus
        </button>

        <p className="welcome-open-note">
          Open-access campus map &bull; No account required
        </p>
      </section>
    </main>
  );
}
