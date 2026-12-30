// Testy pętli AutoBot (node --test, bez zależności).
// Testy uruchamiają SAM plik skryptu autobot-temat-wf.js, nie jego kopię: plik jest wczytywany,
// `export const meta` zamieniane na `const meta`, a `args` i `agent` podawane jako parametry
// funkcji asynchronicznej, tak jak robi to harness Workflow. agent() jest atrapą sterowaną
// kolejkami odpowiedzi per rola. Ścieżkę skryptu można podmienić zmienną AUTOBOT_WF_SCRIPT
// (służy do mutacji: kopia pliku z celowym błędem musi czerwienić testy).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const SCRIPT = process.env.AUTOBOT_WF_SCRIPT || `${HERE}autobot-temat-wf.js`
const SRC = readFileSync(SCRIPT, 'utf8')
const readme = () => readFileSync(`${HERE}README.md`, 'utf8')
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

const BASE = {
  id: 'R-TEST-WF-20261223',
  dispatchRef: 'claude-wip/test:dyspozycje/autobot/runs/R-TEST-WF-20261223/00-dispatch.md',
  repo: '/srv/testrepo',
  worktree: '/srv/testrepo-wt',
  branch: 'claude-wip/test',
  runDir: '/srv/runs/R-TEST-WF-20261223',
  scratchDir: '/srv/scratch',
  workKind: 'nie-3d',
  fetchBranch: 'origin-branch/test',
  claudeSession: 'https://claude.ai/code/session_TESTONLY',
  coAuthoredBy: 'Claude Test 0.0 <noreply@example.com>',
}
const REQUIRED = ['id', 'dispatchRef', 'repo', 'worktree', 'branch', 'runDir', 'scratchDir', 'workKind']
const FORBIDDEN = ['652261097068', '/tmp/claude-0', '/home/user/The-Game', '07d2fbd72', 'session_01Eq7']

// reportPath nie jest ustawiany tutaj: atrapa agent() wpisuje ścieżkę zleconą w prompcie (R3-2),
// chyba że test podaje własną, błędną.
const work = (commit, summary = 'ok', odpowiedzi = '') => ({
  status: 'PASS',
  commit,
  summary,
  odpowiedzi,
  report: 'pełna treść raportu',
})
const verdict = (status, defenseNeeded = false, findings = '') => ({
  status,
  defenseNeeded,
  findings,
  summary: 'podsumowanie',
  report: 'pełna treść raportu',
})

function roleOf(prompt) {
  if (prompt.includes('Jesteś OPERATOREM')) return 'op'
  if (prompt.includes('Jesteś OBRONĄ')) return 'obrona'
  if (prompt.includes('Jesteś EVALUATOREM')) return 'ev'
  if (prompt.includes('Jesteś FINAL CONTROL')) return 'fc'
  return 'nieznana'
}

// plan: kolejki odpowiedzi per rola (op, obrona, ev, fc). Pozycja może być obiektem, funkcją
// (prompt => odpowiedź) albo null (agent zwraca null). Pusta kolejka = domyślna odpowiedź:
// op/obrona PASS z nowym commitem, ev/fc PASS bez ustaleń.
async function run(args, plan = {}, calls = []) {
  const body = SRC.replace(/^export const meta/m, 'const meta')
  const fn = new AsyncFunction('args', 'agent', body)
  const queues = Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, [...v]]))
  let shaN = 0
  const agent = async (prompt, opts) => {
    const role = roleOf(prompt)
    const round = Number((prompt.match(/Runda (\d+)\/\d+/) || [])[1])
    calls.push({ role, round, prompt, opts })
    // Zlecona ścieżka raportu z prompta (ARTIFACT): domyślnie agent zapisuje właśnie ją.
    const expected = (prompt.match(/zapisz go narzędziem Write do (\S+)\. /) || [])[1]
    const fill = (x) => (x && typeof x === 'object' ? { reportPath: expected, ...x } : x)
    const q = queues[role] || []
    if (q.length) {
      const item = q.shift()
      return fill(typeof item === 'function' ? item(prompt) : item)
    }
    if (role === 'op' || role === 'obrona') {
      shaN += 1
      return fill(work(`sha-${role}-${shaN}`))
    }
    if (role === 'ev' || role === 'fc') return fill(verdict('PASS'))
    throw new Error(`nieznana rola w prompcie: ${prompt.slice(0, 60)}`)
  }
  const result = await fn(args, agent)
  return { result, calls }
}

const seq = (calls) => calls.map((c) => `${c.role}${c.round}`)

test('K1: skrypt nie zawiera stałych ścieżek, identyfikatorów sesji ani pinu web', () => {
  for (const s of FORBIDDEN) assert.ok(!SRC.includes(s), `w skrypcie jest stała: ${s}`)
})

test('K2: brak wymaganego argumentu daje błąd z jego nazwą, bez wywołania agenta', async () => {
  for (const key of REQUIRED) {
    const a = { ...BASE }
    delete a[key]
    const calls = []
    await assert.rejects(run(a, {}, calls), (e) => e.message.includes(key), `brak ${key}`)
    assert.equal(calls.length, 0, `agent wywołany mimo braku ${key}`)
  }
})

test('K2: args jako napis JSON działa tak samo; zły JSON i brak args dają czytelny błąd', async () => {
  const { result: r1 } = await run(JSON.stringify(BASE))
  const { result: r2 } = await run(BASE)
  assert.deepEqual(r1, r2)
  assert.equal(r2.result, 'READY_FOR_INTEGRATION')
  const calls = []
  await assert.rejects(run('{nie json', {}, calls), (e) => /JSON/.test(e.message))
  await assert.rejects(run(undefined, {}, calls), (e) => /args/.test(e.message))
  assert.equal(calls.length, 0)
})

test('K2: nieznany workKind i start dają czytelny błąd', async () => {
  await assert.rejects(run({ ...BASE, workKind: 'x' }), (e) => /workKind/.test(e.message))
  await assert.rejects(run({ ...BASE, start: 'fc' }), (e) => /start/.test(e.message))
})

test('K2 (R2-K2 poprawka): workKind z łańcucha prototypu („constructor”, „toString”, „__proto__”) daje błąd z nazwą workKind, bez agenta', async () => {
  for (const bad of ['constructor', 'toString', '__proto__']) {
    const calls = []
    await assert.rejects(run({ ...BASE, workKind: bad }, {}, calls), (e) => /workKind/.test(e.message), `workKind=${bad}`)
    assert.equal(calls.length, 0, `agent wywołany mimo workKind=${bad}`)
  }
})

test('K3: trailery pochodzą z args; brak wartości = brak trailera, nigdy cudza wartość', async () => {
  const { calls } = await run(BASE)
  const op = calls.find((c) => c.role === 'op').prompt
  assert.ok(op.includes('Co-Authored-By: Claude Test 0.0 <noreply@example.com>'))
  assert.ok(op.includes('Claude-Session: https://claude.ai/code/session_TESTONLY'))
  // każdy trailer w osobnym wierszu, w tej kolejności, bez backticków i przecinków między nimi
  assert.ok(op.includes('Co-Authored-By: Claude Test 0.0 <noreply@example.com>\nClaude-Session: https://claude.ai/code/session_TESTONLY\n'), 'trailery w osobnych wierszach')
  assert.ok(!op.includes('`Co-Authored-By'), 'trailer w backtickach')
  assert.ok(!op.includes('<noreply@example.com>, Claude-Session'), 'trailery sklejone przecinkiem')
  const { calls: c2 } = await run({ ...BASE, claudeSession: undefined, coAuthoredBy: undefined })
  for (const c of c2) {
    assert.ok(!c.prompt.includes('Claude-Session'), `${c.role}: Claude-Session`)
    assert.ok(!c.prompt.includes('Co-Authored-By'), `${c.role}: Co-Authored-By`)
  }
})

test('K4: model i effort z workKind; nadpisania z args; ustawione w KAŻDYM wywołaniu agent()', async () => {
  const plan = { ev: [verdict('FAIL', true, 'Plik a:1 błąd')] }
  const { calls } = await run({ ...BASE, workKind: '3d' }, plan)
  assert.ok(calls.length >= 4)
  for (const c of calls) {
    assert.equal(typeof c.opts.model, 'string', `${c.role}: brak model`)
    assert.equal(typeof c.opts.effort, 'string', `${c.role}: brak effort`)
  }
  const by = (r) => calls.find((c) => c.role === r).opts
  assert.equal(by('op').model, 'opus')
  assert.equal(by('op').effort, 'low')
  assert.equal(by('ev').model, 'opus')
  assert.equal(by('obrona').model, 'opus')
  assert.equal(by('fc').model, 'opus')
  assert.ok(calls.every((c) => c.opts.effort === 'low'))

  const { calls: c2 } = await run(BASE, plan)
  assert.ok(c2.every((c) => c.opts.model === 'haiku' && c.opts.effort === 'high'), 'nie-3d: haiku/high')

  const { calls: c3 } = await run({ ...BASE, opModel: 'sonnet', evalModel: 'opus', effort: 'medium' }, plan)
  const by3 = (r) => c3.find((c) => c.role === r).opts
  assert.equal(by3('op').model, 'sonnet')
  assert.equal(by3('obrona').model, 'sonnet')
  assert.equal(by3('ev').model, 'opus')
  assert.equal(by3('fc').model, 'opus')
  assert.ok(c3.every((c) => c.opts.effort === 'medium'), 'nadpisanie effort z args')
})

test('K5: ścieżka PASS to op → ev → fc i READY_FOR_INTEGRATION', async () => {
  const { result, calls } = await run(BASE)
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1'])
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  assert.equal(result.commit, 'sha-op-1')
})

test('K5: ustalenia Evaluatora → Obrona → FC w tej samej rundzie, bez dodatkowej rundy', async () => {
  const odp = '1. PRZYJMUJĘ — naprawiono: a.rs:12 dodano test, wynik bramki 3 passed\n2. ODRZUCAM — b.rs:3 nazwa zgodna z §16a, dowód: linia 3 `zla_nazwa` w pliku'
  const plan = {
    ev: [verdict('FAIL', true, 'Plik a.rs:12 brak testu\nPlik b.rs:3 zła nazwa')],
    obrona: [work('sha-fix', 'streszczenie-zmian-nie-do-FC', odp)],
    fc: [verdict('PASS')],
  }
  const { result, calls } = await run(BASE, plan)
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'obrona1', 'fc1'])
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  assert.equal(result.commit, 'sha-fix')
  const fcPrompt = calls.find((c) => c.role === 'fc').prompt
  assert.ok(fcPrompt.includes('1. Plik a.rs:12 brak testu'), 'zarzut 1 ponumerowany')
  assert.ok(fcPrompt.includes('2. Plik b.rs:3 zła nazwa'), 'zarzut 2 ponumerowany')
  assert.ok(fcPrompt.includes(odp), 'FC dostaje odpowiedzi obrony per zarzut, bez zmian')
  assert.ok(!fcPrompt.includes('streszczenie-zmian-nie-do-FC'), 'FC nie dostaje summary zamiast odpowiedzi')
  assert.ok(!/(Evaluator|Operator|Obrona)\s*:/.test(fcPrompt), 'FC bez etykiet ról')
})

test('K5 (§3c pkt 1): PASS-WITH-NOTES z niepustą listą i defenseNeeded=false idzie przez Obronę', async () => {
  const plan = { ev: [verdict('PASS-WITH-NOTES', false, 'Plik c.rs:1 nit do poprawy')] }
  const { result, calls } = await run(BASE, plan)
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'obrona1', 'fc1'])
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
})

test('K5 (§3c pkt 1): pusta lista ustaleń przy PASS idzie wprost do FC, bez Obrony', async () => {
  const { calls } = await run(BASE, { ev: [verdict('PASS', false, '')] })
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1'])
})

test('K5: FAIL albo defenseNeeded bez ustaleń → BLOCK, bez Obrony i bez FC', async () => {
  for (const v of [verdict('FAIL', true, ''), verdict('FAIL', false, '   '), verdict('PASS', true, '')]) {
    const { result, calls } = await run(BASE, { ev: [v] })
    assert.equal(result.result, 'BLOCK')
    assert.deepEqual(seq(calls), ['op1', 'ev1'], 'pusta lista nie uruchamia Obrony')
  }
})

test('K5 (§3c pkt 2): prompt Obrony wymaga odpowiedzi per zarzut z dowodem i reguły brak odpowiedzi = PRZYJMUJĘ', async () => {
  const { calls } = await run(BASE, { ev: [verdict('FAIL', true, 'Plik a:1 błąd\nPlik b:2 błąd')] })
  const ob = calls.find((c) => c.role === 'obrona').prompt
  assert.ok(ob.includes('1. Plik a:1 błąd') && ob.includes('2. Plik b:2 błąd'), 'zarzuty ponumerowane w prompcie Obrony')
  assert.ok(ob.includes('PRZYJMUJĘ') && ob.includes('ODRZUCAM') && ob.includes('DO DECYZJI CZŁOWIEKA'), 'trzy formy odpowiedzi')
  assert.ok(ob.includes('dowód'), 'wymóg dowodu')
  assert.ok(ob.includes('Brak odpowiedzi na zarzut liczy się jak PRZYJMUJĘ'), 'reguła braku odpowiedzi')
  assert.ok(calls.find((c) => c.role === 'obrona').opts.schema.properties.odpowiedzi, 'WORK ma pole odpowiedzi')
})

test('K5 (§3c pkt 2): Obrona bez odpowiedzi → FC dostaje jawną regułę, nie streszczenie', async () => {
  const plan = {
    ev: [verdict('FAIL', true, 'Plik a:1 błąd')],
    obrona: [work('sha-fix', 'streszczenie-zmian-nie-do-FC', '')],
  }
  const { calls } = await run(BASE, plan)
  const fcPrompt = calls.find((c) => c.role === 'fc').prompt
  assert.ok(fcPrompt.includes('liczy się jak PRZYJMUJĘ'), 'FC wie, że brak odpowiedzi = PRZYJMUJĘ')
  assert.ok(!fcPrompt.includes('streszczenie-zmian-nie-do-FC'), 'bez summary')
})

test('K5: FC FAIL → runda 2 zaczyna od Operatora z ustaleniami FC, potem Evaluator', async () => {
  const plan = { fc: [verdict('FAIL', true, 'Brak testu regresji'), verdict('PASS')] }
  const { result, calls } = await run(BASE, plan)
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1', 'op2', 'ev2', 'fc2'])
  const op2 = calls.find((c) => c.role === 'op' && c.round === 2).prompt
  assert.ok(op2.includes('Brak testu regresji'), 'op r2 dostaje ustalenia FC')
  assert.ok(!calls.some((c) => c.role === 'obrona'), 'FAIL FC nie uruchamia Obrony w rundzie 2')
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
})

test('K5: limit 10 rund → LIMIT-10-EXCEEDED, bez jedenastej rundy', async () => {
  const plan = { fc: Array.from({ length: 10 }, () => verdict('FAIL', true, 'Wada')) }
  const { result, calls } = await run(BASE, plan)
  assert.equal(result.result, 'LIMIT-10-EXCEEDED')
  assert.equal(calls.filter((c) => c.role === 'fc').length, 10)
  assert.equal(calls.filter((c) => c.role === 'op').length, 10)
  assert.ok(!calls.some((c) => c.round === 11), 'jedenasta runda')
})

test('K5: start=evaluator pomija Operatora i wymaga opCommit', async () => {
  const { result, calls } = await run({ ...BASE, start: 'evaluator', opCommit: 'abc123' })
  assert.deepEqual(seq(calls), ['ev1', 'fc1'])
  assert.ok(calls[0].prompt.includes('abc123'))
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  const calls2 = []
  await assert.rejects(run({ ...BASE, start: 'evaluator' }, {}, calls2), (e) => /opCommit/.test(e.message))
  assert.equal(calls2.length, 0)
})

test('K5: start=obrona wykonuje Obronę na ustaleniach, potem FC; bez Operatora i Evaluatora', async () => {
  const { result, calls } = await run({ ...BASE, start: 'obrona', defenseBrief: 'Ustalenie X', opCommit: 'abc' })
  assert.deepEqual(seq(calls), ['obrona1', 'fc1'])
  assert.ok(calls[0].prompt.includes('Ustalenie X'))
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  const calls2 = []
  await assert.rejects(run({ ...BASE, start: 'obrona' }, {}, calls2), (e) => /defenseBrief/.test(e.message))
  assert.equal(calls2.length, 0)
})

test('K5: DECISION_REQUIRED z Evaluatora zatrzymuje pętlę przed FC', async () => {
  const { result, calls } = await run(BASE, { ev: [verdict('DECISION_REQUIRED')] })
  assert.equal(result.result, 'DECISION_REQUIRED')
  assert.deepEqual(seq(calls), ['op1', 'ev1'])
})

test('K5: null od agenta daje AGENT_NULL', async () => {
  const { result } = await run(BASE, { op: [null] })
  assert.equal(result.result, 'AGENT_NULL')
})

test('K6: każdy raport ma zapis narzędziem Write i pełną treść w wyniku; schemat wymaga report', async () => {
  const { result, calls } = await run(BASE, { ev: [verdict('FAIL', true, 'x')] })
  for (const c of calls) {
    assert.ok(c.prompt.includes('narzędziem Write'), `${c.role}: brak polecenia zapisu pliku`)
    assert.ok(c.opts.schema.required.includes('report'), `${c.role}: schemat bez report`)
  }
  assert.ok(result.history.length >= 3)
  for (const h of result.history) assert.ok(typeof h.report === 'string' && h.report.length > 0, `${h.stage}: brak report`)
})

test('K7: pola schematów ról zawierają wszystkie pola pierwotne', async () => {
  const { calls } = await run(BASE)
  const op = calls.find((c) => c.role === 'op').opts.schema
  const ev = calls.find((c) => c.role === 'ev').opts.schema
  for (const f of ['status', 'commit', 'reportPath', 'summary']) assert.ok(op.required.includes(f), `WORK: ${f}`)
  for (const f of ['status', 'reportPath', 'defenseNeeded', 'findings', 'summary']) assert.ok(ev.required.includes(f), `VERDICT: ${f}`)
  assert.deepEqual(Object.keys(op.properties).sort(), ['commit', 'odpowiedzi', 'report', 'reportPath', 'status', 'summary'])
  assert.ok(!op.required.includes('odpowiedzi'), 'odpowiedzi opcjonalne (u Operatora puste)')
})

test('K8: README opisuje każdy argument użyty w skrypcie i zawiera dwa przykłady args', () => {
  const names = new Set()
  for (const m of SRC.matchAll(/\bA\.(\w+)/g)) names.add(m[1])
  for (const m of SRC.matchAll(/has\('(\w+)'\)/g)) names.add(m[1])
  const doc = readme()
  for (const n of names) assert.ok(doc.includes(`\`${n}\``), `README bez argumentu: ${n}`)
  assert.ok(doc.includes('"workKind": "3d"'), 'przykład 3D')
  assert.ok(doc.includes('"workKind": "nie-3d"'), 'przykład nie-3D')
})

test('K9: brak obcych ścieżek i identyfikatorów w promptach; ścieżki z args są w promptach', async () => {
  const plan = { ev: [verdict('FAIL', true, 'x')], fc: [verdict('FAIL', false, 'y'), verdict('PASS')] }
  const { calls } = await run(BASE, plan)
  for (const c of calls) for (const f of FORBIDDEN) assert.ok(!c.prompt.includes(f), `${c.role}: ${f}`)
  const all = calls.map((c) => c.prompt).join('\n')
  for (const v of [BASE.repo, BASE.worktree, BASE.runDir, BASE.scratchDir, BASE.branch]) assert.ok(all.includes(v), v)
  assert.ok(all.includes(`${BASE.scratchDir}/eval-`), 'worktree Evaluatora z scratchDir')
  assert.ok(all.includes(`${BASE.scratchDir}/fc-`), 'worktree FC z scratchDir')
})

// --- Runda 2 (R2-1 … R2-5) ---

const reportNames = (calls) => calls
  .map((c) => (c.prompt.match(/zapisz go narzędziem Write do (\S+)\. /) || [])[1])
  .filter(Boolean)
  .map((p) => p.split('/').pop())

test('R2-1: prompt FC nie wskazuje katalogu raportów ani nazw raportów innych ról', async () => {
  const plan = { ev: [verdict('FAIL', true, 'Plik a:1 błąd')], obrona: [work('sha-fix', 's', '1. PRZYJMUJĘ — dowód: a:1')] }
  const { calls } = await run(BASE, plan)
  const fc = calls.find((c) => c.role === 'fc').prompt
  assert.ok(!fc.includes(`${BASE.runDir}/*.md`), 'katalog raportów w prompcie FC')
  assert.ok(!/operator|evaluator|obron/i.test(fc), 'nazwa roli w prompcie FC')
  assert.ok(!/-(operator|evaluator|obrona)-r\d/.test(fc), 'nazwa pliku raportu innej roli w prompcie FC')
  assert.ok(fc.includes(`${BASE.runDir}/13-final-control-r1.md`), 'FC zna ścieżkę własnego raportu')
  assert.ok(fc.includes('1. Plik a:1 błąd') && fc.includes('1. PRZYJMUJĘ'), 'FC dostaje zarzuty i odpowiedzi')
  const op = calls.find((c) => c.role === 'op').prompt
  assert.ok(op.includes(`${BASE.runDir}/*.md`), 'Operator nadal widzi katalog raportów')
})

test('R2-2: FC FAIL z pustymi ustaleniami → BLOCK, bez kolejnej rundy i bez Operatora', async () => {
  for (const v of [verdict('FAIL', false, ''), verdict('FAIL', true, '  \n  ')]) {
    const { result, calls } = await run(BASE, { fc: [v, verdict('PASS')] })
    assert.equal(result.result, 'BLOCK')
    assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1'])
  }
})

test('R2-3: startRound domyślnie 1; numery raportów rund 1 i 2 rozłączne i zgodne ze schematem', async () => {
  const plan = { ev: [verdict('FAIL', true, 'Plik a:1 błąd')], fc: [verdict('FAIL', true, 'Wada'), verdict('PASS')] }
  const { result, calls } = await run(BASE, plan)
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'obrona1', 'fc1', 'op2', 'ev2', 'fc2'])
  assert.deepEqual(reportNames(calls), [
    '10-operator-r1.md', '11-evaluator-r1.md', '12-obrona-r1.md', '13-final-control-r1.md',
    '14-operator-r2.md', '15-evaluator-r2.md', '17-final-control-r2.md',
  ])
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
})

test('R2-3: start=operator z startRound=2 i operatorBrief: runda 2, ustalenia w prompcie Operatora, nazwy 14-17', async () => {
  const { result, calls } = await run({ ...BASE, startRound: 2, operatorBrief: 'Brak testu regresji' })
  assert.deepEqual(seq(calls), ['op2', 'ev2', 'fc2'])
  assert.ok(calls[0].prompt.includes('Brak testu regresji'), 'op r2 dostaje ustalenia z operatorBrief')
  assert.ok(calls[0].prompt.includes('Runda 2/10'))
  assert.deepEqual(reportNames(calls), ['14-operator-r2.md', '15-evaluator-r2.md', '17-final-control-r2.md'])
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
})

test('R2-3: start=obrona z startRound=2 pisze 16-obrona-r2.md, nie 10-obrona-r2.md', async () => {
  const { calls } = await run({ ...BASE, start: 'obrona', defenseBrief: 'Ustalenie U', startRound: 2 })
  assert.deepEqual(seq(calls), ['obrona2', 'fc2'])
  assert.deepEqual(reportNames(calls), ['16-obrona-r2.md', '17-final-control-r2.md'])
})

test('R2-3: limit 10 obejmuje rundy zużyte wcześniej', async () => {
  const one = await run({ ...BASE, startRound: 10 }, { fc: [verdict('FAIL', true, 'Wada')] })
  assert.equal(one.result.result, 'LIMIT-10-EXCEEDED')
  assert.deepEqual(seq(one.calls), ['op10', 'ev10', 'fc10'])
  const two = await run({ ...BASE, startRound: 9 }, { fc: Array.from({ length: 3 }, () => verdict('FAIL', true, 'Wada')) })
  assert.equal(two.result.result, 'LIMIT-10-EXCEEDED')
  assert.deepEqual(seq(two.calls), ['op9', 'ev9', 'fc9', 'op10', 'ev10', 'fc10'])
})

test('R2-3: startRound walidowany (1-10, całkowity) z nazwą argumentu w błędzie, bez agenta; napis "2" działa', async () => {
  for (const bad of [0, 11, 1.5, -1, 'x', '', null, true]) {
    const calls = []
    await assert.rejects(run({ ...BASE, startRound: bad }, {}, calls), (e) => /startRound/.test(e.message), `startRound=${JSON.stringify(bad)}`)
    assert.equal(calls.length, 0, `agent wywołany dla startRound=${JSON.stringify(bad)}`)
  }
  const { calls } = await run({ ...BASE, startRound: '2' })
  assert.deepEqual(seq(calls), ['op2', 'ev2', 'fc2'])
})

test('R2-4: ustalenie wielowierszowe to jeden numer; numer odpowiedzi = numer zarzutu w FC i w Obronie', async () => {
  const findings = '1. Plik a.rs:12 brak testu\n   oczekiwana poprawka: dodać test regresji\n2. Plik b.rs:3 zła nazwa'
  const odp = '1. PRZYJMUJĘ — dodano test, dowód: a.rs:20\n2. ODRZUCAM — dowód: b.rs:3 nazwa zgodna'
  const { calls } = await run(BASE, { ev: [verdict('FAIL', true, findings)], obrona: [work('sha-f', 's', odp)] })
  const ob = calls.find((c) => c.role === 'obrona').prompt
  const fc = calls.find((c) => c.role === 'fc').prompt
  const block = (p) => p.split('Zarzuty do rozstrzygnięcia')[1].split('Odpowiedzi na zarzuty')[0]
  const want = '1. Plik a.rs:12 brak testu oczekiwana poprawka: dodać test regresji\n2. Plik b.rs:3 zła nazwa\n'
  assert.ok(block(fc).includes(want), 'FC: wielowierszowy zarzut jako jeden numer')
  assert.ok(!block(fc).includes('3. '), 'FC: brak trzeciego numeru')
  assert.ok(ob.includes(want.trimEnd()), 'Obrona: ta sama numeracja')
  assert.ok(fc.includes(odp), 'FC dostaje odpowiedzi bez zmian')
})

test('R2-4: wiersz wcięty bez numeracji jest kontynuacją; bez żadnych numerów każdy wiersz to zarzut', async () => {
  const { calls } = await run(BASE, { ev: [verdict('FAIL', true, 'Plik a:1 błąd\n  szczegół dowodu\nPlik b:2 błąd')] })
  const fc = calls.find((c) => c.role === 'fc').prompt
  assert.ok(fc.includes('1. Plik a:1 błąd szczegół dowodu\n2. Plik b:2 błąd\n'))
  const { calls: c2 } = await run(BASE, { ev: [verdict('FAIL', true, 'Plik a:1 błąd\nPlik b:2 błąd')] })
  const fc2 = c2.find((c) => c.role === 'fc').prompt
  assert.ok(fc2.includes('1. Plik a:1 błąd\n2. Plik b:2 błąd\n'))
})

test('R2-5: README opisuje startRound, operatorBrief, numerację raportów, BLOCK przy FC FAIL bez ustaleń i izolację FC', () => {
  const doc = readme()
  for (const s of ['`startRound`', '`operatorBrief`', 'BLOCK', 'numerowan', 'katalogu raportów', 'NN = 10 + 4']) {
    assert.ok(doc.includes(s), `README bez: ${s}`)
  }
})

// --- Runda 3 (R3-1 … R3-3) ---

test('R3-1: FC PASS-WITH-NOTES z defenseNeeded=true nie kończy się READY; runda 2 od Operatora z ustaleniami FC, potem Evaluator', async () => {
  const plan = { fc: [verdict('PASS-WITH-NOTES', true, 'Wada X w b.rs:7'), verdict('PASS')] }
  const { result, calls } = await run(BASE, plan)
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1', 'op2', 'ev2', 'fc2'])
  const op2 = calls.find((c) => c.role === 'op' && c.round === 2).prompt
  assert.ok(op2.includes('1. Wada X w b.rs:7'), 'op r2 dostaje ustalenia FC')
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  assert.equal(result.history.filter((h) => h.stage === 'final-control').length, 2)
})

test('R3-1: FC PASS-WITH-NOTES z defenseNeeded=true bez ustaleń → BLOCK, bez kolejnej rundy', async () => {
  for (const v of [verdict('PASS-WITH-NOTES', true, ''), verdict('PASS-WITH-NOTES', true, '  \n  ')]) {
    const { result, calls } = await run(BASE, { fc: [v, verdict('PASS')] })
    assert.equal(result.result, 'BLOCK')
    assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1'])
  }
})

test('R3-1: FC PASS z defenseNeeded=true → BLOCK (werdykt sprzeczny), bez kolejnej rundy', async () => {
  const { result, calls } = await run(BASE, { fc: [verdict('PASS', true, 'Wada X')] })
  assert.equal(result.result, 'BLOCK')
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1'])
})

test('R3-1: READY tylko przy PASS albo PASS-WITH-NOTES z defenseNeeded=false', async () => {
  for (const v of [verdict('PASS', false, ''), verdict('PASS-WITH-NOTES', false, 'nit do odnotowania')]) {
    const { result, calls } = await run(BASE, { fc: [v] })
    assert.equal(result.result, 'READY_FOR_INTEGRATION')
    assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1'])
  }
})

test('R3-1: PASS-WITH-NOTES z defenseNeeded=true w każdej rundzie → LIMIT-10-EXCEEDED, bez jedenastej rundy', async () => {
  const plan = { fc: Array.from({ length: 10 }, () => verdict('PASS-WITH-NOTES', true, 'Wada')) }
  const { result, calls } = await run(BASE, plan)
  assert.equal(result.result, 'LIMIT-10-EXCEEDED')
  assert.equal(calls.filter((c) => c.role === 'fc').length, 10)
  assert.ok(!calls.some((c) => c.round === 11), 'jedenasta runda')
})

// R3-2 po zmianie K3: REPORT-MISSING wymaga pustej treści raportu. Zły reportPath przy pełnej treści → K3 (missingReports).
test('R3-2: pusta treść raportu u każdej roli → REPORT-MISSING z nazwą roli i rundą, bez READY, pętla przerwana', async () => {
  const cases = [
    { rola: 'operator', plan: { op: [{ ...work('sha-x'), report: '' }] }, last: 'op' },
    { rola: 'evaluator', plan: { ev: [{ ...verdict('PASS'), report: '' }] }, last: 'ev' },
    {
      rola: 'obrona',
      plan: { ev: [verdict('FAIL', true, 'Plik a:1 błąd')], obrona: [{ ...work('sha-f', 's', '1. PRZYJMUJĘ — dowód: a:1'), report: '' }] },
      last: 'obrona',
    },
    { rola: 'final-control', plan: { fc: [{ ...verdict('PASS'), report: '' }] }, last: 'fc' },
  ]
  for (const c of cases) {
    const { result, calls } = await run(BASE, c.plan)
    assert.equal(result.result, 'REPORT-MISSING', c.rola)
    assert.ok(result.error.includes(`rola ${c.rola}, runda 1`), `${c.rola}: błąd bez roli i rundy: ${result.error}`)
    assert.notEqual(result.result, 'READY_FOR_INTEGRATION', c.rola)
    assert.equal(calls.at(-1).role, c.last, `${c.rola}: pętla nie przerwana na tym etapie`)
  }
})

test('R3-2: pusta treść raportu FC → REPORT-MISSING, bez READY; wpis FC zostaje w history', async () => {
  const { result } = await run(BASE, { fc: [{ ...verdict('PASS'), report: '' }] })
  assert.equal(result.result, 'REPORT-MISSING')
  const last = result.history.at(-1)
  assert.equal(last.stage, 'final-control')
  assert.equal(last.report, '')
})

test('R3-2: reportPath zgodny z zleconą ścieżką (także w rundzie 2) przechodzi; błąd w rundzie 2 nazywa rundę 2', async () => {
  const ok = await run({ ...BASE, startRound: 2 })
  assert.equal(ok.result.result, 'READY_FOR_INTEGRATION')
  const bad = await run({ ...BASE, startRound: 2 }, { ev: [{ ...verdict('PASS'), report: '' }] })
  assert.equal(bad.result.result, 'REPORT-MISSING')
  assert.ok(bad.result.error.includes('rola evaluator, runda 2'), bad.result.error)
})

test('R3-2: pusta odpowiedź bez raportu u Obrony w start=obrona → REPORT-MISSING, bez FC', async () => {
  const { result, calls } = await run({ ...BASE, start: 'obrona', defenseBrief: 'U' }, { obrona: [{ ...work('sha-u'), report: '  ' }] })
  assert.equal(result.result, 'REPORT-MISSING')
  assert.deepEqual(seq(calls), ['obrona1'])
})

test('R3-3: README opisuje REPORT-MISSING, READY tylko przy defenseNeeded: false i sprawdzenie plików raportów przed pushem', () => {
  const doc = readme()
  for (const s of ['REPORT-MISSING', 'defenseNeeded: false', 'test -s', 'PASS-WITH-NOTES']) {
    assert.ok(doc.includes(s), `README bez: ${s}`)
  }
})

// --- Runda 4 tematu R-CLAUDE-D5-WF-SCIEZKI-2-20261223 (K1–K4, K7) ---

test('K1: prompt FC wymaga ponownego zmierzenia każdego kryterium końca, tabeli i zakazu PASS bez tabeli', async () => {
  const { calls } = await run(BASE)
  const fc = calls.find((c) => c.role === 'fc').prompt
  assert.ok(fc.includes('KAŻDE kryterium końca'), 'każde kryterium końca')
  assert.ok(fc.includes('zmierz je ponownie'), 'ponowny pomiar')
  assert.ok(fc.includes('kryterium | pomiar (polecenie i wynik) | wynik (spełnione / niespełnione)'), 'tabela kryterium → pomiar → wynik')
  assert.ok(fc.includes('Kryterium, którego nie da się zmierzyć, wymień osobno z powodem'), 'niezmierzone z powodem')
  assert.ok(fc.includes('PASS bez takiej tabeli jest zakazany'), 'zakaz PASS bez tabeli')
  assert.ok(fc.includes(BASE.dispatchRef), 'FC czyta dispatch z dopiskami')
})

test('K2: artifactPath trafia do FC jako wytwór do oceny (ścieżki w świeżym worktree), bez roli i autora', async () => {
  const { calls } = await run({ ...BASE, artifactPath: ['RAPORT.md', 'docs/wyniki.md'] })
  const fc = calls.find((c) => c.role === 'fc').prompt
  assert.ok(fc.includes('Wytwór do oceny'), 'wytwór w prompcie FC')
  assert.ok(fc.includes('RAPORT.md, docs/wyniki.md'), 'lista ścieżek')
  assert.ok(!/operator|evaluator|obron/i.test(fc), 'nazwa roli w prompcie FC')
  const { calls: c2 } = await run({ ...BASE, artifactPath: 'RAPORT.md' })
  assert.ok(c2.find((c) => c.role === 'fc').prompt.includes('przeczytaj je tam): RAPORT.md. '), 'napis jako jedna ścieżka')
  const { calls: c3 } = await run(BASE)
  assert.ok(!c3.find((c) => c.role === 'fc').prompt.includes('Wytwór do oceny'), 'bez artifactPath brak wytworu')
})

test('K2: zła artifactPath (bezwzględna, „..”, pusta, pusta lista, zły typ) → błąd z nazwą argumentu, bez agenta', async () => {
  for (const bad of ['/etc/x.md', '../x.md', 'a/../../x.md', '', 5, [], ['ok.md', '  '], null]) {
    const calls = []
    await assert.rejects(run({ ...BASE, artifactPath: bad }, {}, calls), (e) => e.message.includes('artifactPath'), JSON.stringify(bad))
    assert.equal(calls.length, 0, `agent wywołany dla ${JSON.stringify(bad)}`)
  }
})

test('K2: nazwa wytworu z nazwą roli → ostrzeżenie w logu; neutralna nazwa (RAPORT.md) → bez ostrzeżenia', async () => {
  const warns = []
  const orig = console.warn
  console.warn = (m) => warns.push(String(m))
  try {
    await run({ ...BASE, artifactPath: 'wynik-evaluator.md' })
    assert.equal(warns.filter((w) => w.includes('wynik-evaluator.md')).length, 1, 'ostrzeżenie o nazwie roli')
    const before = warns.length
    await run({ ...BASE, artifactPath: 'RAPORT.md' })
    assert.equal(warns.length, before, 'neutralna nazwa bez ostrzeżenia')
  } finally {
    console.warn = orig
  }
})

test('K3: pełna treść przy innym albo pustym reportPath nie przerywa pętli; missingReports {rola, runda, zlecona, zgloszona}', async () => {
  const ok = await run(BASE)
  assert.deepEqual(ok.result.missingReports, [], 'bez braków: pusta lista')
  const plan = { op: [{ ...work('sha-x'), reportPath: '/zla/10.md' }], fc: [{ ...verdict('PASS'), reportPath: '' }] }
  const { result, calls } = await run(BASE, plan)
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'fc1'])
  assert.deepEqual(result.missingReports, [
    { rola: 'operator', runda: 1, zlecona: `${BASE.runDir}/10-operator-r1.md`, zgloszona: '/zla/10.md' },
    { rola: 'final-control', runda: 1, zlecona: `${BASE.runDir}/13-final-control-r1.md`, zgloszona: 'brak' },
  ])
  assert.equal(result.history.find((h) => h.stage === 'operator').report, 'pełna treść raportu', 'treść zostaje w history')
})

test('K4: start=final-control idzie od razu do FC na opCommit, bez Operatora, Evaluatora i Obrony', async () => {
  const { result, calls } = await run({ ...BASE, start: 'final-control', opCommit: 'abc999', zarzuty: '1. Plik a:1 błąd', odpowiedzi: '1. PRZYJMUJĘ — dowód: a:1' })
  assert.deepEqual(seq(calls), ['fc1'])
  const fc = calls[0].prompt
  assert.ok(fc.includes('Stan końcowy: abc999'), 'FC na opCommit')
  assert.ok(fc.includes('1. Plik a:1 błąd'), 'zarzuty z args')
  assert.ok(fc.includes('1. PRZYJMUJĘ — dowód: a:1'), 'odpowiedzi z args')
  assert.equal(result.commit, 'abc999')
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  assert.deepEqual(reportNames(calls), ['13-final-control-r1.md'])
})

test('K4: start=final-control: zarzuty bez odpowiedzi → reguła PRZYJMUJĘ; bez zarzutów → „brak”; bez opCommit błąd bez agenta', async () => {
  const { calls } = await run({ ...BASE, start: 'final-control', opCommit: 'abc', zarzuty: '1. Plik a:1 błąd' })
  assert.ok(calls[0].prompt.includes('brak odpowiedzi na zarzuty (każdy zarzut liczy się jak PRZYJMUJĘ)'), 'reguła braku odpowiedzi')
  const { calls: c2 } = await run({ ...BASE, start: 'final-control', opCommit: 'abc' })
  assert.ok(c2[0].prompt.includes('Zarzuty do rozstrzygnięcia (ponumerowane, bez wskazania autora):\nbrak\n'), 'brak zarzutów')
  assert.ok(c2[0].prompt.includes('brak (nie była potrzebna)'), 'brak odpowiedzi nie była potrzebna')
  const calls3 = []
  await assert.rejects(run({ ...BASE, start: 'final-control' }, {}, calls3), (e) => /opCommit/.test(e.message))
  assert.equal(calls3.length, 0)
})

test('K4: start=final-control z startRound 2: numery 17, 18–21 zgodne ze schematem; FAIL → runda 3 od Operatora', async () => {
  const { result, calls } = await run({ ...BASE, start: 'final-control', opCommit: 'abc', startRound: 2 }, { fc: [verdict('FAIL', true, 'Wada'), verdict('PASS')] })
  assert.deepEqual(seq(calls), ['fc2', 'op3', 'ev3', 'fc3'])
  assert.deepEqual(reportNames(calls), ['17-final-control-r2.md', '18-operator-r3.md', '19-evaluator-r3.md', '21-final-control-r3.md'])
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  assert.ok(calls.find((c) => c.role === 'op').prompt.includes('1. Wada'), 'op r3 dostaje ustalenia FC')
})

test('K7: zapisz-raporty.mjs dopisuje z history brakujące raporty do runDir i nie nadpisuje niepustych plików', async () => {
  const mod = await import(new URL('zapisz-raporty.mjs', import.meta.url).href)
  assert.equal(mod.reportName('final-control', 2), '17-final-control-r2.md')
  assert.equal(mod.reportName('obrona', 2), '16-obrona-r2.md')
  assert.equal(mod.reportName('operator', 1), '10-operator-r1.md')
  const dir = mkdtempSync(join(tmpdir(), 'zapisz-raporty-test-'))
  try {
    writeFileSync(join(dir, '11-evaluator-r1.md'), 'ISTNIEJACY')
    const out = mod.zapiszBrakujace({
      history: [
        { stage: 'operator', round: 1, report: 'TREŚĆ-OP' },
        { stage: 'evaluator', round: 1, report: 'TREŚĆ-EV' },
        { stage: 'final-control', round: 1, report: '   ' },
      ],
    }, dir)
    assert.deepEqual(out.map((o) => o.status), ['ZAPISANO', 'ISTNIEJE'])
    assert.equal(readFileSync(join(dir, '10-operator-r1.md'), 'utf8'), 'TREŚĆ-OP\n')
    assert.equal(readFileSync(join(dir, '11-evaluator-r1.md'), 'utf8'), 'ISTNIEJACY')
    assert.equal(existsSync(join(dir, '13-final-control-r1.md')), false, 'pusta treść nie zapisuje pliku')
    assert.throws(() => mod.zapiszBrakujace({ history: [] }, join(dir, 'brak')), /runDir/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('K7: README opisuje zapisz-raporty.mjs, missingReports, start final-control, wytwór i tabelę kryteriów FC', () => {
  const doc = readme()
  for (const s of ['zapisz-raporty.mjs', 'missingReports', '"start": "final-control"', 'Wytwór do oceny', 'kryterium | pomiar']) {
    assert.ok(doc.includes(s), `README bez: ${s}`)
  }
})

test('Eskalacja: Haiku w rundach 1-5, od rundy 6 Sonnet medium; inne modele bez zmian', async () => {
  const plan = { fc: Array.from({ length: 2 }, () => verdict('FAIL', true, 'Wada')) }
  const a = await run({ ...BASE, workKind: 'nie-3d', effort: 'medium', startRound: 5 }, { fc: [...plan.fc, verdict('PASS', false, '')] })
  assert.ok(a.calls.filter((c) => c.round === 5).every((c) => c.opts.model === 'haiku'))
  assert.ok(a.calls.filter((c) => c.round >= 6).every((c) => c.opts.model === 'sonnet' && c.opts.effort === 'medium'))
  const b = await run({ ...BASE, workKind: '3d', opModel: 'sonnet', effort: 'high', startRound: 6 }, {})
  assert.ok(b.calls.every((c) => c.opts.model === 'sonnet' && c.opts.effort === 'high'))
})
