import { waitlistUrl } from "../lib/waitlist";
import { Passport } from "./_components/Passport";
import { Reveals } from "./_components/Reveals";
import { WorldMap } from "./_components/WorldMap";

// The form address is configured per environment (NEXT_PUBLIC_WAITLIST_URL), not stored in the repository.
const WAITLIST = waitlistUrl(process.env["NEXT_PUBLIC_WAITLIST_URL"]);

function Cta({ light = false }: { light?: boolean }) {
  const className = light ? "cta cta-light" : "cta";
  return WAITLIST === null ? (
    <span className={className} aria-disabled="true">
      Lista de espera próximamente
    </span>
  ) : (
    <a className={className} href={WAITLIST} rel="noopener noreferrer">
      Unirme a la lista de espera
    </a>
  );
}

export default function Home() {
  return (
    <>
      <Reveals />
      <main>
        <Passport waitlist={WAITLIST}>
          <WorldMap />
        </Passport>

        <section className="how" aria-labelledby="como">
          <p className="eyebrow" data-reveal>
            Cómo funciona
          </p>
          <h2 id="como" data-reveal>
            Tres gestos y <em>ya</em> tienes pasaporte.
          </h2>
          <ol>
            <li data-reveal style={{ "--i": 0 } as React.CSSProperties}>
              <span className="num">01</span>
              <h3>Marca tus estaciones</h3>
              <p>Elige un país en el mapa y marca las estaciones que has visitado: se iluminan.</p>
            </li>
            <li data-reveal style={{ "--i": 1 } as React.CSSProperties}>
              <span className="num">02</span>
              <h3>Mira tu progreso</h3>
              <p>Calculamos el porcentaje de estaciones visitadas por país, continente y mundo.</p>
            </li>
            <li data-reveal style={{ "--i": 2 } as React.CSSProperties}>
              <span className="num">03</span>
              <h3>Compara con amigos</h3>
              <p>Comparte tu pasaporte y descubre qué estaciones tenéis en común y cuáles os faltan.</p>
            </li>
          </ol>
        </section>

        <section className="versus" aria-labelledby="reta">
          <div>
            <p className="eyebrow" data-reveal>
              Reta a un amigo
            </p>
            <h2 id="reta" data-reveal>
              ¿Quién ha pisado más <em>nieve</em>?
            </h2>
            <p data-reveal>
              Cada país tiene su porcentaje. Pon el tuyo junto al de tus amigos y descubre quién se lleva el pasaporte
              más lleno.
            </p>
          </div>
          <div className="card" data-reveal>
            <span className="tag">Datos de ejemplo</span>
            <p className="row">
              <span>Tú · España</span>
              <b>50 %</b>
            </p>
            <div className="bar" role="img" aria-label="Ejemplo: 50 por ciento de España">
              <span style={{ "--w": "50%" } as React.CSSProperties} />
            </div>
            <p className="row">
              <span>Amigo/a · España</span>
              <b>30 %</b>
            </p>
            <div className="bar friend" role="img" aria-label="Ejemplo: 30 por ciento de España">
              <span style={{ "--w": "30%" } as React.CSSProperties} />
            </div>
          </div>
        </section>

        <section className="closing" aria-labelledby="cierre">
          <h2 id="cierre" data-reveal>
            Tu primer sello te está <em>esperando</em>.
          </h2>
          <div data-reveal>
            <Cta light />
          </div>
          <p data-reveal>La app está en desarrollo y todavía no está disponible en las tiendas.</p>
        </section>
      </main>
      <footer>
        <p>
          Datos de estaciones: © colaboradores de{" "}
          <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer">
            OpenStreetMap
          </a>{" "}
          (licencia ODbL). Mapa: Natural Earth (dominio público). Las estaciones y los sellos de la portada son un
          ejemplo.
        </p>
        <p>
          <a href="/privacidad">Privacidad</a>
        </p>
      </footer>
    </>
  );
}
