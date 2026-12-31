# 00-dispatch — R-CLAUDE-D5-I18N-ERA-FORMA-20261230

TEMAT: R-CLAUDE-D5-I18N-ERA-FORMA-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 1382b18a67cc95356b895a59ea1ba06e91f236c4 (poz. 92 -fc plus wip 154586494; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-era-forma, gałąź claude-wip/d5-era-forma

## WYZWALACZ
Rejestr D5 poz. 100 (orkiestrator 2026-12-30): w EN sam numer epoki ma dwie formy, „Era 3” i „Era: 3” (m.in. src/ui/cityPanel/k07a-fundament.ts:254; zapasowe napisy k04b-stock.ts:94 i entityCards/buildingAdapter.ts:91).

## GOAL
W EN i PL numer epoki bez nazwy ma w każdym miejscu jedną formę, zgodną ze wzorem z locales/pl („Epoka 3”), bez podwójnej etykiety.

## KRYTERIA
- E1: spis wszystkich miejsc w src/ui, które składają numer epoki, z wynikiem EN i PL przed i po.
- E2: jedna forma wg PL; napisy zapasowe bez podwójnej etykiety. Formy „Era: <nazwa epoki>” z poz. 92 zostają bez zmian.
- E3: test złożonego wyniku EN i PL dla każdego miejsca; mutacje czerwienią.
- E4: typecheck, typecheck:harness, check, harness:i18n i mutate, harness:newgame, repin ui2c/2e/3b/3c/3d, pełny node --test frontendu, KOD-EN z --base 1382b18a67cc95356b895a59ea1ba06e91f236c4, git diff --check zielone. Różnice z webem tylko jawnie w plikach oczekiwanych różnic.

## ALLOWLISTA
locales/{en,pl}, src-tauri/frontend-v2/src/ui/** (tylko miejsca z E1), src-tauri/frontend-v2/tools (testy, manifesty i listy różnic), katalog runu. Bez zmian w gra/. Komentarze po angielsku.

## PLAN TESTÓW
E3, E4 (uruchom harness:newgame — poz. 92 padła tylko w CI, bo nikt go nie uruchomił). Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test klucza tłumaczenia to nie test napisu na ekranie: sprawdzaj złożony wynik z kodu.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu. Agenci nie pushują.

## DOPISEK DZIAŁU 2026-12-30, przed Evaluatorem r1 (rozstrzygnięcia wg weba, zasada 13)
1. k05b-karty.ts:176: ZOSTAJE bez zmian. Blok jest bajtową kopią weba (manifest repin-ui2g, rev 9b019a7d8), więc web rozstrzyga. To znany wyjątek od GOAL i E2; numer epoki bez nazwy wymaga epoki spoza 1–3.
2. techDiscoveryNotice.ts („Advance to era: 4”): ZOSTAJE. To etykieta z wartością, bez podwójnej etykiety, poza zakresem.
Etapy oceniają GOAL i E2 z tymi dwoma wyjątkami; nie są podstawą FAIL ani DECISION_REQUIRED.

## DOPISEK 2026-12-30 po obronie r1 (rozstrzygnięcie działu, zasada 13)
Zarzut 2 (k06b-kolejki.ts:419/:460): wariant A. Web ma tę samą formę (gra/src/ui/cityPanel.ts:6237, :8768, :8804 przy pinie), a blok k06b jest sprawdzany bajtowo, więc port zostaje jak web. To trzeci wyjątek GOAL obok k05b-karty.ts:176 i techDiscoveryNotice.ts. Bez zmian w kodzie.
