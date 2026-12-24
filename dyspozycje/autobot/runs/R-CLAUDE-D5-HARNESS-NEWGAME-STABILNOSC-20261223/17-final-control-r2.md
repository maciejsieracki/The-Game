# 17 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223
GOAL: Harness nowej gry daje ten sam wynik przy każdym uruchomieniu tego samego kodu, bez osłabienia porównania pikselowego.
ZMIANY/COMMIT: stan oceniany 752b691902a56b97d7a143933bb8a4a769f10764 (gałąź claude-wip/d5-newgame-stab, lokalnie, bez push). Zakres względem origin 7ca13db73: 12 plików, wszystkie w allowliście (run-repin-ui2f.mjs, capture-settle.mjs + test, png-diff-map.mjs + test, README harnessu, .gitignore frontendu, .github/workflows/frontend-v2.yml tylko krok artefaktu, runs/<ID>/). `src/`, `gra/`, `src-tauri/src/`, `expected-newgame-diffs.json`, `dyspozycje/autobot/workflow/` bez różnic. `git diff --check` czysty. Brak commitów przez FC.
TESTY: patrz tabela K1 i sekcja bramek poniżej.
BLOKADY: K7 (CI na exact SHA po pushu) niezmierzalne przez FC — patrz tabela. K5 w warunkach awarii nieodtworzone lokalnie — patrz tabela.
RUNDY: 2/5 (ta runda), ostatni werdykt operatora rundy 2 oceniony, zarzuty 1–5 rozstrzygnięte poniżej.
NASTĘPNY KROK: decyzja właściciela (pkt „DO DECYZJI CZŁOWIEKA” niżej), potem push przez dział i pomiar CI (K7) przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## 1. Rozstrzygnięcie zarzutów (per numer)

1. NAPRAW. Przeformułowanie wykonane. `tools/dom-harness/capture-settle.mjs` l. 4–16: obszar i obraz zmierzone w CI, skutek przerysowania zmierzony w CI, mechanizm podpisany jako „HIPOTEZA ZGODNA Z POMIAREM, NIE POTWIERDZONA”, element DOM oznaczony jako nieustalony. README, akapit „Cause, as measured in CI (not reproduced locally)”, zawiera to samo. Zweryfikowane w pliku na HEAD.
2. NAPRAW. `capture-settle.mjs` l. 8–12 i 24–26 oraz README (l. 135–142): liczby 43/100 i 0/100 przypisane do wariantu z gałęzi diag (44b0f593a). Wskazano, że ten wariant nie zapisywał/nie przywracał przewinięć i fokusu, i że DOM był serializowany po przerysowaniu. Wprost napisano, że kod z tego commita NIE był mierzony w warunkach awarii i wymaga pomiaru CI po pushu (K7). Potwierdzono w `git show 44b0f593a:…/run-repin-ui2f.mjs` l. 397–401 (blok `DIAG_ARM=repaint` bez zapisu stanu, SER w l. 401 po przerysowaniu). Na HEAD `run-repin-ui2f.mjs` l. 390–394: `settleForCapture` i `SER` przed `forceFullRepaint` (l. 394). Zgodne.
3. NAPRAW (wykonane). Gałąź przebazowana na 7ca13db73 (origin tip nadal 7ca13db73; `git ls-remote` potwierdza). Ancestry: 0bd2ba4f i 7ca13db73 są przodkami HEAD. `git diff --name-only 7ca13db73 HEAD` nie zawiera `ZADANIA-DZIALOW.md` ani `DZIALY.md`, więc przebazowanie nie cofa zmian origin.
4. ODDAL. Stan potwierdzony: `.github/workflows/frontend-v2.yml` krok „Language choice…” (node --test) ma jawną listę plików i nie zawiera `tools/dom-harness/*.test.mjs`. Lokalnie: `node --test tools/dom-harness/capture-settle.test.mjs tools/dom-harness/png-diff-map.test.mjs` 14/14 pass; `node --test 'tools/**/*.test.mjs'` 90/90 pass. Uwaga do śledzenia: R2-4 zakłada wejście testów do CI przez poz. 28, a ta poz. nie mieści się w allowliście tej rundy (allowlista dopuszcza w workflow tylko krok artefaktu). Przed READY_FOR_DEPLOY poz. 28 powinna być zrealizowana albo świadomie odłożona (patrz DO DECYZJI).
5. NAPRAW (merytorycznie zweryfikowane pomiarem). Dla M35 pomiar FC: 1 rekord NIEOCZEKIWANY `DOM:styles 1280x720,360x640`, bez PIX, bez `PIX-DOWOD` (log: `fc-r2-logs/M35-final.log`). Dla M36: 3 rekordy: `DOM:styles 1280x720,360x640`, `PIX:png 1280x720,360x640`, `DOM:layout 360x640`, plus `PIX-DOWOD` dla obu viewportów. Odpowiedź w zarzucie zgadza się z pomiarem. Nie czytałam pliku 14-operator-r2.md (katalog raportów poza zakresem FC), więc poprawkę w tym pliku oceniam tylko merytorycznie, nie czytając zapisu.

## 2. Tabela kryteriów końca (dispatch K1–K7 oraz dopiski rund; pomiar na 752b69190)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 przyczyna na dowodzie (obszar i element) | Obszar i obraz: wartości z CI (bbox x 35–733, y 1–73; 4014 px; 6cf80d2a/2a25d472) przepisane w `capture-settle.mjs` l. 4–16 i README; nie odtworzono lokalnie: `base-k2-60` (7ca13db73, bez poprawki) 60/60 rc=0; `final-k2-throttle4-20` (CDP throttle 4) 20/20 rc=0. Element DOM: nieustalony (w komentarzu wprost). | NIESPEŁNIONE w pełnym brzmieniu (element nieustalony). Wariant awaryjny dispatchu zastosowany wprost; dowód z artefaktu K4 wymaga CI. |
| K2 naprawa przez deterministyczny stan przed zrzutem, wszystkie scenariusze | `forceFullRepaint` w `run-repin-ui2f.mjs` l. 392–397, wywołanie wyłącznie gdy `sc.png` (12 z 35 scenariuszy; pozostałe 23 nie robią zrzutu), obie strony, oba viewporty. Brak `sleep`/`waitForTimeout`/`setTimeout` w diffie (grep: tylko stuby testowe). Pełny harness: `nieoczekiwane=0`. | SPEŁNIONE w implementacji. Skuteczność w warunkach awarii niezmierzona (patrz K5). |
| K3 zakaz progu, ponawiania, zmiany bazy, usunięcia zrzutu | `git diff --name-only 7ca13db73 HEAD` nie zawiera `expected-newgame-diffs.json`; porównanie bajtowe (`Buffer.compare`); brak retry/tolerance w diffie; zrzuty nadal zapisywane. | SPEŁNIONE |
| K4 dowód PIX przy nieoczekiwanej różnicy, artefakt tylko przy porażce, retencja ≤7 dni | Lokalnie: mutacja M36 → exit 1, `PIX-DOWOD` dla 1280x720 i 360x640, pliki `k2-epoka-<WxH>-{web,port,diff}.png` oraz `-diff.json` (`fc-r2-mut/M36/diag`, usunięte). Workflow: krok `if: failure()` na końcu joba (po kroku newgame), `actions/upload-artifact@v4`, `retention-days: 7`, `if-no-files-found: ignore`; `actionlint` rc=0. | SPEŁNIONE lokalnie i statycznie. Wysyłka artefaktu w CI niezmierzona (K7). |
| K5 ≥60 powtórzeń k2-epoka i ≥5 pełnych przebiegów bez nieoczekiwanej różnicy, w warunkach awarii; częstość przed i po | Final, k2-epoka: 60/60 rc=0. Final, throttle 4: 20/20 rc=0. Final, pełny `harness:newgame` ×5: rc=0 każdy, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`. Przed poprawką (7ca13db73), k2-epoka: 60/60 rc=0. | NIESPEŁNIONE. Warunki awarii nie odtworzone lokalnie (0/60 przed poprawką, 0/60 i 0/20 po poprawce). Brak lokalnej częstości przed/po, więc lokalnie nie da się wykazać efektu poprawki. |
| K6 harness wykrywa prawdziwą różnicę (M35, M36 czerwone) | M35 (`rgba(28,24,14,.88)`→`rgba(29,24,14,.88)`, `newGameFlow.ts:996`): exit 1, 1 nieoczekiwany rekord `DOM:styles`, bez PIX. M36 (`padding:18px 14px`→`19px`, `newGameFlow.ts:1096`): exit 1, rekordy `DOM:styles`, `DOM:layout 360x640`, `PIX:png`. Uwaga: M35 i M36 nie są w liście `MUT` w `mutate-repin-ui2f.mjs` (M01–M34); mutacje odtworzyłam z ciągów web/port w logach, bo repo ich nie zawiera. | SPEŁNIONE (dowód niepowtarzalny z repo; patrz nit 2). |
| K7 przebiegi CI po pushu, w raporcie NIE WYKONANO | Nie da się zmierzyć przez FC: agent nie pushuje i nie uruchamia CI (dispatch). | NIEZMIERZALNE przez FC; NIE WYKONANO. |
| R2-1 forceFullRepaint, bez zmiany porównywanego stanu, baza bez zmian | Kod: zapis i przywrócenie przewinięć (elementy i okno), fokusu i zaznaczenia; `style` usuwany gdy pusty; DOM serializowany przed przerysowaniem (l. 391 vs 394). Baza nietknięta. Pełny harness: klasyfikacja jak w bazie (124/6/0/0). | SPEŁNIONE |
| R2-2 usunięcie błędnej diagnozy (dekodowanie hero-intro.png) | `grep` po `capture-settle.mjs`, `run-repin-ui2f.mjs`, README: `hero-intro` nie występuje; `img.decode` tylko w komentarzu o odrzuceniu hipotezy; `settleForCapture` pozostawiony z uzasadnieniem (fonty). | SPEŁNIONE |
| R2-3 przebazowanie na aktualny wip, min. 0bd2ba4f | `git merge-base --is-ancestor` dla 0bd2ba4f i 7ca13db73: oba TAK; origin tip = 7ca13db73. | SPEŁNIONE |
| R2-4 testy pomocników w CI (poz. 28), `newgame-diag/` w .gitignore | `.gitignore` l. 4–5: `newgame-diag/` dodane. Testy helperów NIE są w kroku CI (poz. 28 poza allowlistą tej rundy). | CZĘŚCIOWO: niespełnione w części CI, .gitignore spełnione. |
| R2-5 K5 „zaliczony” przy 20 powtórzeniach i 2 pełnych przebiegach lokalnie | Lokalnie wykonano więcej niż R2-5 (60+20+60 powtórzeń k2-epoka, 5 pełnych przebiegów); wynik jak w K5. | NIESPEŁNIONE w warunkach awarii (jak K5). Pomiar lokalny nie rozróżnia przed i po. |
| K6 z dopisku R2 (M35, M36 czerwone) | jak K6 | SPEŁNIONE |

Bramki (dispatch BRAMKI; wszystkie na 752b69190, `npm ci` w worktree, bez katalogów kontenera, `TMPDIR` w scratchpadzie):

- `npm run harness:newgame`: rc=0, 35 scenariuszy, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`, ok. 62 s.
- `npm run harness:i18n`: rc=0, `WYNIK: PASS`.
- `npm run harness:mapa-duza`: rc=0, `clickMismatches: 0`.
- `node --test 'tools/**/*.test.mjs'`: 90/90 pass, rc=0.
- `node --test` testów helperów: 14/14 pass.
- `npm run typecheck:harness`: rc=0.
- `npm run typecheck` (dodatkowo): rc=0.
- `actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `git diff --check 7ca13db73 HEAD`: rc=0.
- Cargo nie uruchamiano: brak zmian w `src-tauri/src/`; `CARGO_TARGET_DIR` nie tworzono.
- Natywna aplikacja Tauri nie była uruchamiana.

## 3. Ustalenia (nie wymagają poprawki w tej rundzie)

- Brak ustaleń blokujących. Zarzuty 1, 2, 3, 5 zamknięte (NAPRAW), zarzut 4 odłożony (ODDAL).
- Nit 1: capture-settle.mjs l. 4 nagłówek „Przyczyna niestabilności” przy treści, która mówi o hipotezie. Można zmienić na „Obserwacja niestabilności”. Nie blokuje.
- Nit 2: M35 i M36 nie są w `mutate-repin-ui2f.mjs` (MUT ma M01–M34). Dowód K6 z tych mutacji nie jest odtwarzalny z repo bez ręcznego odtworzenia. Zalecane dopisanie obu wpisów do listy `MUT`.
- Nit 3: K2 „dla wszystkich scenariuszy” rozumiem jako wszystkie scenariusze z zrzutem PNG (12 z 35). Pozostałe 23 nie robią zrzutu, więc nie mają czego stabilizować. Zalecam dopisać to do README.

## 4. DO DECYZJI CZŁOWIEKA

- A. K5/K7: czy przed READY_FOR_DEPLOY wymagany jest pomiar CI po pushu w pełnej postaci (≥60 powtórzeń k2-epoka i ≥5 pełnych przebiegów, w warunkach awarii, przed/po), czy wystarcza wariant R2-5 (20/2). Lokalnie nie odtworzono awarii ani przed, ani po poprawce, więc lokalne dane nie rozstrzygają skuteczności.
- B. R2-4: czy poz. 28 (testy helperów w CI) ma wejść przed READY_FOR_DEPLOY, czy może być odłożona. Obecnie helpery nie są w CI.
- C. K1: element DOM dający różnicę pozostaje nieustalony do czasu artefaktu K4 z CI. Wymaga decyzji, czy dopuszczamy READY_FOR_DEPLOY bez tego elementu.

## 5. Sprzątanie

- Worktree FC `/tmp/claude-0/s/978716030049/scratchpad/fc-GAME-STABILNOSC-20261223-r2` i worktree bazowy (7ca13db73) usunięte; katalogi tymczasowe mutacji i cache weba usunięte.
- Logi zostają w `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/` (bramki w `gates-summary.txt`, powtórzenia w `k5-summary.txt`, mutacje w `M35-final.log`, `M36-final.log`).
- Worktree operatora `/tmp/claude-0/s/978716030049/scratchpad/wt-newgame-stab` nie zmieniono poza tym raportem.
