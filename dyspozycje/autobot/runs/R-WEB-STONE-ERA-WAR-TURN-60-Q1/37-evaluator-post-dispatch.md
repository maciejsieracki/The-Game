# Evaluator — R-WEB-STONE-ERA-WAR-TURN-60-Q1

**Werdykt: PASS. Zarzuty: []**
Zakres: niezależny odczyt po dispatchu `f1e9f57638378c8c8e2a6a01567e20b5eaf418ea`; produkt `4e65dbcc1f3141556d8abe7bacbed3612de5f78b`, baza `a063997827f7bed2082529a408fa369f571c8442`.

## Identyfikacja i dowód Operatora 36

- Repozytorium i URL: `https://github.com/maciejsieracki/The-Game.git` (zgodny z `/workspace/The-Game`); `git ls-remote` odczytany niezależnie: `main=a063997827f7bed2082529a408fa369f571c8442`, `codex/civ-stone-war-60-restored=741cec597b9ad2f787a609b0655127ed4cf6ec24`.
- Checkout: HEAD `741cec597b9ad2f787a609b0655127ed4cf6ec24`; clean. Dispatch `00-dispatch.md` jest na HEAD, identyczny w treści z odczytem commitowym `f1e9f576...`. HEAD produktu pozostaje `4e65dbcc...` — raporty nie zmieniają produktu.
- Diff produktu `a0639978..4e65dbcc`: 11 plików, wszystkie zgodne z zakresem wskazanym w dispatchu (dane reguł, helper i wiring, testy oraz raport operatora produktu). `git diff --check` exit 0. Nie wykonano integracji, pushu ani publikacji.
- Operator 36 raportuje rerun 7 bramek (255/255) i `tsc --noEmit`. Ponieważ nie ma załączonych surowych wcześniejszych logów, wykonałem bramki ponownie niezależnie. Każdy wynik poniżej jest z tego uruchomienia; pełny stdout/stderr zapisany w `/dev/shm/R-WEB-STONE-ERA-WAR-TURN-60-Q1-evaluator-tests.log`.

```text
stone-war-turn-60-test.cjs: RESULT: 17 passed / 0 failed
era-war-delays-test.cjs: WYNIK: 56 OK / 0 FAIL
era-war-start-at-entry-test.cjs: WYNIK: 35 OK / 0 FAIL
wojna-wymuszona-prog-tury-gracz-test.cjs: PASSED: 15, FAILED: 0
era-war-bronze-player-target-test.cjs: 45 passed, 0 failed
forced-war-stone-test.cjs: PASSED: 34 / FAILED: 0 / TOTAL: 34
forced-war-reguly-multi-turn-simulation-test.cjs: ALL GREEN
TypeScript: tsc --noEmit; TSC_EXIT=0
git diff --check a0639978..4e65dbcc; DIFF_CHECK_EXIT=0
Łączna liczba asercji testowych: 255/255
```

## §16a — niezależna kontrola

1. **Allowlista:** diff mieści się w plikach kandydata wskazanych przez dispatch; raporty procesu są w dozwolonym katalogu runu.
2. **Granice §9:** zakres odczytany na odizolowanej gałęzi; brak integracji/push/publikacji. Zdalny main pozostaje bazą dispatchu.
3. **Bramki:** niezależny pełny rerun 255/255, TypeScript exit 0, diff-check exit 0 (log powyżej).
4. **Save/load, parytet i brzegi:** zmieniony tor AI oraz osobny tor puli gracza sprawdzone; testy jawnie pokrywają zapis legacy, stan aktywnej i pending wojny, granice T59/T60 oraz warunki wojny. Nie ma domenowego FAIL w tym zakresie.
5. **Sekrety:** przegląd diffu nie ujawnił wartości sekretów.
6. **Usunięcia:** brak nieuzasadnionych usunięć; zmiany oczekiwań i treści testów odpowiadają przesunięciu progu.
7. **Nakładanie tematów:** brak widocznej kolizji w sprawdzonym zakresie/artefaktach runu.
8. **Wizualność:** temat nie jest wizualny; punkt nie ma zastosowania.
9. **GOAL:** raport Operatora 36 odpowiada dispatchowi: Stone startuje od T60, starsze zapisy oraz reguły Brązu i Żelaza zachowane; kryteria testów, TypeScript i diff-check zgadzają się.
10. **Węzły:** temat nie jest dzielony na węzły; punkt nie ma zastosowania.

## Weryfikacja semantyczna

- `gra/data/war-rules-params.json`: `stone=60`, `bronze=0`, `iron=0`; zwykły globalny próg R1 nadal `40`.
- `gra/src/game/forced-war-stone.ts`: próg Kamienia jest pobrany z danych i bramka jest inkluzywna (`currentTurn >= 60`). Testy pokrywają AI oraz cel i pulę gracza: T59 odrzucone, T60 dopuszczone.
- `gra/src/main.ts`: gracz używa progu 60 tylko w Kamieniu; Brąz/Żelazo pozostają pod progiem globalnym 40. Kod nie podmienia progów wejścia w epokę Brązu/Żelaza.
- Starsze zapisy: testy sprawdzają zachowanie odzyskanego aktywnego/pending stanu Kamienia oraz ostrożne uzupełnianie brakujących timestampów dla legacy save. Zmiana progu nie konsumuje pending przed T60, a round-trip zachowuje aktywną i pending wojnę.

## Ograniczenia dowodu

W `36-operator-post-dispatch.md` wcześniejsze wyniki są podane w tabeli, bez osobnych surowych logów; stary log `tsc` jest słusznie odrzucony przez Operatora. Brak surowych starych logów nie blokuje oceny, bo wszystkie wymagane testy i TypeScript zostały uruchomione ponownie niezależnie z aktualnego worktree i zapisane powyżej.
