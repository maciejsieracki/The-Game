/**
 * hexPick.ts — odwrotna projekcja mapy SVG: pozycja kursora → współrzędne heksa (R-CLAUDE-MAPA-KLIK-A-20261221).
 *
 * SVG z `renderVisibleMapSvg` ma kilka `<path>` na teren (nie węzeł na heks), więc heks wyznaczamy z geometrii,
 * tą samą co przy rysowaniu (`center` w visibleMap.ts: axial pointy-top, x = S·√3·(q + r/2), y = 1.5·S·r) — jak
 * `worldToAxial` w webie (gra/src/input/picker.ts, pin 07d2fbd72: rf = z/(1.5R), qf = x/(R√3) − rf/2, zaokrąglenie kostkowe).
 * Czyste funkcje, bez DOM (poza typem `DOMRect`-podobnym).
 */
import { HEX_SIZE } from './visibleMap.ts';
import type { MapCoord } from './visibleMap.ts';

const SQRT_3 = Math.sqrt(3);

export type ViewBox = { minX: number; minY: number; width: number; height: number };
export type ClientRect = { left: number; top: number; width: number; height: number };

/** Parsuje atrybut `viewBox` ("minX minY w h"); null, gdy niepoprawny. */
export function parseViewBox(text: string | null | undefined): ViewBox | null {
  if (!text) return null;
  const n = text.trim().split(/[\s,]+/).map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v)) || (n[2] as number) <= 0 || (n[3] as number) <= 0) return null;
  return { minX: n[0] as number, minY: n[1] as number, width: n[2] as number, height: n[3] as number };
}

/**
 * Pozycja kursora (px klienta) → punkt w przestrzeni użytkownika SVG. Uwzględnia `preserveAspectRatio="xMidYMid meet"`
 * (domyślne): skala jednolita, pasy puste po bokach dają null.
 */
export function clientToSvgPoint(rect: ClientRect, viewBox: ViewBox, clientX: number, clientY: number): { x: number; y: number } | null {
  if (!(rect.width > 0) || !(rect.height > 0)) return null;
  const scale = Math.min(rect.width / viewBox.width, rect.height / viewBox.height);
  const offX = (rect.width - viewBox.width * scale) / 2;
  const offY = (rect.height - viewBox.height * scale) / 2;
  const x = (clientX - rect.left - offX) / scale + viewBox.minX;
  const y = (clientY - rect.top - offY) / scale + viewBox.minY;
  if (x < viewBox.minX || x > viewBox.minX + viewBox.width || y < viewBox.minY || y > viewBox.minY + viewBox.height) return null;
  return { x, y };
}

/** Punkt SVG → heks axial (zaokrąglenie kostkowe); bez sprawdzania granic mapy. */
export function svgPointToAxial(x: number, y: number): MapCoord {
  const rf = y / (HEX_SIZE * 1.5);
  const qf = x / (HEX_SIZE * SQRT_3) - rf / 2;
  const sf = -qf - rf;
  let q = Math.round(qf);
  let r = Math.round(rf);
  const s = Math.round(sf);
  const dq = Math.abs(q - qf);
  const dr = Math.abs(r - rf);
  const ds = Math.abs(s - sf);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return { q: q + 0, r: r + 0 }; // +0 normalizuje -0
}

/** Punkt SVG → heks mapy `width × height` albo null, gdy poza mapą. */
export function svgPointToHex(x: number, y: number, width: number, height: number): MapCoord | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const hex = svgPointToAxial(x, y);
  if (hex.q < 0 || hex.q >= width || hex.r < 0 || hex.r >= height) return null;
  return hex;
}

/** Pozycja kursora (px klienta) → heks mapy albo null (poza SVG, poza mapą, zerowy rozmiar). */
export function clientToHex(
  rect: ClientRect, viewBox: ViewBox, width: number, height: number, clientX: number, clientY: number,
): MapCoord | null {
  const p = clientToSvgPoint(rect, viewBox, clientX, clientY);
  return p ? svgPointToHex(p.x, p.y, width, height) : null;
}
