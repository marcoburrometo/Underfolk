import Link from "next/link";

/**
 * Home: directory of public colonies. In M1 only the platform demo colony
 * exists, running as a local prototype. No invented observers or activity.
 */
export default function HomePage() {
  return (
    <main className="container">
      <section className="hero">
        <h1>Underfolk</h1>
        <p className="tagline">Found a colony. Let&apos;s watch it grow together.</p>
        <p>
          Public ant colonies anyone can observe for free. Signed-in visitors add resources to the
          environment; the colony decides how to react. Payment exists only to found a new colony —
          no selling of ants, resources, boosts or subscriptions.
        </p>
      </section>

      <section className="card">
        <h2>Demo terrarium</h2>
        <p className="meta">
          Platform-run colony · local prototype (M1) · one queen, 20 starting workers
        </p>
        <p>
          A front terrarium view with the surface and the underground visible together. Ants
          explore, forage, dig tunnels and carry soil out on their own — no direct commands.
        </p>
        <Link className="button" href="/colonies/demo">
          Observe the demo colony
        </Link>
      </section>

      <section className="card">
        <h2>Founding a colony</h2>
        <p className="meta">Coming with M5 — checkout is not active during the prototype.</p>
      </section>
    </main>
  );
}
