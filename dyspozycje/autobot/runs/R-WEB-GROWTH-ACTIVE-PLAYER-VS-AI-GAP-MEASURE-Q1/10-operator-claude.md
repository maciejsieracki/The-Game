STATUS: PASS-WITH-NOTES (pomiar częściowy: B = 4 ziarna; E_active = 2 ziarna ukończone, 2 NIE ZMIERZONO)
DOMAIN: GAME (pomiar; bez zmian kodu gry)
TEMAT: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1
GOAL: zmierzyć lukę wzrostu miast gracz–AI dla gracza AKTYWNEGO przy tej samej wielkości miasta i powiedzieć, ile luki zostaje po odjęciu zamierzonych przewag AI i pasywności.
ZMIANY/COMMIT: tylko katalog `dyspozycje/autobot/runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/` (raport, `pomiary/00-setup.md`, `pomiary/wyniki-*.md`, `pomiary/narzedzia/`, `pomiary/surowe-B|E/` jako gzip). Zero zmian w gra/src, gra/data, gra/tools. Wszystkie patche i build w kopii poza repo (`scratchpad/ga/kopia/gra-p`, dist-B, dist-E). Baza: 85d3aca8e.
TESTY: pomiary w przeglądarce (headless Chrome, realny doStartGame i endTurn) — szczegóły i polecenia w `pomiary/00-setup.md`. Dane z surowych JSON (gunzip), liczby z wyjścia `analyze.py`. Ustawienia: Racja 6, Praca na ulepszenia 100%, trudność gry `hard`, barbarzyńcy/kultura+religia `trudny`, tempo wzrostu `wysoki` (faktyczne x1,5). Koszt jednostek `normalny` — ODSTĘPSTWO od maksimum (przy `wysoki` gracz nie kończy tury od T18–22 w części ziaren; ten sam wybór co w diag).

## Co zmierzono

| Seria | Ziarna ukończone do T40 | Miasta gracza |
|---|---|---|
| B (baza pasywna) | 42, 7, 123, 4242 (4/4) | 1 |
| E_active | 7, 123 (2/2) | 3 |
| E_active | 42 — zatrzymanie T7; 4242 — zatrzymanie T3 — NIE ZMIERZONO | — |

Ostatnia tura T40: w każdym przebiegu B gracz ma 1 miasto (utrata jedynego miasta w tej serii: 0 z 4 — rozbieżność z diag, gdzie było 2 z 4; zanotowane, nie rozstrzygane).

## Scenariusz E_active — realizacja punktów a–f

- (a) 2–3 miasta do T40: TAK, 2 dodatkowe miasta założone realnie przez `__civTest.foundCity` na heksach 4–6 od stolicy (ziarno 7: (53,38), (49,36); ziarno 123 analogicznie). Miasta 3 razem.
- (b) budowa wzrostu/żywności: ODSTĘPSTWO — zamiast kolejki budowy: hak `giveBuildings` (spichlerz, garncarnia, stolarnia, kamieniarski) od T3 w każdej turze we wszystkich miastach gracza, plus „Administratorzy” (`setAutoBuild`, żeby puste kolejki produkcji nie blokowały tury). Pola/irygacja gracza NIE są budowane (pozostają zerowe — jak w B).
- (c) „Korzystaj z zapasów” WŁĄCZONE: TAK, hak `setStockpile(0,true)` (ta sama lista `autoRationsStockpileOwners`, którą steruje przełącznik gry).
- (d) garnizon 1/miasto: TAK, `__civTest.addUnit` (jednostka wojskowa, bez rozkazów = stoi).
- (e) racja 6 / podatki domyślne: TAK (racja 6; podatki bez zmian; blokada skarbca obsługiwana zwiększeniem podatku — jak w obu seriach).
- (f) skarbiec: obejście jak w D/E (skarbiec dopełniany do 500 przy giveBuildings) — ODSTĘPSTWO od realnej gry.
- DODATKOWE ODSTĘPSTWO: wariant E zbudowany na patch-build `ctrl` (wyłączony bilans z przepływu i klamp Racji dla gracza, zgodnie z diag E). Przy włączonym zapasie `requireFlowBalance` i tak wynosi false, więc tu zgodność z grą; klamp Racji jest wyłączony — różnica względem gry NIE ZMIERZONA osobno.

## Wyniki (wyjście analyze.py, T5–T40, składniki wzrostu w pp/turę przed tempem, różnica AI−gracz; wagi = rozkład rozmiarów miast gracza)

| Seria | n gracz / n AI | łączna luka total (pp/turę) | realny wzrost pop/turę gracz vs AI | luka realna |
|---|---|---|---|---|
| B, 4 ziarna (42,7,123,4242) | 144 / 16053 | **+12,93** | 0,07 vs 0,36 | +0,29 |
| B, ziarna 7,123 (porównanie z E) | 72 / 8077 | **+11,88** | 0,08 vs 0,39 | +0,30 |
| E_active, ziarna 7,123 | 225 / 8138 | **+8,02** | 0,10 vs 0,09 | −0,02 |

Rozmiary (pop 2–4 / 5+):
- B 4 ziarna: luka total +12,94 (pop 2–4, n gracz 128) / +12,87 (pop 5+, n 16).
- E_active 7,123: +8,94 (pop 2–4, n gracz 9 — mało) / +7,98 (pop 5+, n 216). Większość obserwacji gracza E to miasta pop 9–10 (nie ma równomiernego rozkładu rozmiarów).

Składniki (E_active, ziarna 7,123, AI−gracz w pp/turę): szczęście +2,71; premia trudności AI +2,00; tempo (paceDelta) +2,67; zaopatrzenie +1,23; inne +0,61; racje −0,53; cywilizacja −0,66 (po stronie gracza); maleMiasto +0,03; spichlerz −0,05.
Składniki (B, ziarna 7,123): paceDelta +3,96; racje +2,86; szczęście +2,24; trudność AI +2,00; zaopatrzenie +1,57; spichlerz +0,38; cywilizacja −0,81.

## Ile luki zostaje u gracza aktywnego

- Luka total (przed tempem): z +11,88 (B) do +8,02 (E_active) przy tych samych ziarnach — zostaje ok. **67 %** luki B (zamknięte ok. 33 %, czyli ~3,9 pp/turę).
- Luka realnego wzrostu pop/turę: z +0,30 do −0,02 — w tych dwóch ziarnach zanika. Rozbieżność między miarą „total” a „real” NIE ROZSTRZYGNIĘTA (prawdopodobnie efekt rozmiaru 9–10 i bramki karmienia; NIE ZMIERZONO w osobnym teście).
- Przedział niepewności: n = 2 ziarna (7, 123) dla E, rozstęp ziaren NIE podany osobno (tylko agregat) — NIE ZMIERZONO. Dispatch wymagał ≥4 ziaren: spełnione tylko dla B.

## Wnioski per pytanie (bez rekomendacji — pytanie ABC zbuduje orkiestrator)

- P1 (racja z zapasów domyślnie): przy włączonym zapasie składnik racji nie tłumaczy już luki (−0,5 pp, gracz lepszy), a zostaje składnik zaopatrzenia +1,2 pp (w B +1,6 pp).
- P2 (+10 kultury AI): w danych składnika „cywilizacja” gracz ma więcej (+0,66 pp po stronie gracza), więc +10 kultury AI nie widać jako przewagi wzrostu w tych pomiarach; samej kultury nie mierzono osobno.
- P3 (darmowe utrzymanie wojska AI do T40): koszt armii imperium AI = 0 w danych, gracz 8,0 (B); w E składnik wojska nie jest wydzielony — ujęty w „zaopatrzeniu” (+1,2 pp). Oddzielny efekt NIE ZMIERZONO.
- Premia trudności AI (+2,0 pp) i tempo (paceDelta +2,7 pp w E) są zamierzone i zostają w luce; po ich odjęciu (8,02 − 2,00 − 2,67) zostaje ok. 3,4 pp/turę, z zastrzeżeniem, że składnik paceDelta może zawierać część premii trudności (rozdział NIE ZMIERZONO).

## Blokady (NIE ZMIERZONO)

1. E_active, ziarno 42: zatrzymanie w T7 — widoczna decyzja buntu („Bunt: Memfis”, przycisk „Zignoruj — bunt potrwa dalej”) nie jest zamykana przez harness, mimo prób kliknięcia (DOM i Playwright locator); przyczyna NIE ROZSTRZYGNIĘTA.
2. E_active, ziarno 4242: zatrzymanie w T3 — trzy nierozstrzygnięte decyzje („WYKONAJ 3”) bez obsługi w harnessie.
3. Harness nie obsługuje ogólnej listy decyzji miast (kolejki produkcji, bunty) — to jest główna przyczyna braku 4 ziaren E. Naprawa wymaga osobnego tematu harnessu.
4. Ziarna 42/4242 E oraz rozstrzygnięcie rozbieżności total vs real: NIE ZMIERZONO.

## Uwagi dla orkiestratora

- Odstępstwa od realnej gry w E_active (b, f, administratorzy, klamp Racji wyłączony) zmieniają wartości bezwzględne; porównanie B vs E jest „względne” przy tych samych ziarnach i zasadach.
- Limit czasu: każdy przebieg ~12–15 min przy 4 równoległych; wszystkie odpalenia w tle, bez run_in_background.
- Nie integrowano, nie wdrażano, nie pushowano na main. Commit tylko w katalogu runu.
- NASTĘPNY KROK: (1) temat harnessu E_active z obsługą decyzji miast (bunt, kolejka produkcji) i pomiar ziaren 42/4242; (2) dopiero potem pytania P1–P3 do turnieju C-018.

DEPLOY/PUSH: NIE WYKONANO
