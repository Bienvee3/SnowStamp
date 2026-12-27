import { COUNTRY_PATHS } from "../_data/world-paths";
import { MAP_HEIGHT, MAP_WIDTH } from "../../lib/projection";
import { STAMPS } from "../../lib/showcase";

const VISITED = new Set(STAMPS.map((stamp) => stamp.country));
const VIEW = `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;
/** Countries the example never visits need no element of their own: one path draws them all. */
const REST = Object.entries(COUNTRY_PATHS)
  .filter(([code]) => !VISITED.has(code))
  .map(([, d]) => d)
  .join("");

function Lights() {
  return (
    <g className="stamps" aria-hidden="true">
      {STAMPS.map((stamp) => (
        <g key={stamp.name} transform={`translate(${stamp.x} ${stamp.y})`} data-stamp>
          <circle className="glow" r="24" />
          <circle className="dot" r="4" />
        </g>
      ))}
    </g>
  );
}

// Server-rendered once. Passport moves the camera and switches the resorts on as the visitor scrolls; every other
// map on the page draws these same paths by id (see ClosingMap and CountryMap).
export function WorldMap() {
  return (
    <svg
      className="map"
      viewBox={VIEW}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Mapa del mundo con estaciones de ejemplo que se iluminan al hacer scroll."
    >
      <defs>
        <radialGradient id="glow">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.22" stopColor="#dff1ff" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#bfe3fb" stopOpacity="0.16" />
          <stop offset="1" stopColor="#bfe3fb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scrim" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#041420" stopOpacity="0.92" />
          <stop offset="0.28" stopColor="#041420" stopOpacity="0.62" />
          <stop offset="0.56" stopColor="#041420" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="lands" id="lands">
        <path className="land" d={REST} vectorEffect="non-scaling-stroke" />
        {[...VISITED].map((code) => (
          <path key={code} className="land" id={`land-${code}`} d={COUNTRY_PATHS[code]} data-country={code} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      {/* Between the land and the lights: text stays readable and the lights stay bright. */}
      <rect className="scrim" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#scrim)" />
      <Lights />
    </svg>
  );
}

/** The finished passport behind the closing copy. It mirrors the film's countries, lit by the time it is seen. */
export function ClosingMap() {
  return (
    <svg className="map" viewBox={VIEW} aria-hidden="true">
      <use href="#lands" />
      <Lights />
    </svg>
  );
}
