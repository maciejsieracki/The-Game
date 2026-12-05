# R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1
GOAL: Kreator nowej gry nadal pamięta ustawienia z poprzedniej gry (zapis w przeglądarce bez zmian), ale gracz widzi napis „Ustawienia z ostatniej gry” (gdy wartości pochodzą z zapisu), oznaczenie każdego ustawienia innego niż standard prostym tekstem po polsku oraz przycisk „Przywróć domyślne” (jedno kliknięcie = wszystkie ustawienia kreatora na standard, bez wyjścia z kreatora, bez kasowania zapisów gier).
ZMIANY/COMMIT: patrz sekcja „Zmiany” niżej; SHA commita podaje pole `sha` w odpowiedzi StructuredOutput.
  - gra/src/ui/newGameFlow.ts (jedyny plik gry; bez gra/data, gra/src/game, mechaniki zapisu gier)
  - gra/tools/newgame-prefs-notice-reset-test.cjs (nowy test DOM, Chromium)
  - dyspozycje/autobot/runs/R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1/10-operator-claude.md (ten raport)
  - dyspozycje/autobot/runs/R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1/evidence/*.png (5 zrzutów)
  - Baza: fdc46254189e03267fff5b63d80e9e23acdd2ae1 (origin/main), worktree wf_a7e5f9a8-15e-1 (detached).

## Zmiany (co robi kod)

1. **Napis „Ustawienia z ostatniej gry”** — flaga `prefsFromStorage` ustawiana w `loadNewGamePrefs()` po poprawnym odczycie zapisu (v4/v3/legacy). Świeża instalacja (brak zapisu) = brak napisu. Pasek nad siatką (`.np-bar`) pokazuje też licznik „Ustawień innych niż standard: N” (ukrywany przy N=0).
2. **Oznaczenie „inne niż standard · standard: X”** — `applySettingDiffMark()` dodaje przy każdym wierszu, którego wartość różni się od standardu, odznakę `.np-badge` i klasę `np-changed`. Działa w głównej siatce kroku 4 i w oknie „Zaawansowane opcje” (odznaka przy wierszu, licznik „N zmienione” przy przycisku Zaawansowane).
   - Standard dla zwykłych ustawień = wartość z `DEFAULT_ADVANCED` / `domyslny` z ui-params, liczona przez `withDefaultSettings()` (chwilowe podstawienie domyślnych i przywrócenie stanu, bez efektów ubocznych).
   - Standard „Udział lądu” zależy od typu świata (`defaultLandFractionPercentForTyp`); oznaczenie tylko gdy udział jest ręcznie ustawiony i różni się od standardu dla danego typu.
   - Standard „Liczba cywilizacji” i „Miasta-państwa” = wartość, jaką daje świeża instalacja (`dynamicDefaultIdx()`), a nie statyczne `domyslny`: listy są przebudowywane per wielkość mapy/epoka. Nie zmieniono żadnej wartości domyślnej (zgodnie z dispatchem).
3. **„Przywróć domyślne”** — `resetNewGameToDefaults()`: `resetSettingsFromParams()` (wszystkie SETT + `advOpts` = `DEFAULT_ADVANCED`), `selAiCivIds = []`, hot-seat wyłączony (+ `selCiv2`, `humanDistanceMode`, `showSeat2Screen`), `prefsFromStorage = false`, zapis do localStorage (`markNewGamePrefsDirtyAndSave`) i `render()`. Nie dotyka zapisów gier, `selEpoch`, `selCiv`.
4. **Zapamiętywanie bez zmian** — klucz `civ-new-game-prefs-v1`, format `v:4`, `saveNewGamePrefs()` i `loadNewGamePrefs()` nie zmienione poza flagą. Wczytanie zapisanej gry nie zmienione.
5. Style `.np-bar`, `.np-reset`, `.np-badge`, `.np-changed`, `.np-adv-count` w `ensureStyles()` — wyłącznie istniejące zmienne palety (`--gold`, `--gold-light`, `--bd-mid`, `--tx2`, `--tx-muted`, `--radius`).
6. Refaktor bez zmiany zachowania: lista kluczy głównej siatki wyniesiona do stałej `SETT_MAIN_GRID_KEYS` (używana przez `renderSettStep` i `notableSettingRows`).

## Decyzje podjęte w rundzie (założenia, Q69=A)

- Napis pokazywany dla każdego wczytanego zapisu, także gdy wartości są zgodne ze standardem (informuje, skąd pochodzą wartości). Po „Przywróć domyślne” napis znika do następnego otwarcia kreatora, a zapis odzwierciedla standard.
- „Przywróć domyślne” resetuje też wybór cywilizacji przeciwników (losowo = standard) i hot-seat (wyłączony = standard). Uznane za część „ustawień kreatora”; do potwierdzenia przez właściciela NIE_ZMIERZONO (nie ma pytania w dispatchu).
- Etykiety oznaczeń: „inne niż standard · standard: <wartość>” (prosty język, bez mechaniki). Przy Wzroście ludności pokazuje „standard: Normalny”, a sam wpływ (×0,5) nadal opisuje podpowiedź ustawienia.
- Zasada testowania „maksymalny poziom”: zapis testowy używa skrajnych wartości skali tam, gdzie to ma znaczenie — Wzrost ludności = Wolny (najwolniejszy, przykład właściciela), Barbarzyńcy = Trudny (najwyższa gęstość; „Brak” traktowany jako wyłączenie, nie maksimum), Rzeki = Dużo (najwyższa gęstość). Gęstości świata = pięć suwaków *_density w „Zaawansowane” (test sprawdza Rzeki). Nie mierzono wszystkich poziomów.

## Testy

Nowy test `gra/tools/newgame-prefs-notice-reset-test.cjs` (realny `newGameFlow.ts`, esbuild IIFE, headless Chromium `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`, Playwright). Uruchomienie: `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome node tools/newgame-prefs-notice-reset-test.cjs` z katalogu gra/.

Wynik zielony: **WYNIK: 23 OK, 0 FAIL** (scenariusze: świeża instalacja; zapis Wolny/Trudny/Dużo; reset + kolejne otwarcie; wąski ekran 390 px bez poziomego przewijania; brak błędów JS).

Mutacje (czerwone → zielone):
- M1 napis usunięty (`if (false)`): 1 FAIL (napis nie widoczny) — czerwone.
- M2 oznaczenia wyłączone (`if (true) return`): 4 FAIL — czerwone.
- M3 reset no-op (bez `resetSettingsFromParams`): 5 FAIL — czerwone.
- Źródło przywrócone z kopii; `cmp` potwierdził zgodność.

Bramki i istniejące testy kreatora (uruchomione na zmienionym kodzie; porównanie z bazą fdc46254 tam, gdzie były czerwone):
- `tsc --noEmit`: exit 0 (TSC=0).
- `newgame-defaults-test.cjs`: **62 pass · 0 fail** (wymagane 62/0).
- `newgame-adv-apply-btn-test.cjs`: **87 OK · 0 FAIL**.
- `newgame-settings-layout-reposition-test.cjs`: exit 0.
- `newgame-adv-tooltip-test.cjs`: 29 pass · 1 fail („zero console.error/pageerror”: `Unexpected token '<'`) — **identycznie na bazie fdc46254** → przedistniejące, nie wynika z zmiany.
- `newgame-bottom-navigation-test.cjs`: 265 pass · 5 fail (zero console.error przy 5 wariantach viewportu) — **identycznie na bazie** → przedistniejące.
- `newgame-menu-reorder-layout-test.cjs`: FAIL „advanced window has 14 rows” (zmierzone 18) — **identycznie na bazie** → przedistniejące (liczba wierszy okna „Zaawansowane” rozjechana z asercją testu; nie dodaję wierszy).
- `newgame-sett-grid-layout-test.cjs`: 6 pass · 8 fail — **identycznie na bazie** (6/8) → przedistniejące.
- „5 bramek referencyjnych” z dispatchu: NIE_ZMIERZONO — nie ustaliłem ich listy w tym worktree; uruchomiono powyższe testy kreatora i tsc.

Zrzuty w `evidence/`: `prefs-notice-step4-wolny-1280.png` (napis, licznik, przycisk), `prefs-notice-bar-wolny-1280.png`, `prefs-notice-modal-wolny-1280.png` (oznaczenia w oknie Zaawansowane), `prefs-notice-step4-after-reset-1280.png` (po resecie), `prefs-notice-step4-wolny-390.png` (wąski ekran, pełna strona). Uwaga: zrzut desktop pokazuje pasek nad siatką; oznaczenia Barbarzyńców leżą poniżej zgięcia (widoczne w `prefs-notice-modal-wolny-1280.png` dla Wzrostu/Rzek; Barbarzyńcy sprawdzone w teście DOM).

## Uwagi dla orkiestratora

- **Brak pliku DODATEK**: dispatch wskazuje `00-dispatch-DODATEK-claude.md` na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0`, ale plik tam nie istnieje (`git show` → „does not exist”). Pracowano na treści `00-dispatch.md` z tego samego katalogu. Środowisko/zakazy z DODATKU: przyjęto z ogólnych zasad dispatchu (bez spawn/create, bez `git add -A`, bez deployu).
- **Efekt uboczny testów innych tematów**: uruchomienie testów kreatora nadpisało zrzuty w `dyspozycje/autobot/runs/R-WEB-NEWGAME-ADV-APPLY-BTN-Q1/evidence`, `R-WEB-NEWGAME-DEFAULTS-Q1/evidence` i `R-WEB-NEWGAME-MENU-REORDER-Q1/evidence`. Przywrócone przez `git checkout --`; do commita nie trafiły.
- Sprzątanie po rundzie: usunięto `gra/node_modules` (zainstalowane `npm ci --ignore-scripts`) i `/tmp/nwprefs`. Worktree nie zawiera innych zmian.
- Ryzyko UX do decyzji właściciela (nie blokuje): napis „Ustawienia z ostatniej gry” pojawia się także przy zapisie zgodnym ze standardem; jeśli właściciel woli napis tylko przy realnych odstępstwach, to jedna linia w `renderSettStep`.

## Podpis / zasady

- Commit podpisany standardowo (`commit.gpgsign=true`, `/tmp/code-sign` → /opt/env-runner, dostępny). Nie użyto `--no-gpg-sign`, nie zmieniano konfiguracji podpisu.
- Brak `git add -A`/`.`; dodano wyłącznie ścieżki tego tematu.
- Brak spawn_task/dismiss_task/create_session/create_trigger/send_later.
- Brak deployu i push na main.

BLOKADY: brak (poza przedistniejącymi czerwonymi testami wymienionymi wyżej i nieustalonymi „5 bramkami referencyjnymi”).
RUNDY: 1/5 (wynik: PASS-WITH-NOTES — do Evaluatora/Final Control).
NASTĘPNY KROK: Evaluator (Sonnet) → Obrona (jeśli FAIL) → Final Control; ocena czy napis „ostatniej gry” ma pokazywać się także przy wartościach standardowych (założenie rundy).
DEPLOY/PUSH: NIE WYKONANO

---

# RUNDA 2/5 — decyzja właściciela 2026-12-05: „napis tylko przy odchyleniach”

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1
GOAL: napis „Ustawienia z ostatniej gry” widoczny WYŁĄCZNIE gdy co najmniej jedno ustawienie kreatora różni się od standardu (ten sam warunek co oznaczenia „inne niż standard”); przy wartościach w całości standardowych brak napisu (także po „Przywróć domyślne” i przy zapamiętanych wartościach standardowych). Reszta bez zmian: oznaczenia, licznik, przycisk, reset, zapamiętywanie w localStorage.
BAZA: 6721d9bacc284552d6450f4967161f54fe5e5241 (refs/keep/NEWGAMEPREFS-r1-fc), gałąź detached.

ZMIANY-COMMIT: allowlista zachowana. Zmienione pliki:
- gra/src/ui/newGameFlow.ts: `paintNewGameNotice` liczy odchylenia (`changedSettingRows(notableSettingRows())`), dokłada/zdejmuje element `.np-title` w `.np-info` tylko gdy `prefsFromStorage && n > 0`; napis nie jest już renderowany bezwarunkowo w `renderSettStep`. Napis odświeża się na żywo przy każdej zmianie ustawienia (ta sama ścieżka co licznik „Ustawień innych niż standard: N”, która już działała na żywo). Wartości domyślne, zapis i wczytanie gry NIE zmienione.
- gra/tools/newgame-prefs-notice-reset-test.cjs: dodane scenariusze 4 (zapis zgodny ze standardem = brak napisu i oznaczeń) i 5 (na żywo: Wzrost ludności, Barbarzyńcy i Rzeki przestawiane na standard = napis znika; Wzrost ludności z powrotem na Wolny = napis wraca). Scenariusze 1–3 bez zmian.
- runs/R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1/evidence/prefs-notice-modal-wolny-1280.png, prefs-notice-step4-after-reset-1280.png: odświeżone przez test (zrzuty stanu z napisem/oznaczeniami i po resecie).
- runs/.../10-operator-claude.md: ta sekcja.

TESTY (wszystkie z gra/, Chromium headless_shell z /opt/pw-browsers, liczby z surowego wyjścia):
- Test czerwony→zielony (mutacja M1: napis bezwarunkowo przy zapamiętanych prefs): `node tools/newgame-prefs-notice-reset-test.cjs` na mutacji → FAIL 2 (zapis zgodny ze standardem: napis widoczny; po powrocie do standardu: napis nie znika). Po przywróceniu kodu: WYNIK: 34 OK, 0 FAIL (rc=0).
- Zrzut (zapamiętane Wolny): prefs-notice-bar-wolny-1280.png — napis „Ustawienia z ostatniej gry”, „Ustawień innych niż standard: 3”, przycisk „Przywróć domyślne”. Po resecie: prefs-notice-step4-after-reset-1280.png (brak napisu i oznaczeń). Wąski ekran 390 px: brak poziomego przewijania (sprawdzone w teście).
- tsc --noEmit: rc=0 (0 błędów).
- Bramki referencyjne: logic-test 213/213; tech-tree-test 20/20; research-test 33/33; unit-replace-test 21/21; combat-test „All sanity checks passed”; unit-power-test 6 pass, 0 fail.
- Istniejące testy kreatora: newgame-defaults-test 62 pass · 0 fail; newgame-adv-apply-btn-test 87 OK, 0 FAIL; newgame-settings-layout-reposition-test PASS.
- Czerwone, przedistniejące (zgodnie z listą długu #354, NIE porównane na bazie w tym przebiegu; ich kod testowany nie zmienił się w tej rundzie): newgame-adv-tooltip-test 29 pass · 1 fail; newgame-bottom-navigation-test 265 pass · 5 fail; newgame-menu-reorder-layout-test FAIL „1600x1000-z100: advanced window has 14 rows — 18 !== 14”; newgame-sett-grid-layout-test 6 pass · 8 fail. Nie osłabiałem tych testów.
- Nie uruchomiłem pełnej listy newgame-* poza wymienionymi.

WARTOŚCI MAKSYMALNE (zasada testowania 2026-11-26): test nie dotyczy suwaków puli ani trudności; sprawdzone są ustawienia odchylone od standardu ustawione na poziomie innym niż domyślny (Wzrost ludności: Wolny, Barbarzyńcy: Trudny, Rzeki: Dużo — najwyższy poziom rzek i trudności barbarzyńców w menu). Nie mierzono wariantów pośrednich.

BLOKADY: brak dla tematu. Zastrzeżenie: czerwone testy kreatora z listy #354 są poza zakresem tej rundy.

RUNDY: 2/5 (nowa decyzja właściciela, nie poprawka błędu). Poprzednia runda 1/5: PASS-WITH-NOTES, FC 6721d9bac.

UWAGI-DLA-ORKIESTRATORA:
- Warunek napisu liczy te same wiersze co licznik (`notableSettingRows`), więc napis i oznaczenia są zawsze spójne; jeśli właściciel zechce napis przy każdym zapamiętanym zapisie (bez odchyleń), wystarczy zmienić jeden warunek w `paintNewGameNotice`.
- Testy w trakcie uruchomienia nadpisały PNG w runs/R-WEB-NEWGAME-ADV-APPLY-BTN-Q1, R-WEB-NEWGAME-DEFAULTS-Q1, R-WEB-NEWGAME-MENU-REORDER-Q1; przywrócone przez git checkout, nie wchodzą do commita.
- Dyspozycje: „Przywróć domyślne” nie jest ukrywane przy standardzie (zgodnie z dispatchem: przycisk bez zmian).

NASTĘPNY KROK: FC (Sonnet) na commicie operatora; integracja i deploy wyłącznie po zgodzie właściciela na FALĘ.
DEPLOY/PUSH: NIE WYKONANO
