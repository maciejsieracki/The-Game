import type { VisibleMapProjection } from './visibleMap.ts';

export type VisibleMapSvgMeta = {
  width: number;
  height: number;
  sessionGeneration: number;
  /** Translated label set by the caller (main.ts: `session-map-aria`); no Polish text is built here. */
  ariaLabel?: string;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Czysta funkcja rysowania podglądu mapy: zamienia projekcję DTO (`projectVisibleMap`) na element SVG (kafle scalone w `<path>` per teren).
 * Bez innerHTML — wyłącznie `createElementNS`/`setAttribute`; dokument przekazywany jawnie (test: jsdom).
 */
export function renderVisibleMapSvg(
  doc: Document,
  projection: VisibleMapProjection,
  meta: VisibleMapSvgMeta,
): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', projection.viewBox);
  svg.setAttribute('role', 'img');
  if (meta.ariaLabel !== undefined) svg.setAttribute('aria-label', meta.ariaLabel);
  svg.style.cssText = 'display:block;width:100%;max-height:55vh;';
  // Jedna ścieżka na teren (nie `<polygon>` na heks): DOM rzędu kilku węzłów także dla 80k+ kafli.
  svg.setAttribute('data-tile-count', String(projection.groups.reduce((sum, group) => sum + group.count, 0)));
  for (const group of projection.groups) {
    const path = doc.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', group.d);
    path.setAttribute('fill', group.fill);
    path.setAttribute('stroke', '#19252c');
    path.setAttribute('stroke-width', '1.5');
    path.setAttribute('data-terrain', group.terrain);
    path.setAttribute('data-tiles', String(group.count));
    svg.append(path);
  }
  for (const river of projection.rivers) {
    const line = doc.createElementNS(SVG_NS, 'polyline');
    line.setAttribute('points', river.points);
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', '#55c8f3');
    line.setAttribute('stroke-width', '3');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');
    svg.append(line);
  }
  return svg;
}
