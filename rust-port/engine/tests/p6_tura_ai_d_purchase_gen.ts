// Generator wektorow `p6_tura_ai_d_vectors/unit_price.json` (R-CLAUDE-TURA-AI-D-A-20261221, runda 2).
// WYKONUJE kod weba z pinu 07d2fbd72 (bez zmian w gra/): `unitProductionItem(...).koszt` (production.ts:443)
// z markerami `civBonusyForOwnerId` (main.ts:9842) = `civMatrixBonusyForCivKey` (civ-bonuses.ts:284)
// + `civProductionCostBonusyForCivKey` (production.ts:609): jednostki x cywilizacje x tempo kosztow x trudnosc.
// Zakup AI w webie (main.ts:42687) uzywa dokladnie `item.koszt` z tego wywolania (ownerId AI != 0).
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C webpin
//   (z katalogu tests/, po rozpakowaniu gra/src i gra/data do ./webpin) esbuild p6_tura_ai_d_purchase_gen.ts --bundle --platform=node --format=cjs --outfile=g.cjs && node g.cjs > p6_tura_ai_d_vectors/unit_price.json
import { unitProductionItem } from '../webpin/gra/src/game/production';
import { civMatrixBonusyForCivKey } from '../webpin/gra/src/game/civ-bonuses';
import { civProductionCostBonusyForCivKey } from '../webpin/gra/src/game/production';
import * as fs from 'fs';
const WEB = __dirname + '/../webpin/gra/data/';
// units.json: the copy embedded in the port (`rust-port/engine/data/units.json`, byte copy of the web pin 07d2fbd72
// since REPIN-DATA-JEDNOSTKI D6; before it the older pin 91dc998a, where `Konnica` / `Jeździec chiński` were in the Bronze era).
// The price LOGIC (markers, pace, difficulty) comes from the pin code; set UNITS_JSON to override.
const units = JSON.parse(fs.readFileSync(process.env.UNITS_JSON ?? (__dirname + '/../data/units.json'), 'utf8'));
const matrix = JSON.parse(fs.readFileSync(WEB + 'civ-matrix.json', 'utf8'));
const data: any = { buildings: [], units };
const AI_OWNER = 2; // port: gracz 1 = czlowiek, AI od 2; web liczy "czlowiek" tylko dla ownerId 0
const rows: Record<string, (number | null)[]> = {};
for (const civ of matrix.cywilizacje) {
  const civKey: string = civ.ikonaId; // web civKeyForOwnerId zwraca ikonaId wiersza macierzy
  const civBonusy = [...civMatrixBonusyForCivKey(civKey), ...civProductionCostBonusyForCivKey(civKey)];
  for (const pace of ['niski', 'normalny', 'wysoki']) {
    for (const difficulty of ['easy', 'normal', 'hard']) {
      rows[`${civKey}|${pace}|${difficulty}`] = units.map((u: any) => {
        const item = unitProductionItem(u.Jednostka, data, civBonusy, pace as any, AI_OWNER, difficulty as any);
        return item ? item.koszt : null;
      });
    }
  }
}
console.log(JSON.stringify({ owner: AI_OWNER, units: units.map((u: any) => u.Jednostka), rows }));
