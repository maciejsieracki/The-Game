STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopii generatora; zero zmian w gra/, zero zmian kodu gry w repo)
TEMAT: R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1
GOAL: ustalić, czy i jakim kosztem da się zostawić część małych jezior w finalnej mapie (Kontynenty, wysoka szczegółowość), mierząc na kopii generatora poza repo; runda obrony 2/5 odpowiada na 9 zarzutów Evaluatora (kandydat a51f9acbf).
BAZA: c3a84560a7585e7f780695683676bb512297172b (origin/main, worktree --detach a51f9acbf przed rundą obrony).
ZMIANY-COMMIT: tylko pliki w allowliście runs/R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1/** (raport 30-obrona-claude.md + pomiary/: odtworz-kopie.sh, hooks.patch, run-uzupelnienie.sh, run-testy.sh, uzup-*.jsonl, uzup.log, przebieg-final.log). SHA: w polu sha.

## Odpowiedź na zarzuty (1–9)

1. PRZYJMUJĘ (opis), ODRZUCAM (interpretacja). Etykiety w raporcie 10-operator były przesunięte o jedno przejście. Z kodu generator.ts (kontynenty): `__TR("L390")` jest PRZED `rebalanceLandFractionWithMargins`; `__TR("L393")` jest PO rebalance, PRZED `applyJaggedCoastNoise`; `__TR("L395")` jest PO jagged, PRZED `removeSmallInlandWaterPools(…,14)`; `__TR("L396")` jest PO removeSmall. Zatem: 101→16 pól (v2N6-s3, ziarno 3) to przejście rebalance (L390→L393), a NIE jagged. Jagged to przejście L393→L395. W bazie jagged NIE tylko tworzy wody: na wszystkich 6 ziarnach liczba jezior spada z ≥1 (L393) do 0 (L395) (dowód: tabela w sekcji 1, `wyniki-final-clean.jsonl`). Zarzut „bazie zjadanie przez jagged 101→16” był błędną atrybucją w raporcie; wniosek „jagged zjada jeziora” jest prawdziwy, ale w bazie działa jako zjadacz wszystkich jezior przeżywających rebalance. Zarzut „jagged tylko tworzy małe wody” ODRZUCAM dla bazy (0 jezior na L395 we wszystkich 6 seriach). Uwaga: na v1N6-s1 jagged zwiększa liczbę pól wody z 46 do 63 (liczba jezior 3→1 przez połączenie) — mechanizm NIE ZMIERZONO.

2. PRZYJMUJĘ z doprecyzowaniem. Na ziarnach 1, 5, 6 na L390 jest 0 jezior; jeziora pojawiają się dopiero w rebalance (L390→L393: base-s1 0→1/2, base-s5 0→4/4, base-s6 0→6/8) i są usuwane w jagged (L393→L395: 0). Raport sugerował, że jeziora „przeżywają” przebieg; nie przeżywają.

3. PRZYJMUJĘ. Na L390 v2 ma jezioro na ziarnach 1, 2, 3, 4 (1/12, 1/10, 1/101, 1/23) i 0 na ziarnach 5 i 6, gdzie baza też ma 0 na L390. Zdanie „v2 utrzymuje jeziora do L390 na 6/6” jest fałszywe. Po rebalance ochrona nie działa (12→2, 10→3, 101→16, 23→2), po jagged wszystkie jeziora znikają na 6/6 ziarnach.

4. PRZYJMUJĘ. Zrobione w tej rundzie (Kontynenty chyba że napisano inaczej; kopia odtworzona skryptem `pomiary/odtworz-kopie.sh`):
   - N=10 na 6 ziarnach (`pomiary/uzup-n10.jsonl`): koniec 0 jezior na 6/6. Pola (ląd / lądy z wodą / ścieżki rzek): s1 6048/3978/747 (= baza); s2 6048/4010/735 (baza 4011/702); s3 6048/3907/642 (baza 4024/696); s4 6048/3912/616 (baza 3887/672); s5 6046/3944/715 (= baza); s6 6048/3869/678 (= baza).
   - Pangea, ziarno 1 (`pomiary/uzup-pangea.jsonl`): baza i v2 N=6 identyczne (ląd 12001, lądy z wodą 3723, rzeki 365). Uwaga: v1 jest bramkowany `typ === 'kontynenty'`, więc dla Pangei v1 nie działa z konstrukcji; v2 wywołuje się także na Pangei, ale na tym ziarnie nie zmienił wyniku. Więcej ziaren Pangei: NIE ZMIERZONO.
   - Determinizm (`pomiary/uzup-det.jsonl` + `rep-*.jsonl`): baza ziarno 1 ×3 identyczne (6048/3978/747/0 jezior); v2 N=6 ziarno 1 ×3 identyczne w odtworzonej kopii (6048/3978/747/0); v2 N=6 ziarno 3 ×2 identyczne (3907/642). Pełne ×3 dla wszystkich ziaren: NIE ZMIERZONO. SEED1ND (sortowanie komparatorem) NIE testowany w tym pomiarze.
   - Testy map-gen-* i river/freshwater na kopii baza vs prototyp: patrz sekcja TESTY (wynik dopisany po zakończeniu przebiegu).
   - Czas: NIE ZMIERZONO jako miarodajny koszt (load average 7–13 na 4 rdzeniach w trakcie serii; ten sam ziarno 1 wahał się 47–69 s).

5. ODRZUCAM część zarzutu, PRZYJMUJĘ opis. Prototyp v2 chroni jezioro, dopóki nie wyjdzie poza wnętrze mapy: `findInlandWaterHexes` (gen-helpers.ts:4315) wyklucza wodę należącą do składowej połączonej z krawędzią mapy (`oceanConnectedWaterKeys`). Jezioro przy morzu jest więc częścią oceanu (sąsiedztwo wody = połączenie) i nie jest chronione. To jest realizacja reguły „nie przy brzegu morza” w tej definicji „wnętrza”. Raport tego nie opisał; teraz opisano. Nie zmierzono odległości od brzegu jako osobnego progu.

6. PRZYJMUJĘ. Ścieżki bezwzględne do scratchpadu usunięto: `pomiary/odtworz-kopie.sh` buduje kopie z commita c3a84560a (git archive gra/) + `pomiary/hooks.patch` (jedyne hooki `__TR`; wpis `return 0; // nodel` z poprzedniej, błędnej kopii NIE jest w patchu) + `patch-proto.cjs` / `patch-proto2.cjs`. Katalog kopii można ustawić zmienną `Q1_KOPIA` (domyślnie /tmp/claude-0/q1-kopia). `przebieg-final.log` jest teraz w pomiary/. Weryfikacja odtworzenia: baza ziarno 1 (6048/3978/747) i v2 N=6 ziarno 3 (6048/3907/642, L390 1/101, L393 4/16) dają identyczne liczby jak w surowych wynikach. ALE: v2 N=6 ziarno 1 w odtworzonej kopii daje 3978/747 (= baza, L373 0/0), a w oryginalnej kopii z sesji 4111/755 (L373 1/12); v1 N=6 ziarno 1: odtworzona 3978/628 vs oryginalna 4066/693. Przyczyna rozbieżności na ziarnie 1 NIE ZMIERZONA. Wynik ziarna 1 dla prototypów nie jest więc w pełni odtwarzalny z commitowanych skryptów; wnioski dla ziaren 3 i baz opierają się na zgodnych wynikach.

7. PRZYJMUJĘ opis, ODRZUCAM etykietę. Wzrost pól z 46 do 63 nie następuje po removeSmall(14): L393→L395 to jagged (3 jeziora/46 pól → 1 jezioro/63 pól: jagged łączy i dodaje pola wody). L395→L396 to removeSmall: 1/63 → 1/51 (jedno jezioro, usunięte 12 pól w składowych ≤14 po wykluczeniu chronionych pól). Mechanizm wzrostu NIE ZMIERZONO. Lista ewentualnych przyczyn do sprawdzenia w przyszłym pomiarze: ochrona wykluczona z `findInlandWaterHexes` rozcina składowe.

8. PRZYJMUJĘ. Wariant B i C nie mają pomiaru wariantu zostawiającego jeziora na większości ziaren (prototyp v3 nie zbudowany). Rekomendacja B jest wycofana do czasu pomiaru; zob. sekcja REKOMENDACJA.

9. PRZYJMUJĘ opis, ODRZUCAM wniosek ze skutku. Na ziarnie 3 N=3 i N=6 dają różne mapy (lądy z wodą 3987 vs 3907, rzeki 687 vs 642) przy 0 jezior na końcu. Oznacza to, że koszt mapy (woda, rzeki) nie jest tylko skutkiem jezior w finalnej mapie: ochrona zmienia stan pośredni (chronione jezioro przechodzi przez purge/rebalance i wpływa na kolejne decyzje). Mechanizm NIE ZMIERZONO, obserwacja powtórzona w N=10 (ziarna 2, 3, 4 różnią się od bazy, 0 jezior na końcu).

## Wynik (język gry, skorygowany)

1. Jeziora w środku generowania nie „przeżywają” do końca w żadnej wariancie. Przejścia, które je zmieniają: purge 3c (usuwa jezioro 106 pól na ziarnie 3), rebalance (tworzy małe jeziora na 4 ziarnach, zmniejsza 2), jagged (usuwa wszystkie, także w v2 i N=10). removeSmall(14) w bazie nie ma czego usuwać (0 jezior na wejściu).
2. Prototyp v2 (N=6 i N=3, ochrona przeliczana przy purge, removeSmall i trim) nie chroni jezior przed rebalance i jagged. Na finalnej mapie 0 jezior na 6/6 ziarnach. Koszt mapy: lądy z wodą −117…+133 na ziarno, ścieżki rzek −56…+33; ten koszt bez zysku w postaci jezior.
3. Prototyp v1 (ochrona raz, przed przebiegiem 1a) zostawia jeziora tylko na ziarnie 1 w oryginalnej kopii (2 jeziora, 44 pola). W odtworzonej kopii ziarno 1 daje 0 (patrz pkt 6 odpowiedzi). Na ziarnach 2–6 nic nie chroni (jezior jeszcze nie ma).
4. N=10 (ochrona jezior ≥10 pól, przeliczana): 0 jezior na 6/6. Koszt mapy występuje na ziarnach 2, 3, 4.

## Tabela przejść (Kontynenty, liczba jezior / pola; etykiety wg kodu)

Legenda: L373 przed purge 3c; L375 po purge 3c; L390 przed rebalance; L393 po rebalance, przed jagged; L395 po jagged, przed removeSmall(14); L396 po removeSmall.

| wariant | ziarno | L373 | L375 | L390 | L393 | L395 | L396 | koniec |
|---|---|---|---|---|---|---|---|---|
| baza | 1 | 0/0 | 0/0 | 0/0 | 1/2 | 0/0 | 0/0 | 0 |
| baza | 2 | 0/0 | 0/0 | 1/10 | 3/3 | 0/0 | 0/0 | 0 |
| baza | 3 | 1/106 | 0/0 | 0/0 | 4/16 | 0/0 | 0/0 | 0 |
| baza | 4 | 0/0 | 0/0 | 1/23 | 1/2 | 0/0 | 0/0 | 0 |
| baza | 5 | 0/0 | 0/0 | 0/0 | 4/4 | 0/0 | 0/0 | 0 |
| baza | 6 | 0/0 | 0/0 | 0/0 | 6/8 | 0/0 | 0/0 | 0 |
| v2 N6 | 1 | 1/12 | 1/12 | 1/12 | 1/2 | 0/0 | 0/0 | 0 (oryg. 4111/755 ≠ odtw. 3978/747) |
| v2 N6 | 2 | 1/6 | 1/6 | 1/10 | 3/3 | 0/0 | 0/0 | 0 |
| v2 N6 | 3 | 1/106 | 1/106 | 1/101 | 4/16 | 0/0 | 0/0 | 0 |
| v2 N6 | 4 | 0/0 | 0/0 | 1/23 | 1/2 | 0/0 | 0/0 | 0 |
| v2 N6 | 5 | 0/0 | 0/0 | 0/0 | 4/4 | 0/0 | 0/0 | 0 |
| v2 N6 | 6 | 0/0 | 0/0 | 0/0 | 6/8 | 0/0 | 0/0 | 0 |
| v1 N6 (oryg.) | 1 | 3/57 | 2/45 | 2/44 | 3/46 | 1/63 | 1/51 | 2 (44 pola) |

Źródło: `pomiary/wyniki-final-clean.jsonl` (oryginalna kopia; v2 N6-s1 i v1 zob. pkt 6), `pomiary/rep-*.jsonl`.

## Tabela kosztów (Kontynenty, odtworzona kopia dla N=10; oryginalna dla N=6)

| ziarno | baza ląd/fw/rzeki | v2 N6 | v2 N10 (odtw.) |
|---|---|---|---|
| 1 | 6048/3978/747 | 6047/4111/755 (oryg.); 6048/3978/747 (odtw.) | 6048/3978/747 |
| 2 | 6046/4011/702 | 6048/4010/735 | 6048/4010/735 |
| 3 | 6048/4024/696 | 6048/3907/642 | 6048/3907/642 |
| 4 | 6048/3887/672 | 6048/3912/616 | 6048/3912/616 |
| 5 | 6046/3944/715 | 6046/3944/715 | 6046/3944/715 |
| 6 | 6048/3869/678 | 6048/3869/678 | 6048/3869/678 |

## Rekomendacja (skorygowana)

- Wniosek techniczny: ochrona w czterech przejściach zjadających (purge 3c, rebalance, jagged, removeSmall) jest potrzebna, bo rebalance i jagged usuwają jeziora, które przeżyły trzy pierwsze przejścia. Samo chronienie w trzech przejściach (v2) nie wystarcza.
- Wariant A (bez zmian): zero jezior na finalnej mapie, zero kosztu w mapie. Nie realizuje Q102=B.
- Wariant B (wycofany jako rekomendacja): ochrona we wszystkich czterech przejściach. NIE ZMIERZONE: wariant z ochroną w rebalance i jagged nie został zbudowany. Koszt: zmiany wody i rzek widoczne już przy trzech przejściach (ziarna 2–4).
- Wariant C: osobne ustawienie tylko na wysokiej szczegółowości; brak prototypu.
- Rekomendacja orkiestratora: najpierw zbudować prototyp ochrony w czterech przejściach (v3) i zmierzyć na 6 ziarnach, dopiero potem pytanie o zakres zmiany mapy. Pytanie do właściciela nie powinno być zadawane przed tym pomiarem.

## TESTY

- Pomiary runda 2 (N=10 ×6, Pangea ×2, determinizm ×3 powtórki): `pomiary/uzup-*.jsonl`, `pomiary/uzup.log`.
- Testy generatora na kopiach base i proto2 (`pomiary/run-testy.sh`, wyniki w `pomiary/testy-wyniki.txt`):
  - map-gen-regression-test: sekcje 1–2 (Trasy OK 15061/15061; Główne rzeki OK 144/144) identyczne na base i proto2; sekcja „Sieć rzek + dopływy” NIE dokończona na obu kopiach (timeout 2400 s, rc=124). NIE ZMIERZONO dalsze sekcje.
  - map-gen-hash-identity-test: PASS na base i proto2 (Q_PROT nieustawione, czyli prototyp wyłączony; test potwierdza tylko, że patche bez ochrony nie zmieniają hashy).
  - river-confluence-edge-test: base 2/0, proto2 2/0 (pass/fail).
  - freshwater-access-test: NIE ZMIERZONO (brak modułu `three`, npm ci w gra/ nie wykonano).
  - map-gen-dry-patch-perf-test: NIE URUCHOMIONO (test czasu).
- Nie uruchomiono: map-gen-dry-patch-perf-test (test czasu, obciążenie maszyny), pozostałe river-*-test (NIE ZMIERZONO), typecheck i build gra/ (zakaz npm run build w gra/).

## BLOKADY

- Rozbieżność odtworzenia wyniku v2 N=6 i v1 N=6 na ziarnie 1 (pkt 6) — NIE ROZSTRZYGNIĘTE.
- Testy generatora: map-gen-regression-test nie dokończony na obu kopiach (sekcja „Sieć rzek”, timeout); freshwater-access-test nie uruchomiony (brak zależności `three`); pełny zestaw map-gen-* i river-*/freshwater-* NIE ZMIERZONY.
- Czas generowania: NIE ZMIERZONO (load).
- Pangea: tylko ziarno 1.

## RUNDY

2/5 (zużyte: 2; ostatni werdykt: FC FAIL/PASS-WITH-NOTES z zarzutami 1–9; decyzja właściciela nie jest wymagana w tej rundzie).

## UWAGI-DLA-ORKIESTRATORA

- Dispatch wskazuje DODATEK `00-dispatch-DODATEK-claude.md`, którego nie ma w gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` ani w origin/main (zgłoszone w rundzie 1, nadal aktualne). Zakres przyjęto wg 00-dispatch.md.
- Nie tworzono zadań ani sesji (zakaz zachowany).
- Kopie pomiarowe są poza repo w /tmp/claude-0/q1-kopia; po zakończeniu pracy można je usunąć (`rm -rf /tmp/claude-0/q1-kopia`).
- Kandydat pytania (dla turnieju C-018, NIE zadawać przed prototypem v3): zostawić małe jeziora w głębi lądu na wysokiej szczegółowości kosztem zmian wody i rzek (wariant B), czy zostawić obecne zachowanie (wariant A).

NASTĘPNY KROK: zbudować prototyp v3 (ochrona w purge 3c, rebalance, jagged i removeSmall; regula wielkości liczona wg stanu sprzed przejścia), zmierzyć na 6 ziarnach i wyjaśnić rozbieżność ziarna 1 przed decyzją o wariancie.
DEPLOY/PUSH: NIE WYKONANO
