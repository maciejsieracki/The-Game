# R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1 — raport Evaluatora (runda 1/5)

STATUS: FAIL (pomiary T25 odtworzone i poprawne; kryterium binarne dispatchu niespełnione: brak T40, brak werdyktu resetNeighborTenureSession, brak mutacji)
DOMAIN: GAME (pomiar; zero zmian w grze)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: sprawdzić, czy po naprawie liczników zerowego zaufania wczytany zapis nadal rozjeżdża się z grą ciągłą na innych ziarnach/cywilizacjach; wskazać kolejne niezapisywane stany AI (m.in. resetNeighborTenureSession).
KANDYDAT: 1c0722a8968725ebe7223d3c73e5a2f2250ea02c (baza 91be0e0ea9bcd2040cd5ec6fd9a5754ed89600d5)

## Allowlista / zakres
`git diff --name-only 91be0e0ea..1c0722a89` = 3 pliki, wszystkie w `dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1/` (10-operator-claude.md, evidence/cmp.cjs, evidence/matrix-t25-raw.tar.gz). Zero zmian w gra/src, gra/data, gra/tools. Brak osłabionych testów (testów nie zmieniano). Allowlista OK.

## Odtworzenie własne (Evaluator)
- `npm ci --ignore-scripts` OK; `tsc --noEmit -p gra` exit 0; `vite build` do katalogu poza repo OK (19,7 s). Kod gry kandydata = kod bazy 91be0e0ea.
- Komórka egipt s4242 T25, MAKSIMUM ustawień z MAX_PARAMS runnera (Trudny, koszty Wysoki, kultura/religia trudna i trudna AI, dyplomacja trudna, barbarzyńcy trudni, rzeki Dużo, civTypesCount 14; MATRIX_TOPUP=300): nowa kontrola (control3) i nowy zapis→wczytanie (save), po 7 tur (T25..T31).
- Wynik z surowego JSON: kontrola archiwalna vs moja kontrola = 0 różnic; moja kontrola vs mój zapis = 0 różnic; archiwalna kontrola vs mój zapis = 0 różnic; archiwalny zapis vs mój zapis = 0 różnic; saved=true; errors=[]. Próbka T31: 192 miasta, 445 jednostek, 15 właścicieli.
- Pozostałe 3 komórki (rzym s4242, egipt s1337, egipt s777): nie powtarzano przebiegów (~7 min każdy); przeliczono porównanie z archiwum: wszystkie 12 plików JSON zawierają tury 25..31, saveInfo.saved=true w 4/4 komórkach zapisu, kontrola=kontrola2=zapis w polach miasta/jednostki/skarb/żywność. Potwierdzam werdykt RÓWNE dla 4 komórek T25.
- Własna mutacja dla testów dowodowych: NIE DOTYCZY — nie ma rozjazdu do zmutowania; porównywacz (cmp) działa na JSON.stringify, więc jest czuły na każdą różnicę pól.

## Zarzuty
1. Brak pomiaru T40 (dispatch wymaga T25 i T40) — wszystkie komórki; Operator zgłosił BLOCK z powodu limitu 590 s, lecz dało się podzielić przebieg lub dodać checkpoint.
2. Brak osobnego werdyktu resetNeighborTenureSession (kryterium binarne wymaga go osobno). Mutacja (zapis/odtworzenie licznika w kopii, patch w runs) niewykonana; brak rozjazdu w T25..T31 nie rozstrzyga, bo licznik sąsiedztwa działa dopiero po dłuższym okresie.
3. Szerokość matrycy: tylko egipt i rzymianie (brak grecy), ziarna 4242/1337/777; wymagana dodatkiem weryfikacja równości civTypeId właścicieli nie jest zapisana w raporcie ani w evidence (determinizm oparto wyłącznie na kontrola=kontrola2).
4. Porównywane pola (miasta id/właściciel/położenie, jednostki, skarb, żywność) nie obejmują stanu AI (dyplomacja/wojny/rozejmy, handel, religia, badania, liczniki sąsiedztwa). Werdykt RÓWNE dotyczy wyłącznie tych pól i okna 6 tur.
5. Hooków __aiDivSettings/__aiStateDiagTest nie ma w gra/src (potwierdzone grepem: tylko w runnerze), a nie przygotowano patcha diagnostycznego w runs (dispatch to dopuszczał) — mutacje (kroki 2 i 3) pominięte bez próby.
6. Evidence: archiwum matrix-t25-raw.tar.gz zawiera poza 12 plikami T25 pliki z innych tematów (run-*.json, max-*.json, s7.json, mutant.txt, etap4-full.txt, probe.cjs, scen-777-*.json, compare-summary.json, dbg.json, a7/b7/m7.json; ok. 6 MB) — zanieczyszczenie dowodu, nieopisane w raporcie; cmp.cjs ma zaszytą ścieżkę scratchpadu sesji.

## Uwagi pozytywne
Dwie kontrole na komórkę, saved=true, brak błędów strony; wyniki odtwarzalne (moje przebiegi = archiwum); zero zmian w grze.

TESTY: tsc exit 0; build OK; matryca własna egipt s4242 T25 (control3 + save): 0 różnic T25..T31.
BLOKADY: brak po stronie Evaluatora.
RUNDY: 1/5 (ocena rundy 1 Operatora).
NASTĘPNY KROK: runda 2 tego samego ID — T40 (podział przebiegu), patch diagnostyczny w runs + mutacja resetNeighborTenureSession, zapis civTypeId właścicieli, czyszczenie evidence.
DEPLOY/PUSH: NIE WYKONANO
