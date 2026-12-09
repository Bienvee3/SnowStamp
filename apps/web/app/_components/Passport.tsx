"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  STAMPS,
  STOPS,
  TOTAL_COUNTRIES,
  TOTAL_STAMPS,
  activeStop,
  cameraAt,
  clamp,
  range,
  stampProgress,
  tally,
} from "../../lib/showcase";

// Scroll film, in windows of progress (0-1) over the pinned stage:
// 0.00-0.04  hero holds on the dim world
// 0.04-0.12  hero lifts away
// 0.17-0.90  camera visits each stop and its stamps land (see STOPS in lib/showcase.ts)
// 0.90-1.00  the finished passport holds before the page continues
const HERO_OUT: readonly [number, number] = [0.04, 0.12];
const PAD = (n: number) => String(n).padStart(2, "0");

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
    const stampNodes = [...root.querySelectorAll<SVGGElement>("[data-stamp]")];
    const lands = new Map(
      [...root.querySelectorAll<SVGPathElement>("[data-country]")].map((el) => [el.dataset["country"]!, el]),
    );
    const stampCount = root.querySelector<HTMLElement>("[data-count-stamps]")!;
    const countryCount = root.querySelector<HTMLElement>("[data-count-countries]")!;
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
      const k = view.w / width; // map units per screen pixel: markers keep one size on screen

      stampNodes.forEach((node, i) => {
        const s = stampProgress(p, STAMPS[i]!);
        const [pulse, halo, dot] = node.children as unknown as SVGCircleElement[];
        dot!.setAttribute("r", String(5 * k * s));
        halo!.setAttribute("r", String(9 * k * s));
        halo!.style.opacity = String(s * 0.7);
        pulse!.setAttribute("r", String((6 + 26 * s) * k * (s > 0 ? 1 : 0)));
        pulse!.style.opacity = String(s > 0 && s < 1 ? (1 - s) * 0.8 : 0);
      });

      const now = tally(p);
      stampCount.textContent = PAD(now.stamps);
      countryCount.textContent = PAD(now.countries.size);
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
      if (rect.bottom < 0 || rect.top > vh) {
        return;
      }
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
          <h1>
            Cada estación es un <em>sello</em>.
          </h1>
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
            <b data-count-stamps>00</b>
            <i>/{PAD(TOTAL_STAMPS)}</i> sellos
          </p>
          <p>
            <b data-count-countries>00</b>
            <i>/{PAD(TOTAL_COUNTRIES)}</i> países
          </p>
        </div>

        {active > 0 && (
          <div className="caption" key={stop.id} aria-live="polite">
            <p className="eyebrow">{stop.eyebrow}</p>
            <h2>{stop.title}</h2>
            <ul>
              {stop.resorts.map((resort) => (
                <li key={resort.name}>{resort.name}</li>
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
