export const meta = {
  name: 'autobot-temat',
  description: 'AutoBot: Operator/Obrona → Evaluator → (Obrona…) → Final Control dla jednego ID (max 5 rund)',
  whenToUse: 'Pętla AutoBot dla tematu z zapisanym dispatchem; args: id, dispatchRef, worktree, branch, opModel, start (operator|obrona|evaluator), runDir, defenseBrief',
  phases: [
    { title: 'Operator/Obrona', detail: 'model = opModel (sonnet/opus)' },
    { title: 'Evaluator', detail: 'sonnet' },
    { title: 'Final Control', detail: 'sonnet' },
  ],
}

const A = args || {}
const ID = A.id
const OP_MODEL = A.opModel || 'sonnet'
const EV_MODEL = A.evalModel || 'sonnet'
const EFFORT = A.effort || undefined
const RUN = A.runDir
const MAX = A.maxRounds || 5
const COMMON = `Projekt Civ „The Game”, port Web→Rust/Tauri. Odpowiadasz po polsku. Repo /home/user/The-Game. TEMAT: ${ID}. Dispatch (z dopiskami rund): \`git show ${A.dispatchRef}\` — najpierw zrób \`git fetch origin rust-port-wip/civ3-claude-20261220\`. Worktree robocze tematu: ${A.worktree} (gałąź lokalna ${A.branch}). Raporty poprzednich etapów: ${RUN}/*.md. NIE pushujesz, NIE mergujesz, NIE tworzysz PR, NIE zmieniasz gra/ (web tylko przez git show), ${A.allowNative ? "WYJĄTEK (zgoda właściciela ABC=A): wolno wykonać DOKŁADNIE JEDNO natywne uruchomienie aplikacji Tauri pod Xvfb wg dispatchu; poza tym nie uruchamiasz natywnej aplikacji." : "NIE uruchamiasz natywnej aplikacji Tauri."} node_modules frontendu: symlink do /tmp/claude-0/s/652261097068/civ3-wt/src-tauri/frontend-v2/node_modules. Cargo: CARGO_TARGET_DIR=<własny katalog: worktree tematu/.target> CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0; usuń go po każdej bramce (dysk wspólny, limit). Raport w kontrakcie: STATUS / DOMAIN / TEMAT / GOAL / ZMIANY/COMMIT / TESTY / BLOKADY / RUNDY / NASTĘPNY KROK / DEPLOY/PUSH: NIE WYKONANO.`
const COMMIT_RULE = `Commit w worktree tematu: \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`, wiadomość po polsku, ostatnia linia wyłącznie \`Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ\`, bez nazwy modelu; \`git add\` konkretnych plików (zakaz git add -A). Nie usuwaj worktree tematu.`

const WORK = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['PASS', 'PASS-WITH-NOTES', 'FAIL', 'BLOCK', 'DECISION_REQUIRED'] },
    commit: { type: 'string', description: 'pełny SHA końcowego commita w worktree tematu' },
    reportPath: { type: 'string' },
    summary: { type: 'string', description: 'zwięzłe streszczenie po polsku: zmiany, testy przed/po, uwagi' },
  },
  required: ['status', 'commit', 'reportPath', 'summary'],
}
const VERDICT = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['PASS', 'PASS-WITH-NOTES', 'FAIL', 'BLOCK', 'DECISION_REQUIRED'] },
    reportPath: { type: 'string' },
    defenseNeeded: { type: 'boolean', description: 'true gdy są ustalenia, które Obrona powinna naprawić przed FC (także przy PASS-WITH-NOTES, jeśli to realna wada w zakresie tematu)' },
    findings: { type: 'string', description: 'konkretne ustalenia do naprawy (plik:linia, oczekiwana poprawka) albo pusty' },
    summary: { type: 'string' },
  },
  required: ['status', 'reportPath', 'defenseNeeded', 'findings', 'summary'],
}

const history = []
let commit = A.opCommit || ''
let brief = A.defenseBrief || ''
let stage = A.start || 'operator'

for (let round = 1; round <= MAX; round++) {
  if (stage === 'operator' || stage === 'obrona') {
    const role = stage === 'operator' ? 'OPERATOREM' : 'OBRONĄ (poprawiasz kod Operatora według ustaleń; ten sam model co Operator)'
    const n = String(history.length + 10).padStart(2, '0')
    const w = await agent(`Jesteś ${role} AutoBot. ${COMMON}
Runda ${round}/${MAX}. ${stage === 'obrona' ? `Baza: commit ${commit || '(ostatni w worktree)'}. Ustalenia do naprawy:\n${brief}` : 'Wykonaj dispatch w całości: pomiar PRZED, zmiany, pomiar PO.'}
${COMMIT_RULE}
Raport zapisz do ${RUN}/${n}-${stage}-r${round}.md i zwróć strukturę.`, { label: `${stage} r${round}`, phase: 'Operator/Obrona', model: OP_MODEL, effort: EFFORT, schema: WORK })
    if (!w) return { id: ID, result: 'AGENT_NULL', history }
    history.push({ stage, round, ...w })
    commit = w.commit
    if (w.status === 'DECISION_REQUIRED' || w.status === 'BLOCK') return { id: ID, result: w.status, history }
  }
  const ne = String(history.length + 10).padStart(2, '0')
  const ev = await agent(`Jesteś EVALUATOREM AutoBot. ${COMMON}
Runda ${round}/${MAX}. Oceniany commit: ${commit} (gałąź ${A.branch}). Nie poprawiasz kodu i nie commitujesz. Sprawdzaj sceptycznie i samodzielnie: zakres diffu względem bazy z dispatchu = allowlista (przeczytaj cały diff), każde kryterium końca z dispatchu i dopisków zmierz sam we WŁASNYM świeżym worktree (\`git worktree add --detach /tmp/claude-0/s/652261097068/eval-${ID.slice(-24)}-r${round} ${commit}\`, usuń go na końcu), porównaj z raportami. Wada w zakresie tematu → defenseNeeded=true z konkretnymi ustaleniami. Raport do ${RUN}/${ne}-evaluator-r${round}.md.`, { label: `evaluator r${round}`, phase: 'Evaluator', model: EV_MODEL, effort: EFFORT, schema: VERDICT })
  if (!ev) return { id: ID, result: 'AGENT_NULL', history }
  history.push({ stage: 'evaluator', round, ...ev })
  if (ev.status === 'DECISION_REQUIRED' || ev.status === 'BLOCK') return { id: ID, result: ev.status, history }
  if (ev.status === 'FAIL' || ev.defenseNeeded) { stage = 'obrona'; brief = ev.findings; continue }

  const nf = String(history.length + 10).padStart(2, '0')
  const fc = await agent(`Jesteś FINAL CONTROL AutoBot. ${COMMON}
Runda ${round}/${MAX}. Stan końcowy: ${commit} (gałąź ${A.branch}). Nie poprawiasz kodu i nie commitujesz. Zweryfikuj samodzielnie, punkt po punkcie, tezy raportów Operatora/Obrony i Evaluatora na faktycznym stanie (świeży worktree \`git worktree add --detach /tmp/claude-0/s/652261097068/fc-${ID.slice(-24)}-r${round} ${commit}\`, usuń na końcu): merge-base z bazą, zakres = allowlista, kluczowe kryteria końca zmierzone ponownie. Werdykt PASS / PASS-WITH-NOTES / FAIL (FAIL tylko przy realnej wadzie lub fałszywej tezie raportu → defenseNeeded=true). Raport do ${RUN}/${nf}-final-control-r${round}.md.`, { label: `FC r${round}`, phase: 'Final Control', model: EV_MODEL, effort: EFFORT, schema: VERDICT })
  if (!fc) return { id: ID, result: 'AGENT_NULL', history }
  history.push({ stage: 'final-control', round, ...fc })
  if (fc.status === 'PASS' || fc.status === 'PASS-WITH-NOTES') return { id: ID, result: 'READY_FOR_INTEGRATION', commit, history }
  if (fc.status === 'DECISION_REQUIRED' || fc.status === 'BLOCK') return { id: ID, result: fc.status, history }
  stage = 'obrona'; brief = fc.findings
}
return { id: ID, result: 'LIMIT-5-EXCEEDED', commit, history }
