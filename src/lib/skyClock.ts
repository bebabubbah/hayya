// Where the sun, moon and stars are over Al Dhafra at a given moment.
// Low-precision astronomical formulae (Astronomical Almanac / Meeus style): accurate to well under
// a degree for the sun and about a degree for the moon, which is plenty for lighting a scene.
// Nothing here is fetched: it is pure maths on the device clock.

/** Madinat Zayed, Al Dhafra region, Abu Dhabi (public town centre coordinates, rounded). */
export const AL_DHAFRA = { lat: 23.68, lon: 53.7, label: "Al Dhafra" };

const RAD = Math.PI / 180;
const norm = (d: number) => ((d % 360) + 360) % 360;

export interface SkyBody {
  /** Altitude above the horizon, degrees. */
  alt: number;
  /** Azimuth from north, clockwise (east = 90), degrees. */
  az: number;
}

export interface SkyState {
  date: Date;
  sun: SkyBody;
  moon: SkyBody & { illum: number; waxing: boolean; phase: string };
  /** Local sidereal time in degrees (rotates the stars). */
  lst: number;
  /** Canopus (Suhail), the star that marks the end of peak summer in Emirati tradition. */
  suhail: SkyBody;
  period: DayPeriod;
}

export type DayPeriod = "Night" | "Dawn" | "Sunrise" | "Morning" | "Daytime" | "Golden hour" | "Sunset" | "Dusk";

const julian = (d: Date) => d.getTime() / 86400000 + 2440587.5;

function toHorizon(ra: number, dec: number, lst: number, lat: number): SkyBody {
  const ha = (lst - ra) * RAD;
  const dr = dec * RAD;
  const lr = lat * RAD;
  const sinAlt = Math.sin(lr) * Math.sin(dr) + Math.cos(lr) * Math.cos(dr) * Math.cos(ha);
  const alt = Math.asin(sinAlt);
  const az = Math.atan2(-Math.cos(dr) * Math.sin(ha), Math.sin(dr) * Math.cos(lr) - Math.cos(dr) * Math.cos(ha) * Math.sin(lr));
  return { alt: alt / RAD, az: norm(az / RAD) };
}

function eclToEq(lon: number, lat: number, eps: number) {
  const l = lon * RAD;
  const b = lat * RAD;
  const e = eps * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return { ra: norm(ra / RAD), dec: dec / RAD };
}

export function skyAt(date: Date, place = AL_DHAFRA): SkyState {
  const d = julian(date) - 2451545.0;
  const eps = 23.439 - 0.00000036 * d;
  const lst = norm(280.46061837 + 360.98564736629 * d + place.lon);

  // sun
  const g = norm(357.529 + 0.98560028 * d);
  const q = norm(280.459 + 0.98564736 * d);
  const sunLon = norm(q + 1.915 * Math.sin(g * RAD) + 0.02 * Math.sin(2 * g * RAD));
  const sEq = eclToEq(sunLon, 0, eps);
  const sun = toHorizon(sEq.ra, sEq.dec, lst, place.lat);

  // moon
  const L = norm(218.316 + 13.176396 * d);
  const M = norm(134.963 + 13.064993 * d);
  const F = norm(93.272 + 13.22935 * d);
  const moonLon = norm(L + 6.289 * Math.sin(M * RAD));
  const moonLat = 5.128 * Math.sin(F * RAD);
  const mEq = eclToEq(moonLon, moonLat, eps);
  const moonPos = toHorizon(mEq.ra, mEq.dec, lst, place.lat);
  const elong = norm(moonLon - sunLon);
  const illum = (1 - Math.cos(elong * RAD)) / 2;
  const waxing = elong < 180;

  return {
    date,
    sun,
    moon: { ...moonPos, illum, waxing, phase: phaseName(illum, waxing) },
    lst,
    // Canopus: RA 6h 23m 57s, Dec −52° 41′ (J2000)
    suhail: toHorizon(95.988, -52.696, lst, place.lat),
    period: periodFor(sun),
  };
}

function phaseName(illum: number, waxing: boolean) {
  if (illum < 0.03) return "New moon";
  if (illum > 0.97) return "Full moon";
  if (Math.abs(illum - 0.5) < 0.06) return waxing ? "First quarter" : "Last quarter";
  if (illum < 0.5) return waxing ? "Waxing crescent" : "Waning crescent";
  return waxing ? "Waxing gibbous" : "Waning gibbous";
}

function periodFor(sun: SkyBody): DayPeriod {
  const morning = sun.az < 180;
  const a = sun.alt;
  if (a < -12) return "Night";
  if (a < -0.8) return morning ? "Dawn" : "Dusk";
  if (a < 4) return morning ? "Sunrise" : "Sunset";
  if (a < 12) return morning ? "Morning" : "Golden hour";
  return "Daytime";
}

/** A direction vector in scene space: north = −z, east = +x, up = +y. */
export function bodyDir(b: SkyBody): [number, number, number] {
  const alt = b.alt * RAD;
  const az = b.az * RAD;
  return [Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az)];
}

const dubaiFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "numeric", minute: "2-digit", hour12: true });
const dubaiParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "7:42 pm" in UAE time. */
export const dubaiClock = (d: Date) => dubaiFmt.format(d).replace(/\s?([ap])\.?m\.?/i, (_, x: string) => ` ${x.toLowerCase()}m`);

/** Minutes since midnight in UAE time. */
export function dubaiMinutes(d: Date) {
  const p = Object.fromEntries(dubaiParts.formatToParts(d).map((x) => [x.type, x.value]));
  return Number(p.hour) * 60 + Number(p.minute);
}

/** The same UAE calendar day as `d`, at the given UAE clock time (UAE has no daylight saving: UTC+4). */
export function dubaiAt(d: Date, minutes: number) {
  const p = Object.fromEntries(dubaiParts.formatToParts(d).map((x) => [x.type, x.value]));
  const midnightUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)) - 4 * 3600000;
  return new Date(midnightUtc + minutes * 60000);
}
