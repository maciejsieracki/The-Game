# 13 — Final Control, runda 1/5 — R-CLAUDE-D5-I18N-HARNESS-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-HARNESS-CI-20261223
GOAL: frontend-v2.yml uruchamia harness:i18n i typecheck:harness, więc regresja przełączania języka czerwieni CI.
ZMIANY/COMMIT: Ocena stanu fbebf5cf6661b0b7b0d51906e0b39957f1d23e8a (gałąź claude-wip/d5-i18n-harness-ci), świeży worktree FC (detached), usunięty po ocenie. Baza 97f674600 jest przodkiem stanu (merge-base = baza). Zakres względem bazy: `.github/workflows/frontend-v2.yml` +13/−0 (commit 09f1b2f0c); katalog runs/ tematu: 00-dispatch.md +43/−0 (bb649852a), 10-operator-r1.md +27/−0 (09f1b2f0c); fbebf5cf6 zmienia 1 linię w runs/ (+1/−1). Poza allowlistą: brak. Zmian kodu poza workflow: brak. FC niczego nie commitował ani nie zmieniał w gra/.
TESTY: patrz tabela K1 poniżej. Pomiary po `npm ci --no-audit --no-fund` z package-lock (53 pakiety), Node v22.24.0, npm 10.9.9. Maszyna współdzielona, obciążenie ~8 na 4 rdzeniach (inne tematy); czasy podane w tych samych warunkach.
BLOKADY: K7 nie jest mierzalne przed pushem (agenci nie pushują i nie uruchamiają reruns CI) — wymienione osobno w tabeli. Zakres FC nie obejmuje czytania katalogu raportów: rozstrzygnięcie zarzutu 1 opiera się na treści commita fbebf5cf6, jego diffstacie (1+/1−) i fakcie z dispatchu (00-dispatch.md w bb649852a ma 0 wystąpień `Co-Authored-By`, a plik nie zmienił się do HEAD).
RUNDY: 1/5

## Rozstrzygnięcie zarzutów

1. NAPRAW (naprawione w fbebf5cf6). Teza zarzutu potwierdzona: dispatch nie zawiera linii `Co-Authored-By` (grep = 0 w bb649852a i w HEAD). Raport operatora twierdził błędnie, że dispatch wymagał dosłownej linii `Co-Authored-By: Claude <noreply@anthropic.com>`. Korekta jest w fbebf5cf6, zmienia jedną linię raportu. Trailer commita 09f1b2f0c to `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: …`, zgodnie z atrybucją konfiguracji sesji. Kod i workflow bez zmian.

2. ODDAL. Zarzut nie wskazuje wady, tylko teza o braku wad kodu w zakresie tematu. Teza potwierdzona: zakres = allowlista (sprawdzone numstatem), a K1–K6 spełnione (tabela). Nic do naprawy.

## K1 — tabela kryteriów końca (pomiar na fbebf5cf6)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: kroki harnessu po `npm ci`, przed Playwright; bez continue-on-error | `cat -n .github/workflows/frontend-v2.yml`: `npm ci` (l.52) → „Harness i18n” `npm run harness:i18n` (l.78) → „Typecheck harnessu” `npm run typecheck:harness` (l.81) → „Mutacje” `npm run harness:i18n:mutate` (l.86) → „Instalacja Playwright” (l.88). Parser YAML (python yaml): 12 kroków, żaden z `continue-on-error`. | spełnione |
| K2: paths obejmują wszystko, co harness czyta; nic nie dopisano | Harness czyta: `src-tauri/frontend-v2/**` (src, tools/dom-harness, tsconfig, package.json), `locales/**` (i18n-panels.mjs:39 `../../locales`), `rust-port/engine/data/ui-params.json` (i18n-panels-catalog.ts:12 `../../../../rust-port/...`). Grep po harnessie i src: brak odwołań poza tymi trzema (brak playwright/chromium/absolutnych ścieżek). W workflow te trzy wpisy są w pull_request.paths (l.6, 8, 9) i push.paths (l.13, 15, 16). Empirycznie: kopia z mutate (src/, wejście i katalog harnessu, ui-params.json, locales/) daje we wszystkich 7 przebiegach wynik runnera „czerwony” (kod 1, nie 2), czyli sceny się wykonują. Diff workflow względem bazy: 0 usuniętych linii. | spełnione |
| K3: lokalnie na czystym `npm ci`: wynik i czas; bez przeglądarki i bez plików spoza checkoutu | `npm run harness:i18n`: WYNIK: PASS, 11 scen, `czas: wall 3038 ms, CPU 1854 ms` (budżet 60000 ms), real 4.36 s, exit 0. `npm run typecheck:harness` (tsc): exit 0, real 5.0 s. Brak zależności od przeglądarki (grep 0). Worktree po czystym checkoucie: `git status --porcelain` puste (poza ignorowanym node_modules), więc nic spoza repo. | spełnione |
| K4: dowód czerwieni: `harness:i18n:mutate`, uszkodzony klucz w kopii daje kod ≠ 0 | `npm run harness:i18n:mutate` ×2: 7/7 `CZERWONY (oczekiwane)` (M1 usunięty klucz `language-label` → scena start-language-switch „[language-label]”; M2, M3, M4, M5, M6, M7 też czerwone), exit 0 w obu przebiegach. Interpretacja: polecenie nie przyjmuje kopii z zewnątrz, kopię z uszkodzonym kluczem tworzy samo (M1). Runner na tej kopii zwraca kod 1 (mutate-i18n-panels.mjs:114). Skrypt kończy się kodem 0 tylko gdy każda mutacja czerwona; kod ≠ 0 gdy któraś zielona (l.118) albo błąd harnessu/mutacji (l.107–108, 118). Krok CI zatem czerwieni się przy każdym przepuszczeniu. | spełnione (z interpretacją j.w.) |
| K5: czas mutacji w CI i decyzja (osobny krok, gdy do 60 s) | `time npm run harness:i18n:mutate`: przebieg 1 real 26.07 s (user 15.81 s, sys 2.70 s); przebieg 2 real 22.53 s (user 15.94 s, sys 2.38 s). Budżet 60 s. Decyzja: osobny krok jest uzasadniony (poniżej progu z zapasem ~2×, także pod obciążeniem). Autor szacował 25–30 s; zmierzone 22,5–26,1 s. | spełnione |
| K6: actionlint i YAML bez błędów; pozostałe kroki bez zmian | `actionlint .github/workflows/frontend-v2.yml` (v1.7.12): exit 0. Parse YAML: OK. `git diff --check 97f674600 HEAD`: exit 0. Usunięte linie w workflow względem bazy: 0 (numstat 13/0). | spełnione |
| K7: przebieg frontend-v2 na gałęzi zielony z widocznym krokiem harnessu (po pushu, -fc) | Nie mierzalne przed pushem: agenci nie pushują i nie uruchamiają reruns CI. Wymaga osobnej autoryzacji po READY_FOR_DEPLOY/integracji. | nie mierzalne (poza zakresem przed pushem) |

## Ustalenia do naprawy

Brak ustaleń wymagających poprawki przed integracją.

## Notatki (bez wpływu na werdykt)

- Komentarz w workflow mówi „ok. 25–30 s lokalnie”; zmierzone 22,5–26,1 s. Różnica nieistotna.
- Nagłówek `tools/dom-harness/mutate-i18n-panels.mjs:3` mówi „co najmniej 3 mutacje”, a skrypt ma 7. Kosmetyka poza allowlistą tematu.
- Lokalna powłoka miała zmienne `PLAYWRIGHT_*`. Pliki harnessu ich nie czytają (grep = 0), więc wynik nie zależy od nich.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Przed integracją nic nie trzeba poprawiać. Krok harnessu i mutacje są w CI na właściwym miejscu, bez continue-on-error, z bramką czerwieni (7/7) i czasem poniżej budżetu. K7 zostaje do weryfikacji po pushu, po osobnej autoryzacji.

NASTĘPNY KROK: przegląd orkiestratora i integracja (Medium). K7 po pushu wyłącznie po osobnej autoryzacji właściciela.
DEPLOY/PUSH: NIE WYKONANO
