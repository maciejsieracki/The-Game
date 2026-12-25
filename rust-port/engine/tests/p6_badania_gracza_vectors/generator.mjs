// R-CLAUDE-D6-BADANIA-GRACZA-20261224 (D6 poz. 75): generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
// Uruchamiane bez zmian: gra/src/game/playerState.ts (researchStep, komendy planu, getResearchState),
// gra/src/game/research.ts (grantTechEpokWczesniejszych, bramki), difficulty-cost.ts, tech-tempo.ts.
// Jedyny wycinek: funkcja `reorderPlayerResearchQueue` z gra/src/main.ts (zakotwiczona tekstem, transpilowana
// esbuildem i wykonana z wstrzyknietymi zaleznosciami); main.ts nie da sie zaimportowac (DOM).
// Kazdy krok wektora zapisuje wynik weba po akcji: ok (bool) i stan (pula, badana, cel, kolejka, zbior zbadanych,
// plan, odczyt getResearchState, lista dostepnych). Rust odtwarza te same akcje i porownuje.
// Liczby ulamkowe (pula, postep) zapisane jako String(x); porownanie w Rust po parsowaniu do f64.
//
// Uzycie (web = `git archive 07d2fbd72 gra/src gra/data` w katalogu tymczasowym POZA repo):
//   git -C <repo> show 07d2fbd72:gra/src/main.ts > <work>/main.pin.ts
//   node --experimental-transform-types rust-port/engine/tests/p6_badania_gracza_vectors/generator.mjs \
//     --web <work>/web --main <work>/main.pin.ts --esbuild <work>/esb/node_modules/esbuild \
//     --rust-tech rust-port/engine/data/tech.json \
//     --out rust-port/engine/tests/p6_badania_gracza_vectors/vectors.json
import { createRequire, register } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

register(new URL('./loader-hooks.mjs', import.meta.url));

function arg(name) {
  const i = process.argv.indexOf(name);
  if (i < 0 || process.argv[i + 1] === undefined) throw new Error(`brak argumentu ${name}`);
  return process.argv[i + 1];
}
const webRoot = resolve(arg('--web'));
const mainPath = resolve(arg('--main'));
const esbuild = createRequire(import.meta.url)(resolve(arg('--esbuild')));
const rustTechPath = resolve(arg('--rust-tech'));
const outFile = resolve(arg('--out'));
const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';

const game = (file) => import(pathToFileURL(join(webRoot, 'gra/src/game', file)).href);
const ps = await game('playerState.ts');
const research = await game('research.ts');
const dc = await game('difficulty-cost.ts');

const techFile = JSON.parse(readFileSync(join(webRoot, 'gra/data/tech.json'), 'utf8'));
const rustTechFile = JSON.parse(readFileSync(rustTechPath, 'utf8'));
// Dane silnika Rust maja pole `id` (nieuzywane przez web) i inne teksty w kilku wierszach (Odblokowuje budynek,
// Uwagi). Rozgrywke badan steruja pola: nazwa, epoka, poziom, koszt, prerekwizyty, bramki i znacznik pieniadza.
// Te pola musza byc zgodne; roznice opisowe sa wypisane w wyjsciu (techTableDiffs), nie sa ukrywane.
const RESEARCH_FIELDS = ['Technologia', 'Epoka', 'Poziom', 'Koszt nauki', 'Wymaga (prereq)', 'wymagany budynek',
  'wymagane ulepszenie', 'awansDoEpoki'];
const webRows = techFile.technologie;
const rustRows = rustTechFile.technologie;
if (webRows.length !== rustRows.length) throw new Error('liczba technologii weba != Rust');
const techTableDiffs = { idField: 0, odblokowujeBudynek: 0, uwagi: 0, research: 0 };
webRows.forEach((w, i) => {
  const r = rustRows[i];
  if (r.id !== undefined) techTableDiffs.idField += 1;
  if ((w['Odblokowuje budynek'] ?? null) !== (r['Odblokowuje budynek'] ?? null)) techTableDiffs.odblokowujeBudynek += 1;
  if ((w.Uwagi ?? null) !== (r.Uwagi ?? null)) techTableDiffs.uwagi += 1;
  for (const f of RESEARCH_FIELDS) {
    if (JSON.stringify(w[f] ?? null) !== JSON.stringify(r[f] ?? null)) {
      throw new Error(`pole badan ${f} rozni sie dla ${w.Technologia}: web=${w[f]} rust=${r[f]}`);
    }
  }
  if (ps.isMoneyTech(w) !== ps.isMoneyTech(r)) throw new Error(`znacznik pieniadza rozni sie: ${w.Technologia}`);
});
const buildings = JSON.parse(readFileSync(join(webRoot, 'gra/data/buildings.json'), 'utf8'));
const TECHS = webRows;

// Wycinek main.ts: komenda przebudowy planu (main.ts:8660), bez zmian tresci.
const mainSrc = readFileSync(mainPath, 'utf8');
const markerStart = '    function reorderPlayerResearchQueue(fromIdx: number, toIdx: number): void {';
const a = mainSrc.indexOf(markerStart);
if (a < 0) throw new Error('znacznik reorderPlayerResearchQueue nie znaleziony w pinie');
const b = mainSrc.indexOf('\n    }\n', a);
if (b < 0) throw new Error('koniec reorderPlayerResearchQueue nie znaleziony');
const reorderChunk = mainSrc.slice(a, b + '\n    }'.length);
const reorderJs = esbuild.transformSync(reorderChunk, { loader: 'ts', target: 'node22' }).code;
const makeReorder = new Function(
  'getResearchPlanSnapshot', 'enqueueResearchTarget', 'dequeueResearchTarget',
  'refreshResearchUiSurfaces', 'data', 'player', 'console',
  `${reorderJs}\nreturn reorderPlayerResearchQueue;`,
);

// Bramka imperium: pusta (nowa gra, bez budynkow i ulepszen). Ta sama w Rust (brak miast).
const EMPTY_GATE = () => ({ empireBuiltIds: new Set(), buildings, empireImprovementKeys: new Set() });

const TEMPO_BY_SPEED = { szybka: 'szybka', standardowa: 'standardowa', dluga: 'dluga' };

const techId = (t) => (t.Technologia ?? '').trim();
const defOf = (id) => TECHS.find((t) => techId(t) === id);

// ---------------------------------------------------------------------------
// Kontekst scenariusza: kazda akcja wykonywana na webie od razu, wynik zapisywany.
// ---------------------------------------------------------------------------
function makeCtx({ epoch, speed, difficulty }) {
  const gate = EMPTY_GATE();
  const state = ps.createPlayerState();
  state.tempoGry = TEMPO_BY_SPEED[speed];
  state.zbadane = research.grantTechEpokWczesniejszych(TECHS, epoch);
  const console_ = { log() {}, warn() {} };
  const refresh = () => {};
  const reorderFn = makeReorder(
    ps.getResearchPlanSnapshot, ps.enqueueResearchTarget, ps.dequeueResearchTarget,
    refresh, { tech: TECHS }, state, console_,
  );
  const ops = [];

  const availableIds = () => ps.availableTechs(TECHS, state.zbadane, gate).map(techId);
  const costOf = (id) => {
    const def = defOf(id);
    return dc.scaledResearchCost(ps.techCost(def), state.tempoGry, 0, difficulty, def.Epoka);
  };
  const view = () => {
    const info = ps.getResearchState(state, TECHS, 0, difficulty);
    return {
      targetId: info.targetId,
      kosztCelu: info.kosztCelu,
      postepFraction: String(info.postepFraction),
      turnsLeft: info.turnsLeft,
      available: availableIds(),
    };
  };
  const snap = () => ({
    pool: String(state.nauka),
    current: state.badana,
    target: state.playerResearchTargetId,
    queue: [...state.researchQueue],
    researched: [...state.zbadane].sort(),
    plan: ps.getResearchPlanSnapshot(state),
    view: view(),
  });
  const record = (entry, ok) => {
    if ('id' in entry && entry.id === undefined) throw new Error(`scenariusz: brak id dla ${entry.op} (wybor id nie znalazl techu)`);
    ops.push({ ...entry, ok, state: snap() });
    return ok;
  };

  const ctx = {
    state,
    ops,
    // Wyszukiwanie id po stanie weba (zapisywane w wektorze jako stale id).
    available: (i) => availableIds()[i],
    researched: (i) => [...state.zbadane].sort()[i],
    unknown: () => 'NoSuchTech',
    target: () => state.playerResearchTargetId,
    // Pierwsza nierozpoznana i niezbadana technologia spoza `exclude` (do zapelnienia planu, bez wymagan).
    anyFree: (exclude) => TECHS.map(techId).find(
      (id) => id !== '' && !state.zbadane.has(id) && !exclude.includes(id),
    ),
    // Prerekwizyty niespelnione nawet po zbadaniu `extra` (bez zaleznosci od dalszej nauki).
    noPrereqAfter: (extra) => {
      const after = new Set([...state.zbadane, ...extra]);
      return TECHS.map(techId).find(
        (id) => id !== '' && !after.has(id) && !ps.prereqsMet(defOf(id), after),
      );
    },
    // Technologia z wymogiem budynku/ulepszenia (bramka imperium pusta), czyli odrzucana przez bramke.
    gated: () => TECHS.map(techId).find((id) => {
      const def = defOf(id);
      return id !== '' && !state.zbadane.has(id) && ps.prereqsMet(def, state.zbadane)
        && ps.epochGateMet(def, TECHS, state.zbadane) && ps.epochTierGateMet(def, TECHS, state.zbadane)
        && !research.researchGatesMet(def, gate);
    }),
    costOf,
    set: (id) => record({ op: 'set', id }, ps.setPlayerResearchTarget(state, id, TECHS, gate)),
    enqueue: (id) => record({ op: 'enqueue', id }, ps.enqueueResearchTarget(state, id, TECHS)),
    dequeue: (id) => record({ op: 'dequeue', id }, ps.dequeueResearchTarget(state, id)),
    reorder: (from, to) => {
      const len = ps.getResearchPlanSnapshot(state).length;
      const valid = [from, to].every((i) => Number.isInteger(i) && i >= 0 && i < len);
      reorderFn(from, to); // web: poza zakresem brak zmiany (cicha no-op)
      return record({ op: 'reorder', from, to }, valid);
    },
    pool: (value) => {
      state.nauka = value;
      return record({ op: 'pool', value: String(value) }, true);
    },
    turn: () => {
      const gateNow = gate;
      const step = ps.researchStep(state, TECHS, gateNow, difficulty);
      return record({ op: 'turn', completed: step.completed.map((c) => c.id) }, true);
    },
  };
  return ctx;
}

// ---------------------------------------------------------------------------
// Scenariusze (kazdy tworzy sekwencje akcji; wybor id z aktualnego stanu weba)
// ---------------------------------------------------------------------------
const SCENARIOS = [];
function scenario(name, opts, run) {
  SCENARIOS.push({ name, opts: { epoch: 'kamien', speed: 'standardowa', difficulty: 'normal', ...opts }, run });
}

scenario('plan-pelny-odmowy-zmiana-kolejnosci', {}, (c) => {
  c.set(c.unknown());                 // K4: nieznana technologia
  c.set(c.noPrereqAfter([]));         // K4: niespelnione prerekwizyty
  const a = c.available(0);
  c.set(a);                           // cel
  c.enqueue(a);                       // duplikat celu
  c.enqueue(c.available(1));
  c.enqueue(c.available(2));
  c.enqueue(c.available(3));          // plan pelny: cel + 3 w kolejce = RESEARCH_QUEUE_MAX
  c.enqueue(c.anyFree([a, c.available(1), c.available(2), c.available(3)])); // K4: plan pelny
  c.dequeue(c.unknown());             // K4: nie ma w planie
  c.reorder(0, 0);                    // rownie indeksy: bez zmiany
  c.reorder(2, 0);                    // zmiana kolejnosci
  c.reorder(9, 0);                    // K4: zly indeks
  c.reorder(0, 4);                    // K4: zly indeks docelowy
  c.turn();                           // bez nauki: nic nie zbadane, cel zachowany
  c.dequeue(c.available(1));          // usuniecie z kolejki (srodek FIFO)
  c.dequeue(c.target());              // usuniecie aktywnego celu: awans pierwszej z kolejki
});

scenario('zbadana-odmowa-i-tura-z-dokladnym-kosztem', {}, (c) => {
  const a = c.available(0);
  c.set(a);
  c.pool(c.costOf(a) + 0.5);
  c.turn();                           // zbada cel, reszta 0.5 zostaje
  c.set(a);                           // K4: juz zbadana
  c.enqueue(a);                       // K4: juz zbadana
  c.turn();                           // pula 0.5 < koszt kolejnej: brak zakonczen
});

scenario('zakonczenie-pomija-niespelniony-warunek-w-kolejce', {}, (c) => {
  const a = c.available(0);
  c.set(a);
  const x = c.noPrereqAfter([a]);      // wpis, ktorego prerekwizyt nie bedzie spelniony po zbadaniu celu
  c.enqueue(x);
  const b = c.available(1);
  c.enqueue(b);
  c.pool(c.costOf(a));
  c.turn();                           // A zbadana; X pominiety przy awansie; cel = B
});

scenario('kilka-technologii-w-jednym-kroku', {}, (c) => {
  const a = c.available(0);
  const b = c.available(1);
  c.set(a);
  c.enqueue(b);
  c.pool(c.costOf(a) + c.costOf(b) + 0.5);
  c.turn();                           // A i B w jednej turze, reszta 0.5
});

scenario('brak-celu-pierwsza-dostepna', {}, (c) => {
  const first = c.available(0);
  c.pool(c.costOf(first) + 0.5);
  c.turn();                           // bez celu: badana = pierwsza dostepna, zbadana w turze
});

scenario('zmiana-kolejnosci-wielu-pozycji', {}, (c) => {
  c.set(c.available(0));
  c.enqueue(c.available(1));
  c.enqueue(c.available(2));
  c.enqueue(c.available(3));
  c.reorder(3, 1);
  c.reorder(1, 0);
  c.reorder(0, 3);
});

scenario('bramka-budynku-cel-niedostepny-w-turze', { epoch: 'zelazo' }, (c) => {
  const gated = c.gated();            // prerekwizyty i epoki spelnione, brak budynku (Koszary): bramka odrzuca
  c.set(gated);                       // K4: bramka budynku
  c.enqueue(gated);                   // luzna walidacja kolejki: wpis staje sie celem mimo bramki
  c.pool(c.costOf(c.available(0)) + 0.5);
  c.turn();                           // cel niedostepny: badana = pierwsza dostepna; zakonczenie zeruje cel (web)
});

scenario('start-braz-zbadana-na-starcie', { epoch: 'braz' }, (c) => {
  const granted = c.researched(0);
  c.set(granted);                     // K4: zbadana na starcie
  c.set(c.available(0));
  c.pool(c.costOf(c.available(0)));
  c.turn();
});

scenario('start-zelazo-zbadana-na-starcie', { epoch: 'zelazo' }, (c) => {
  c.set(c.researched(1));             // K4: zbadana na starcie (epoka Brazu)
  c.enqueue(c.available(0));
  c.turn();
});

// Tempo gry x trudnosc: granica kosztu (pula = koszt -> zbadane, pula = koszt - 1 -> nie).
for (const speed of ['szybka', 'standardowa', 'dluga']) {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    scenario(`tempo-${speed}-trudnosc-${difficulty}`, { speed, difficulty }, (c) => {
      const a = c.available(0);
      const b = c.available(1);
      c.set(a);
      c.enqueue(b);
      c.pool(c.costOf(a));
      c.turn();                       // A dokladnie za pieniadze
      c.pool(c.costOf(b) - 1);
      c.turn();                       // B o 1 za malo
      c.pool(1);
      c.turn();                       // B zbadana
    });
  }
}

// ---------------------------------------------------------------------------
// Wykonanie
// ---------------------------------------------------------------------------
const cases = SCENARIOS.map((s) => {
  const ctx = makeCtx(s.opts);
  const initial = {
    researched: [...ctx.state.zbadane].sort(),
    speed: s.opts.speed,
    difficulty: s.opts.difficulty,
  };
  s.run(ctx);
  return { name: s.name, epoch: s.opts.epoch, speed: s.opts.speed, difficulty: s.opts.difficulty, initial, ops: ctx.ops };
});

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify({
  pin: PIN,
  node: process.version,
  source: 'gra/src/game/playerState.ts, research.ts, difficulty-cost.ts, tech-tempo.ts (uruchomione bez zmian); '
    + 'gra/src/main.ts:8660-8679 reorderPlayerResearchQueue (wycinek wykonany w node)',
  techTableDiffs,
  techTableNote: 'pola badan (RESEARCH_FIELDS) i znacznik pieniadza zgodne z danymi silnika Rust; roznice opisowe w techTableDiffs',
  queueMax: ps.RESEARCH_QUEUE_MAX,
  cases,
}, null, 1) + '\n');
console.log('cases', cases.length, 'ops', cases.reduce((n, c) => n + c.ops.length, 0), 'out', fileURLToPath(pathToFileURL(outFile)));
