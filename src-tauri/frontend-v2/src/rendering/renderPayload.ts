/**
 * Decoder of the compact `render_session` answer (R-CLAUDE-RENDER-PAYLOAD-B-20261220, layout 4:
 * R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223, R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224). The front end asks for it with the argument `format: 2` (compact),
 * and the answer itself gives the layout number in the `format` field (`WIRE_FORMAT`).
 *
 * Lustro `decode_session` z `src-tauri/src/render_payload.rs` (Rust jest wzorcem; schemat w nagłówku tamtego pliku).
 * Przywraca dotychczasowe kształty `RenderMapDto` / ramki (`hexState`, `fog.state` pełnej długości),
 * więc reszta frontu (`projectVisibleMap`, `renderVisibleMapSvg`) pozostaje bez zmian.
 * Pełne DTO `{sessionGeneration, map, frame}` (bez `format` albo `format: 1`) przechodzi bez zmian; każdy inny
 * numer formatu to błąd.
 */
import type { MapCoord, RenderMapDto } from './visibleMap.ts';

/** Wartość pola `format` odpowiedzi kompaktowej (lustro `WIRE_FORMAT` w Rust). */
export const WIRE_FORMAT = 4;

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
    zlozeUkryte: null as unknown,
    villagePresent: false,
    terraces: false,
    coveringImprovement: false,
    forestClearing: false,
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

/** Czy odpowiedź jest kompaktowa w znanym układzie (`format === WIRE_FORMAT`). */
export function isCompactRenderSession(raw: unknown): boolean {
  return isObj(raw) && raw.format === WIRE_FORMAT;
}

/** List of hexes (river, territory, worker fields): index -> `{q, r}`; a hex outside the map (no index) is sent as `{q, r}`. */
function decodeHexRefs(raw: unknown, width: number, cells: number, what: string): MapCoord[] {
  if (!Array.isArray(raw)) fail(`${what} hexes are not an array`);
  return (raw as unknown[]).map((hex) => {
    if (isObj(hex)) {
      if (!Number.isSafeInteger(hex.q) || !Number.isSafeInteger(hex.r)) fail(`${what} coordinate is malformed`);
      return { q: hex.q as number, r: hex.r as number };
    }
    const index = uint(hex, `${what} index`);
    if (index >= cells) fail(`${what} index ${index} out of range`);
    return { q: index % width, r: Math.floor(index / width) };
  });
}

/**
 * Kolumna słownikowa `{dict, hexes: [pominięte, indeks słownika, ...reszta]}`; `pominięte` = liczba heksów opuszczonych
 * od poprzedniego wpisu. `visit` dostaje indeks heksa, wpis słownika i `rest` (pozostałe `stride - 2` liczb).
 */
function eachDictHex(
  raw: unknown,
  stride: 2 | 3,
  cells: number,
  what: string,
  visit: (index: number, entry: unknown, rest: number) => void,
): void {
  if (!isObj(raw) || !Array.isArray(raw.dict)) fail(`${what} is malformed`);
  const dict = raw.dict as unknown[];
  const flat = uintArray(raw.hexes, `${what}.hexes`);
  if (flat.length % stride !== 0) fail(`${what}.hexes length is not a multiple of ${stride}`);
  let next = 0;
  for (let p = 0; p < flat.length; p += stride) {
    const index = next + flat[p]!;
    if (index >= cells) fail(`${what} index ${index} out of range`);
    next = index + 1;
    const position = flat[p + 1]!;
    if (position >= dict.length) fail(`${what} dict index ${position} out of range`);
    visit(index, dict[position], stride === 3 ? flat[p + 2]! : 0);
  }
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
  eachDictHex(raw.riverEdges, 2, cells, 'riverEdges', (index, edges) => {
    hexes[index]!.rzekaKrawedzie = uintArray(edges, 'riverEdges dict entry');
  });
  if (!Array.isArray(raw.rivers)) fail('map.rivers is not an array');
  if (!Array.isArray(raw.riverRenderPaths)) fail('map.riverRenderPaths is not an array');
  return {
    width,
    height,
    seed: raw.seed as number,
    hexes,
    rivers: (raw.rivers as unknown[]).map((river) => {
      if (!isObj(river)) fail('rivers entry is not an object');
      return { hexes: decodeHexRefs(river.hexes, width, cells, 'rivers'), kind: river.kind as string | null };
    }),
    riverRenderPaths: (raw.riverRenderPaths as unknown[]).map((path) => decodeHexRefs(path, width, cells, 'riverRenderPaths')),
  };
}

/** Dekoduje ramkę kompaktową (`width`, `height` pasującej mapy) do pełnej ramki. */
export function decodeCompactFrame(raw: unknown, width: number, height: number): RenderFrameDto {
  if (!isObj(raw)) fail('frame is not an object');
  const cells = width * height;
  const { hexState: column, fog, territory, overlays, ...rest } = raw;
  const hexState: unknown[] = new Array(cells);
  for (let i = 0; i < cells; i += 1) hexState[i] = defaultHex();
  eachDictHex(column, 3, cells, 'hexState', (index, pattern, roadMask) => {
    if (!isObj(pattern)) fail('hexState dict entry is not an object');
    if (roadMask > 255) fail(`hexState road mask ${roadMask} out of range`);
    // Pola nieobecne we wzorcu = wartości domyślne (Rust pomija je przy kodowaniu).
    const hex = { ...defaultHex(), ...pattern, roadMask };
    // Wzorzec jest wspólny dla wielu heksów, a heksy nie mogą dzielić tablicy.
    if (Array.isArray(hex.ulepszenia)) hex.ulepszenia = hex.ulepszenia.slice();
    hexState[index] = hex;
  });
  if (!isObj(territory) || !Array.isArray(territory.byOwner)) fail('frame.territory is malformed');
  const byOwner = (territory.byOwner as unknown[]).map((owner) => {
    if (!isObj(owner)) fail('territory entry is not an object');
    return { ...owner, hexes: decodeHexRefs(owner.hexes, width, cells, 'territory') };
  });
  if (!isObj(overlays) || !Array.isArray(overlays.workerFields)) fail('overlays.workerFields is malformed');
  // One entry = consecutive fields of one owner; an owner can occur several times, the order of the fields is kept.
  const workerFields = (overlays.workerFields as unknown[]).flatMap((run) => {
    if (!isObj(run)) fail('workerFields entry is not an object');
    const { ownerId } = run;
    if (!Number.isSafeInteger(ownerId)) fail('workerFields ownerId is not an integer');
    return decodeHexRefs(run.hexes, width, cells, 'workerFields').map((hex) => ({ hex, ownerId }));
  });
  const state = expandRuns(uintArray(fog, 'frame.fog'), cells, 'fog runs', (code) => {
    if (code > 2) fail(`unknown fog code ${code}`);
    return code;
  }) as number[];
  return { ...rest, hexState, fog: { state }, territory: { ...territory, byOwner }, overlays: { ...overlays, workerFields } } as unknown as RenderFrameDto;
}

/**
 * Normalizuje odpowiedź `render_session` do pełnego kształtu `{sessionGeneration, map, frame}`:
 * odpowiedź kompaktowa jest dekodowana, pełne DTO (bez `format` albo `format: 1`) wraca bez zmian, a nieznany
 * numer formatu jest błędem (inaczej nieodkodowane dane trafiłyby do widoku).
 */
export function decodeRenderSession(raw: unknown): RenderSessionSnapshot {
  if (!isObj(raw) || raw.format === undefined || raw.format === 1) return raw as RenderSessionSnapshot;
  if (!isCompactRenderSession(raw)) fail(`unsupported format ${String(raw.format)}, expected ${WIRE_FORMAT}`);
  const compact = raw as Obj;
  const map = decodeCompactMap(compact.map);
  const frame = decodeCompactFrame(compact.frame, map.width, map.height);
  return { sessionGeneration: compact.sessionGeneration as number, map, frame };
}
