import { MAP_HEIGHT, MAP_WIDTH, COUNTRY_PATHS } from "../_data/world-paths";
import { STAMPS } from "../../lib/showcase";

// Server-rendered once: the world as one path per country plus one marker group per example stamp.
// The client component Passport moves the camera and lights these up as the visitor scrolls.
export function WorldMap() {
  return (
    <svg
      className="map"
      viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Mapa del mundo con estaciones de ejemplo que se iluminan al hacer scroll."
    >
      <g className="lands">
        {Object.entries(COUNTRY_PATHS).map(([code, d]) => (
          <path key={code} d={d} data-country={code} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g className="stamps" aria-hidden="true">
        {STAMPS.map((stamp) => (
          <g key={stamp.name} transform={`translate(${stamp.x} ${stamp.y})`} data-stamp>
            <circle className="pulse" r="0" />
            <circle className="halo" r="11" vectorEffect="non-scaling-stroke" />
            <circle className="dot" r="5.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}
