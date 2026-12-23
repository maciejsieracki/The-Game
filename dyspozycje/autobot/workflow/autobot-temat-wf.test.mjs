// Testy pętli AutoBot (node --test, bez zależności).
// Testy uruchamiają SAM plik skryptu autobot-temat-wf.js, nie jego kopię: plik jest wczytywany,
// `export const meta` zamieniane na `const meta`, a `args` i `agent` podawane jako parametry
// funkcji asynchronicznej, tak jak robi to harness Workflow. agent() jest atrapą sterowaną
// kolejkami odpowiedzi per rola. Ścieżkę skryptu można podmienić zmienną AUTOBOT_WF_SCRIPT
// (służy do mutacji: kopia pliku z celowym błędem musi czerwienić testy).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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

const work = (commit, summary = 'ok') => ({
  status: 'PASS',
  commit,
  reportPath: '/srv/runs/x.md',
  summary,
  report: 'pełna treść raportu',
})
const verdict = (status, defenseNeeded = false, findings = '') => ({
  status,
  reportPath: '/srv/runs/y.md',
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
    const q = queues[role] || []
    if (q.length) {
      const item = q.shift()
      return typeof item === 'function' ? item(prompt) : item
    }
    if (role === 'op' || role === 'obrona') {
      shaN += 1
      return work(`sha-${role}-${shaN}`)
    }
    if (role === 'ev' || role === 'fc') return verdict('PASS')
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

test('K3: trailery pochodzą z args; brak wartości = brak trailera, nigdy cudza wartość', async () => {
  const { calls } = await run(BASE)
  const op = calls.find((c) => c.role === 'op').prompt
  assert.ok(op.includes('Co-Authored-By: Claude Test 0.0 <noreply@example.com>'))
  assert.ok(op.includes('Claude-Session: https://claude.ai/code/session_TESTONLY'))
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
  const plan = {
    ev: [verdict('FAIL', true, 'Plik a.rs:12 brak testu\nPlik b.rs:3 zła nazwa')],
    obrona: [work('sha-fix', 'naprawiono 1 i 2')],
    fc: [verdict('PASS')],
  }
  const { result, calls } = await run(BASE, plan)
  assert.deepEqual(seq(calls), ['op1', 'ev1', 'obrona1', 'fc1'])
  assert.equal(result.result, 'READY_FOR_INTEGRATION')
  assert.equal(result.commit, 'sha-fix')
  const fcPrompt = calls.find((c) => c.role === 'fc').prompt
  assert.ok(fcPrompt.includes('1. Plik a.rs:12 brak testu'), 'zarzut 1 ponumerowany')
  assert.ok(fcPrompt.includes('2. Plik b.rs:3 zła nazwa'), 'zarzut 2 ponumerowany')
  assert.ok(fcPrompt.includes('1. naprawiono 1 i 2'), 'odpowiedź obrony ponumerowana')
  assert.ok(!/(Evaluator|Operator|Obrona)\s*:/.test(fcPrompt), 'FC bez etykiet ról')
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

test('K5: limit 5 rund → LIMIT-5-EXCEEDED, bez szóstej rundy', async () => {
  const plan = { fc: Array.from({ length: 5 }, () => verdict('FAIL', true, 'Wada')) }
  const { result, calls } = await run(BASE, plan)
  assert.equal(result.result, 'LIMIT-5-EXCEEDED')
  assert.equal(calls.filter((c) => c.role === 'fc').length, 5)
  assert.equal(calls.filter((c) => c.role === 'op').length, 5)
  assert.ok(!calls.some((c) => c.round === 6), 'szósta runda')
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
  assert.deepEqual(Object.keys(op.properties).sort(), ['commit', 'report', 'reportPath', 'status', 'summary'])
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
