STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar prototypu na kopii generatora; zero zmian w gra/, zero zmian w repo poza raportem i pomiary/)
TEMAT: R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1
GOAL: ustalić, czy i jakim kosztem da się zostawić część małych jezior w finalnej mapie (Kontynenty, wysoka szczegółowość), mierząc na kopii generatora poza repo.
BAZA: c3a84560a7585e7f780695683676bb512297172b (worktree --detach). Kopie pomiarowe poza repo: scratchpad/q1-lakes/ (base, proto, proto2, bundles, out).
ZMIANY-COMMIT: tylko raport i pomiary/ w allowliście runs/R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1/** (SHA w sekcji DEPLOY/PUSH i w odpowiedzi).

## Uwagi do wejścia

- Dispatch wskazuje DODATEK `00-dispatch-DODATEK-claude.md` w gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0`. Plik NIE istnieje w tej gałęzi ani w origin/main. Użyto `00-dispatch.md` (zawiera GOAL, allowlistę, zakazy i 6 punktów pomiaru). Luka rozstrzygnięta założeniem: zakres wg 00-dispatch.md.
- Pierwsza seria pomiarów była BŁĘDNA: kopia `trace/src` z poprzedniej sesji zawierała linię `return 0; // nodel` w `removeInlandWaterPools` (wariant bez usuwania wód). Wykryto przez diff z gra/src, serię odrzucono, usunięto linię z kopii base/proto/proto2 i powtórzono wszystkie pomiary. Wyniki poniżej pochodzą wyłącznie z poprawionej kopii (`pomiary/wyniki-final-clean.jsonl`).
- Kopia base = gra/src + wyłącznie hooki pomiarowe `__TR` (sprawdzone diffem).

## Wynik (język gry)

1. Samo wyłączenie usuwania wód nie wystarcza (potwierdzone wcześniej). Mechanizm zjadania jezior w poprawionej kopii (Kontynenty, 6 ziaren, bazowe):
   - Jeziora istnieją w środku generowania (po przebiegu 3d, L390) i giną w dwóch miejscach:
     a) `applyJaggedCoastNoise` (szum poszarpania brzegów, L390→L393): duże jezioro przy lądzie jest zjadane do resztek (np. ziarno 3: 101 → 16 pól w tym przejściu, ale wynik zależy od ziarna);
     b) `removeSmallInlandWaterPools` z progiem 14 (L393→L395): wszystko poniżej 14 pól znika. Od L395 na wszystkich 6 ziarnach jezior jest 0.
   - Dodatkowo `purgeInlandWaterForMultiLandTyp` na początku przebiegu 3c (L373→L375) zjada jezioro ziarna 3 (106 pól → 0).
2. Prototyp v1 (ochrona wyznaczana RAZ przed przebiegiem 1a, jeziora ≥6 pól): zostawia jeziora TYLKO na ziarnie 1 (2 jeziora: 24 i 20 pól, razem 44 pola w finalnej mapie). Na ziarnach 2–6 w chwili wyznaczania nie ma jeszcze jezior (powstają później), więc prototyp nic nie chroni i mapa jest identyczna z bazą.
3. Prototyp v2 (ochrona PRZELICZANA przed każdym przejściem zjadającym: purge 3c, removeSmall 14, trim): jeziora przeżywają do L390 na 6/6 ziarnach, ale ochrona nie obejmuje jagged (L390→L393) i rebalance: duże jezioro zostaje zredukowane do resztek poniżej progu 6, które przestają być chronione i giną w L395. Finalnie 0 jezior na wszystkich 6 ziarnach (także N=3 na ziarnach 1 i 3). Mapa się jednak zmienia (rzeki i dostęp do wody, patrz tabela) bez efektu w postaci jezior: koszt bez korzyści.
4. Koszt dla gry (v2 N=6 vs baza, ta sama mapa ziarna): liczba lądów (heksów lądu) ±2 we wszystkich seriach; dostęp do wody (heksy lądu z wodą) zmienia się: ziarno 1 +133, ziarno 2 −1, ziarno 3 −117, ziarno 4 +25, ziarna 5 i 6 bez zmian; liczba ujść/przebiegów rzek: ziarno 1 +8, ziarno 2 +33, ziarno 3 −54, ziarno 4 −56, ziarna 5 i 6 bez zmian. Zmiany są większe niż „jezioro w mapie”, więc prototyp v2 nie jest wariantem bezpiecznym.
5. Determinizm (node, poprawiona kopia): ziarno 1 bazowe ×2 — identyczne (6048/3978/747/0 jezior); v2 N=6 ziarno 1 ×2 — identyczne (6047/4111/755/0). Pełne ×3 nie wykonano dla wszystkich ziaren (NIE ZMIERZONO). Uwaga: to pomiar w node, nie w Chromium; SEED1ND (sortowanie komparatorem z rand()) nie był tu testowany.
6. Czas: NIE ZMIERZONO jako wiarygodny koszt — load average 5–9 na 4 rdzeniach (inne sesje). Zakresy ms: baza 39–57 s, v2 31–74 s. Wniosek o kosztach czasu nie jest wiarygodny.

## Tabela przejść (jeziora: liczba / pola; Kontynenty; poprawiona kopia)

| ziarno | L373 | L375 | L378 | L390 | L393 | L395 | koniec |
|---|---|---|---|---|---|---|---|
| base-1 | 0/0 | 0/0 | 0/0 | 0/0 | 1/2 | 0/0 | 0 |
| base-2 | 0/0 | 0/0 | 1/10 | 1/10 | 3/3 | 0/0 | 0 |
| base-3 | 1/106 | 0/0 | 1/3 | 0/0 | 4/16 | 0/0 | 0 |
| base-4 | 0/0 | 0/0 | 1/23 | 1/23 | 1/2 | 0/0 | 0 |
| base-5 | 0/0 | 0/0 | 0/0 | 0/0 | 4/4 | 0/0 | 0 |
| base-6 | 0/0 | 0/0 | 0/0 | 0/0 | 6/8 | 0/0 | 0 |
| v2 N6-1 | 1/12 | 1/12 | 1/12 | 1/12 | 1/2 | 0/0 | 0 |
| v2 N6-3 | 1/106 | 1/106 | 3/105 | 1/101 | 4/16 | 0/0 | 0 |
| v1 N6-1 (tylko ochrona raz) | 3/57 | 2/45 | 2/44 | 2/44 | 3/46 | 1/63 | 2 (44 pól) |

Etykiety: L373 przed przebiegiem 3c; L375 po 3c; L378 po relief/rebalance; L390 po rebalance 3d; L393 po jagged; L395 po removeSmall(14); L400 koniec.

Stan końcowy (wszystkie warianty):
- baza: 0 jezior na 6/6 ziarnach (ziarno 1 bazowe ×2 powtórzone identycznie).
- v2 N=6: 0 jezior na 6/6 ziarnach; N=3 (ziarna 1,3): 0.
- v1 N=6: 2 jeziora tylko na ziarnie 1 (44 pola); ziarna 2–6 bez zmian względem bazy.
- N=10 na poprawionej kopii: NIE ZMIERZONO (wynik N=10 z wcześniejszej serii był unieważniony razem z błędną kopią).

## Tabela kosztów (poprawiona kopia; land = heksy lądu, fw = lądy z dostępem do wody, rivers = liczba ścieżek rzek)

| ziarno | baza land/fw/rivers | v2 N6 land/fw/rivers | v1 N6 (ziarno 1) |
|---|---|---|---|
| 1 | 6048/3978/747 | 6047/4111/755 | 6046/4066/693 |
| 2 | 6046/4011/702 | 6048/4010/735 | — |
| 3 | 6048/4024/696 | 6048/3907/642 | — |
| 4 | 6048/3887/672 | 6048/3912/616 | — |
| 5 | 6046/3944/715 | 6046/3944/715 | — |
| 6 | 6048/3869/678 | 6048/3869/678 | — |

Dostęp do wody liczony funkcją `hasFreshwaterAccess` (rzeka lub sąsiad-jezioro). Nie liczono różnic per heks ani testów rzek; NIE ZMIERZONO.

## Zadanie tej rundy: stan punktów

1. PRZEJŚCIA: zrobione (tabela powyżej, Kontynenty, 6 ziaren). Pangea: NIE ZMIERZONO (prototyp nie obejmuje Pangei).
2. PROTOTYP OCHRONY: zrobione dla N=6 (v1, v2) i N=3 (v2 na ziarnach 1,3). N=10 na poprawionej kopii: NIE ZMIERZONO. Testy map-gen-*: NIE ZMIERZONO (nie uruchomiono pełnego zestawu testów na kopii base vs prototyp; wymaga npm ci w kopii, poza zakresem tej rundy).
3. SKUTEK DLA GRY (dostęp do wody, ujścia rzek): zrobione jako liczniki (tabela); testy river-*/freshwater-* na kopii: NIE ZMIERZONO.
4. DETERMINIZM: ziarno 1 ×2 identycznie dla bazy i v2 (node). Pełne ×3 dla wszystkich ziaren: NIE ZMIERZONO.
5. CZAS: NIE ZMIERZONO jako wiarygodny koszt (obciążenie maszyny 5–9 na 4 rdzeniach).
6. REKOMENDACJA (do późniejszego pytania; warianty w języku skutku dla gry):
   - A. Zostawić obecne zachowanie: wszystkie małe jeziora znikają w finalnej mapie, zero kosztu w mapie i w czasie. Nie spełnia Q102=B.
   - B. Ochrona jezior ≥6 pól we wszystkich czterech przejściach zjadających (szum brzegów, wyrównanie lądu, czyszczenie zatok, próg 14). Szacunek: wymaga osłon w czterech przejściach i reguły „chronione wg wielkości pierwotnej”, nie bieżącej. Koszt: zmiana dostępu do wody i liczby ujść (na tej próbce −117…+133 lądów z wodą na ziarno, rzeki −56…+33); to nie jest zmiana „tylko jezior”. Nie przetestowane w pełni, a v2 jest dowodem, że same osłony w trzech przejściach nie wystarczają.
   - C. (do rozważenia) Osobne ustawienie „jeziora zostają” tylko na wysokiej szczegółowości, z osobnym pomiarem na pełnym zestawie ziaren; nie ma jeszcze prototypu.
   Rekomendacja orkiestratora: najpierw decyzja o zakresie zmian w mapie (B akceptuje zmiany wody i rzek), dopiero potem implementacja.

## TESTY

- Pomiar: 21 uruchomień node w poprawionej kopii (base ×6, v2 N6 ×6, v2 N3 ×2, v1 N6 ×1, powtórki ziarna 1 ×2 dla base i v2) — surowe wyniki `pomiary/wyniki-final-clean.jsonl` (15 linii + 2 powtórki w `rep-base.jsonl`, `rep-v2.jsonl`).
- Testy jednostkowe/map-gen/river/freshwater: NIE ZMIERZONO.
- Typecheck/build gra/: NIE uruchamiano (zakaz npm run build w gra/).

## BLOKADY

- Brak DODATKU (patrz uwagi). Brak testów regresji generatora (map-gen-*) i testów rzek na kopii. Brak pomiaru Pangei, N=10 na poprawionej kopii, pełnego ×3 determinizmu.
- Pierwsza seria wyników unieważniona (błąd kopii) — usunięta z raportu i z pomiary/.

## RUNDY

1/5 (zużyte: 1; ostatni werdykt: —; brak decyzji właściciela wymaganej w tej rundzie; pytanie o wariant A/B/C dopiero po zakończeniu pomiarów z BLOKADAMI).

## UWAGI-DLA-ORKIESTRATORA

- Pliki pomiarowe: `pomiary/entry.ts`, `patch-proto.cjs` (v1), `patch-proto2.cjs` (v2), `build.cjs`, `build2.cjs`, `run4.sh`, `wyniki-final-clean.jsonl`, `przebieg-final.log`, `rep-base.jsonl`, `rep-v2.jsonl`. Skrypty zakładają kopie w scratchpad/q1-lakes (ścieżka bezwzględna w run4.sh i build*.cjs); do odtworzenia wymagany `esbuild` 0.24.0 i kopia gra/src+gra/data z hookami `__TR` (patrz patch — nie zawiera oryginalnych hooków z poprzedniej sesji).
- Ta runda nie zmienia kodu gry; nic nie wymaga integracji ani deployu.
- Kandydat pytania (dla turnieju C-018, nie zadawać przed decyzją orkiestratora): „jeziora w głębi lądu na wysokiej szczegółowości: zostają w mapie kosztem zmian wody i rzek (B), czy znikają jak dotąd (A)?”.
- Znaleziska poza zakresem: brak; zakaz tworzenia zadań nie naruszono.

NASTĘPNY KROK: orkiestrator decyduje, czy zlecić prototyp B (cztery osłony + reguła wielkości pierwotnej) na pełnym zestawie ziaren, czy zamknąć temat jako wynik „A bez zmian”.
DEPLOY/PUSH: NIE WYKONANO
