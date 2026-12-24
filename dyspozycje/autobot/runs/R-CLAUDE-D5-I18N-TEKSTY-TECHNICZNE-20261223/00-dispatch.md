# 00-dispatch — R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223

TEMAT: R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 2dfd846dc82164c5781b16e3ba4d4ee9aa8817a9
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-tech, gałąź claude-wip/d5-teksty-tech

## WYZWALACZ
Decyzja właściciela 2026-12-23 (wariant A, przekazana przez orkiestratora; rejestr D5 poz. 41): usunąć skrót „P-A” z dwóch tekstów dla gracza. BAZA to gałąź poz. 27 (rust-port-wip/claude-d5-numer-zgl-fc), bo zawiera listę odstępstw tools/i18n-web-divergence.json; integracja po poz. 27.

## NAJPIERW — stan PRZED
1. Pełne wartości pow-subtitle (locales/{pl,en}/ui-panels.ftl:27) i edpl-pkt-kanon-p-a (locales/{pl,en}/ui-empire.ftl:483), miejsca użycia w src/. Uwaga: w drugim tekście jest niełamliwy łącznik (P‑A).
2. Inne wystąpienia P-A / P‑A w locales i tekstach widocznych.
3. Teksty dla gracza zawierające nazwy z kodu (stałe, pliki .ts, nazwy pól), np. edpl-grupy-wg-building-group („Grupy wg `BUILDING_GROUP_ORDER` (building-upgrades.ts):”): pełna lista z obu języków.

## GOAL
Gracz nie widzi skrótu „P-A”; teksty mają brzmienie wybrane przez właściciela.

## KRYTERIA KOŃCA (binarne)
- K1: PL: „Siła imperium — punkty obiektywne · ranking · Respekt %” oraz „pkt (bez mnożnika epoki)”. EN: „Empire strength — objective points · ranking · Respect %” oraz „pts (without era multiplier)”. Spacje i znaki poza usuniętym fragmentem bajt w bajt jak przed zmianą. Nazwy kluczy bez zmian.
- K2: odstępstwo od weba w i18n-web-divergence.json z powodem „decyzja właściciela 2026-12-23, wariant A”, tylko dla tych kluczy; bramki porównujące z webem zielone.
- K3: test w tools/i18n-ticket-number.test.mjs (lub obok) pilnuje, że „P-A” z dowolnym łącznikiem nie wraca do wartości locales; czerwony na BAZIE.
- K4: lista z punktu 3 w raporcie, z propozycją brzmienia dla każdego tekstu w układzie A/B/C. NIE zmieniaj ich: brzmienie wymaga decyzji właściciela.
- K5: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Pokaż oba teksty z rzeczywistego wywołania t() w PL i EN.

## ALLOWLISTA
locales/{pl,en}/ui-panels.ftl i ui-empire.ftl (tylko dwa klucze), tools/i18n-web-divergence.json, tools/i18n-ticket-number.test.mjs, listy wyłączeń bramek, jeśli wymagają wpisu dla tych kluczy, raporty w runs/<ID>/. Bez zmian w src/ i gra/.

## BRAMKI
typecheck, check, test:i18n, harness:i18n, harness:newgame, node --test (src i tools), git diff --check; niezależne równolegle. Znany niestabilny wynik: k2-epoka [PIX] w harness:newgame (poz. 42); każda inna różnica jest wadą.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
