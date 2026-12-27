import type { CSSProperties } from "react";
import Image from "next/image";
import { CATALOG_COUNTRIES, CATALOG_RESORTS, FRIEND, STAMPS, STOPS, YOU, formatPercentage, progressAt } from "../lib/showcase";
import { waitlistUrl } from "../lib/waitlist";
import { CountryMap } from "./_components/CountryMap";
import { Passport } from "./_components/Passport";
import { Reveals } from "./_components/Reveals";
import { ClosingMap, WorldMap } from "./_components/WorldMap";

// The form address is configured per environment (NEXT_PUBLIC_WAITLIST_URL), not stored in the repository.
const WAITLIST = waitlistUrl(process.env["NEXT_PUBLIC_WAITLIST_URL"]);
const ANDORRA = progressAt(STOPS[1]!).find((country) => country.code === "AD")!;
const JAPAN = STAMPS.filter((stamp) => stamp.country === "JP").map((stamp) => ({ ...stamp, visited: true }));
const SHARED = YOU.points.map((point, i) => ({ ...point, visited: point.visited && FRIEND.points[i]!.visited }));
const order = (i: number) => ({ "--i": i }) as CSSProperties;

function Cta() {
  return WAITLIST === null ? (
    <span className="cta" aria-disabled="true">
      Lista de espera próximamente
    </span>
  ) : (
    <a className="cta" href={WAITLIST} rel="noopener noreferrer">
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

        <section className="how" id="como" aria-labelledby="como-title">
          <p className="eyebrow" data-reveal>
            Cómo funciona
          </p>
          <h2 id="como-title" data-reveal>
            Tres gestos y ya tienes pasaporte
          </h2>
          <ol>
            <li className="glass" data-reveal style={order(0)}>
              <CountryMap country="JP" points={JAPAN} />
              <h3>Marca tus estaciones</h3>
              <p>Elige un país en el mapa y marca las estaciones que has visitado: se iluminan.</p>
            </li>
            <li className="glass" data-reveal style={order(1)}>
              <div className="share" role="img" aria-label={`Ejemplo: ${formatPercentage(ANDORRA.percentage)} de Andorra`}>
                <b>{formatPercentage(ANDORRA.percentage)}</b>
                <span>Ejemplo: Andorra, {ANDORRA.visited} de {ANDORRA.total}</span>
              </div>
              <h3>Mira tu progreso</h3>
              <p>
                Calculamos tu porcentaje por país, continente y mundo sobre {CATALOG_RESORTS.toLocaleString("es-ES")}{" "}
                estaciones de {CATALOG_COUNTRIES} países.
              </p>
            </li>
            <li className="glass" data-reveal style={order(2)}>
              <CountryMap country="ES" points={SHARED} />
              <h3>Compara con amigos</h3>
              <p>Comparte tu pasaporte y descubre qué estaciones tenéis en común y cuáles os faltan.</p>
            </li>
          </ol>
        </section>

        <section className="versus" id="reta" aria-labelledby="reta-title">
          <div>
            <p className="eyebrow" data-reveal>
              Reta a un amigo
            </p>
            <h2 id="reta-title" data-reveal>
              ¿Quién ha pisado más <em>nieve</em>?
            </h2>
            <p className="lede" data-reveal>
              Cada país tiene su porcentaje. Pon el tuyo junto al de tus amigos y descubre quién se lleva el pasaporte
              más lleno.
            </p>
          </div>
          <div className="rivals" data-reveal>
            <span className="tag">Datos de ejemplo</span>
            <figure>
              <CountryMap country="ES" points={YOU.points} />
              <figcaption>
                Tú <b>{formatPercentage(Math.round(YOU.percentage))}</b>
              </figcaption>
            </figure>
            <figure className="friend">
              <CountryMap country="ES" points={FRIEND.points} />
              <figcaption>
                Tu amigo/a <b>{formatPercentage(Math.round(FRIEND.percentage))}</b>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="finale" aria-labelledby="cierre">
          <div className="finale-bg" aria-hidden="true">
            <ClosingMap />
          </div>
          <div className="finale-copy">
            <p className="eyebrow" data-reveal>
              Lista de espera abierta
            </p>
            <h2 id="cierre" data-reveal>
              Tu primer sello te está esperando
            </h2>
            <p className="lede" data-reveal>
              Apúntate y te avisamos el día que la app salga. La app está en desarrollo y todavía no está disponible en
              las tiendas.
            </p>
            <div data-reveal>
              <Cta />
            </div>
          </div>

          <footer className="foot" data-reveal-self>
            <div className="foot-brand">
              <p className="brandrow">
                <Image src="/logo.png" alt="" width={26} height={26} />
                <span>SnowStamp</span>
              </p>
              <p className="tagline">Cada estación es un sello. Tu pasaporte de esquí y snowboard.</p>
            </div>
            <nav className="foot-nav" aria-label="Pie de página">
              <div>
                <h3>La app</h3>
                <ul>
                  <li>
                    <a href="#como">Cómo funciona</a>
                  </li>
                  <li>
                    <a href="#reta">Reta a un amigo</a>
                  </li>
                  <li>
                    <a href="#cierre">Lista de espera</a>
                  </li>
                </ul>
              </div>
              <div>
                <h3>Datos</h3>
                <ul>
                  <li>
                    <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer">
                      OpenStreetMap
                    </a>
                  </li>
                  <li>
                    <a href="https://www.naturalearthdata.com/" rel="noopener noreferrer">
                      Natural Earth
                    </a>
                  </li>
                  <li>
                    <a href="/privacidad">Privacidad</a>
                  </li>
                </ul>
              </div>
              <div>
                <h3>Síguenos</h3>
                <ul>
                  <li>
                    <a href="https://www.tiktok.com/@snowstamp0" rel="noopener noreferrer">
                      TikTok
                    </a>
                  </li>
                  <li>
                    <a href="https://www.instagram.com/snowstamp0" rel="noopener noreferrer">
                      Instagram
                    </a>
                  </li>
                </ul>
              </div>
            </nav>
            <div className="rule" aria-hidden="true" />
            <p className="legal">
              Datos de estaciones: © colaboradores de OpenStreetMap (licencia ODbL). Mapa: Natural Earth (dominio
              público). Las estaciones y los sellos de esta página son un ejemplo.
            </p>
          </footer>
        </section>
      </main>
    </>
  );
}
