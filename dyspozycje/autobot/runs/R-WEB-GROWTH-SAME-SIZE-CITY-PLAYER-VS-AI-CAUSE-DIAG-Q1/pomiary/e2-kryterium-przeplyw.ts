// E2 (kontrolowany, funkcja plan wyrownania racji): ten sam stan zywnosci imperium
// (te same miasta, produkcja, zapasy), zmienia sie TYLKO kryterium celu:
//   requireFlowBalance=true  -> przeplyw tury (gracz, ownerId 0 w grze)
//   requireFlowBalance=false -> stan zapasow (AI / miasta-panstwa w grze)
// Mierzy wspolny poziom racji, ktory plan wybiera. Uruchomienie jak e1-dekompozycja.ts.
import { resolveEqualGrowthRationPlan } from '../../../../../gra/src/game/empire-food';
import { recomputeCityFoodBalancesInEcon } from '../../../../../gra/src/game/turn-economy';

const RATION: any = {};
function build(ownerId: number, zapasy: number, produkcjaNaMiasto: number, nCities: number) {
  const cities: any[] = [];
  const perCity: any[] = [];
  for (let i = 0; i < nCities; i++) {
    const id = `o${ownerId}-c${i}`;
    cities.push({ id, ownerId, population: 5, poziomRacji: 4, autoWyzywienie: true, wzrostUlamkowy: 0, buildings: [], builtIds: [] });
    perCity.push({ cityId: id, ownerId, zywnoscBrutto: produkcjaNaMiasto, population: 5, ownerEra: 1, oblegany: false });
  }
  const econ: any = { perCity, totalZywnosc: 0, growth: 0, starved: 0 };
  recomputeCityFoodBalancesInEcon(perCity, cities, RATION, undefined);
  return { cities, econ };
}

const out: string[] = [];
for (const zapasy of [0, 40, 200]) {
  for (const prod of [6, 14, 22]) {
    for (const flow of [true, false]) {
      const { cities, econ } = build(0, zapasy, prod, 4);
      const plan = resolveEqualGrowthRationPlan({
        ownerId: 0,
        cities,
        econ,
        zapasyPrzed: zapasy,
        rationParams: RATION,
        spichlerzByCity: undefined,
        onlyAutoManaged: false,
        requireFlowBalance: flow,
        kosztArmii: 0,
        popCapByCityId: undefined,
      } as any);
      out.push(`zapasy=${zapasy} produkcja/miasto=${prod} kryterium=${flow ? 'PRZEPLYW (gracz)' : 'ZAPASY (AI)'} -> wspolny poziom racji=${plan.uniformLevel} allFed=${plan.allFed}`);
    }
  }
}
console.log(out.join('\n'));
