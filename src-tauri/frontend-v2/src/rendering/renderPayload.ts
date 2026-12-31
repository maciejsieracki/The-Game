/**
 * Dekoder kompaktowej odpowiedzi `render_session` z `format: 2` (R-CLAUDE-RENDER-PAYLOAD-B-20261220).
 *
 * Lustro `decode_session` z `src-tauri/src/render_payload.rs` (Rust jest wzorcem; schemat w nagłówku tamtego pliku).
 * Przywraca dotychczasowe kształty `RenderMapDto` / ramki (`hexState`, `fog.state` pełnej długości),
 * więc reszta frontu (`projectVisibleMap`, `renderVisibleMapSvg`) pozostaje bez zmian.
 * Odpowiedź bez pola `format` równego 2 (stare pełne DTO `{sessionGeneration, map, frame}`) przechodzi bez zmian.
 */
import type { RenderMapDto } from './visibleMap.ts';

/** Wartość pola `format` odpowiedzi kompaktowej. */
export const COMPACT_FORMAT = 2;

/** Ramka warstw dynamicznych (pełna postać; pola poza używanymi przez front przechodzą bez zmian). */
export type RenderFrameDto = {
  turn: number;
  units: unknown[];
  hexState: unknown[];
  fog?: { state: number[] };
  [key: string]: unknown;
};

export type RenderSessionSnapshot = {
  sessionGeneration: number;
  map: RenderMapDto;
  frame: RenderFrameDto;
};

/** Domyślny (nieprzesłany) hex dynamiczny — lustro `default_hex()` w Rust. */
function defaultHex() {
  return {
    nakladka: 'brak',
    ulepszenie: 'brak',
    ulepszenia: null as unknown,
    improvementKey: null as unknown,
    zloze: null as unknown,
    villagePresent: false,
    terraces: false,
    coveringImprovement: false,
    roadMask: 0,
  };
}

type Obj = Record<string, unknown>;

function fail(message: string): never {
  throw new Error(`compact render payload: ${message}`);
}

function isObj(value: unknown): value is Obj {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function uint(value: unknown, what: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) fail(`${what} is not a non-negative integer`);
  return value;
}

function uintArray(value: unknown, what: string): number[] {
  if (!Array.isArray(value)) fail(`${what} is not an array`);
  return value.map((item, i) => uint(item, `${what}[${i}]`));
}

/** Odpakowuje płaskie `[wartość, długość, ...]` do tablicy dokładnie `cells` elementów. */
function expandRuns(runs: number[], cells: number, what: string, map: (value: number) => unknown): unknown[] {
  if (runs.length % 2 !== 0) fail(`${what} has an odd length`);
  const out: unknown[] = new Array(cells);
  let n = 0;
  for (let p = 0; p < runs.length; p += 2) {
    const mapped = map(runs[p]!);
    const end = n + runs[p + 1]!;
    if (end > cells) fail(`${what} cover more hexes than width * height`);
    for (; n < end; n += 1) out[n] = mapped;
  }
  if (n !== cells) fail(`${what} cover ${n} hexes, expected ${cells}`);
  return out;
}

/** Czy odpowiedź jest kompaktowa (`format === 2`). */
export function isCompactRenderSession(raw: unknown): boolean {
  return isObj(raw) && raw.format === COMPACT_FORMAT;
}

/** Dekoduje mapę kompaktową do `RenderMapDto` (`coord` z indeksu: `(i % width, i / width)`). */
export function decodeCompactMap(raw: unknown): RenderMapDto {
  if (!isObj(raw)) fail('map is not an object');
  const width = uint(raw.width, 'map.width');
  const height = uint(raw.height, 'map.height');
  if (width === 0 || height === 0) fail('map has a zero dimension');
  const terrain = raw.terrain;
  if (!isObj(terrain) || !Array.isArray(terrain.dict)) fail('map.terrain is malformed');
  const dict = terrain.dict as unknown[];
  const cells = width * height;
  const names = expandRuns(uintArray(terrain.runs, 'terrain.runs'), cells, 'terrain.runs', (index) => {
    if (index >= dict.length) fail(`terrain dict index ${index} out of range`);
    return dict[index];
  });
  const hexes = names.map((teren, i) => ({
    coord: { q: i % width, r: Math.floor(i / width) },
    terenBazowy: teren as string,
    rzekaKrawedzie: [] as number[],
  }));
  if (!Array.isArray(raw.riverEdges)) fail('map.riverEdges is not an array');
  for (const entry of raw.riverEdges as unknown[]) {
    if (!Array.isArray(entry) || entry.length !== 2 || !Array.isArray(entry[1])) fail('riverEdges entry is malformed');
    const index = uint(entry[0], 'riverEdges index');
    if (index >= cells) fail(`riverEdges index ${index} out of range`);
    hexes[index]!.rzekaKrawedzie = (entry[1] as unknown[]).slice() as number[];
  }
  return {
    width,
    height,
    seed: raw.seed as number,
    hexes,
    rivers: raw.rivers as RenderMapDto['rivers'],
    riverRenderPaths: raw.riverRenderPaths as RenderMapDto['riverRenderPaths'],
  };
}

/** `hexOverlays`: `[nakladka, [hexIndex, ...]]` for hexes that differ from the default only by a deposit. */
function applyHexOverlays(groups: unknown, hexState: unknown[], listed: Set<number>): void {
  if (!Array.isArray(groups)) fail('frame.hexOverlays is not an array');
  for (const group of groups as unknown[]) {
    if (!Array.isArray(group) || group.length !== 2) fail('hexOverlays entry is malformed');
    const [nakladka, indices] = group as unknown[];
    if (typeof nakladka !== 'string' || !nakladka.startsWith('zloze_')) fail('hexOverlays lists an overlay that is not a deposit');
    let previous = -1;
    for (const index of uintArray(indices, 'hexOverlays indices')) {
      if (index <= previous) fail('hexOverlays indices are not strictly ascending');
      previous = index;
      if (index >= hexState.length) fail(`hexOverlays index ${index} out of range`);
      if (listed.has(index)) fail(`hexOverlays index ${index} is already set`);
      listed.add(index);
      hexState[index] = { ...defaultHex(), nakladka };
    }
  }
}

/** Dekoduje ramkę kompaktową (`cells` = `width * height` pasującej mapy) do pełnej ramki. */
export function decodeCompactFrame(raw: unknown, cells: number): RenderFrameDto {
  if (!isObj(raw)) fail('frame is not an object');
  const { hexState: sparse, hexOverlays = [], fog, ...rest } = raw;
  if (!Array.isArray(sparse)) fail('frame.hexState is not an array');
  const hexState: unknown[] = new Array(cells);
  for (let i = 0; i < cells; i += 1) hexState[i] = defaultHex();
  const listed = new Set<number>();
  let previous = -1;
  for (const entry of sparse as unknown[]) {
    if (!isObj(entry)) fail('hexState entry is not an object');
    const { i, ...fields } = entry;
    const index = uint(i, 'hexState.i');
    if (index <= previous) fail('hexState indices are not strictly ascending');
    previous = index;
    if (index >= cells) fail(`hexState index ${index} out of range`);
    // Pola nieobecne w wpisie = wartości domyślne (Rust pomija je przy kodowaniu).
    hexState[index] = { ...defaultHex(), ...fields };
    listed.add(index);
  }
  applyHexOverlays(hexOverlays, hexState, listed);
  const state = expandRuns(uintArray(fog, 'frame.fog'), cells, 'fog runs', (code) => {
    if (code > 2) fail(`unknown fog code ${code}`);
    return code;
  }) as number[];
  return { ...rest, hexState, fog: { state } } as RenderFrameDto;
}

/**
 * Normalizuje odpowiedź `render_session` do pełnego kształtu `{sessionGeneration, map, frame}`:
 * `format: 2` jest dekodowane, każda inna odpowiedź (stare pełne DTO) wraca bez zmian.
 */
export function decodeRenderSession(raw: unknown): RenderSessionSnapshot {
  if (!isCompactRenderSession(raw)) return raw as RenderSessionSnapshot;
  const compact = raw as Obj;
  const map = decodeCompactMap(compact.map);
  const frame = decodeCompactFrame(compact.frame, map.width * map.height);
  return { sessionGeneration: compact.sessionGeneration as number, map, frame };
}
