// Zapisuje do katalogu runDir raporty, których etap nie zapisał, z pola history wyniku skryptu (K7).
// Użycie: node zapisz-raporty.mjs <wynik.json> <runDir>
// Nie nadpisuje istniejącego, niepustego pliku. Nazwy są jak w autobot-temat-wf.js: NN-etap-rR.md,
// gdzie NN = 10 + 4·(R−1) + krok (Operator 0, Evaluator 1, Obrona 2, Final Control 3).
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const STEP_NO = { operator: 0, evaluator: 1, obrona: 2, 'final-control': 3 }

export function reportName(stage, round) {
  if (!Object.hasOwn(STEP_NO, stage)) throw new Error(`nieznany etap w history: ${stage}`)
  if (!Number.isInteger(round) || round < 1) throw new Error(`nieprawidłowa runda w history: ${round}`)
  return `${String(10 + (round - 1) * 4 + STEP_NO[stage]).padStart(2, '0')}-${stage}-r${round}.md`
}

// Zwraca listę { file, status }: ZAPISANO (plik dopisany z treści history) albo ISTNIEJE (niepusty plik zostawiony).
export function zapiszBrakujace(result, runDir) {
  if (!result || !Array.isArray(result.history)) throw new Error('wynik bez tablicy history')
  if (!existsSync(runDir) || !statSync(runDir).isDirectory()) throw new Error(`brak katalogu runDir: ${runDir}`)
  const out = []
  for (const h of result.history) {
    const body = String(h.report || '').trim()
    if (!body) continue
    const file = join(runDir, reportName(h.stage, h.round))
    if (existsSync(file) && statSync(file).size > 0) {
      out.push({ file, status: 'ISTNIEJE' })
      continue
    }
    writeFileSync(file, `${body}\n`)
    out.push({ file, status: 'ZAPISANO' })
  }
  return out
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [jsonPath, runDir] = process.argv.slice(2)
  if (!jsonPath || !runDir) {
    console.error('Użycie: node zapisz-raporty.mjs <wynik.json> <runDir>')
    process.exit(2)
  }
  for (const r of zapiszBrakujace(JSON.parse(readFileSync(jsonPath, 'utf8')), runDir)) {
    console.log(`${r.status} ${r.file}`)
  }
}
