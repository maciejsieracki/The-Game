// Pomiar (tylko odczyt): ile klastrow (typow cywilizacji) powstaje w computeClusters dla zadanego wyboru kreatora.
import { generateMap, rozmiarToDims } from '../../../../../gra/src/map/generator';
import { computeClusters } from '../../../../../gra/src/map/clusters';
import civsRaw from '../../../../../gra/data/civs.json';

const rozmiar = (process.env.CIV_ROZMIAR ?? 'standardowy') as any;
const typ = (process.env.CIV_WORLD_TYP ?? 'pangea') as 'pangea' | 'ziemia' | 'kontynenty';
const seeds = (process.env.CIV_SEEDS ?? '42').split(',').map(Number);
const wanted = (process.env.CIV_WANTED ?? '3,7,14').split(',').map(Number);
const { w, h } = rozmiarToDims(rozmiar);
const roster = (civsRaw as any).cywilizacje as any[];
const epoch = process.env.CIV_EPOCH ?? 'kamien';
for (const seed of seeds) {
  const map = generateMap(w, h, seed, typ, {
    worldDensity: { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' },
    mapSizeMenuLabel: 'Standardowy',
  } as any);
  for (const n of wanted) {
    const res: any = computeClusters(map as any, {
      seed, aktywneTypy: n, playerTyp: 'grecy', startEpochId: epoch, civRoster: roster,
    } as any);
    console.log(JSON.stringify({ rozmiar, typ, epoch, seed, wybor: n, requested: res.requestedTypy, aktywne: res.aktywneTypy, klastrow: res.klastry?.length ?? -1 }));
  }
}
