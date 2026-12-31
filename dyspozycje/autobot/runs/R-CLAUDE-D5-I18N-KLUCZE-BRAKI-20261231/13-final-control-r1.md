STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231
GOAL: Poz. 166 — porównać klucze locales/pl i locales/en (.ftl); test lub strażnik brakujących kluczy. Final Control r1: weryfikacja zarzutów 1–2 i kryteriów K1–K3 na stanie 57b1402998a293b261ab13013ca403b8d6734dde.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Oceniany stan: 57b1402998a293b261ab13013ca403b8d6734dde (gałąź claude-wip/d5-klucze, merge-base z 061a4675fc). Zakres diffu (061a4675fc...HEAD): 5 plików, wszystkie w katalogu runu (dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, braki-lista.mjs, braki-lista.txt) — zgodne z allowlistą. Brak zmian w tools/**, src-tauri/**, locales/**, gra/.
UWAGA O SHA W ZLECENIU: podany w zleceniu identyfikator 57b1402998d0b6f2e0c4a1b6e1a4d4c5f0b3a9e1 nie istnieje w repo (git cat-file: invalid reference). Poprawny pełny SHA to 57b1402998a293b261ab13013ca403b8d6734dde (prefiks się zgadza). Oceniono ten commit.
Raport zapisany w worktree tematu, niescommitowany: /tmp/claude-0/s/978716030049/scratchpad/wt-klucze/dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231/13-final-control-r1.md

ZARZUTY (rozstrzygnięcie; odpowiedzi nie złożono, każdy zarzut liczy się jak PRZYJMUJĘ):
1. NAPRAW — zarzut spełniony w commicie 57b1402998. braki-lista.txt zawiera nagłówek „klucze tylko w en: 362” i 362 wpisy `locales/en/data.ftl:<linia> <klucz>` (linie 7–393), bez duplikatów; nagłówek pl-tylko: 0. Ponowna generacja z korzenia repo (po npm ci w src-tauri/frontend-v2) daje plik bajt w bajt identyczny (cmp). Ścieżka i komenda są w 10-operator-r1.md, sekcja K1.
2. NAPRAW — odwołanie do „K8” w CLAUDE.md / decyzjach zostało usunięte z tez 10-operator-r1.md. `grep -rn "K8" CLAUDE.md docs/` nie daje trafień. Pozostała wzmianka „Odwołanie do „K8” … usunięte” (10-operator-r1.md:20) jest meta-zdaniem bez tezy; nit kosmetyczny, nie wymaga poprawki przed integracją.

TESTY — tabela weryfikacji (stan 57b1402998a293b261ab13013ca403b8d6734dde):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: liczba kluczy pl/en | parser z src-tauri/frontend-v2/tools/i18n-parity.test.mjs (readLocales/parseLocale): pl 4830, en 5192 | spełnione (zgodne z operatorem) |
| K1: braki w obie strony | en-only 362, pl-only 0 (ten sam parser) | spełnione |
| K1: plik:klucz w katalogu runu | braki-lista.mjs uruchomione z korzenia repo: rc=0; cmp z plikiem w commicie: identyczne; 362 wpisów, 0 duplikatów, zakres linii 7–393 | spełnione |
| K2: strażnik czerwieni na brakującym kluczu (mutacja) | usunięto pl/common.ftl:2 (turn-counter), `node --test tools/i18n-parity.test.mjs`: fail 3; komunikat „K1 turn-counter: tylko w en (common.ftl:2)”; plik przywrócony (cmp), ponownie 9/9 pass | spełnione |
| K2: strażnik biegnie w CI | .github/workflows/frontend-v2.yml:139 `find src tools -name '*.test.mjs'` obejmuje tools/i18n-parity.test.mjs; uruchomienia CI nie wywoływano (brak push) — pomiar przez glob, nie przez realny run | spełnione (przez analizę workflow) |
| K3: tools/*.test.mjs (frontend-v2) | `node --test tools/*.test.mjs` (20 plików): rc=0, 215 testów, 210 pass, 0 fail | spełnione |
| K3: check-new-code-en | `node --test tools/i18n/check-new-code-en.test.mjs` (root): 122/122 pass, 0 fail | spełnione |
| K3: git diff --check | `git diff --check 061a4675fc...HEAD`: brak wyjścia, kod 0 | spełnione |
| Allowlista | `git diff --name-only 061a4675fc...HEAD`: 5 plików, wszystkie w katalogu runu | spełnione |

Kryteria niemierzalne lub nieobjęte (wymienione osobno):
- Bramki Rust (cargo fmt/clippy/test): nie uruchamiano — w diffie nie ma zmian w Rust, więc kryterium nie dotyczy. CARGO_TARGET_DIR nie powstał, nic do usuwania.
- Realny run CI dla strażnika: niemierzalny bez push (zakaz w zleceniu); oceniono przez glob w workflow.
- Podział po prefiksach kluczy z 10-operator-r1.md: częściowo sprawdzony (data-matrix-param 93 i data-civ-* po 15 zgodne); pełnej weryfikacji każdej liczby nie prowadzono — nie jest kryterium końca.
- Zlecenie nie zawierało dopisków rund (00-dispatch.md ma tylko RUNDA 1/10); kryteria oceniono z 00-dispatch.md.

Dyscyplina procesu (uwagi):
- Final Control przeczytał 10-operator-r1.md i 12-obrona-r1.md, bo zarzuty wprost się do nich odnoszą i wytworem jest commit. Nie opierał się na 12-obrona-r1.md jako na dowodzie; wszystkie tezy sprawdzono na repo.
- 11-evaluator-r1.md istnieje tylko jako niescommitowany plik w worktree tematu (wt-klucze, status „??”); nie wchodzi w diff commita. Nie oceniono jego treści.

Ustalenia (nie blokują, PASS-WITH-NOTES):
- N1 (DO DECYZJI CZŁOWIEKA): teza, że nieprzetłumaczone klucze pl są „decyzją właściciela” (10-operator-r1.md:20), nie ma potwierdzenia w repo. Komentarz i18n-parity.test.mjs:28 opisuje stan (pl pokazuje dane katalogu Rust bez tłumaczenia), nie decyzję. Brak tłumaczeń pl dla 362 kluczy to osobna decyzja poza tym tematem; K1–K3 jej nie wymagają.
- N2 (odtwarzalność): komenda z braki-lista.mjs wymaga wcześniejszego `npm ci` w src-tauri/frontend-v2 (bez tego: ERR_MODULE_NOT_FOUND dla @fluent/bundle). Warto dopisać to jedno zdanie w 10-operator-r1.md lub w komentarzu skryptu; nie wymaga to zmiany kodu.
- N3 (nit): zdanie o usuniętym odwołaniu do K8 w 10-operator-r1.md:20 można skrócić do samego stwierdzenia braku.

Sprzątanie: worktree przeglądu (fc-8N-KLUCZE-BRAKI-20261231-r1) usunięty (`git worktree remove --force`, `prune`); node_modules zniknęły razem z nim. Pliki pomocnicze w scratchpad usunięte, z wyjątkiem niekrytycznych wyników zapisanych tylko w pamięci sesji.

RUNDY: 1/10
BLOKADY: brak.
NASTĘPNY KROK: orkiestrator: integracja poza Final Control (osobna decyzja); przy PASS-WITH-NOTES bez defenseNeeded. Decyzja człowieka (N1) pozostaje otwarta i nie blokuje tego tematu.
DEPLOY/PUSH: NIE WYKONANO

ORZECZENIE: zarzut 1 — NAPRAW; zarzut 2 — NAPRAW (nit N3 pozostaje kosmetyczny); werdykt PASS-WITH-NOTES; defenseNeeded=false.
