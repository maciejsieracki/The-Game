import type { VisibleMapProjection } from './visibleMap.ts';

export type VisibleMapSvgMeta = {
  width: number;
  height: number;
  sessionGeneration: number;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Czysta funkcja rysowania podglądu mapy: zamienia projekcję DTO (`projectVisibleMap`) na element SVG.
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
  svg.setAttribute('aria-label', `Mapa ${meta.width} × ${meta.height}, sessionGeneration ${meta.sessionGeneration}`);
  svg.style.cssText = 'display:block;width:100%;max-height:55vh;';
  for (const hex of projection.hexes) {
    const polygon = doc.createElementNS(SVG_NS, 'polygon');
    polygon.setAttribute('points', hex.points);
    polygon.setAttribute('fill', hex.fill);
    polygon.setAttribute('stroke', '#19252c');
    polygon.setAttribute('stroke-width', '1.5');
    polygon.setAttribute('data-terrain', hex.terrain);
    svg.append(polygon);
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
