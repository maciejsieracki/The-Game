/**
 * braz-g7-jednostki.ts — routing i żetony sześciu jednostek cywilizacji epoki BRĄZU
 * (R-WEB-GRAFIKA-BRAZ-20261230-G7). `buildNamedUnit` (units.ts) pyta tę funkcję jako pierwszą.
 *
 * Żeton: 3 meshe (ciało w kolorach wierzchołków, kolor gracza, brąz), geometrie wspólne dla wszystkich
 * żetonów typu (`perTokenGeos` puste, materiały w `mats`).
 */
import * as THREE from 'three';
import { bakeBraz, buildBrazToken, disposeBraz, type BrazBaked, type BrazRig } from './braz-roblox-avatar';
import { sculptHetyta, sculptFenicjanin } from './braz-g7-lewant';
import { sculptIndus, sculptStraznik } from './braz-g7-indus';
import { sculptShang, sculptHuBen } from './braz-g7-chiny';

interface Model { id: string; match: readonly string[]; sculpt: () => BrazRig }

/**
 * Rdzenie nazw PL i EN (units.json „Jednostka” i „Nazwa EN”), po `normName` z units.ts (bez ogonków,
 * małe litery). Każdy trafia dokładnie w jeden wiersz units.json.
 */
const MODELS: readonly Model[] = [
  { id: 'braz-piechota-hetycka', match: ['piechota hetycka', 'hittite infantry'], sculpt: sculptHetyta },
  { id: 'braz-wojownik-fenicki', match: ['wojownik fenicki', 'phoenician warrior'], sculpt: sculptFenicjanin },
  { id: 'braz-piechota-induska', match: ['piechota induska', 'indus infantry'], sculpt: sculptIndus },
  { id: 'braz-straznik-harappy', match: ['straznik bram', 'gate guard'], sculpt: sculptStraznik },
  { id: 'braz-halabardnik-shang', match: ['halabardnik shang', 'shang halberdier'], sculpt: sculptShang },
  { id: 'braz-hu-ben-wei', match: ['hu ben wei', 'gwardia tygrysa', 'tiger guard'], sculpt: sculptHuBen },
];

const baked = new Map<string, BrazBaked>();

/** Zwraca żeton jednostki G7 po znormalizowanej nazwie albo null (inne jednostki bez zmian). */
export function buildBrazG7(n: string, ownerColor: number): THREE.Group | null {
  const model = MODELS.find((u) => u.match.some((k) => n.includes(k)));
  if (!model) return null;
  let b = baked.get(model.id);
  if (!b) { b = bakeBraz(model.sculpt); baked.set(model.id, b); }
  const g = buildBrazToken(b, ownerColor);
  g.name = model.id;
  return g;
}

/** Zwolnienie wspólnych geometrii modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazG7Geometries(): void {
  for (const b of baked.values()) disposeBraz(b);
  baked.clear();
}
