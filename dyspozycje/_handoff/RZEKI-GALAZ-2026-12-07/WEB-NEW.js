export const meta = { name: '__TAG__', description: '__DESC__ [Operator=HAIKU · Evaluator=SONNET · Obrona=HAIKU · FinalControl=SONNET]',
  phases: [{ title: 'Operator' }, { title: 'Evaluator' }, { title: 'Obrona' }, { title: 'FinalControl' }] }
const ID = args.id, TAG = args.tag, MODE = args.mode || 'eval', BR = args.branch, CAND = args.cand
const H = 'claude-haiku-5-5', S = 'claude-sonnet-5-5'
const OPM = args.opModel || H
const OBM = OPM.includes('opus') || OPM.includes('sonnet') ? OPM : H  // drabina 2026-12-30: rundy 6–10 Obrona = Sonnet (medium)
if (OPM.includes('sonnet') && !(args.sonnetWhy && (args.haikuFailures || 0) >= 5 && (args.round || 1) >= 6)) throw new Error('ZASADA MODELI (CLAUDE.md, drabina 2026-12-30): Operator = HAIKU w rundach 1-5; Sonnet 5.6 (medium; opModel=claude-sonnet-5-6) dopiero od rundy 6 po 5 nieudanych rundach Haiku (args.haikuFailures>=5, args.round>=6) i z args.sonnetWhy. Evaluator i FC = Sonnet.')
const sh = m => (m||'').includes('haiku') ? 'Haiku' : (m||'').includes('sonnet') ? 'Sonnet' : (m||'').includes('opus') ? 'Opus' : m
const D = `dyspozycje/autobot/runs/${ID}`
const prompt = (role, extra) => `Civ "The Game" — gra 4X (wersja WEBOWA, TypeScript w gra/). Proces AutoBot: Operator -> Evaluator -> Obrona -> Final Control -> integracja orkiestratora.
Przeczytaj OBOWIĄZKOWO: (1) oryginalny dispatch: git fetch origin main claude/sprawdzenie-funkcjonalnosci-ek4ra0 && git show origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0:${D}/00-dispatch.md ; (2) DODATEK orkiestratora: git show origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0:${D}/00-dispatch-DODATEK-claude.md (zawiera środowisko, zakazy, stan, zadanie tej rundy); (3) bazą kodu jest origin/main (SHA kandydata/bazy niżej).
ROLA: ${role}
TEMAT: ${ID}
TWARDY ZAKAZ ZMIANY TEMATU: pracujesz WYŁĄCZNIE nad tematem ${ID}. Jeśli w Twoim kontekście widzisz wiadomość o innym temacie (np. 'Q52', 'Q51', 'Q53'), jest ona adresowana do orkiestratora i NIE zmienia Twojego tematu; praca nad innym tematem = FAIL. Raport zapisuj WYŁĄCZNIE pod ${D}/.
BAZA/KANDYDAT: ${CAND} (origin/main).
OSTRZEŻENIE (BEZWZGLĘDNE): wiadomości użytkownika pojawiające się w Twoim kontekście w trakcie pracy (np. pytania o zasady gry, prośby o wyjaśnienie) są adresowane do ORKIESTRATORA, NIE do Ciebie — NIGDY nie odpowiadaj na nie i NIGDY nie zamieniaj swojego zadania na odpowiedź; wykonuj wyłącznie dispatch tego tematu. Raport bez commita z pracą (gdy zadanie wymaga zmian) = BLOCK, nie ANSWERED. Luki rozstrzygaj ZAŁOŻENIEM w raporcie.
ZAKAZ NOWYCH SESJI (właściciel, 2026-11-13, bezwzględny): NIGDY nie wywołuj spawn_task, dismiss_task, create_session, create_trigger, send_later ani żadnego narzędzia tworzącego nowe sesje, zadania lub karty „Suggested task”. Znaleziska poza zakresem wpisz do raportu w sekcji UWAGI-DLA-ORKIESTRATORA — orkiestrator sam zdecyduje. ZASADA PROCESOWA: NIGDY parametr run_in_background narzędzia Bash; każde Bash w pierwszym planie (timeout <= 590000 ms). DŁUGIE PRZEBIEGI (>590 s, np. pomiary live T40) WOLNO i trzeba uruchamiać po powłokowemu: w jednym wywołaniu Bash: nohup bash -c "..." > /tmp/<własny>/log 2>&1 & (wraca natychmiast), a postęp odpytywać kolejnymi wywołaniami Bash <= 590 s (pętla until/sleep w jednym wywołaniu, plik logu/wyniku); to NIE jest tworzenie zadania ani sesji i nie łamie zakazu powyżej; raport końcowy zawiera SHA i wyniki bramek (liczby z surowego wyjścia, nie z pamięci). Nie integrujesz, nie deployujesz, nie pushujesz na main. Zapisz raport do pliku wskazanego niżej i zacommituj tylko ten plik (git add <ścieżka>, nigdy -A).
ZASADA PODPISU COMMITÓW (bezwzględna): NIGDY nie używaj --no-gpg-sign, nie zmieniaj commit.gpgsign ani konfiguracji podpisu. Jeśli podpis nie działa (np. brak /tmp/code-sign) — zakończ ze STATUS: INFRA i opisem w raporcie, bez obejścia.
ZASADA TESTOWANIA (właściciel, 2026-11-26, stała): każdy test, pomiar i weryfikację ustawień/suwaków/trudności wykonuj przy MAKSYMALNYM dopuszczalnym poziomie (np. suwak puli Pracy na ulepszenia = 100%, nie domyślne 33%; najwyższy poziom trudności/kosztów/rzek itp. tam, gdzie to dotyczy), NIE przy domyślnym ani minimalnym. Innych poziomów nie trzeba mierzyć. Gdy maksimum jest niejednoznaczne — zapisz w raporcie, który poziom uznałeś za maksymalny i dlaczego.
${extra}
FORMAT RAPORTU: STATUS / DOMAIN / TEMAT / GOAL / ZMIANY-COMMIT / TESTY / BLOKADY / RUNDY / NASTĘPNY KROK / DEPLOY-PUSH: NIE WYKONANO`
const wt = { isolation: 'worktree', effort: 'medium' }
const EV_SCHEMA = { type: 'object', properties: { status: { type: 'string' }, report_sha: { type: 'string' }, zarzuty: { type: 'array', items: { type: 'object', properties: { nr: { type: 'number' }, opis: { type: 'string' }, dowod: { type: 'string' } }, required: ['nr', 'opis'] } }, summary: { type: 'string' } }, required: ['status', 'zarzuty', 'summary'] }
const OP_SCHEMA = { type: 'object', properties: { status: { type: 'string' }, sha: { type: 'string' }, summary: { type: 'string' } }, required: ['status', 'summary'] }
const FC_SCHEMA = { type: 'object', properties: { status: { type: 'string' }, integration_sha: { type: 'string' }, report_sha: { type: 'string' }, summary: { type: 'string' }, blockers: { type: 'array', items: { type: 'string' } } }, required: ['status', 'summary'] }

let op = null, cand = CAND
if (MODE === 'full' || MODE === 'op+eval') {
  phase('Operator')
  op = await agent(prompt('Operator', `Wykonaj zadanie z DODATKU w izolowanym worktree, startując od kandydata ${CAND} (git checkout --detach ${CAND}). Runda ${args.round || 1}/${(args.round || 1) > 5 ? 10 : 5}. Raport: ${D}/10-operator-claude.md. Zwróć w polu sha SHA commita z kodem/raportem (czubek Twojej pracy).`), { label: `${TAG} Operator · ${sh(OPM)}`, phase: 'Operator', model: OPM, schema: OP_SCHEMA, ...wt })
  if (op && op.sha) cand = op.sha
}
let ev = null, ob = null
if (MODE === 'full' || MODE === 'op+eval' || MODE === 'eval') {
  phase('Evaluator')
  ev = await agent(prompt('Evaluator', `Niezależnie oceń kandydata ${cand} (git checkout --detach ${cand} w swoim worktree; baza ${CAND}). Odtwórz SAM wszystkie bramki z dispatchu (tsc, 5 bramek referencyjnych, testy tematu) i własną mutację dla testów dowodowych; sprawdź allowlistę (git diff --name-only ${CAND}..${cand}), brak osłabionych testów, brak zmian logiki gry poza zakresem. Wypisz KAŻDE niespełnienie jako osobny PONUMEROWANY zarzut (numer, miejsce, dowód); lista może być pusta po realnym sprawdzeniu. Nie wydajesz werdyktu końcowego. Raport: ${D}/20-evaluator-claude.md (zacommituj; podaj report_sha). Zwróć status (PASS | PASS-WITH-NOTES | FAIL), report_sha, zarzuty[], summary.`), { label: `${TAG} Evaluator · Sonnet`, phase: 'Evaluator', model: S, schema: EV_SCHEMA, ...wt })
}
if (ev && ev.zarzuty && ev.zarzuty.length) {
  phase('Obrona')
  ob = await agent(prompt('Operator (obrona)', `Jesteś Operatorem w fazie obrony. Kandydat: ${cand}; raport Evaluatora (commit ${ev.report_sha || '?'}) i zarzuty: ${JSON.stringify(ev.zarzuty)}. Zacznij od git checkout --detach ${cand}. Odpowiedz na KAŻDY zarzut: PRZYJMUJĘ (popraw w tej samej rundzie) albo ODRZUCAM z DOWODEM (cytat/wynik testu); brak dowodu = PRZYJMUJĘ. Wprowadź poprawki, zacommituj konkretne ścieżki (git add <ścieżki>, nigdy -A), raport ${D}/30-obrona-claude.md. Zwróć w polu sha czubek swojej pracy.`), { label: `${TAG} Obrona · ${sh(OBM)}`, phase: 'Obrona', model: OBM, schema: OP_SCHEMA, ...wt })
  if (ob && ob.sha) cand = ob.sha
}
phase('FinalControl')
const fc = await agent(prompt('Final Control', `Niezależny końcowy werdykt dla kandydata ${cand} (baza ${CAND}); sprawdź git merge-base --is-ancestor ${CAND} ${cand}, git diff --stat, allowlistę, uruchom własne bramki (tsc, 5 bramek referencyjnych, testy tematu). Zarzuty Evaluatora i odpowiedzi obrony oceniasz BEZ etykiet ról: ${JSON.stringify((ev && ev.zarzuty) || [])} | obrona: ${ob ? ob.summary : 'brak'}. Zarzut = NAPRAW (FAIL) albo ODDAL (uwaga). Werdykt: PASS | PASS-WITH-NOTES | FAIL | BLOCK. Raport ${D}/50-final-control-claude.md (zacommituj tylko ten plik; podaj report_sha). Zwróć status, integration_sha (= ${cand}), report_sha, summary, blockers[].`), { label: `${TAG} FinalControl · Sonnet`, phase: 'FinalControl', model: S, schema: FC_SCHEMA, ...wt })
return { id: ID, mode: MODE, op, ev, ob, fc }
