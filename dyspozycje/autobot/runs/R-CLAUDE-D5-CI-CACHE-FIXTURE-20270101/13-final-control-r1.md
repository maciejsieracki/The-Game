STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-FIXTURE-20270101
GOAL: Poz. 218: skrócić job Fixture generators przez cache pinów webowych; pomiar przed i po (K1–K3 z 00-dispatch.md). Baza 993da216e1432056c2a3d0e19ab3f1141bf55ec6.
ZMIANY/COMMIT: Stan zweryfikowany na d994e88850625e13ffdaaeeb88d1e9bd2c5a96bc (gałąź lokalna claude-wip/d5-cfix; NIE na origin wip). Zakres vs merge-base 993da216: .github/workflows/tools-testy.yml, tools/fixtures-generatory.mjs, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, katalog runu — wszystko w allowliście (.github/**, tools/**, katalog runu). Poza allowlistą: 0 plików. gra/: 0 zmian. git diff --check: rc 0.
TESTY (ponownie zmierzone przez FC, worktree fc-I-CACHE-FIXTURE-20270101-r1 @ d994e88):
  - node --test tools/*.test.mjs: tests 819, pass 819, fail 0 (zgodne z raportem Operatora).
  - node --test tools/i18n/*.test.mjs: tests 135, pass 135, fail 0.
  - actionlint .github/workflows/tools-testy.yml: rc 0.
  - git diff --check 993da216..HEAD: rc 0.
  - node tools/i18n/check-new-code-en.mjs --base 993da216e1432056c2a3d0e19ab3f1141bf55ec6 --mode error: 0 hit, 0 warning, 121 in-scope added lines w 4 plikach (raport Operatora podaje 83 linie — liczba nieaktualna, wynik 0 trafień zgodny).
  - Cargo / npm build / Tauri: nie uruchamiano (brak zmian w Rust i w gra/); brak CARGO_TARGET_DIR.

## Weryfikacja zarzutów (punkt po punkcie)

1. K1 brak dowodu — NAPRAW (wykonane).
   Sprawdzone: 10-operator-r1.md istnieje w d994e88. Tabela kroków zgodna z gh api (jobs, started_at/completed_at):
   - run 53162329606: checkout 42 s, Playwright/Chromium 30 s, Reproduce 148 s, cały job 227 s — zgodne.
   - run 53164479143: checkout 45 s, Playwright/Chromium 44 s, Reproduce 117 s, cały job 214 s wg timestampów (raport: 213 s — różnica 1 s, nit); setup-node 3 s zgodne, Set up job/cache: raport 2 s/1 s, timestampy 1 s/1 s (nit).
   Udział pinów w Reproduce: pomiar lokalny, artefakt istnieje (/tmp/claude-0/s/978716030049/scratchpad/measure/result.txt: miss wall_ms=87896, hit wall_ms=274; skrypt measure-pins.mjs używa 4 pinów zgodnie z PIN_NAMES w tools/fixtures-repro.mjs). Wynik nie został ponownie uruchomiony przez FC (koszt ~90 s sieci), przyjęty na podstawie artefaktu i zgodnego logu.
   Mediana PRZED 233 s: zweryfikowana — mediana 6 ostatnich zielonych runów workflow na rust-port-wip przed zmianą cache (53164479143, 53162329606, 53160257204, 53156175425, 53155771787, 53155687755 = 214, 227, 241, 240, 239, 207 s) = (227+239)/2 = 233 s. Zgodne z raportem. Wartość 218 s z 00-dispatch pochodzi z innego zbioru (raport to opisuje).
   DEFEKT RESZTKOWY (do naprawy, patrz findings): 10-operator-r1.md linia 38 — zdanie „Wcześniejsze »79 s z 148 s« (runda 1) to ten sam rodzaj pomiaru lokalnego z innego przebiegu” twierdzi proweniencję pomiaru, której nie ma w repo ani w raportach; nie ma artefaktu, a 79 s nie zgadza się z 87.9 s z artefaktu. Zdanie trzeba usunąć albo oznaczyć jako niezweryfikowane.
   Linia 29: „próbka 2 z 6 przebiegów… (run 53155331541 i pozostałe 3 …)” — wewnętrznie niespójne (wymienione 4 runy, nie 6); nit.

2. YAML „Measured locally … 79 s of the 148 s” — NAPRAW (wykonane w YAML).
   Sprawdzone: grep „Measured locally” w .github/ tools/ runs/ — jedyny trafienie to .github/workflows/frontend-v2.yml:462 (inny, wcześniejszy komentarz, poza zakresem tego tematu) i cytat w raporcie 10-operator-r1.md:58. tools-testy.yml nie zawiera już zdania. Zob. residual w pkt 1.

3. K2 brak procedury pomiaru — NAPRAW (wykonane).
   Sprawdzone: 10-operator-r1.md sekcja K2 zawiera warunki, przebiegi miss i 2×hit, metryki (krok Reproduce i cały job z started_at/completed_at), kontrolę trafienia w logu i porównanie z PRZED. Brak szacunku skrócenia w kodzie i YAML. Procedura jest wykonalna; pomiar PO nie jest wykonany (wymaga wejścia na wip i CI — poza zakresem agenta).

4. fetchPins trafienie bez kontroli tar — NAPRAW (wykonane).
   Sprawdzone: tools/fixtures-repro.mjs:406 — trafienie wymaga isNonEmptyFile i isReadableTar (tar -tf); zapis przez `${cached}.partial` + rename (linie 420–422). Test „pin cache: a non-empty cache file that is not a tar is fetched again and repaired” (fixtures-repro.test.mjs:543) przechodzi w pełnym biegu 819/819.
   Nit: komentarz w linii 392 mówi „a truncated file is fetched again”, ale test sprawdza tylko plik nie-tar, nie ucięty tar. Przy nieskompresowanym tarze `tar -tf` na ucięciu zwykle zwraca błąd, lecz to nie jest pokryte testem. Do doprecyzowania w komentarzu albo w teście (nit, nie blokuje).

5. Trafienie pomija git cat-file -e — NAPRAW (komentarz dodany).
   Sprawdzone: tools/fixtures-repro.mjs:391–395 uzasadnia pominięcie: plik cache powstaje dopiero po udanym git archive danego SHA (linie 418–422), a archiwum bez tokenu (withoutPinToken). Teza zgodna z kodem.

6. Checkout 45 s i Playwright/Chromium nie objęte cache — ODDAL (uzasadnienie przyjęte).
   Sprawdzone: krok Playwright zawiera apt-get update (tools-testy.yml:259), więc cache przeglądarki nie skraca całego kroku bez cache apt; brak pomiaru zysku jest jawnie przyznany w raporcie, a K1 wymaga cache tylko tam, gdzie skraca. Checkout to actions/checkout bez cache. Kandydat na osobny temat po pomiarze — zapisane w raporcie.

## Kryteria końca (K1–K3 z 00-dispatch.md; w wątku nie ma dopisków rund poza „Runda 1/10”)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: rozbicie czasu PRZED na kroki z gh api (checkout, apt, Chromium, reprodukcja) | gh api repos/maciejsieracki/The-Game/actions/runs/{53162329606,53164479143}/jobs (started_at/completed_at kroków): tabela w 10-operator-r1.md zgodna z timestampami (różnice ≤1 s) | spełnione |
| K1: cache tylko tam, gdzie faktycznie skraca; apt i reprodukcja bez zmiany zakresu | diff 993da216..HEAD: cache dodany tylko dla pinów (fetchPins), zakres testów i apt bez zmian; uzasadnienie braku cache dla checkout/Playwright w raporcie | spełnione (zysk pinów = pomiar lokalny, zob. pkt 1) |
| K2: akcje przypięte po SHA | grep actions/cache@ w .github/workflows: nowy krok używa caa296126883cff596d87d8935842f9db880ef25 # v5, ta sama SHA co dwa istniejące kroki | spełnione |
| K2: te same sprawdzenia i wyniki bajtowe; żaden krok testowy nie pominięty przy trafieniu | diff: trafienie zmienia tylko źródło archiwum pinu (copyFile zamiast git fetch); cat-file pominięty świadomie (pkt 5); pełne tools/*.test.mjs 819/819 | spełnione |
| K2: strażniki CI zielone z kontrolą negatywną, jeśli dodawane | Nie dodano strażnika CI w YAML; kontrola negatywna to testy jednostkowe (pusty plik, nie-tar) — 819/819 pass | spełnione (nie dotyczy strażnika CI) |
| K2: pomiar PO dopiero po wejściu na wip — opisać, nie podawać szacunku jako pomiaru | 10-operator-r1.md sekcja K2: procedura opisana; w kodzie/YAML brak szacunku skrócenia (po usunięciu zdania) | spełnione (z residuum pkt 1, linia 38) |
| K3: wszystkie tools/*.test.mjs zielone osobno | node --test tools/*.test.mjs: 819 pass, 0 fail | spełnione |
| K3: tools/i18n/*.test.mjs zielone osobno | node --test tools/i18n/*.test.mjs: 135 pass, 0 fail | spełnione |
| K3: actionlint 0 | actionlint .github/workflows/tools-testy.yml: rc 0 | spełnione |
| K3: git diff --check czysto | git diff --check 993da216..HEAD: rc 0 | spełnione |
| K3: bramka języka 0 trafień | check-new-code-en.mjs --base 993da216 --mode error: 0 hit, 0 warning | spełnione |
| K2: strażniki CI zielone na wip (CI run tego commitu) | Nie da się zmierzyć przed integracją: d994e88 nie jest na origin/wip (git merge-base --is-ancestor = nie), a agenci nie pushują i nie odpalają CI (granica dispatchu) | NIEMIERZALNE — powód: brak pusha/CI przed integracją |
| K2 / cel GOAL: skrócenie joba (pomiar PRZED/PO) | PRZED: mediana 233 s z 6 runów (zweryfikowana); PO: nie do zmierzenia przed wejściem na wip | NIEMIERZALNE przed integracją — powód: pomiar PO wymaga CI na wip |

## Orzeczenia per zarzut
1. NAPRAW (wykonane; residuum do usunięcia: linia 38 i linia 29 raportu Operatora).
2. NAPRAW (wykonane w YAML; komentarz frontend-v2.yml:462 poza zakresem).
3. NAPRAW (procedura K2 obecna).
4. NAPRAW (kod i test obecne; nit: komentarz o ucięciu pliku niepokryty testem).
5. NAPRAW (komentarz obecny i zgodny z kodem).
6. ODDAL (uzasadnienie przyjęte; kandydat na osobny temat po pomiarze).

## Werdykt
PASS-WITH-NOTES. Kod i YAML są poprawne i w allowliście; testy i bramki zielone; baza 233 s zweryfikowana z gh api. Wada wymagająca kolejnej rundy (tylko edycja raportu, bez zmian kodu): nieudokumentowana proweniencja „79 s z innego przebiegu” w 10-operator-r1.md linia 38 i niespójna liczba „2 z 6 przebiegów” w linii 29. Nity: czas 213 vs 214 s i setup-node/cache 2 vs 1 s w tabeli K1; liczba linii bramki 83 vs 121; komentarz o ucięciu tara bez testu.

BLOKADY: K2 pomiar PO i CI green na wip — niemierzalne przed integracją (brak pusha, zakaz rerunów przez agenta). Ta sama blokada dotyczy procedury po integracji.
RUNDY: 1/10
NASTĘPNY KROK: Obrona r1 (tylko raport 10-operator-r1.md, bez zmian kodu): usunąć lub oznaczyć jako niezweryfikowane zdanie w linii 38 o „tym samym rodzaju pomiaru z innego przebiegu”, poprawić „2 z 6” w linii 29, zaktualizować czas 214 s i liczbę linii bramki; ewentualnie doprecyzować komentarz w tools/fixtures-repro.mjs:392 (truncation) albo dodać test. Po tym: ponowny Evaluator/FC lub integracja orkiestratora; pomiar PO wg procedury K2 po wejściu na wip.
DEPLOY/PUSH: NIE WYKONANO
