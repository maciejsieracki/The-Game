// E1 (kontrolowany, czysta funkcja): to samo miasto (ta sama wielkosc, zdrowie, szczescie,
// cywilizacja, era, brak spichlerza). Zmienia sie TYLKO czynnik zalezny od wlasciciela.
// Uruchomienie (z korzenia worktree, w katalogu scratch poza repo):
//   esbuild <ta-sciezka>/e1-dekompozycja.ts --bundle --platform=node --format=cjs --outfile=e1.cjs && node e1.cjs
import {
  computeGrowthPercentV85,
  WYZYWIENIE_GROWTH_PCT,
  DEFAULT_POZIOM_RACJI,
  DEFAULT_POZIOM_RACJI_AI,
} from '../../../../../gra/src/game/population-growth-v85';

const SPICH = { maSpichlerzPop: false, maSpichlerzIIPop: false } as any;
const base: any = {
  population: 3,
  zdrowie: 100,
  szczescieNetto: 50,
  wealthPoziom: 0,
  spichlerzState: SPICH,
  civKey: 'egipt',
  ownerEra: 1,
  rationParams: {} as any,
};

type Opt = { poziomRacji: number; isHumanOwner: boolean; difficulty?: string; citizen?: number; population?: number };
const calc = (o: Opt): any =>
  computeGrowthPercentV85({
    ...base,
    poziomRacji: o.poziomRacji,
    isHumanOwner: o.isHumanOwner,
    difficulty: o.difficulty ?? 'normal',
    citizenResourceGrowthPct: o.citizen ?? 0,
    population: o.population ?? base.population,
  });

const out: string[] = [];
const line = (s: string) => out.push(s);
line(`DEFAULT_POZIOM_RACJI(gracz)=${DEFAULT_POZIOM_RACJI}  DEFAULT_POZIOM_RACJI_AI=${DEFAULT_POZIOM_RACJI_AI}`);
line('Tabela WYZYWIENIE_GROWTH_PCT: ' + JSON.stringify(WYZYWIENIE_GROWTH_PCT));
line('');
line('A. Sama racja (AI, bez trudnosci gracza, bez zaopatrzenia), pop=3:');
for (const lvl of [0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6]) {
  const r = calc({ poziomRacji: lvl, isHumanOwner: false });
  line(`  racja=${lvl}  racje=${r.racje}  total=${r.total}`);
}
line('');
line('B. Wlasciciel: ten sam stan miasta, pop=3, roznice tylko po stronie wlasciciela:');
const ai3 = calc({ poziomRacji: 3, isHumanOwner: false });
const scen: { nazwa: string; o: Opt }[] = [
  { nazwa: 'gracz, racja 1.5 (dolna granica pomiaru r2), Normalna, zaopatrzenie 0', o: { poziomRacji: 1.5, isHumanOwner: true, difficulty: 'normal', citizen: 0 } },
  { nazwa: 'gracz, racja 2.5 (gorna granica pomiaru r2), Normalna, zaopatrzenie 0', o: { poziomRacji: 2.5, isHumanOwner: true, difficulty: 'normal', citizen: 0 } },
  { nazwa: 'gracz, racja 6 (domyslna gracza), Normalna, zaopatrzenie 0', o: { poziomRacji: 6, isHumanOwner: true, difficulty: 'normal', citizen: 0 } },
  { nazwa: 'gracz, racja 2.5, Normalna, zaopatrzenie -2 (2 brakujace surowce obywateli)', o: { poziomRacji: 2.5, isHumanOwner: true, difficulty: 'normal', citizen: -2 } },
  { nazwa: 'AI, racja 3.0 (srodek pomiaru r2 2,8-3,3)', o: { poziomRacji: 3, isHumanOwner: false, citizen: 0 } },
  { nazwa: 'AI, racja 4 (DEFAULT_POZIOM_RACJI_AI)', o: { poziomRacji: 4, isHumanOwner: false, citizen: 0 } },
];
for (const s of scen) {
  const r = calc(s.o);
  line(`  ${s.nazwa}`);
  line(`     total=${r.total}  racje=${r.racje} trudnosc=${r.trudnoscGracza} zaopatrzenie=${r.zaopatrzenie} | roznica do AI(racja 3)=${(r.total - ai3.total).toFixed(2)} pp`);
}
line('');
line('C. Sama trudnosc gracza (racja 3 po obu stronach):');
for (const diff of ['easy', 'normal', 'hard']) {
  const r = calc({ poziomRacji: 3, isHumanOwner: true, difficulty: diff });
  line(`  gracz, trudnosc=${diff}: trudnoscGracza=${r.trudnoscGracza} total=${r.total}`);
}
console.log(out.join('\n'));
