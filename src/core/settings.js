// The settings a player chose, kept between visits. Pure logic: no DOM, no storage.
// Whatever was kept (an older build, a hand-edited value, a query string) is made safe here,
// so one bad value can never stop the game starting: it falls back, field by field.
export const QUALITIES = ['high', 'medium', 'low', 'phone'];

const num = (v, lo, hi, fallback) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);

/**
 * raw: anything at all. defaults: the values to fall back to, including quality and outfit.
 * outfits: the outfit ids that exist, if known. Unknown extra keys are dropped, except the
 * camera choices and the telephone marker, which are kept (clamped) because they are settings too.
 */
export function sanitizeOptions(raw, defaults, outfits = []) {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, d = defaults;
  return {
    outfit: outfits.length ? pick(o.outfit, outfits, d.outfit) : typeof o.outfit === 'string' && o.outfit ? o.outfit : d.outfit,
    volume: num(o.volume, 0, 1, d.volume),
    sens: num(o.sens, 0.3, 2.5, d.sens),
    invert: bool(o.invert, d.invert),
    blur: bool(o.blur, d.blur),
    quality: pick(o.quality, QUALITIES, d.quality),
    buttons: num(o.buttons, 0.8, 1.35, d.buttons),
    left: bool(o.left, d.left),
    buzz: bool(o.buzz, d.buzz),
    phoned: bool(o.phoned, d.phoned ?? false),
    ...(o.airCam !== undefined && { airCam: Math.round(num(o.airCam, 0, 1, 0)) }),
    ...(o.bikeCam !== undefined && { bikeCam: Math.round(num(o.bikeCam, 0, 3, 1)) }),
    ...(o.carCam !== undefined && { carCam: Math.round(num(o.carCam, 0, 2, 0)) }),
  };
}
