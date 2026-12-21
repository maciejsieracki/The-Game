export type MapCoord = { q: number; r: number };

export type RenderMapDto = {
  width: number;
  height: number;
  seed: number;
  hexes: Array<{
    coord: MapCoord;
    terenBazowy: string;
    rzekaKrawedzie: number[];
  }>;
  rivers: Array<{ hexes: MapCoord[]; kind: string | null }>;
  riverRenderPaths: MapCoord[][];
};

export type VisibleHex = {
  coord: MapCoord;
  fill: string;
  points: string;
  terrain: string;
};

/** Kafle jednego terenu scalone w jedną ścieżkę SVG (jeden węzeł DOM zamiast tysięcy `<polygon>`). */
export type VisibleTerrainGroup = {
  terrain: string;
  fill: string;
  /** Podścieżki `M x y` + wspólny, względny kształt heksa (`HEX_SHAPE`). */
  d: string;
  count: number;
};

export type VisibleMapProjection = {
  viewBox: string;
  hexes: VisibleHex[];
  /** Kafle pogrupowane per teren (kolejność pierwszego wystąpienia); suma `count` = width × height. */
  groups: VisibleTerrainGroup[];
  rivers: Array<{ points: string }>;
};

export const HEX_SIZE = 18;
const SQRT_3 = Math.sqrt(3);
const TERRAIN_COLORS: Record<string, string> = {
  laka: '#78b96b',
  rownina: '#91bd68',
  wzgorza: '#a88d55',
  gory: '#888d91',
  plytkie_morze: '#5daabd',
  morze: '#397d9d',
  pustynia: '#d2b76c',
  polarny: '#c5d8dc',
};

function terrainFill(terrain: unknown): string {
  const own = typeof terrain === 'string' && Object.prototype.hasOwnProperty.call(TERRAIN_COLORS, terrain);
  return (own ? TERRAIN_COLORS[terrain as string] : undefined) ?? '#8b9694';
}

/** Środek heksa w przestrzeni użytkownika SVG (axial, pointy-top); odwrotność: `hexPick.ts`. */
export function center({ q, r }: MapCoord): [number, number] {
  return [HEX_SIZE * SQRT_3 * (q + r / 2), HEX_SIZE * 1.5 * r];
}

const HALF_W = (HEX_SIZE * SQRT_3) / 2;
/** Obrys heksa względem górnego wierzchołka (-90°), identyczny z `hexPoints`: 5 odcinków + `z`. */
const HEX_SHAPE = `l${format3(HALF_W)} ${format3(HEX_SIZE / 2)}v${HEX_SIZE}l${format3(-HALF_W)} ${format3(HEX_SIZE / 2)}l${format3(-HALF_W)} ${format3(-HEX_SIZE / 2)}v${-HEX_SIZE}z`;

function format3(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

function format(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function hexPoints(coord: MapCoord): string {
  const [cx, cy] = center(coord);
  return Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 180) * (-90 + index * 60);
    return `${format(cx + HEX_SIZE * Math.cos(angle))},${format(cy + HEX_SIZE * Math.sin(angle))}`;
  }).join(' ');
}

/** Project the exact static map DTO returned by RenderClient into a simple SVG layout. */
export function projectVisibleMap(map: RenderMapDto): VisibleMapProjection {
  if (!Number.isSafeInteger(map.width) || map.width <= 0
    || !Number.isSafeInteger(map.height) || map.height <= 0
    || !Array.isArray(map.hexes) || map.hexes.length !== map.width * map.height
    || !Array.isArray(map.rivers) || !Array.isArray(map.riverRenderPaths)
    || map.riverRenderPaths.length !== map.rivers.length) {
    throw new Error('RenderClient returned an invalid map size, hex list, or river path lists');
  }

  const coordinates = new Set<string>();
  const hexes = map.hexes.map((hex, index) => {
    const coord = hex?.coord;
    if (!coord || !Number.isSafeInteger(coord.q) || !Number.isSafeInteger(coord.r)
      || coord.q < 0 || coord.q >= map.width || coord.r < 0 || coord.r >= map.height) {
      throw new Error(`RenderClient returned an invalid hex coordinate at index ${index}`);
    }
    const key = `${coord.q},${coord.r}`;
    if (coordinates.has(key)) throw new Error(`RenderClient returned duplicate hex ${key}`);
    coordinates.add(key);
    return {
      coord,
      fill: terrainFill(hex.terenBazowy),
      points: hexPoints(coord),
      terrain: String(hex.terenBazowy),
    };
  });

  const rivers = map.riverRenderPaths.flatMap((renderPath, index) => {
    const sourcePath = map.rivers[index]?.hexes;
    if (!Array.isArray(sourcePath)) return [];
    // Keep the Rust DTO's one-to-one river pairing; an empty render path may
    // still use that same river's source hexes for the simple SVG preview.
    const path = Array.isArray(renderPath) && renderPath.length >= 2 ? renderPath : sourcePath;
    if (path.length < 2) return [];
    const validPath = path.filter(coord => coordinates.has(`${coord.q},${coord.r}`));
    if (validPath.length < 2) return [];
    return [{ points: validPath.map(coord => center(coord).map(format).join(',')).join(' ') }];
  });

  const groupMap = new Map<string, { terrain: string; fill: string; parts: string[] }>();
  for (const hex of hexes) {
    let group = groupMap.get(hex.terrain);
    if (!group) {
      group = { terrain: hex.terrain, fill: hex.fill, parts: [] };
      groupMap.set(hex.terrain, group);
    }
    const [cx, cy] = center(hex.coord);
    group.parts.push(`M${format(cx)} ${format(cy - HEX_SIZE)}${HEX_SHAPE}`);
  }
  const groups: VisibleTerrainGroup[] = [...groupMap.values()].map(group => ({
    terrain: group.terrain,
    fill: group.fill,
    d: group.parts.join(''),
    count: group.parts.length,
  }));

  const bounds = hexes.reduce((result, hex) => {
    const [x, y] = center(hex.coord);
    result.minX = Math.min(result.minX, x - HEX_SIZE);
    result.maxX = Math.max(result.maxX, x + HEX_SIZE);
    result.minY = Math.min(result.minY, y - HEX_SIZE);
    result.maxY = Math.max(result.maxY, y + HEX_SIZE);
    return result;
  }, { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
  const minX = bounds.minX - 2;
  const maxX = bounds.maxX + 2;
  const minY = bounds.minY - 2;
  const maxY = bounds.maxY + 2;

  return {
    viewBox: `${format(minX)} ${format(minY)} ${format(maxX - minX)} ${format(maxY - minY)}`,
    hexes,
    groups,
    rivers,
  };
}
