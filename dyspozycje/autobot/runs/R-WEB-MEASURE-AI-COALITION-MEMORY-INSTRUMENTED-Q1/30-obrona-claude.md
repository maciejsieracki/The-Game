STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ w repo)
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: obrona raportu operatora (10-operator-claude.md, kandydat 261903183) po zarzutach Evaluatora (commit ac6d4168248648b50229df26fb448de8d58527c1): poprawienie liczb, korekta wniosków, jawne oznaczenie luk.
BAZA: 261903183 (checkout --detach); zmiany tylko w dyspozycje/autobot/runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/.

## ODPOWIEDZI NA ZARZUTY

### Zarzut 1 (wiersz PASYWNY s4242, siła gracza i stosunek) — PRZYJMUJĘ
Sprawdzono własnym skryptem na `pomiar/dane/seed4242/coaldbg.jsonl` (99 wierszy tur z koalicją, pole `playerSila`, `kand[].sila`):
- siła gracza przyjmuje wartości: 92,5 / 102,5 / 112,5 / 122,5 / 132,5 / 142,5 / 152,5 (t2–t58), 70 (t66–t74), 0 (od t82);
- t2: gracz 92,5, AI 92,5–92,5 (stosunek 1,0); t20: gracz 142,5, AI 147,5–631,25; t42: gracz 152,5, AI 602,5–4302,5 (stosunek gracz/najsilniejsza AI = 152,5/4302,5 = 0,035); t82: gracz 0, AI 2580–7165.
- Błąd w raporcie: „gracz 122,5 pkt” i „AI 1000–5000+” oraz „stosunek 0,02–0,12”. Poprawny zapis: gracz 92,5–152,5 pkt (potem 70, a od t82 0); AI od 92,5 (t2) do 7165 (t82); stosunek gracz/najsilniejsza AI = 1,0 (t2), ok. 0,035 (t42), 0 od t82. Wniosek „lider 99/99” pozostaje prawdziwy (powód `lider` we wszystkich 99 turach pasywnych).

### Zarzut 2 (werdykt „ŻYWA” opiera się na scenariuszu sztucznym) — PRZYJMUJĘ
Werdykt zostaje skorygowany (patrz sekcja WERDYKT poniżej). Dane naturalnego Zaufania istnieją tylko dla s4242 (`pomiar/dane/lider-s4242-natural-trust/`: lider 28 tur, brak_uczestnikow 41, ok 0, `agg.json`). Wariant naturalny na s7 NIE ZMIERZONO. Koalicja w zwykłej partii AUTO (0/99 tur pasywnie, 0/41 tur lidera przy naturalnym Zaufaniu na s4242) nie powstaje.

### Zarzut 3 (brak gateDetail dla s4242; uogólnienie przyczyny) — PRZYJMUJĘ
Sprawdzono: `pomiar/dane/lider-s4242-trust0-rt/decl.jsonl` ma 0 wierszy z polem `gateDetail` (4 wiersze, pole `wynik`: `bramka_wojen_R1_R2_limit` w t40, t41, t42 dla Celtów 13 oraz `wypowiedziana` dla 16). `lider-s7-trust0-rt/decl.jsonl` ma 12 wierszy z `gateDetail`. Przyczyna blokady s4242 (limit wojen naturalnych czy R1/R2) NIE ZMIERZONO. Etykieta `bramka_wojen_R1_R2_limit` jest nazwą wyniku z kodu, nie rozstrzygnięciem składowej; na s4242 nie można twierdzić, że to limit 1 wojny. Wniosek o limicie opiera się wyłącznie na s7.

### Zarzut 4 (przykład pamięci s4242 t52 nie zgadza się z danymi) — PRZYJMUJĘ
Sprawdzono `coaldbg.jsonl` (pole `memoria`):
- `lider-s4242-trust0-v1`, t52: 3 wpisy: `1-4` (endTurn 50, applied 20), `4-7` (endTurn 50, applied 20), `10-16` (endTurn 50, applied 20). Wpis `7-13` (endTurn 56) pojawia się dopiero w t57 (applied 0), a `16-19` w t56.
- `lider-s4242-trust0-rt`, t52: 2 wpisy w coaldbg (`1-4`, `4-7`).
- Maksimum 5 wpisów jednocześnie potwierdzono: v1 t57 (`1-4`, `4-7`, `10-16`, `16-19`, `7-13`) i rt t58 (ta sama struktura, inne wartości applied).
- Rozbieżność do zgłoszenia: `roundtrip.jsonl`, wpis t52, pole `pre.mem`, pokazuje 4 wpisy (`1-4`, `4-7` applied 20; `10-16` i `16-19` applied 0), a wiersz coaldbg dla t52 w tym samym przebiegu ma 2 wpisy. Przyczyny nie ustalono (prawdopodobnie inna faza ticka, w której zapisano snapshot); NIE ZMIERZONO. Dlatego w raporcie nie cytuje się już przykładu t52 jako jednego wiersza; liczby pamięci podaje się z konkretnych tur wskazanych wyżej.

### Zarzut 5 (luki: round-trip z koalicją i pamięcią, rozpad przez pokój, sojusze, poziomy Normalny/Łatwy, koszty „wysoki”) — PRZYJMUJĘ
Luki były oznaczone NIE ZMIERZONO już w raporcie operatora; nie wykonano nowych przebiegów w tej rundzie (brak aktualnego bundla, patrz zarzut 6). Hipoteza „koszty jednostek bez wpływu na warunki koalicji” jest oznaczona jako hipoteza, nie wynik. Round-trip NIE obejmuje jednoczesnej koalicji i niepustej pamięci (w danych te stany się nie nakładają: round-trip t38/t41/t52 ma pamięć pustą lub koalicję null, por. `roundtrip.jsonl`).

### Zarzut 6 (bundle /home/user/vb-meas-inst2 nieobecny) — PRZYJMUJĘ
Katalog bundla nie istnieje w tej sesji. Odtworzenie: `git archive 886a4736a` jako baza, następnie `pomiar/patch-diplo-hook.cjs` (hak startGame dla `diplomacyWarLevel`) i `pomiar/instrument-v2.patch` (dane koalicji `coaldbg`). Patch v2 po zastosowaniu daje bundle zgodny z opisem w raporcie operatora; zgodność `git apply --check` była sprawdzona przez Evaluatora i NIE była powtarzana w tej rundzie.

## WERDYKT (skorygowany)

Koalicja AI przeciw graczowi-liderowi jest zawiązywalna mechanicznie wyłącznie w scenariuszu z hakami (zerowe Zaufanie 7 AI od t30, gracz >=1,28x najsilniejszej AI przez dosypki klonów). W naturalnym Zaufaniu (s4242, 41 tur lidera) koalicja nie powstaje z powodu braku uczestników (brak_uczestnikow = 41, ok = 0). W zwykłej partii AUTO z pasywnym graczem koalicja nie powstaje nigdy (99/99 tur, powód `lider` przy zerowym udziale warunków (b) i (c)). Nie znaleziono warunku „martwego” nie do spełnienia.

## TABELA POWODÓW (poprawiona wiersz PASYWNY)

| Przebieg | Tur | lider (a) | brak_uczestnikow (b) | suma_sil (c) | ok | Maks. AI z Zaufaniem<=0 | Maks. stosunek gracz/najsilniejsza AI |
|---|---|---|---|---|---|---|---|
| PASYWNY s4242 t100 (`dane/seed4242`) | 99 | 99 | 0 | 0 | 0 | 0 (Zaufanie AI 3–25) | 1,0 (t2), 0,035 (t42), 0 od t82; gracz 92,5–152,5 (t2–t58), 70 (t66–74), 0 (t82) |

Pozostałe wiersze tabeli operatora (v1, rt, s7, n100, natural-trust) bez zmian: nie były przedmiotem zarzutów.

## ZMIANY/COMMIT
- Zmieniono wyłącznie `dyspozycje/autobot/runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/30-obrona-claude.md` (nowy plik). Dane i skrypty pomiarowe bez zmian. Brak zmian w gra/.

## TESTY
- Weryfikacja liczb z surowych plików: `node` na `pomiar/dane/seed4242/coaldbg.jsonl` (siła gracza/AI, t2–t82) oraz na `pomiar/dane/lider-s4242-trust0-v1/coaldbg.jsonl`, `lider-s4242-trust0-rt/coaldbg.jsonl` i `roundtrip.jsonl` (pamięć, round-trip). Wyniki liczbowe przytoczone w odpowiedziach powyżej.
- `grep -c gateDetail` na `decl.jsonl` s4242 (0) i s7 (12).
- Nowe przebiegi live NIE wykonywano (brak bundla, koszt).

## BLOKADY
- Bundle `/home/user/vb-meas-inst2` nieobecny; do odtworzenia z patchy (zarzut 6).
- Przyczyna blokady na s4242 (limit wojen czy R1/R2) NIE ZMIERZONA (zarzut 3).
- Rozbieżność pamięci t52 między `roundtrip.jsonl` a `coaldbg.jsonl` NIE WYJAŚNIONA (zarzut 4).

## NIE ZMIERZONO (jawnie, rozszerzone)
- Wariant naturalnego Zaufania na s7.
- Gate detail dla s4242.
- Round-trip z jednoczesną koalicją i niepustą pamięcią.
- Rozpad przez pokój z graczem; sojusze koalicyjne (f); poziomy Normalny/Łatwy; koszty jednostek „wysoki”.

RUNDY: 4/5 (Operator, obrona r1)
NASTĘPNY KROK: Evaluator — ponowna weryfikacja 30-obrona-claude.md względem danych; decyzja orkiestratora o pytaniach ABC (kandydaci z 10-operator-claude.md, sekcja „Dla orkiestratora”, po korekcie werdyktu).
DEPLOY/PUSH: NIE WYKONANO
