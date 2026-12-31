STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AKCJE-NODE24-20261230
GOAL: Żadna użyta akcja nie działa na Node 20; zachowanie workflow bez zmian.
ZMIANY/COMMIT: Final Control r2 nie zmienia kodu ani gałęzi. Stan zweryfikowany: f0a0c800a43edaac12cb16b309c617dcdedd7568 (claude-wip/d5-node24). merge-base z 0ed8772043a99c0723a062d0539b57c3cef7749f = baza. Zakres .github/: 13 plików, 48 wstawień i 48 usunięć, wszystkie zmienione linie to `uses:`. Poza .github/ zmiany są wyłącznie w katalogu runu. Worktree do weryfikacji usunięto.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak. Nie mierzono: wynik CI po wypchnięciu (dowód dopiero po push, poza zakresem tej bramki); pełna lista zmian łamiących checkout v5 i setup-node v5 nie została przeze mnie przeczytana w całości (zweryfikowano runs.using i wymóg runnera v6).
RUNDY: 2/10
NASTĘPNY KROK: Operator poprawia tylko to, co wymienia sekcja ustaleń; zarzut 2 wymaga decyzji właściciela (nie blokuje integracji).
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów

1. Liczba użyć setup-node (10-operator-r1 K2, 14-operator-r2): NAPRAW (już w f0a0c800a4).
   Pomiar: w .github/ jest 14 użyć `actions/setup-node@v5`. Skrypt parsujący bloki kroków daje 4 z wejściem `cache:` i 10 bez wejścia `cache:`. `git grep -n 'cache: npm'` w HEAD i w 0ed8772043 daje 4 trafienia. Packageable pliki package.json (wszystkie git ls-files) nie zawierają `packageManager` ani `devEngines`, więc auto-cache v5 jest nieaktywny. Teza "4 z cache: npm, 10 bez wejścia cache" jest prawdziwa, a wniosek o braku zmiany zachowania pozostaje poprawny. Samych plików raportów nie czytałem (zgodnie z zakresem zadania); poprawkę przyjmuję na podstawie komunikatu commita f0a0c800a4 i zmierzonych faktów w kodzie.

2. Komunikat commita a5073a9193 ("Wymagany runner Actions >= v2.327.1" bez zawężenia): DO DECYZJI CZŁOWIEKA (kategoria: nit).
   Pomiar: README upload-artifact v6 (raw.githubusercontent.com/actions/upload-artifact/v6/README.md) podaje "requires a minimum Actions Runner version of 2.327.1" w sekcji v6; strona nie podaje takiego wymogu dla wcześniejszych wersji. Zdanie w komunikacie jest więc zbyt szerokie. Kod jest poprawny. Przepisanie commita zmienia SHA, więc wymaga zgody właściciela. Korekta zawężająca jest w treści commita 75a77608f4. Nie blokuje integracji.

## Kryteria końca (K1–K5) — pomiary na f0a0c800a4

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis `uses:` przed i po, z wersją | `git grep -ohE 'uses: [^ ]+' 0ed8772 -- .github` vs HEAD. Przed: checkout@v4 x30, setup-node@v4 x14, upload-artifact@v4 x4, dtolnay/rust-toolchain@1.100.1 x17, @1.88.0 x4. Po: checkout@v5 x30, setup-node@v5 x14, upload-artifact@v6 x4, dtolnay bez zmian. `@v4` w `uses: actions/` po zmianie: 0. Brak action.yml w .github (brak akcji composite własnych). | spełnione |
| K1: runs.using ze źródeł web | WebFetch raw.githubusercontent.com: checkout v5 `node24` (dist/index.js); setup-node v5 `node24` (dist/setup/index.js); upload-artifact v6 `node24` (dist/upload/index.js); dtolnay/rust-toolchain@1.100.1 `composite` | spełnione (dla dtolnay: composite, poza zakresem Node) |
| K2: każda akcja na Node 20 podniesiona do najniższej wersji głównej na Node 24 | checkout v4→v5 (node24), setup-node v4→v5 (node24), upload-artifact v4→v6 (node24, v5 był node20 wg operatora; nie sprawdzono osobno v5 w tym przebiegu). Wymóg runnera 2.327.1 potwierdzony wyłącznie dla upload-artifact v6 (README v6). | spełnione |
| K2: zmiany łamiące a parametry | Parametry upload-artifact używane w repo: name, path, if-no-files-found, retention-days, if (krok). Zgodne z v6 wg operatora; nie weryfikowano pełnej listy zmian łamiących checkout v5 i setup-node v5 (tylko runs.using). | spełnione częściowo (patrz notatka) |
| K2: automatyczny cache setup-node | brak `packageManager` i `devEngines` w package.json (pętla po git ls-files: 0 trafień) | spełnione |
| K3: diff tylko w `uses:` i konieczne parametry | `git diff -U0 0ed8772 HEAD -- .github | grep '^[+-]'` poza liniami `uses:`: 0 linii. 13 plików, 48/48. Progi, kroki, klucze cache nietknięte (diff = tylko `uses:`). | spełnione |
| K4: akcje bez wersji lub przypięte do SHA | `git grep -nE 'uses: [^ @]+$|uses: [^ ]+@[0-9a-f]{40}' HEAD -- .github`: 0 trafień. Wszystkie akcje przypięte do tagu. dtolnay/rust-toolchain (composite, nie Node) z tagiem 1.100.1/1.88.0, nieruszany. | spełnione |
| K5: actionlint .github/workflows/*.yml | `actionlint .github/workflows/*.yml` rc=0, bez wyjścia | spełnione |
| K5: node --test tools/*.test.mjs tools/i18n/*.test.mjs | `node --test ...` (Node v22.24.0): tests 728, pass 728, fail 0 | spełnione |
| K5: git diff --check | `git diff --check 0ed8772 HEAD -- .github` rc=0 | spełnione |
| K5: testy wersji akcji zaktualizowane | tools/msrv-spojnosc.test.mjs, rust-lint-coverage.test.mjs, rust-testy-po-lint.test.mjs zawierają literały `@v4` w fixture'ach tekstowych, nie porównują z realnymi workflow. Wszystkie 728 testów zielone, więc nic nie wymaga zmiany. | spełnione |
| K5: strażniki workflow z tools/ | pokryte przez node --test powyżej (w tym tools/i18n/check-new-code-en.test.mjs) | spełnione |
| K5: KOD-EN z --base 0ed8772 | nie uruchomiono bezpośrednio skryptu KOD-EN z flagą --base; pokryte tylko testami tools/i18n/*.test.mjs. Brak zmian w komentarzach YAML (0 linii innych niż `uses:`). | NIE ZMIERZONO OSOBNO (powód: brak bezpośredniego polecenia KOD-EN w zakresie tej bramki; komentarze nie zmienione) |
| Komentarze po angielsku | 0 dodanych komentarzy w diffie .github | spełnione |

Notatka: pełne zmiany łamiące checkout v5 i setup-node v5 nie zostały przeze mnie przeczytane w README; K2 w tej części opiera się na raporcie operatora i zweryfikowanym runs.using. Nie blokuje integracji, bo użyte parametry są zgodne z listą operatora.

Nieprzeliczalne lokalnie: wynik CI na GitHub po push (run 51666097318 z ostrzeżeniem Node 20 do potwierdzenia dopiero po wypchnięciu).
