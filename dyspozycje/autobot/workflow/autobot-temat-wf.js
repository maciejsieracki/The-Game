export const meta = {
  name: 'autobot-temat',
  description: 'AutoBot: Operator → Evaluator → (Obrona) → Final Control dla jednego ID (max 5 rund)',
  whenToUse: 'Pętla AutoBot dla tematu z zapisanym dispatchem. Argumenty, przykłady i wznawianie: dyspozycje/autobot/workflow/README.md',
  phases: [
    { title: 'Operator/Obrona', detail: 'model i effort z args (domyślnie z workKind)' },
    { title: 'Evaluator', detail: 'model i effort z args (domyślnie jak Operator)' },
    { title: 'Final Control', detail: 'model i effort z args (domyślnie jak Operator)' },
  ],
}

// Stałe procesu (R-PROC-AUTOBOT §3c, §12). Ścieżki, identyfikatory sesji i piny nie są w tym
// pliku: wszystko przychodzi z args (opis i przykłady: README.md obok tego pliku).
const MAX_ROUNDS = 5
const STARTS = ['operator', 'evaluator', 'obrona']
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
if (!KIND_DEFAULTS[A.workKind]) throw new Error(`AutoBot: workKind musi być "3d" albo "nie-3d", jest: ${A.workKind}`)
const START = A.start === undefined ? 'operator' : A.start
if (!STARTS.includes(START)) throw new Error(`AutoBot: start musi być jednym z: ${STARTS.join(', ')}; jest: ${START}`)
if (START === 'evaluator' && !has('opCommit')) throw new Error('AutoBot: start=evaluator wymaga argumentu opCommit (SHA oceniany przez Evaluatora)')
if (START === 'obrona' && !has('defenseBrief')) throw new Error('AutoBot: start=obrona wymaga argumentu defenseBrief (ustalenia do obrony)')

const KIND = KIND_DEFAULTS[A.workKind]
const OP_MODEL = has('opModel') ? A.opModel : KIND.model
const EV_MODEL = has('evalModel') ? A.evalModel : OP_MODEL
const EFFORT = has('effort') ? A.effort : KIND.effort
const ID = A.id
const SHORT = ID.slice(-24)
const RUN = A.runDir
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

const COMMON = `Projekt Civ „The Game”, port Web→Rust/Tauri. Odpowiadasz po polsku. Repo ${A.repo}. TEMAT: ${ID}. Dispatch (z dopiskami rund): ${FETCH}\`git show ${A.dispatchRef}\`.${WEB} Worktree robocze tematu: ${A.worktree} (gałąź lokalna ${A.branch}). Raporty tematu: ${RUN}/*.md. NIE pushujesz, NIE mergujesz, NIE tworzysz PR, NIE zmieniasz gra/ (web tylko przez git show). ${NATIVE} ${NODE_MODULES} Cargo: CARGO_TARGET_DIR=${A.worktree}/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0; usuń go po każdej bramce (dysk wspólny, limit). Raport w kontrakcie: STATUS / DOMAIN / TEMAT / GOAL / ZMIANY/COMMIT / TESTY / BLOKADY / RUNDY / NASTĘPNY KROK / DEPLOY/PUSH: NIE WYKONANO.`
const COMMIT_RULE = `Commit w worktree tematu: \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`, wiadomość po polsku. ${TRAILER_TEXT}
\`git add\` konkretnych plików (zakaz git add -A). Nie usuwaj worktree tematu.`
const ARTIFACT = (path) => `Raport jest zamówionym artefaktem tego zadania: zapisz go narzędziem Write do ${path}. Pełną treść tego samego raportu zwróć też w polu report.`
const numbered = (txt) => String(txt || '')
  .split('\n')
  .map((s) => s.trim().replace(/^\d+[.)]\s*/, ''))
  .filter(Boolean)
  .map((s, i) => `${i + 1}. ${s}`)
  .join('\n')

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
    findings: { type: 'string', description: 'konkretne ustalenia do naprawy (plik:linia, oczekiwana poprawka) albo pusty' },
    summary: { type: 'string' },
    report: { type: 'string', description: 'pełna treść raportu (ta sama co w pliku reportPath)' },
  },
  required: ['status', 'reportPath', 'defenseNeeded', 'findings', 'summary', 'report'],
}

const history = []
let commit = has('opCommit') ? A.opCommit : ''
let stage = START
let brief = START === 'obrona' ? A.defenseBrief : ''
const finish = (result) => ({ id: ID, result, commit, history })
const seqNo = () => String(history.length + 10).padStart(2, '0')

async function runWork(kind, round, task, baseCommit) {
  const isOp = kind === 'operator'
  const role = isOp ? 'OPERATOREM' : 'OBRONĄ (poprawiasz kod Operatora według ustaleń; ten sam model co Operator)'
  const n = seqNo()
  const path = `${RUN}/${n}-${kind}-r${round}.md`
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
${ARTIFACT(path)}`, { label: `${kind} r${round}`, phase: 'Operator/Obrona', model: OP_MODEL, effort: EFFORT, schema: WORK })
  if (w) history.push({ stage: kind, round, ...w })
  return w
}

async function runEvaluator(round, evalCommit) {
  const n = seqNo()
  const path = `${RUN}/${n}-evaluator-r${round}.md`
  const wt = `${A.scratchDir}/eval-${SHORT}-r${round}`
  const ev = await agent(`Jesteś EVALUATOREM AutoBot. ${COMMON}
Runda ${round}/${MAX_ROUNDS}. Oceniany commit: ${evalCommit} (gałąź ${A.branch}). Nie poprawiasz kodu i nie commitujesz. Sprawdzaj sceptycznie i samodzielnie: zakres diffu względem bazy z dispatchu = allowlista (przeczytaj cały diff), każde kryterium końca z dispatchu i dopisków zmierz sam we WŁASNYM świeżym worktree (\`git worktree add --detach ${wt} ${evalCommit}\`, usuń go na końcu), porównaj z raportami. Wada w zakresie tematu → defenseNeeded=true; każde ustalenie w osobnej linii pola findings (plik:linia, oczekiwana poprawka).
${ARTIFACT(path)}`, { label: `evaluator r${round}`, phase: 'Evaluator', model: EV_MODEL, effort: EFFORT, schema: VERDICT })
  if (ev) history.push({ stage: 'evaluator', round, ...ev })
  return ev
}

async function runFinalControl(round, fcCommit, zarzuty, odpowiedzi) {
  const n = seqNo()
  const path = `${RUN}/${n}-final-control-r${round}.md`
  const wt = `${A.scratchDir}/fc-${SHORT}-r${round}`
  const fc = await agent(`Jesteś FINAL CONTROL AutoBot. ${COMMON}
Runda ${round}/${MAX_ROUNDS}. Stan końcowy: ${fcCommit} (gałąź ${A.branch}). Nie poprawiasz kodu i nie commitujesz.
Zarzuty do rozstrzygnięcia (ponumerowane, bez wskazania autora):
${zarzuty ? numbered(zarzuty) : 'brak'}
Odpowiedzi na zarzuty (numer odpowiedzi = numer zarzutu; bez wskazania autora; zarzut bez odpowiedzi liczy się jak PRZYJMUJĘ, §3c pkt 2):
${odpowiedzi === null ? 'brak (obrona nie była potrzebna)' : (odpowiedzi.trim() || 'brak odpowiedzi na zarzuty (każdy zarzut liczy się jak PRZYJMUJĘ)')}
Zweryfikuj samodzielnie, punkt po punkcie, tezy z zarzutów i odpowiedzi oraz tezy raportów na faktycznym stanie (świeży worktree \`git worktree add --detach ${wt} ${fcCommit}\`, usuń na końcu): merge-base z bazą, zakres = allowlista, kluczowe kryteria końca zmierzone ponownie. W raporcie orzeknij per zarzut numerem: NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA. Werdykt PASS / PASS-WITH-NOTES / FAIL (FAIL tylko przy realnej wadzie lub fałszywej tezie; wtedy defenseNeeded=true i findings opisuje, co naprawić).
${ARTIFACT(path)}`, { label: `FC r${round}`, phase: 'Final Control', model: EV_MODEL, effort: EFFORT, schema: VERDICT })
  if (fc) history.push({ stage: 'final-control', round, ...fc })
  return fc
}

for (let round = 1; round <= MAX_ROUNDS; round++) {
  let zarzuty = ''
  let odpowiedzi = null

  if (stage === 'obrona') {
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
  if (fc.status === 'PASS' || fc.status === 'PASS-WITH-NOTES') return finish('READY_FOR_INTEGRATION')
  if (fc.status === 'DECISION_REQUIRED' || fc.status === 'BLOCK') return finish(fc.status)
  // FAIL Final Control: następna runda zaczyna się od poprawki Operatora (§3, §16b), potem Evaluator.
  stage = 'operator'
  brief = fc.findings
}
return finish('LIMIT-5-EXCEEDED')
