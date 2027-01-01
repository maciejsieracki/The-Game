# 13-final-control-r1 — R-CLAUDE-D5-TEKSTY-K04CD-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b — harnessy run-k04c-units i run-k04d-units zielone; różnice tekstu portu względem weba poprawione w porcie 1:1 jak web (pin 07d2fbd72).

ZMIANY/COMMIT: ocenione 2c57a65fab14b1a8fa619b88d46823ef501f0ed6 (gałąź claude-wip/d5-k04cd; teksty 789bc33ba1, obrona r1 2c57a65fab). Baza 606850b355 jest przodkiem (OK). Zakres 12 plików, wszystkie w allowliście: .github/workflows/frontend-v2.yml (+2 wywołania harnessów), locales/en/ui-city.ftl, locales/pl/ui-city.ftl, src-tauri/frontend-v2/src/ui/cityPanel/k04c-kultura.ts, k04d-kultura.ts, tools/dom-harness-ci-exceptions.json (−2), tools/i18n-nazwy-z-kodu.exceptions.json (+3), tools/i18n-web-divergence.json (−52), tools/i18n-plural*.test.mjs (3 pliki), katalog runu (00-dispatch.md). Brak zmian w gra/. `git diff --check` czysty. Worktree ocenny: świeży detached na 2c57a65 (usunięty po ocenie); bez cargo, bez push/merge/PR.

TESTY (wszystkie na 2c57a65, lokalnie):

Tabela kryteriów końca (dispatch 00-dispatch.md; dopisków rund brak poza „RUNDA 1/10”):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: każda różnica ma dowód z weba przy pinie 07d2fbd72; web wygrywa | `git show 07d2fbd72:gra/src/ui/cityPanel.ts`: zasięg `+${borderRadius} pierścieni` (:4072) = pl kult:zasieg; granice `pierścieni wokół miasta` (:6165) = pl kult:granice; hak `Brak danych silnika (hak getReligionState) — wartości z parametów powyżej.` (:4161) = pl kult:brak-religii; `Równowaga(W) = … (W/cap)×…` (:5081) = pl zam:wzor-rownowaga; `dalej floor(W × … / cap epoki) … (cap …)` (:5103) = pl zam:szczescie. Angielski tekst nie ma odpowiednika w webie (web nie ma en), więc en poza K1. | spełnione (pl) |
| K2: oba harnessy EXIT 0; wpisy usunięte z dom-harness-ci-exceptions.json; harnessy w CI | `node tools/dom-harness/run-k04c-units.mjs` EXIT 0, `wektory=84 zielone=84 bledne=0 jsdomErrors=0`; `run-k04d-units.mjs` EXIT 0, `wektory=80 zielone=80 bledne=0 jsdomErrors=0`. Diff: −2 wpisy w dom-harness-ci-exceptions.json; +2 wywołania w .github/workflows/frontend-v2.yml. | spełnione |
| K3: strażniki i18n i typecheck zielone; inne k04* nie gorsze niż na bazie | `npx tsc --noEmit` EXIT 0; `npm run check` EXIT 0; `npm run test:i18n` EXIT 0; `node --test`: i18n-plural-call 9/9, i18n-plural-odmiana-formatery 6/6, i18n-plural-odmiana 6/6, i18n-plural 11/11, i18n-nazwy-z-kodu-tekst 2/2, i18n-nazwy-z-kodu 3/3. Inne harnessy, baza 606850b355 vs głowa 2c57a65 (kod wyjścia): run-k04-units 2 / 2, run-k04-units-b2 2 / 2, run-k04b-units 2 / 2, run-k06a-wiring 2 / 2, run-k08a-units 0 / 0, run-k08e-wiring 0 / 0, run-k09a-wiring 0 / 0. | spełnione (porównanie po kodzie wyjścia, nie po wektorach) |
| K4: mutate-k04c-units i mutate-k04d-units czerwienią się po mutacji | `node tools/dom-harness/mutate-k04c-units.mjs`: mutacje=37 wykryte=37 niewykryte=0; `mutate-k04d-units.mjs`: mutacje=24 wykryte=24 niewykryte=0. | spełnione |

Niemierzalne lokalnie: wynik zielonego joba CI na GitHub (uruchomienie workflow nie wchodziło w zakres); zapis wyników w CI nie został sprawdzony. Pomiary CPU nie były wymagane przez kryteria.

BLOKADY: brak blokad technicznych. Jedna sprawa do decyzji człowieka (zarzut 2).

ZARZUTY:

1. NAPRAW. Teza zarzutu dotyczy stanu sprzed obrony r1 i w 2c57a65 już nie zachodzi: en/ui-city.ftl:285 to `Radius +{ $borderRadius }`, :625 to `Radius +{ $borderRadius } around the city`; nie ma już „+1 rings”. Wybrana poprawka różni się od zaproponowanej (zamiast przywrócenia selektora w en usunięto selektor w en i pl; web w pl nie ma selektora, więc to zgodne z K1). Wywołania bez borderRadiusNum: src-tauri/frontend-v2/src/ui/cityPanel/k04c-kultura.ts:68 i k04d-kultura.ts:52. Asercje en dodane w tools/i18n-plural-odmiana.test.mjs (test „K4: k04c/k04d border-ring keys, en …”): „Radius +1/+2” i „Radius +1/+2 around the city”; test przechodzi. Nota (nit, nie blokuje): en „Radius +N” to nowe sformułowanie portu bez odpowiednika w webie; do odnotowania przy integracji.

2. DO DECYZJI CZŁOWIEKA (nie wada kodu). Teza potwierdzona: tools/i18n-web-divergence.json traci 3 wpisy typu nazwa-z-kodu (k04c-kultura-brak-danych-silnika-hak, k04c-zamoznosc-w-0-karazero-dalej, k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w), których reason powołuje się na decyzję właściciela 2026-12-23, poz. 44 rejestru D5, wariant B. W tools/i18n-nazwy-z-kodu.exceptions.json dopisano wyjątki (linie 21–23). Nowe teksty pl są zgodne z webem (:4161, :5103, :5081), więc sam port 1:1 wypełnia dispatch, ale odwraca zapisaną decyzję właściciela. Dispatch mówi „bez pytania właściciela”, co nie jest zgodą właściciela — to nie zmienia decyzji rejestru. Nie blokuje oceny; przed integracją wymagane jawne potwierdzenie właściciela albo decyzja o zachowaniu wariantu B dla tych trzech kluczy.

NASTĘPNY KROK: integracja orkiestratora dopiero po potwierdzeniu właściciela w sprawie zarzutu 2 (poz. 44, wariant B dla 3 kluczy). Zarzut 1 nie wymaga kolejnej rundy. Zielony job CI na GitHub do sprawdzenia po integracji.

DEPLOY/PUSH: NIE WYKONANO
