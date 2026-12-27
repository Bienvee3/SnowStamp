"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  STAMPS,
  STOPS,
  CATALOG_RESORTS,
  activeStop,
  cameraAt,
  clamp,
  formatPercentage,
  progressAt,
  range,
  stampProgress,
  tally,
} from "../../lib/showcase";

// Scroll film, in windows of progress (0-1) over the pinned stage:
// 0.00-0.04  hero holds on the dim world
// 0.04-0.11  hero lifts away
// 0.17-0.90  camera visits each stop and its stamps land (see STOPS in lib/showcase.ts)
// 0.90-1.00  the finished passport holds before the page continues
const HERO_OUT: readonly [number, number] = [0.04, 0.11];
const worldShare = (stamps: number) => formatPercentage((stamps / CATALOG_RESORTS) * 100);

interface Props {
  readonly waitlist: string | null;
  readonly children: ReactNode;
}

export function Passport({ waitlist, children }: Props) {
  const stage = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = stage.current;
    if (root === null) {
      return;
    }
    const pin = root.querySelector<HTMLElement>("[data-pin]")!;
    const svg = root.querySelector<SVGSVGElement>("svg.map")!;
    const hero = root.querySelector<HTMLElement>("[data-hero]")!;
    const stampsLayer = root.querySelector<SVGGElement>(".stamps")!;
    const scrim = root.querySelector<SVGRectElement>(".scrim")!;
    const stampNodes = [...root.querySelectorAll<SVGGElement>("[data-stamp]")];
    const lands = new Map(
      [...root.querySelectorAll<SVGPathElement>("[data-country]")].map((el) => [el.dataset["country"]!, el]),
    );
    const stampCount = root.querySelector<HTMLElement>("[data-count-stamps]")!;
    const countryCount = root.querySelector<HTMLElement>("[data-count-countries]")!;
    const share = root.querySelector<HTMLElement>("[data-share]")!;
    const bars = [...root.querySelectorAll<HTMLElement>("[data-bar]")];
    stampsLayer.style.visibility = "visible";

    let lastP = -1;
    let lastW = -1;
    let lastH = -1;
    let lastActive = 0;
    let lit = new Set<string>();
    let raf = 0;

    const render = (p: number, width: number, height: number) => {
      const view = cameraAt(p, width / height);
      svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
      scrim.setAttribute("x", String(view.x));
      scrim.setAttribute("y", String(view.y));
      scrim.setAttribute("width", String(view.w));
      scrim.setAttribute("height", String(view.h));
      const k = view.w / width; // map units per screen pixel: markers keep one size on screen

      stampNodes.forEach((node, i) => {
        const s = stampProgress(p, STAMPS[i]!);
        const [glow, dot] = node.children as unknown as SVGCircleElement[];
        // Switching on: the light flares past its resting size, then settles.
        glow!.setAttribute("r", String((22 + 30 * Math.sin(Math.PI * s)) * k * (s > 0 ? 1 : 0)));
        glow!.style.opacity = String(s);
        dot!.setAttribute("r", String(3.6 * k * s));
      });

      const now = tally(p);
      stampCount.textContent = String(now.stamps);
      countryCount.textContent = String(now.countries.size);
      share.textContent = worldShare(now.stamps);
      for (const code of new Set([...lit, ...now.countries])) {
        lands.get(code)?.classList.toggle("lit", now.countries.has(code));
      }
      lit = new Set(now.countries);

      const out = range(p, HERO_OUT[0], HERO_OUT[1]);
      hero.style.opacity = String(1 - out);
      hero.style.transform = `translate3d(0, ${-out * 6}svh, 0)`;
      hero.style.pointerEvents = out > 0.6 ? "none" : "auto";
      hero.toggleAttribute("inert", out > 0.6);

      const stop = activeStop(p);
      if (stop !== lastActive) {
        lastActive = stop;
        setActive(stop);
      }
      bars.forEach((bar, i) => bar.classList.toggle("on", i < stop));
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight;
      // Off screen, p clamps to 0 or 1: one last render leaves the film (and the closing map that mirrors it) finished.
      const p = clamp(-rect.top / Math.max(1, rect.height - vh));
      const width = pin.clientWidth;
      const height = pin.clientHeight;
      if (Math.abs(p - lastP) < 0.00005 && width === lastW && height === lastH) {
        return;
      }
      lastP = p;
      lastW = width;
      lastH = height;
      render(p, width, height);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const stop = STOPS[active]!;
  return (
    <section ref={stage} className="stage" aria-label="Un pasaporte de ejemplo se llena de sellos al hacer scroll">
      <div className="pin" data-pin>
        {children}

        <div className="hero" data-hero>
          <p className="eyebrow">Tu pasaporte de esquí y snowboard</p>
          <div className="mask">
            <h1>
              Cada estación es un <em>sello</em>.
            </h1>
          </div>
          <p className="lede">
            Marca las estaciones donde has estado, mira tu porcentaje por país, continente y mundo, y compáralo con tus
            amigos.
          </p>
          <div className="hero-actions">
            {waitlist === null ? (
              <span className="cta" aria-disabled="true">
                Lista de espera próximamente
              </span>
            ) : (
              <a className="cta" href={waitlist} rel="noopener noreferrer">
                Unirme a la lista de espera
              </a>
            )}
            <span className="note">App en desarrollo: todavía no está en las tiendas.</span>
          </div>
        </div>

        <div className="tally" aria-hidden="true">
          <span className="tag">Datos de ejemplo</span>
          <p>
            <b data-count-stamps>0</b> estaciones
          </p>
          <p>
            <b data-count-countries>0</b> países
          </p>
          <p>
            <b data-share>{worldShare(0)}</b> del mundo
          </p>
        </div>

        {active > 0 && (
          <div className="caption" key={stop.id} aria-live="polite">
            <p className="eyebrow">{stop.eyebrow}</p>
            <h2>{stop.title}</h2>
            <p className="places">{stop.resorts.map((resort) => resort.name).join(", ")}</p>
            <ul>
              {progressAt(stop).map((country) => (
                <li key={country.code}>
                  {country.name} <b>{formatPercentage(country.percentage)}</b>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="steps-bar" aria-hidden="true">
          {STOPS.slice(1).map((s) => (
            <span key={s.id} data-bar />
          ))}
        </div>
      </div>
    </section>
  );
}
