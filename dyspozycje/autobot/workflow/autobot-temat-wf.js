export const meta = {
  name: 'autobot-temat',
  description: 'AutoBot: Operator → Evaluator → (Obrona) → Final Control dla jednego ID (max 10 rund)',
  whenToUse: 'Pętla AutoBot dla tematu z zapisanym dispatchem. Argumenty, przykłady i wznawianie: dyspozycje/autobot/workflow/README.md',
  phases: [
    { title: 'Operator/Obrona', detail: 'model i effort z args (domyślnie z workKind)' },
    { title: 'Evaluator', detail: 'model i effort z args (domyślnie jak Operator)' },
    { title: 'Final Control', detail: 'model i effort z args (domyślnie jak Operator)' },
  ],
}

// Stałe procesu (R-PROC-AUTOBOT §3c, §12). Ścieżki, identyfikatory sesji i piny nie są w tym
// pliku: wszystko przychodzi z args (opis i przykłady: README.md obok tego pliku).
const MAX_ROUNDS = 10
const STARTS = ['operator', 'evaluator', 'obrona', 'final-control']
const KIND_DEFAULTS = {
  '3d': { model: 'opus', effort: 'low' },
  'nie-3d': { model: 'haiku', effort: 'high' },
}
const REQUIRED = ['id', 'dispatchRef', 'repo', 'worktree', 'branch', 'runDir', 'scratchDir', 'workKind']

function parseArgs(raw) {
  let v = raw
  if (typeof v === 'string') {
    try {
      v = JSON.parse(v)
    } catch (e) {
      throw new Error(`AutoBot: args jest napisem, ale nie jest poprawnym JSON (${e.message})`)
    }
  }
  if (v === null || typeof v !== 'object' || Array.isArray(v)) {
    throw new Error('AutoBot: args musi być obiektem albo napisem JSON z obiektem')
  }
  return v
}

const A = parseArgs(args)
const has = (k) => typeof A[k] === 'string' && A[k].trim() !== ''
const missing = REQUIRED.filter((k) => !has(k))
if (missing.length) throw new Error(`AutoBot: brak wymaganych argumentów: ${missing.join(', ')}`)
// Object.hasOwn, nie KIND_DEFAULTS[A.workKind]: klucze z łańcucha prototypu („constructor”, „toString”,
// „__proto__”) są truthy i przeszłyby walidację, a model i effort zostałyby undefined (R2-K2, K4).
if (!Object.hasOwn(KIND_DEFAULTS, A.workKind)) throw new Error(`AutoBot: workKind musi być "3d" albo "nie-3d", jest: ${A.workKind}`)
const START = A.start === undefined ? 'operator' : A.start
if (!STARTS.includes(START)) throw new Error(`AutoBot: start musi być jednym z: ${STARTS.join(', ')}; jest: ${START}`)
const RAW_ROUND = A.startRound === undefined ? 1 : A.startRound
const START_ROUND = typeof RAW_ROUND === 'number' || (typeof RAW_ROUND === 'string' && /^\s*\d+\s*$/.test(RAW_ROUND))
  ? Number(RAW_ROUND) : NaN
if (!Number.isInteger(START_ROUND) || START_ROUND < 1 || START_ROUND > MAX_ROUNDS) {
  throw new Error(`AutoBot: startRound musi być liczbą całkowitą 1-${MAX_ROUNDS} (numer pierwszej rundy tego przebiegu); jest: ${A.startRound}`)
}
if (START === 'evaluator' && !has('opCommit')) throw new Error('AutoBot: start=evaluator wymaga argumentu opCommit (SHA oceniany przez Evaluatora)')
if (START === 'obrona' && !has('defenseBrief')) throw new Error('AutoBot: start=obrona wymaga argumentu defenseBrief (ustalenia do obrony)')
if (START === 'final-control' && !has('opCommit')) throw new Error('AutoBot: start=final-control wymaga argumentu opCommit (SHA, którego stan ocenia Final Control)')

const KIND = KIND_DEFAULTS[A.workKind]
const OP_MODEL = has('opModel') ? A.opModel : KIND.model
const EV_MODEL = has('evalModel') ? A.evalModel : OP_MODEL
const EFFORT = has('effort') ? A.effort : KIND.effort
// Eskalacja (właściciel 2026-12-30): po 5 nieudanych rundach na Haiku rundy 6-10 robi Sonnet medium.
const tier = (model, round) => round >= 6 && model === 'haiku' ? { model: 'sonnet', effort: 'medium' } : { model, effort: EFFORT }
const ID = A.id
const SHORT = ID.slice(-24)
const RUN = A.runDir
// Wytwór do oceny przez Final Control (K2): ścieżka albo lista ścieżek względem worktree. FC dostaje je bez roli i autora.
const ART_RAW = A.artifactPath
const ARTIFACTS = ART_RAW === undefined ? [] : (typeof ART_RAW === 'string' ? [ART_RAW] : ART_RAW)
if (ART_RAW !== undefined && (!Array.isArray(ARTIFACTS) || !ARTIFACTS.length || ARTIFACTS.some((p) => typeof p !== 'string' || !p.trim() || p.startsWith('/') || p.split('/').includes('..')))) {
  throw new Error('AutoBot: artifactPath musi być ścieżką względną (napis) albo niepustą listą takich ścieżek; bez ścieżek bezwzględnych i bez „..”')
}
const warn = (m) => { if (typeof console !== 'undefined' && typeof console.warn === 'function') console.warn(m) }
for (const p of ARTIFACTS) {
  if (/operator|evaluator|obron|final-control/i.test(p)) warn(`AutoBot: nazwa wytworu „${p}” zawiera nazwę roli; zalecana neutralna nazwa (np. RAPORT.md), bo FC nie powinien wiedzieć, kto go przygotował (§3c pkt 3)`)
}
const TRAILERS = [
  has('coAuthoredBy') ? `Co-Authored-By: ${A.coAuthoredBy}` : null,
  has('claudeSession') ? `Claude-Session: ${A.claudeSession}` : null,
].filter(Boolean)
const TRAILER_TEXT = TRAILERS.length
  ? `Na końcu wiadomości, dosłownie, w tej kolejności, każda w osobnym wierszu, bez znaków cytowania:\n${TRAILERS.join('\n')}`
  : 'Bez trailerów (brak wartości w args).'
const NATIVE = A.allowNative
  ? 'WYJĄTEK (zgoda właściciela, args.allowNative): wolno wykonać DOKŁADNIE JEDNO natywne uruchomienie aplikacji Tauri pod Xvfb wg dispatchu; poza tym nie uruchamiasz natywnej aplikacji.'
  : 'NIE uruchamiasz natywnej aplikacji Tauri.'
const NODE_MODULES = has('nodeModulesSrc')
  ? `node_modules frontendu: symlink do ${A.nodeModulesSrc}.`
  : 'node_modules frontendu: w razie potrzeby npm ci w src-tauri/frontend-v2 własnego worktree.'
const WEB = has('webPin') ? ` Pin web (źródło prawdy): ${A.webPin}; web tylko przez git show.` : ''
const FETCH = has('fetchBranch') ? `najpierw zrób \`git fetch origin ${A.fetchBranch}\`, potem ` : ''

const CTX = (withReports) => `Projekt Civ „The Game”, port Web→Rust/Tauri. Odpowiadasz po polsku. Repo ${A.repo}. TEMAT: ${ID}. Dispatch (z dopiskami rund): ${FETCH}\`git show ${A.dispatchRef}\`.${WEB} Worktree robocze tematu: ${A.worktree} (gałąź lokalna ${A.branch}). ${withReports ? `Raporty tematu: ${RUN}/*.md. ` : ''}NIE pushujesz, NIE mergujesz, NIE tworzysz PR, NIE zmieniasz gra/ (web tylko przez git show). ${NATIVE} ${NODE_MODULES} Cargo: CARGO_TARGET_DIR=${A.worktree}/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0; usuń go po każdej bramce (dysk wspólny, limit). Raport w kontrakcie: STATUS / DOMAIN / TEMAT / GOAL / ZMIANY/COMMIT / TESTY / BLOKADY / RUNDY / NASTĘPNY KROK / DEPLOY/PUSH: NIE WYKONANO.`
// Operator, Evaluator i Obrona widzą katalog raportów tematu; Final Control NIE (R2-1, §3c pkt 3).
const COMMON = CTX(true)
const COMMON_FC = CTX(false)
const COMMIT_RULE = `Commit w worktree tematu: \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`, wiadomość po polsku. ${TRAILER_TEXT}
\`git add\` konkretnych plików (zakaz git add -A). Nie usuwaj worktree tematu.`
const ARTIFACT = (path) => `Raport jest zamówionym artefaktem tego zadania: zapisz go narzędziem Write do ${path}. Pełną treść tego samego raportu zwróć też w polu report.`
// Pozycja zaczyna się od numeru („1. …” / „1) …”). Gdy lista ma numery, wiersz bez numeru jest
// kontynuacją poprzedniej pozycji; bez numerów kontynuacją jest wiersz wcięty. Bez żadnych numerów
// każdy niepusty wiersz to osobny zarzut. Dzięki temu ustalenie wielowierszowe nie rozpada się
// na kilka numerów, a numer odpowiedzi Obrony = numer zarzutu w prompcie FC (R2-4).
const ITEM_RE = /^\d+[.)]\s+/
const numbered = (txt) => {
  const lines = String(txt || '').split('\n')
    .map((s) => ({ text: s.trim(), indented: /^\s/.test(s) }))
    .filter((l) => l.text)
  const hasNumbers = lines.some((l) => ITEM_RE.test(l.text))
  const items = []
  for (const l of lines) {
    if (ITEM_RE.test(l.text)) items.push(l.text.replace(ITEM_RE, ''))
    else if (items.length && (hasNumbers || l.indented)) items[items.length - 1] += ` ${l.text}`
    else items.push(l.text)
  }
  return items.map((s, i) => `${i + 1}. ${s}`).join('\n')
}

const WORK = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['PASS', 'PASS-WITH-NOTES', 'FAIL', 'BLOCK', 'DECISION_REQUIRED'] },
    commit: { type: 'string', description: 'pełny SHA końcowego commita w worktree tematu' },
    reportPath: { type: 'string' },
    summary: { type: 'string', description: 'zwięzłe streszczenie po polsku: zmiany, testy przed/po, uwagi' },
    odpowiedzi: { type: 'string', description: 'tylko Obrona: odpowiedź na KAŻDY zarzut (numer, PRZYJMUJĘ / ODRZUCAM / DO DECYZJI CZŁOWIEKA, dowód); u Operatora pusty' },
    report: { type: 'string', description: 'pełna treść raportu (ta sama co w pliku reportPath)' },
  },
  required: ['status', 'commit', 'reportPath', 'summary', 'report'],
}
const VERDICT = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['PASS', 'PASS-WITH-NOTES', 'FAIL', 'BLOCK', 'DECISION_REQUIRED'] },
    reportPath: { type: 'string' },
    defenseNeeded: { type: 'boolean', description: 'true gdy są ustalenia, które Obrona powinna naprawić przed FC (także przy PASS-WITH-NOTES, jeśli to realna wada w zakresie tematu)' },
    findings: { type: 'string', description: 'konkretne ustalenia do naprawy (plik:linia, oczekiwana poprawka), każde jako pozycja numerowana 1., 2., …; wiersze kontynuacji bez numeru z wcięciem; albo pusty' },
    summary: { type: 'string' },
    report: { type: 'string', description: 'pełna treść raportu (ta sama co w pliku reportPath)' },
  },
  required: ['status', 'reportPath', 'defenseNeeded', 'findings', 'summary', 'report'],
}

const history = []
// K3: raporty z pełną treścią, ale ze złym albo pustym reportPath (plik nie zapisany). Pętla idzie dalej; wynik to widzi.
const missingReports = []
let commit = has('opCommit') ? A.opCommit : ''
let stage = START
let brief = START === 'obrona' ? A.defenseBrief : (START === 'operator' && has('operatorBrief') ? A.operatorBrief : '')
// start=final-control (K4): zarzuty i odpowiedzi z args, opcjonalne. Zarzuty bez odpowiedzi → FC dostaje regułę PRZYJMUJĘ.
if (START === 'final-control') brief = has('zarzuty') ? A.zarzuty : ''
const ODP_START = START !== 'final-control' ? null : (has('odpowiedzi') ? A.odpowiedzi : (brief ? '' : null))
const finish = (result, extra = {}) => ({ id: ID, result, commit, history, missingReports, ...extra })
// Brak treści raportu roli (R3-2): puste pole report. Etap nie jest zaliczony, pętla się przerywa i wynik to
// REPORT-MISSING z rolą i rundą w polu error. Treść z pola report zostaje w history. Inny albo pusty reportPath
// przy pełnej treści nie przerywa pętli (K3, missingReports).
class ReportStop extends Error {
  constructor(detail) {
    super(detail)
    this.name = 'ReportStop'
  }
}
const checkReport = (role, round, res, path) => {
  const got = String(res.reportPath || '').trim()
  const body = String(res.report || '').trim()
  // Pusta treść zatrzymuje pętlę (REPORT-MISSING). Pełna treść przy innym albo pustym reportPath (K3) nie zatrzymuje:
  // wpis w missingReports z rolą, rundą, zleconą i zgłoszoną ścieżką. Skrypt nie widzi dysku, więc to zgłoszenie agenta.
  if (!body) throw new ReportStop(`REPORT-MISSING: rola ${role}, runda ${round}; oczekiwany raport ${path}; zgłoszony reportPath: ${got || 'brak'}; pole report: puste`)
  if (got !== path) {
    const wpis = { rola: role, runda: round, zlecona: path, zgloszona: got || 'brak' }
    missingReports.push(wpis)
    warn(`AutoBot: brak raportu w pliku — rola ${role}, runda ${round}; zlecona ${path}; zgłoszona ${wpis.zgloszona}; treść w history`)
  }
}
// Numer pliku wynika z numeru RUNDY (bezwzględnego), nie z liczby wpisów w tym przebiegu:
// 10-13 dla rundy 1, 14-17 dla rundy 2 itd. Wznowienie z startRound nie nadpisuje raportów poprzednich rund (R2-3).
const STEP_NO = { operator: 0, evaluator: 1, obrona: 2, 'final-control': 3 }
const reportFile = (kind, round) => `${RUN}/${String(10 + (round - 1) * 4 + STEP_NO[kind]).padStart(2, '0')}-${kind}-r${round}.md`

async function runWork(kind, round, task, baseCommit) {
  const isOp = kind === 'operator'
  const role = isOp ? 'OPERATOREM' : 'OBRONĄ (poprawiasz kod Operatora według ustaleń; ten sam model co Operator)'
  const path = reportFile(kind, round)
  let body
  if (!isOp) body = `Baza: commit ${baseCommit || '(ostatni w worktree)'}. Zarzuty Evaluatora do odpowiedzi i naprawy (ponumerowane; numer odpowiedzi = numer zarzutu):\n${numbered(task)}
Odpowiedz na KAŻDY zarzut osobno, w polu odpowiedzi, każdą odpowiedź w nowym wierszu, zaczynając od numeru zarzutu:
- „N. PRZYJMUJĘ — …” gdy zarzut trafny; naprawiasz go w tej rundzie i podajesz dowód poprawki (plik:linia, cytat, wynik bramki/testu);
- „N. ODRZUCAM — …” gdy zarzut nietrafny; dowód z wytworu: cytat, numer linii, fragment pliku albo wynik bramki/testu;
- „N. DO DECYZJI CZŁOWIEKA — …” gdy zarzut zależy wyłącznie od intencji, której wytwór sam nie rozstrzyga; wskaż to wprost.
Odpowiedź bez dowodu jest nieważna. Brak odpowiedzi na zarzut liczy się jak PRZYJMUJĘ.`
  else if (task) body = `Ustalenia Final Control z poprzedniej rundy do naprawy (ponumerowane):\n${numbered(task)}\nWykonaj poprawkę; dispatch nadal obowiązuje.`
  else body = 'Wykonaj dispatch w całości: pomiar PRZED, zmiany, pomiar PO.'
  const w = await agent(`Jesteś ${role} AutoBot. ${COMMON}
Runda ${round}/${MAX_ROUNDS}. ${body}
${COMMIT_RULE}
${ARTIFACT(path)}`, { label: `${kind} r${round}`, phase: 'Operator/Obrona', ...tier(OP_MODEL, round), schema: WORK })
  if (w) {
    history.push({ stage: kind, round, ...w })
    checkReport(kind, round, w, path)
  }
  return w
}

async function runEvaluator(round, evalCommit) {
  const path = reportFile('evaluator', round)
  const wt = `${A.scratchDir}/eval-${SHORT}-r${round}`
  const ev = await agent(`Jesteś EVALUATOREM AutoBot. ${COMMON}
Runda ${round}/${MAX_ROUNDS}. Oceniany commit: ${evalCommit} (gałąź ${A.branch}). Nie poprawiasz kodu i nie commitujesz. Sprawdzaj sceptycznie i samodzielnie: zakres diffu względem bazy z dispatchu = allowlista (przeczytaj cały diff), każde kryterium końca z dispatchu i dopisków zmierz sam we WŁASNYM świeżym worktree (\`git worktree add --detach ${wt} ${evalCommit}\`, usuń go na końcu), porównaj z raportami. Wada w zakresie tematu → defenseNeeded=true; każde ustalenie jako pozycja numerowana 1., 2., … w polu findings (plik:linia, oczekiwana poprawka).
${ARTIFACT(path)}`, { label: `evaluator r${round}`, phase: 'Evaluator', ...tier(EV_MODEL, round), schema: VERDICT })
  if (ev) {
    history.push({ stage: 'evaluator', round, ...ev })
    checkReport('evaluator', round, ev, path)
  }
  return ev
}

async function runFinalControl(round, fcCommit, zarzuty, odpowiedzi) {
  const path = reportFile('final-control', round)
  const wt = `${A.scratchDir}/fc-${SHORT}-r${round}`
  // K2: wytwór do oceny bez roli i autora; ścieżki względem świeżego worktree FC (w nim je czytasz).
  const art = ARTIFACTS.length
    ? `\nWytwór do oceny (ścieżki względem świeżego worktree FC, przeczytaj je tam): ${ARTIFACTS.join(', ')}. Oceń go razem z zarzutami i odpowiedziami.`
    : ''
  const fc = await agent(`Jesteś FINAL CONTROL AutoBot. ${COMMON_FC}
Runda ${round}/${MAX_ROUNDS}. Stan końcowy: ${fcCommit} (gałąź ${A.branch}). Nie poprawiasz kodu i nie commitujesz.
Zarzuty do rozstrzygnięcia (ponumerowane, bez wskazania autora):
${zarzuty ? numbered(zarzuty) : 'brak'}
Odpowiedzi na zarzuty (numer odpowiedzi = numer zarzutu; bez wskazania autora; zarzut bez odpowiedzi liczy się jak PRZYJMUJĘ, §3c pkt 2):
${odpowiedzi === null ? 'brak (nie była potrzebna)' : (odpowiedzi.trim() || 'brak odpowiedzi na zarzuty (każdy zarzut liczy się jak PRZYJMUJĘ)')}
Oceniasz wyłącznie zarzuty, odpowiedzi, stan repo i wytwór, jeśli podany; katalogu raportów nie czytasz.${art} Zweryfikuj samodzielnie, punkt po punkcie, tezy z zarzutów i odpowiedzi na faktycznym stanie (świeży worktree \`git worktree add --detach ${wt} ${fcCommit}\`, usuń na końcu): merge-base z bazą, zakres = allowlista.
Kryteria końca (K1): weź z dispatchu podanego wyżej i z wszystkich dopisków rund KAŻDE kryterium końca i zmierz je ponownie na stanie ${fcCommit}. W raporcie podaj tabelę: kryterium | pomiar (polecenie i wynik) | wynik (spełnione / niespełnione). Kryterium, którego nie da się zmierzyć, wymień osobno z powodem. PASS bez takiej tabeli jest zakazany.
W raporcie orzeknij per zarzut numerem: NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA. Werdykt PASS / PASS-WITH-NOTES / FAIL. PASS: defenseNeeded=false, bez ustaleń do naprawy. PASS-WITH-NOTES: defenseNeeded=false, gdy uwagi nie wymagają poprawki przed integracją; defenseNeeded=true i findings (co naprawić), gdy wada wymaga kolejnej rundy. FAIL tylko przy realnej wadzie lub fałszywej tezie: defenseNeeded=true i findings opisuje, co naprawić.
${ARTIFACT(path)}`, { label: `FC r${round}`, phase: 'Final Control', ...tier(EV_MODEL, round), schema: VERDICT })
  if (fc) {
    history.push({ stage: 'final-control', round, ...fc })
    checkReport('final-control', round, fc, path)
  }
  return fc
}

try {
  for (let round = START_ROUND; round <= MAX_ROUNDS; round++) {
    let zarzuty = ''
    let odpowiedzi = null

    if (stage === 'final-control') {
      // Wznowienie od Final Control na istniejącym commicie (K4): bez Operatora, Evaluatora i Obrony.
      zarzuty = brief
      odpowiedzi = ODP_START
    } else if (stage === 'obrona') {
      // Wznowienie od Obrony na podanych ustaleniach: Obrona, potem FC w tej rundzie.
      const w = await runWork('obrona', round, brief, commit)
      if (!w) return finish('AGENT_NULL')
      commit = w.commit
      if (w.status === 'DECISION_REQUIRED' || w.status === 'BLOCK') return finish(w.status)
      zarzuty = brief
      odpowiedzi = w.odpowiedzi || ''
    } else {
      if (stage === 'operator') {
        const w = await runWork('operator', round, brief, commit)
        if (!w) return finish('AGENT_NULL')
        commit = w.commit
        if (w.status === 'DECISION_REQUIRED' || w.status === 'BLOCK') return finish(w.status)
      }
      const ev = await runEvaluator(round, commit)
      if (!ev) return finish('AGENT_NULL')
      if (ev.status === 'DECISION_REQUIRED' || ev.status === 'BLOCK') return finish(ev.status)
      const fnd = String(ev.findings || '').trim()
      // FAIL albo defenseNeeded bez konkretnych ustaleń: nie ma czego bronić ani naprawiać → BLOCK.
      if ((ev.status === 'FAIL' || ev.defenseNeeded) && !fnd) return finish('BLOCK')
      zarzuty = fnd
      if (fnd) {
        // Niepusta lista ustaleń Evaluatora → Obrona w tej samej rundzie (§3c pkt 1), potem FC bez dodatkowej rundy.
        const w = await runWork('obrona', round, fnd, commit)
        if (!w) return finish('AGENT_NULL')
        commit = w.commit
        if (w.status === 'DECISION_REQUIRED' || w.status === 'BLOCK') return finish(w.status)
        odpowiedzi = w.odpowiedzi || ''
      }
    }

    const fc = await runFinalControl(round, commit, zarzuty, odpowiedzi)
    if (!fc) return finish('AGENT_NULL')
    if (fc.status === 'DECISION_REQUIRED' || fc.status === 'BLOCK') return finish(fc.status)
    // READY tylko przy PASS albo PASS-WITH-NOTES z defenseNeeded=false (R3-1, §3b).
    if (fc.status === 'PASS' || fc.status === 'PASS-WITH-NOTES') {
      if (!fc.defenseNeeded) return finish('READY_FOR_INTEGRATION')
      // PASS z defenseNeeded=true to werdykt sprzeczny (nie ma ani integracji, ani poprawki) → BLOCK.
      if (fc.status === 'PASS') return finish('BLOCK')
    }
    // FAIL albo PASS-WITH-NOTES z defenseNeeded=true bez konkretnych ustaleń: nie ma co poprawić → BLOCK,
    // nie „wykonaj dispatch w całości” (R2-2, R3-1).
    if (!String(fc.findings || '').trim()) return finish('BLOCK')
    // FAIL albo PASS-WITH-NOTES z defenseNeeded=true: następna runda zaczyna się od poprawki Operatora
    // (ustalenia FC w prompcie, §3, §16b), potem Evaluator; ta sama procedura co przy FAIL.
    stage = 'operator'
    brief = fc.findings
  }
  return finish('LIMIT-10-EXCEEDED')
} catch (e) {
  if (e instanceof ReportStop) return finish('REPORT-MISSING', { error: e.message })
  throw e
}
