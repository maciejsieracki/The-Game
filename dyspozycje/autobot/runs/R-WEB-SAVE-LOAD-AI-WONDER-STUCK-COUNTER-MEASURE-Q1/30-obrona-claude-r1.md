# R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data — potwierdzone `git status --short` po przywróceniu hooka: czysto)
TEMAT: R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1
GOAL: zmierzyć, czy brak zapisu licznika „utykania cudu” AI (aiWonderStuckTurnsByOwner) powoduje rozjazd między grą ciągłą a grą po wczytaniu.
KANDYDAT: a6489cd0bc87250c7f7b61e72867ce8b52ae133d (detached). Raport Evaluatora: 96b7247add29c66643e506012453afbeceb020f5.

## Odpowiedź na zarzuty

| Nr | Zarzut (skrót) | Decyzja | Dowód / co zrobiono |
|---|---|---|---|
| 1 | Zakres: tylko ziarno 4242, T=3, Egipt | PRZYJMUJĘ — NIE ROZWIĄZANE w tej rundzie | Ziarno 1337 uruchomione (kontrola) o 05:47:21 przez `gra/tools/ai-wonder-stuck-measure.cjs` z bundla zbudowanego z hakiem (vite build exit 0, 24,6 s). Przebieg nie zakończył się przed oddaniem raportu (log: `START egipt-s1337-T3-wwysoki control`, bez DONE). Brak wyników = NIE ZMIERZONO. Tury zapisu T=10 i T=25 oraz inne cywilizacje: NIE ZMIERZONO. |
| 2 | Skutek licznika dla decyzji o cudzie nierozstrzygnięty | PRZYJMUJĘ | Werdykt zawężam do: „RÓWNE dla wartości licznika w oknie tur 2–9”. Skutek na decyzję: NIE ZMIERZONO. Dowód kontekstowy: próg wartości domyślnej `cuda_stuck_relax_tur_max` = 30 (gra/src/game/ai.ts:2727–2729, placeholder w ai-params). Przy t=9 efektywny próg = base/(1−9/30) ≈ 1,43 × base; Infinity dopiero przy t=30. W T2–T9 żadna kolejka nie zawierała cudu (kolejki nie-pałacowe: wyłącznie `stolarnia`, `garncarnia`), więc efekt progu nie mógł się ujawnić. |
| 3 | Mutacja odwrotna do zadania (zerowanie zamiast odtworzenia) | ODRZUCAM z dowodem | Mutacja `WS_MUTATE=zero` (`__wonderStuckDbg.set([])` po wczytaniu) jest dokładnie scenariuszem „brak zapisu licznika”, czyli GOAL. Dowód z kodu: gra/src/main.ts:53476–53479 — `aiWonderStuckTurnsByOwner.clear()`, a następnie odczyt z `saved.meta?.aiWonderStuckTurnsByOwner`; komentarz tamże: „Stary zapis bez pola -> pusta mapa”. Zatem zapis bez pola daje pustą mapę = mutacja zero. Dowód efektu: owner 1 — kontrola T2..T9 = [1,2,3,4,5,6,7,8], mutacja = [1,—,1,2,3,4,5,6]; pre==post w zapisie (licznik owner 1 = 2 przed i po wczytaniu). |
| 4 | Maksimum ustawień nieudowodnione | PRZYJMUJĘ CZĘŚCIOWO | Maksimum wg kodu menu (gra/src/ui/newGameFlow.ts): `buildingCostPace` ma opcje niski/normalny/wysoki, „wysoki” = maksimum (linie 1958–1963, 1963); `kosztJednostekPace` analogicznie, „wysoki” = maksimum (1973–1977). Poziom trudności: „Trudny” = najwyższy opisany poziom (applyDifficultyTooltipContent, 795–812, opisy Łatwy/Normalny/Trudny). Ograniczenie: JSON `settings` zawiera `kosztJednostekPace: wysoki`, ale NIE zawiera `buildingCostPace` (getSettings zwraca podzbiór). Wartość `buildingCostPace: wysoki` jest ustawiana przez MAX_PARAMS (runner, linia 60), nie odczytana zwrotnie z gry. Odczyt zwrotny: NIE ZMIERZONO. Dla kosztów jednostek i trudności wartość zapisana w JSON. |
| 5 | Brak jawnej weryfikacji civTypeId właścicieli AI | ODRZUCAM z dowodem (zarzut już nieaktualny) | Każde miasto w JSON ma `civTypeId` (pole z aiOwnerCivMap, main.ts ~32987). Porównanie owner→civTypeId (wszystkie miasta owner>0) dla tur 2–9: kontrola, kontrola2, zapis, mutacja-zero — **identyczne we wszystkich turach** (wynik skryptu: „differs from kontrola at turns: []” dla każdego pliku). Brak null. 29 właścicieli z miastami w T3, żaden z >1 civTypeId. Lista właścicieli z licznikiem (1,4,7,…,37; 13 AI) — każdy ma civTypeId. Przykłady T3: 1,3 fenicjanie; 4,6 zulusi; 7,8,9 hetyci; 40,41 egipt. |
| 6 | Drobne: tabela per właściciel, próg rozluźnienia, tsc i bramki, load | PRZYJMUJĘ | Tabela per właściciel (T3, ziarno 4242, Egipt): właściciele 1,4,7,10,13,16,19,22,25,28,31,34,37 — licznik przed zapisem = 2, po wczytaniu = 2 (pre==post dla wszystkich owner, `pre.stuck == post.stuck` = True). Próg rozluźnienia: 30 (patrz pkt 2). tsc i 5 bramek referencyjnych: NIE ODTWORZONO (kandydat nie zmienia gra/src; node_modules w gra/ zainstalowane tylko do builda, `npm ci --ignore-scripts`, 71 pakietów). Pomiar na żywo w tej rundzie: jedna kontrola ziarna 1337 (patrz pkt 1), bez zakończenia. |

## Stan dowodów (ziarno 4242, Egipt, T=3, ponowna analiza surowych JSON z tej sesji)

- Pliki: `evidence/*.json.gz` (kontrola, kontrola2, zapis, mutacja-zero). Rozpakowane kopie tylko w scratchpad.
- Licznik owner 1 (kontrola T2..T9): 1,2,3,4,5,6,7,8. Zapis: identycznie. Mutacja-zero: 1,—,1,2,3,4,5,6.
- Różnice miasta/jednostki/skarb/żywność/kolejka kontrola vs zapis: ZGODNE (T2–T9).
- Kolejki nie-pałacowe w T2–T9: tylko `stolarnia`, `garncarnia` (brak cudu).

## Werdykt (zawężony)

- Licznik utykania po wczytaniu w bazie a6489cd0b: RÓWNE dla 13 właścicieli AI, ziarno 4242, T=3, okno tur 2–9.
- Skutek licznika na decyzję o cudzie: NIE ZMIERZONO.
- Ziarno 1337, inne tury zapisu, inne cywilizacje: NIE ZMIERZONO.
- Naprawa: brak uzasadnienia (w bazie nie stwierdzono rozjazdu).

## ZMIANY/COMMIT

- Zmiany w gra/src i gra/data: brak (hook został nałożony tylko na czas builda i przywrócony `git checkout -- gra/src/main.ts`).
- Commit: tylko ten plik raportu.

## TESTY

- `git apply --check` hooka: OK; `npm ci --ignore-scripts`: EXIT 0 (71 pakietów).
- `vite build --outDir <scratchpad>/dist1337`: EXIT 0, „built in 24.64s”.
- Runner ziarno 1337, kontrola: START 05:47:21, nie zakończony w chwili raportu (NIE ZMIERZONO).

## BLOKADY

- Ziarno 1337 i pozostałe tury zapisu wymagają kolejnych przebiegów (~3 min każdy przy load ~6 na 4 rdzeniach). Nie zmieściły się w tej rundzie.
- Odczyt zwrotny `buildingCostPace` z gry: NIE ZMIERZONO.
- tsc / bramki referencyjne: NIE ODTWORZONO.

## RUNDY

2/5 (obrona). Poprzednia: 1/5 (Operator, PASS-WITH-NOTES).

## NASTĘPNY KROK

Orkiestrator: (a) dokończyć ziarno 1337 T=3 (kontrola, zapis, kontrola2) w osobnej rundzie z tym samym ID, albo (b) przyjąć werdykt zawężony do ziarna 4242 jako RÓWNE i zamknąć temat z zapisem „NIE ZMIERZONO: ziarno 1337, skutek na decyzję o cudzie”. Naprawy nie proponuję.

DEPLOY/PUSH: NIE WYKONANO
