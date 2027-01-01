STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series run-k06a..k09b i run-tile-yield czerwone na liście wyjątków dom-harness mają być zielone, wpięte w CI bez wyjątku, z mutacją czerwieni i jawną tabelą odstępstw opartą o rejestr tools/i18n-web-divergence.json.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Mierzony stan: 97ce5fabe427e3d3706f3dc425f38932390a5650 (gałąź claude-wip/d5-hkb), 20 commitów ponad bazę 741eb94f04. Zakres względem bazy: 26 plików w src-tauri/frontend-v2/tools/** (allowlista), .github/workflows/frontend-v2.yml (allowlista), katalog runu (allowlista). Poza allowlistą: brak. Zmiany w gra/: brak (git diff pusty). Zmiany w src-tauri/frontend-v2/src i locales/: brak (port nie zmieniony, zgodnie z rejestrem). git diff --check 741eb94f04 HEAD: czysto.
TESTY:
- npm run check (frontend-v2, npm ci w worktree FC): EXIT 0.
- actionlint .github/workflows/frontend-v2.yml: EXIT 0.
- node --test $(find src tools -name '*.test.mjs') (103 plików): 1003 testów, 995 pass, 1 fail, 7 skipped. Jedyny fail: src/i18n/perf-report-pl-en.test.mjs:68 („PL: header, pl-PL date and build stamp”): regex /Data: \d{2}\.\d{2}\.\d{4}/ nie pasuje do „Data: 1.01.2027” (pl-PL nie dopełnia dnia zerem w dniach 1-9; dzisiaj 2027-01-01). Plik testu i src/i18n nieruszone od bazy 741eb94f04 — wada sprzed tematu, zależna od daty. Poza tools/*.test.mjs (tools: 0 fail).
- npm run typecheck:harness: EXIT 0. npm run typecheck: EXIT 0.
- 28 harnessów K-series z CI (kroki „K-series harnesses” batch A i B, piny edb8fb56 i 9b019a7d8 wyeksportowane git archive): wszystkie EXIT 0.
- run-tile-yield.mjs (lokalny google-chrome): EXIT 0, „OK: panel rows 6, icons 13 x 16px, errors 0”.
- Mutacje (skrypty z tools/dom-harness, EXIT 0 = baseline zielony i wszystkie mutanty zabite lub nazwane):
  mutate-k08d-wealth 16/16 zabite (pola harness-only 10/10); mutate-k08d-handel 6/6 + 11/11; mutate-k08d-wiring 21/21; mutate-k08e-units 12/12; mutate-k08e-wiring 15/15; mutate-k07b-units przezyte 0; mutate-k07a-keys zabite 77, przezyte 0; mutate-k07a-units zabite 65, przezyte 2 (obie w mutate-k07a-przezycia.json z powodem); mutate-k08c-literals zabite 20, przezyte 19 (wszystkie w mutate-k08c-przezycia.json, klucz owned, z plik:linia; plus 1 w praca, równoważny CSS); mutate-k06a-wiring zabite 10, przezyte 0; mutate-k06a-units zabite 29, przezyte 0; mutate-k06b-units EXIT 0; mutate-k09a-units zabitych 42/42 (1 NIE_ZMIERZONO wykluczony z powodem); mutate-k07a-keys EXIT 0.
- Rejestr: tools/i18n-web-divergence.json vs 741eb94f04: 0 usuniętych wpisów, 3 nowe (k08d-wealth-rownowaga-w, k08d-wealth-pula-wplyw-z-daninalblgen, k08d-wealth-cap-w-1-pula), 90 zmienionych wyłącznie w polu reason (key, lang, kind, webValue, value bez zmian). Pola reason cytują REJESTR-RUST.md:4233 (sekcja „2026-12-23 — decyzje właściciela”, pozycja 4: D5-41 → D5-44, wariant B) — cytat zweryfikowany.
- dom-harness-ci-exceptions.json: usunięte 15 wpisów K-B (k06a-units, k06a-wiring, k06b-units, k07a-units, k07b-units, k08b-rail, k08b-title, k08b-title-pin, k08c-owned-purchase-pin, k08c-praca-pin, k08d-handel-pin, k08d-religia-pin, k08d-wealth-pin, k08e-pin, k09a-pin). Każdy z 28 harnessów K-series jest w workflow (linie 214-258) i nie ma wyjątku.

MIERZENIE KRYTERIÓW (K1, dispatch i dopiski r3, r5, r6, r9):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista czerwonych harnessów K-B z przyczyną | stan początkowy wg wpisów exceptions (15 wpisów K-B, plik:linia w treści wpisów); stan obecny: 0 czerwonych K-B (28/28 EXIT 0, tile-yield EXIT 0) | spełnione |
| K2: naprawione wpięte w CI bez wyjątku | grep workflow: 28 harnessów K-series w krokach (linie 214-258) + run-tile-yield (linia 287); brak wpisów K-B w dom-harness-ci-exceptions.json | spełnione |
| K2: mutacja czerwieni | patrz sekcja TESTY (mutate-*); survivorów bez powodu: 0 | spełnione |
| K3: npm run check | EXIT 0 | spełnione |
| K3: tools tests | node --test na 103 plikach: fail tylko w src/i18n (data-zależny, wada sprzed tematu); tools/*.test.mjs 0 fail | spełnione (dla tools/*); uwaga dla CI |
| K3: actionlint | EXIT 0 | spełnione |
| K3: git diff --check | rc 0 | spełnione |
| r3: tools/*.test.mjs 0 fail | patrz wyżej | spełnione |
| r3: wszystkie wpięte harnessy K-series EXIT 0 | 28/28 EXIT 0 | spełnione |
| r3: mutacja tekstu objętego tabelą i spoza tabeli czerwieni | mutate-k08d-wealth 16/16, mutate-k08d-handel 17/17, mutate-k08e-units 12/12 zabite | spełnione |
| r3: k08c-literals domknięte lub nazwane | 20 zabite, 19 przeżyć z powodami w mutate-k08c-przezycia.json, 1 równoważny (praca) | spełnione |
| r5: k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin EXIT 0 i w CI | EXIT 0 ×4, linie CI 252-255 | spełnione |
| r5: mutacja liczby, zmiennej i tekstu poza rejestrem czerwieni | mutate-k07b-units przezyte 0; mutate-k08d-wealth (pola 10/10); mutate-k08d-handel 11/11; mutate-k08e-units 12/12 | spełnione (na poziomie skryptów mutacyjnych) |
| r6: run-k08d-wealth-pin EXIT 0 i w CI | EXIT 0; CI linia 255 | spełnione |
| r6: wpisy wealth z decyzją poz. 44 w reason, port bez zmian | 3 nowe wpisy, reason zawiera REJESTR-RUST.md:4233; git diff 741eb94f04 HEAD -- src-tauri/frontend-v2/src locales: puste | spełnione |
| r6: mutacja spoza rejestru czerwieni | mutate-k08d-wealth 16/16 zabite | spełnione |
| r9: 19 przeżyć k08c-owned z nazwanym powodem | mutate-k08c-przezycia.json: owned = 19 wpisów z plik:linia; mutacje 20 zabite, 19 przeżyte zgodnie z rejestrem | spełnione |
| r9 pkt 1: „Procent równowagi” = zastosowanie D5-44 wariant B | REJESTR-RUST.md:4233 (pozycja 4) potwierdzone; etykieta w locales/pl/ui-city3.ftl:308 bez zmian | spełnione |
| Zakres: gra/ nietknięte, bez build/dev w gra/ | git diff 741eb94f04 HEAD -- gra/: puste; nie uruchamiano npm run build/dev w gra/ | spełnione |
| Nie mierzone w tym FC | wynik zdalnego CI na GitHub (brak dostępu do runu); mutacje nie są wpięte w CI (poz. 112 HARNESS-MUTACJE-CI, nieblokujące wg r9) | nie mierzone, z powodem |

ZARZUTY: brak zarzutów w tej rundzie (pole „Zarzuty do rozstrzygnięcia” puste). Nic do rozstrzygania per numer. Zgodnie z §3c pkt 2 brak odpowiedzi na zarzuty nie występuje.

NOTATKI (nieblokujące dla tego tematu):
1. Wada sprzed tematu, poza allowlistą: src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:68 zakłada dwucyfrowy dzień w dacie pl-PL; w dniach 1-9 miesiąca test jest czerwony. Na CI krok „Testy frontend-v2” uruchamia ten plik, więc zielony stan gałęzi zależy od daty. Nie blokuje zakresu K-B; wymaga osobnego tematu (poprawka testu albo kodu) z własną allowlistą.
2. Poza zakresem K-B, nadal na liście wyjątków (dom-harness-ci-exceptions.json): run-k01a, run-k01b, run-k02-styles, run-k03-units, run-k04b-units, run-k04c-units, run-k04d-units, run-k05a-units, run-k05b-dto, run-k05b-units oraz harnessy P5/REPIN (run-c4, run-cycles, run-level1a/2, run-repin-*). Należą do innych tematów (D5-169/170/171/172 i kolejne).
3. Mutacje K-series nie są wpięte w CI (poz. 112 HARNESS-MUTACJE-CI). Zgodnie z r9 nieblokujące.
4. Pozostałe pliki z prefiksem /fc-mut-*.log utworzone w katalogu głównym przez pomyłkę ścieżki w skrypcie mutacji FC (poza scratchpadem). Usunięcie zablokowało zabezpieczenie przed masowym usuwaniem; do ręcznego usunięcia przez właściciela (ls /fc-mut-*.log).
5. Worktree FC (fc-SS-CZERWONE-K-B-20261231-r9) usunięty. Worktree tematu wt-hkb nietknięty.

NASTĘPNY KROK: orkiestrator: integracja zgodnie z obiegiem po Final Control (bez push/merge/PR z tego etapu). Sprawa 1 (data-zależny test) zgłoszona jako osobny temat; nie blokuje.
RUNDY: 9/10 (FC r9).
DEPLOY/PUSH: NIE WYKONANO.
