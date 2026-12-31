> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# FC r2: R-CLAUDE-D5-FRONT-TEST-OOM-20261230 (stan 1fdc6f7f5c5105c72467146729a7237f54f82d1e)

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230
GOAL: Pełny przebieg testów frontendu bez braku pamięci na tej maszynie, a plik main.newgame-error.test.mjs zużywa rozsądną ilość pamięci. Przyczyna usunięta, nie limit podniesiony.

ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Wytwór oceniany: gałąź claude-wip/d5-front-oom, stan 1fdc6f7f5c5105c72467146729a7237f54f82d1e. Merge-base z bazą 16de03b37 = baza. Zakres diffu (base..1fdc6f7): src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (+4/−1, bez zmian w testach) oraz katalog runu. Zgodne z allowlistą. gra/ nietknięte. Zmiana w fixture: linie 156–158 komentarz, linia 160 `urlAsHash: true` w wywołaniu bundle. Brak zmian w NODE_OPTIONS, --max-old-space-size i w pliku testu.

TESTY (K1: każde kryterium z dispatchu zmierzone ponownie na 1fdc6f7):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| M1 PRZED/PO szczyt RSS pliku osobno | `python3 -I fc-r2-rss.py node --test src/main.newgame-error.test.mjs` (fc-r2-rss.py: resource.getrusage(RUSAGE_CHILDREN).ru_maxrss). Baza 16de03b37: 21/21, rc0, maxrss 5101 MB i 5094 MB (2 przebiegi), wall 82–90 s, user 82–83 s. PO 1fdc6f7: 21/21, rc0, maxrss 706 MB i 687 MB, wall 13.3 s, user 12 s. | spełnione |
| M1 szczyt RSS w pełnym przebiegu PRZED/PO | Pełny przebieg 87 plików (patrz M4): baza maxrss 5170 MB, user 345 s, wall 172 s; PO maxrss 707 MB, user 275 s, wall 179 s. Warunki te same (ta sama maszyna). | spełnione |
| M2 przyczyna plik:linia | Zmiana jedynej opcji: viewRefresh.fixture.mjs:160 (urlAsHash) przy bundle w :159–162; źródło bazowe: tools/dom-harness/build.mjs:68 (base64 dla glob) i :127–133 (urlAsHash, sha256 dla ?url). Obraz hero-intro.png trafia do bundla przez newGameFlow.ts:51 (`?url`), gdy bootMain ma realWizard: true (main.newgame-error.test.mjs:66). Parse5 składa atrybut znak po znaku: node_modules/parse5/dist/tokenizer/index.js:1606. Efekt jednej zmiany opcji: maxrss 5101 → 687–706 MB. | spełnione (przyczyna w harnessie testowym, nie w kodzie aplikacji) |
| M2 „czy dzieje się to także u gracza” | Kod aplikacji nie był zmieniany i przyczyna leży w bundlerze testowym. Nie uruchamiano natywnej aplikacji Tauri (granice). | niemierzalne w tym zakresie, z powodu: granica „bez uruchamiania Tauri”; odpowiedź wynika z lokalizacji przyczyny |
| M3 PRZED/PO, 21 testów, asercje bez zmian | main.newgame-error.test.mjs nie zmieniony (pusty diff). Pojedynczy przebieg PO: tests 21, pass 21, fail 0. Baza: 21/21. Żaden test nie usunięty ani pominięty (818 testów w obu stanach, 5 pominiętych w obu). | spełnione |
| M4 pełny node --test z listą z frontend-v2.yml zielony, z liczbą testów | Lista: `find src tools -name '*.test.mjs' \| sort` (frontend-v2.yml:138, identyczne w bazie 16de03b37), `node --test` na 87 plikach (yml:145). PO: tests 818, pass 813, fail 0, skipped 5, rc0. Baza: 818 / 813 / 0 / 5, rc0. | spełnione |
| M5 mutacje czerwienieją (≥3) | Ma: newGameError.ts:82 `if (event.repeat)` → `if (false)`: 19/21, fail 2. Mb: :46 prefiks kodu w technicalText → `return text`: 16/21, fail 5. Mc: :104 `focus: () => button.focus()` → `() => undefined`: 9/21, fail 12. Po każdej mutacji przywrócono kopię pliku, `cmp` OK, git status czysty. | spełnione (3 z 3) |
| M6 typecheck | `npm run typecheck` w src-tauri/frontend-v2: rc0 | spełnione |
| M6 check | `npm run check`: rc0 (verify-port-completeness: bez_wpisu=0; verify-repin-r4-exclusions: niezgodnych=0) | spełnione |
| M6 KOD-EN z --base 16de03b37 | `node tools/i18n/check-new-code-en.mjs --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5 --mode error`: rc0, 0 trafień, 4 dodane linie w zakresie w 1 pliku | spełnione (liczba linii: patrz uwaga 3) |
| M6 git diff --check | `git diff --check 16de03b37 1fdc6f7` rc0; `git diff --check` w worktree rc0 | spełnione |
| Reguła przeciw samooszukiwaniu | Plik testowy nietknięty, liczba asercji i przypadków bez zmian (21 w obu stanach). Zmiana to opcja bundlera, nie wyłączenie testu. | spełnione |
| Zakaz podnoszenia --max-old-space-size i dzielenia pliku | Brak takich zmian w diffie (tylko fixture), plik nie podzielony. | spełnione |
| Pozostałe pliki bootMain zielone | main.viewRefresh.test.mjs 8/8 (PO) i 8/8 (baza); main.viewRefresh.error.test.mjs 1/1 i 1/1; main.newgame-reopen.test.mjs 11/11 i 11/11. | spełnione |
| Granice: gra/ nietknięte, bez merge/PR/push, bez Cargo | Diff bez gra/; Cargo nie uruchamiano; nie pushowano ani nie mergowano. | spełnione |
| Procedura naprawcza / limit rund | Runda 2/5, bez LIMIT-5-EXCEEDED. | spełnione |

Kryteria niemierzalne osobno: „czy dzieje się to także u gracza” (M2) wymaga uruchomienia aplikacji, której ten krok nie uruchamia (granica: bez natywnej Tauri). Odpowiedź o lokalizacji przyczyny jest w tabeli.

Dodatkowe pomiary (poza K1, dla weryfikacji tez zarzutów):
- Limit sterty na tej maszynie: node v22.24.0, heap_size_limit = 8240 MB (16 GB RAM, 4 rdzenie). Przy tym domyślnym limicie baza przechodzi pełny przebieg (818/813, rc0, maxrss 5170 MB). Brak OOM przy domyślnym limicie tutaj nie został odtworzony.
- OOM odtworzony przy `NODE_OPTIONS=--max-old-space-size=2048`, plik osobno: baza 16/21, FATAL „JavaScript heap out of memory”, rc1, maxrss 2138 MB, wall 100 s. PO 1fdc6f7: 21/21, rc0, maxrss 708 MB, wall 12.3 s.
- Bundle po zmianie, warunki bootMain (alias stub dla newGameFlow): brak data URL obrazów w grafie bootMain z aliasem. Bundle bez aliasu (realWizard): jeden obraz `image/png;sha256` (hero-intro w chunku newGameFlow). Pozostają 45 base64 JPEG z glob portretów (leaderPortraits.ts:176, build.mjs:68, poza urlAsHash), łącznie ok. 595 700 znaków w chunk-HPLT5B2D.js.
- Wycieki tymczasowe: po przebiegach (w tym po przerwanym OOM) zostało 76 katalogów /tmp/main-refresh-* (ok. 300 MB). Usunięte przez rm -rf w tej sesji. Sprzątanie idzie tylko przez test.after, a przy SIGKILL nie działa.

ZARZUTY (numer = numer zarzutu z dispatchu do FC):
1. NAPRAW (wykonane w 1fdc6f7). Blok `//` i `earlierWindows`/`releaseEarlierImages` usunięte: grep = 0 trafień. JSDoc bootMain kończy się w linii 27 (`*/`), linia 28 to `export async function bootMain({`. Zgodne z zarzutem.
2. NAPRAW (wykonane w 1fdc6f7). urlAsHash: true w bootMain, viewRefresh.fixture.mjs:160. Pomiary zgodne z odpowiedzią (patrz tabela M1/M2). Korekta faktu w zarzucie: hero-menu.png NIE trafia do bundla bootMain (mainMenu.ts nie jest w grafie main.ts; w bundlu jest tylko hero-intro.png, 2.72 MB jako base64). Odnotowane w uwadze 2.
3. DO DECYZJI CZŁOWIEKA. Nośnik residuum (ok. 15 MB na test) nie został zidentyfikowany i w tej rundzie nie był mierzony ponownie. Kandydat 45 base64 JPEG (glob, poza urlAsHash) jest realny, ale to ok. 0.6 M znaków, więc nie wyjaśnia residuum ok. 15 MB na test. Szczyt pliku po poprawce: 687–708 MB (decyzja, czy to rozsądne, należy do właściciela). Wypowiedź „przyczyna usunięta” nie jest weryfikowana przeze mnie w raportach (katalogu raportów nie czytam w tym kroku); komentarz w kodzie (fixture:156–158) mówi o skutku i źródle, nie o „usunięciu przyczyny” i jest zgodny z pomiarem.
4. ODDAL. frontend-v2.yml:138 (`files_list=$(find src tools -name '*.test.mjs' | sort)`) i :145 (`node --test "${files[@]}"`) są takie same w 16de03b37 i w 1fdc6f7. Find daje 87 plików, w tym src/main.newgame-error.test.mjs. Krok uruchamia wszystkie 87. Wzmianka o 8 plikach dotyczy innych kroków (yml:156 web-pins, yml:227 testdata-gen), nie tego kroku. Etykieta „lista jak w frontend-v2.yml (87 plików)” jest poprawna.

UWAGI (nieblokujące, bez rundy):
- Uwaga 1 (premisa OOM): raport i dispatch mówią o OOM „przy domyślnym limicie Node”. Na tym hoście domyślny limit to 8240 MB i baza go przechodzi. Reprodukcja to limit 2048 MB (baza 16/21, OOM, 2138 MB). Raport powinien podać limit reprodukcji, a nie „domyślny”. Kod poprawki działa przy obu limitach.
- Uwaga 2 (komentarz fixture:156): „the hero images (about 2.7 MB each as base64)” w liczbie mnogiej. W bundlu jest jeden obraz, hero-intro.png (2.7 MB base64). Poprawka czysto redakcyjna.
- Uwaga 3 (KOD-EN): checker zgłasza 4 dodane linie w zakresie w 1 pliku, nie 15 jak podawał raport. Kryterium (0 trafień, rc0) spełnione. Liczbę w raporcie należy poprawić lub wyjaśnić.
- Uwaga 4 (pozostałe base64): 45 portretów JPEG w glob nadal trafia jako base64 do bundla (build.mjs:68). Nie jest częścią tej przyczyny. Może być przedmiotem osobnego tematu, jeśli pojawi się kolejny ciężki plik.

NASTĘPNY KROK: Właściciel rozstrzyga zarzut 3 (rozsądność szczytu ok. 700 MB oraz nośnik residuum). Poza tym wytwór może wejść do integracji w stanie 1fdc6f7 po decyzji właściciela (integracja i READY_FOR_DEPLOY nie są w gestii FC).

DEPLOY/PUSH: NIE WYKONANO
