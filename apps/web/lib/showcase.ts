// The landing page's scroll film: a made-up passport whose stamps land on the world map as the visitor scrolls.
// Everything here is pure (data and arithmetic) so the page component only draws what these functions return.
import { CATALOG, SPAIN_RESORTS } from "../app/_data/catalog";
import { project } from "./projection";

export interface Resort {
  readonly name: string;
  readonly country: string;
  readonly lon: number;
  readonly lat: number;
}

export interface GeoBox {
  readonly lonMin: number;
  readonly lonMax: number;
  readonly latMin: number;
  readonly latMax: number;
}

export interface ViewBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Stop {
  readonly id: string;
  /** Scroll progress (0-1) at which the camera has arrived. */
  readonly at: number;
  readonly eyebrow: string;
  readonly title: string;
  readonly box: GeoBox;
  readonly resorts: readonly Resort[];
}

/** Camera travel starts this long after a stop's arrival, so its stamps land while the camera is still. */
const MOVE_DELAY = 0.07;
/** The camera arrives this long before the next stop's progress. */
const MOVE_LEAD = 0.01;
const FIRST_STAMP_DELAY = 0.005;
const STAMP_STAGGER = 0.008;
/** Scroll length over which one stamp lands. */
const STAMP_SPAN = 0.03;
/** Margin around a stop's box so its resorts never touch the screen edge. */
const BOX_PADDING = 1.25;
/** The caption covers the lower part of the screen, so the subject sits this share of its height above the centre. */
const SUBJECT_LIFT = 0.08;
/** A stop's caption comes in this long before the camera arrives, so no stretch of scroll is left without words. */
const CAPTION_LEAD = 0.05;
/** The closing zoom-out stamps the resorts that no earlier stop covered, starting here. */
const FINAL_STAMPS_FROM = 0.8;
const FINAL_STAGGER = 0.012;

const WORLD: GeoBox = { lonMin: -180, lonMax: 180, latMin: -58, latMax: 84 };

const place = (name: string, country: string, lat: number, lon: number): Resort => ({ name, country, lat, lon });

export const STOPS: readonly Stop[] = [
  { id: "world", at: 0, eyebrow: "", title: "", box: WORLD, resorts: [] },
  {
    id: "pirineos",
    at: 0.17,
    eyebrow: "01 · Casa",
    title: "Empiezas por los Pirineos",
    box: { lonMin: -9, lonMax: 8, latMin: 35.5, latMax: 45.5 },
    resorts: [
      place("Baqueira Beret", "ES", 42.7, 0.93),
      place("Grandvalira", "AD", 42.54, 1.73),
      place("Sierra Nevada", "ES", 37.09, -3.39),
    ],
  },
  {
    id: "alpes",
    at: 0.36,
    eyebrow: "02 · Alpes",
    title: "Cruzas la frontera",
    box: { lonMin: 2, lonMax: 16, latMin: 43.5, latMax: 48.5 },
    resorts: [
      place("Chamonix", "FR", 45.92, 6.87),
      place("Tignes", "FR", 45.46, 6.93),
      place("Val Thorens", "FR", 45.3, 6.58),
      place("Verbier", "CH", 46.1, 7.23),
      place("Zermatt", "CH", 46.02, 7.75),
      place("St. Anton", "AT", 47.13, 10.27),
      place("Cortina d'Ampezzo", "IT", 46.54, 12.14),
    ],
  },
  {
    id: "norteamerica",
    at: 0.55,
    eyebrow: "03 · Montañas Rocosas",
    title: "Cruzas el océano",
    box: { lonMin: -128, lonMax: -100, latMin: 35, latMax: 53 },
    resorts: [
      place("Whistler Blackcomb", "CA", 50.12, -122.95),
      place("Lake Louise", "CA", 51.43, -116.16),
      place("Jackson Hole", "US", 43.59, -110.85),
      place("Vail", "US", 39.64, -106.37),
      place("Aspen", "US", 39.19, -106.82),
    ],
  },
  {
    id: "japon",
    at: 0.73,
    eyebrow: "04 · Japón",
    title: "Y nieve en polvo",
    box: { lonMin: 130, lonMax: 146, latMin: 34, latMax: 45 },
    resorts: [
      place("Niseko", "JP", 42.8, 140.69),
      place("Hakuba", "JP", 36.7, 137.83),
      place("Nozawa Onsen", "JP", 36.92, 138.44),
    ],
  },
  {
    id: "mundo",
    at: 0.9,
    eyebrow: "05 · El mundo",
    title: "Hasta darle la vuelta al mundo",
    box: WORLD,
    resorts: [
      place("Portillo", "CL", -32.84, -70.13),
      place("Corralco", "CL", -38.4, -71.55),
      place("Cerro Catedral", "AR", -41.17, -71.44),
      place("Las Leñas", "AR", -35.15, -70.08),
      place("The Remarkables", "NZ", -45.05, 168.81),
      place("Thredbo", "AU", -36.5, 148.3),
      place("Åre", "SE", 63.4, 13.08),
    ],
  },
];

export interface Stamp extends Resort {
  readonly stopId: string;
  /** Scroll progress at which this stamp starts to land. */
  readonly at: number;
  readonly x: number;
  readonly y: number;
}

function stampTime(stop: Stop, index: number): number {
  return stop.id === "mundo"
    ? FINAL_STAMPS_FROM + index * FINAL_STAGGER
    : stop.at + FIRST_STAMP_DELAY + index * STAMP_STAGGER;
}

export const STAMPS: readonly Stamp[] = STOPS.flatMap((stop) =>
  stop.resorts.map((resort, index) => {
    const [x, y] = project(resort.lon, resort.lat);
    return { ...resort, stopId: stop.id, at: stampTime(stop, index), x, y };
  }),
);

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));
/** Where `value` sits between `a` and `b`, clamped to 0-1. */
export const range = (value: number, a: number, b: number): number => clamp((value - a) / (b - a));
export const smoothstep = (t: number): number => t * t * (3 - 2 * t);
export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

/** The largest map window that shows the whole box (plus padding) at the viewport's aspect ratio (width / height). */
export function fitViewBox(box: GeoBox, aspect: number): ViewBox {
  const [x0, y0] = project(box.lonMin, box.latMax);
  const [x1, y1] = project(box.lonMax, box.latMin);
  const pad = box === WORLD ? 1 : BOX_PADDING;
  const w = Math.max((x1 - x0) * pad, (y1 - y0) * pad * aspect);
  const h = w / aspect;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h * (0.5 - SUBJECT_LIFT), w, h };
}

/** The camera at a scroll position: holds on each stop, then travels to the next (zoom eased in log space). */
export function cameraAt(progress: number, aspect: number): ViewBox {
  const p = clamp(progress);
  const last = STOPS.length - 1;
  let from = 0;
  while (from < last && p >= (STOPS[from + 1]?.at ?? 1)) {
    from += 1;
  }
  const a = STOPS[from] as Stop;
  const b = STOPS[Math.min(from + 1, last)] as Stop;
  const fromView = fitViewBox(a.box, aspect);
  if (a === b) {
    return fromView;
  }
  const toView = fitViewBox(b.box, aspect);
  const t = smoothstep(range(p, a.at + MOVE_DELAY, b.at - MOVE_LEAD));
  const w = Math.exp(Math.log(fromView.w) + (Math.log(toView.w) - Math.log(fromView.w)) * t);
  const h = w / aspect;
  const cx = fromView.x + fromView.w / 2 + (toView.x + toView.w / 2 - fromView.x - fromView.w / 2) * t;
  const cy = fromView.y + fromView.h / 2 + (toView.y + toView.h / 2 - fromView.y - fromView.h / 2) * t;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** 0 before a stamp starts to land, 1 once it has landed. */
export function stampProgress(progress: number, stamp: Stamp): number {
  return easeOutCubic(range(progress, stamp.at, stamp.at + STAMP_SPAN));
}

/** The stop whose caption is on screen: the last one whose arrival is at hand. */
export function activeStop(progress: number): number {
  let index = 0;
  STOPS.forEach((stop, i) => {
    if (progress >= stop.at - CAPTION_LEAD) {
      index = i;
    }
  });
  return index;
}

export interface Tally {
  readonly stamps: number;
  readonly countries: ReadonlySet<string>;
}

/** What the passport shows at this scroll position: stamps landed and the countries they belong to. */
export function tally(progress: number): Tally {
  const landed = STAMPS.filter((stamp) => progress >= stamp.at + STAMP_SPAN / 2);
  return { stamps: landed.length, countries: new Set(landed.map((stamp) => stamp.country)) };
}

export const CATALOG_COUNTRIES = Object.keys(CATALOG).length;
export const CATALOG_RESORTS = Object.values(CATALOG).reduce((sum, country) => sum + country.total, 0);

export interface CountryProgress {
  readonly code: string;
  readonly name: string;
  readonly visited: number;
  readonly total: number;
  readonly percentage: number;
}

/** Visited resorts of the example passport against the real catalog, for each country a stop goes through. */
export function progressAt(stop: Stop): readonly CountryProgress[] {
  return [...new Set(stop.resorts.map((resort) => resort.country))].map((code) => {
    const country = CATALOG[code];
    if (country === undefined) {
      throw new Error(`The catalog has no country ${code}`);
    }
    const visited = STAMPS.filter((stamp) => stamp.country === code).length;
    return { code, name: country.name, visited, total: country.total, percentage: (visited / country.total) * 100 };
  });
}

/** Spanish percentage with one decimal at most: "6,5 %". */
export function formatPercentage(value: number): string {
  return `${value.toLocaleString("es-ES", { maximumFractionDigits: 1 })}\u00a0%`;
}

export interface MapPoint {
  readonly x: number;
  readonly y: number;
  readonly visited: boolean;
}

export interface Rival {
  readonly points: readonly MapPoint[];
  readonly percentage: number;
}

/** One side of the Spain comparison: a run of resorts, counted from the east, marked as visited. */
function rival(from: number, to: number): Rival {
  const points = SPAIN_RESORTS.map(([lon, lat], i) => {
    const [x, y] = project(lon, lat);
    return { x, y, visited: i >= from && i < to };
  });
  return { points, percentage: ((to - from) / points.length) * 100 };
}

export const YOU: Rival = rival(0, 16);
export const FRIEND: Rival = rival(11, 20);
