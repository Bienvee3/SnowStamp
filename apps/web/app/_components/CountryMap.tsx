import { project } from "../../lib/projection";
import type { MapPoint } from "../../lib/showcase";

/** Mainland frame of each country drawn on its own: west, north, width and height in degrees. */
const FRAMES = {
  ES: { west: -10.6, north: 44.6, width: 15.4, height: 9.625 },
  JP: { west: 126.5, north: 46.3, width: 25.6, height: 16 },
} as const;

interface Props {
  readonly country: keyof typeof FRAMES;
  readonly points: readonly MapPoint[];
}

/** One country of the world map, by itself, with its resorts: visited ones lit, the rest as faint marks. */
export function CountryMap({ country, points }: Props) {
  const frame = FRAMES[country];
  const [x, y] = project(frame.west, frame.north);
  const [right, bottom] = project(frame.west + frame.width, frame.north - frame.height);
  const unit = (right - x) / 100;
  return (
    <svg className="country" viewBox={`${x} ${y} ${right - x} ${bottom - y}`} aria-hidden="true">
      <use href={`#land-${country}`} />
      {points.map((point) =>
        point.visited ? (
          <g key={`${point.x} ${point.y}`} transform={`translate(${point.x} ${point.y})`}>
            <circle className="glow" r={3.6 * unit} />
            <circle className="dot" r={0.9 * unit} />
          </g>
        ) : (
          <circle key={`${point.x} ${point.y}`} className="unlit" cx={point.x} cy={point.y} r={0.6 * unit} />
        ),
      )}
    </svg>
  );
}
