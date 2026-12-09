# R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1 — raport Evaluatora (runda 1/5)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian gry)
TEMAT: R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1
GOAL: ustalić, co daje obrońcy przewagę w lustrzanych bitwach AUTO i czy jest zamierzona.
ZMIANY/COMMIT: oceniany kandydat bb6765198ebab884944b6ace2499fc3546a54eea (baza 3e81324e83d727dd4bacedaf045f3d95b5def0e5). Ten raport: jedyny plik dodany przez Evaluatora. Evaluator nie wydaje werdyktu końcowego; STATUS wyżej = ocena kompletności względem kryteriów dispatchu.

## 1. Allowlista i zakres
- `git diff --name-only baza..kandydat` = 8 plików, wszystkie pod `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/` (raport Operatora + `pomiary/`). `gra/` bez zmian. Brak osłabionych testów (brak jakichkolwiek testów w diffie). Allowlista: OK.
- Mutacja dla testów dowodowych: N/D (temat czysto pomiarowy, kandydat nie dodaje testów).

## 2. Bramki odtworzone samodzielnie (gra/, node_modules z npm ci --ignore-scripts, kandydat bb6765198)
- `npx tsc --noEmit` (TS 5.9.3): exit 2, JEDEN błąd `src/ui/eventViewport.ts(38,24): TS2488 NodeListOf<Element> must have [Symbol.iterator]`. Plik niezmieniony przez kandydata (gra/ bez zmian), więc błąd jest przedistniejący w bazie; punkt odniesienia §6 mówi 0 błędów. Operator nie uruchomił tsc (jego §9).
- logic-test 213/213 (exit 0); tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0. Wszystkie exit 0.
- Ścieżka mocy: `node pomiary/power-mirror.cjs` -> `power-mirror.json` BIT-W-BIT identyczny (cmp) z wersją Operatora (deterministyczne).
- Scena: `N=12 PEWNE_N=12 PAR=4 PATHS=pomin HITS=losowe,pewne FORTS=0 node tools/battle-scene-probe.cjs` odtworzone: losowe 33,3/66,7 w obu rolach, pewne 0/100 w obu rolach, defStrikesFirstPct=100, sampleSeq `d1 a1 a2 d2 d2 d3 d4 d5 d6` (pewne). Liczby Operatora potwierdzone.

## 3. Zarzuty (ponumerowane)

1. KRYTERIUM NIESPEŁNIONE: pkt (3) dispatchu „wskaż w kodzie mechanizm, który daje przewagę”. Raport §1/§5 sam przyznaje „przyczyna w kodzie: NIEUSTALONA”. Dowód: operator nie wykonał śladu rundy 1; tezę „pierwszy cios obrońcy” zmierzył jako korelację (blowSeq zaczyna się od `d1`), nie jako przyczynę, a kod (battleScene.ts, budowa `order`, ~l.5764–5776, atakujący przed obrońcą w parze) przeczy tej korelacji, czego nie rozstrzygnięto. Wniosek (4) „KANDYDAT BŁĘDU” opiera się więc na niewyjaśnionym zjawisku.
2. ZASIĘG POMIARU SCENY: dispatch wymaga ≥3 składów lustrzanych (piechota / mieszany / dystansowi) × ≥12 ziaren × obie role w harnessie AUTO. Scena zmierzona tylko dla 1 składu (1 Wojownik vs 1 Wojownik). Składy mieszane i dystansowi w scenie NIE ZMIERZONO (raport §4, §7 to przyznaje). Pytanie dispatchu o lustro 6-osobowe nie zostało zbadane w silniku sceny.
3. KONTROLE WARIANTÓW (pkt 2 dispatchu) niewykonane: teren zerowy/pola, ta sama inicjatywa, rozstawienie symetryczne, fort w scenie, kierunek/flanka/tył, zasięg pierwszego ciosu — z listy (a)–(d) wykonano tylko zamianę stron. Rozdzielenie przyczyn, które było istotą GOAL, nie nastąpiło.
4. NIEPEŁNY MODEL ŚCIEŻKI MOCY: `power-mirror.cjs` NIE wywołuje prawdziwej `effectiveDefenderM`, tylko ją odtwarza z mnożnikiem terenu = 1 i surową Obroną, wbrew opisowi „prawdziwe funkcje”. Dwie kopie tej funkcji różnią się: `main.ts:39178` (ścieżka z mapy, bitwa W POLU: `terrMult = terrainDefenseMultiplier(...)` na CAŁYM M, `structMult` mnożone, `combatPowerScaledDefFor` z +50% Obrony za fortyfikację/weterana) vs `battle/mapFieldBattle.ts:244` (miasto bez muru: teren = 1). Mirror odpowiada tylko wariantowi „miasto bez muru”. Wniosek „lustro AUTO z mapy = REMIS w 100%” jest więc nieważny dla bitwy w polu z terenem i fortyfikacją — czyli dokładnie dla przypadku, w którym obrońca „zwykle” ma przewagę; teren/fortyfikację/weterana mirror pomija, a dispatch (2b) żądał ich rozdzielenia.
5. BRAK WYMAGANEGO ROZSTĘPU I EFEKTYWNEJ PRÓBY: kryteria wymagają „n ≥ 12 na komórkę, rozstęp”. Tabele nie zawierają rozstępu/przedziału. W trybie pewnym wszystkie 12 przebiegów są identyczne (atkWin 0, avgBlows 2/7, straty 27,3 — brak wariancji), więc efektywne n=1; Operator tego nie zaznacza. Ścieżka mocy: n=200 ziaren RNG, ale bez rozstępu, a przy struct 0 i 40 wynik jest deterministyczny przed losowaniem.
6. NIEUDOWODNIONA PRZYCZYNOWOŚĆ „pierwszego ciosu”: w trybie pewnym obrońca wykonuje 7 ciosów, atakujący 2 (`d1 a1 a2 d2 d2 d3 d4 d5 d6`), przy czym 5 ostatnich ciosów obrońcy idzie bez ciosów atakującego, a atakujący traci 100% HP przy stracie obrońcy 27,3%. Sama przewaga jednego pierwszego ciosu tego nie tłumaczy; wskazuje to raczej na rozbicie morale/pościg (reguła zwycięzcy doganiającego rozbitego, Q107) po 2 ciosach. Operator tego nie sprawdził (tylko hipotezy (a)/(b) w §5), a nazwał pierwszy cios „zmierzonym mechanizmem”.
7. BRAK ARTEFAKTÓW WSKAZANYCH W RAPORCIE: §8 wymienia `pomiary/probe-1v1.log` i `pomiary/probe-1v1-pewne.log`; w commicie ich nie ma (diff zawiera tylko .json/.cjs/.ts). Brak też surowego dowodu dla tabeli losowej poza `probe-1v1-raw.json`. Surowe dane tabeli scenowej niepełne (np. brak odpowiednika `auto` w trybie losowym jako osobnego pliku, o ile nie zawiera go raw.json).
8. GREP DECYZJI WŁAŚCICIELA NIEUDOKUMENTOWANY: pkt (3) wymaga grep po USTALENIA-WLASCICIELA.md i PYTANIA-OTWARTE.md. Raport powołuje się na C-COMBAT-Q1 (komentarz w kodzie) i DANE-DO-MASTERA.md:67, ale nie podaje wykonanego grepu ani ścieżki USTALENIA-WLASCICIELA.md (w drzewie bieżącego main pliku nie ma; istnieje tylko `runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md` na gałęzi dispatchów). Moje własne grepy tam: brak trafień na „pierwszy cios/inicjatywa/kolejność” — wniosek „zamierzenia NIE ZNALEZIONO” jest prawdopodobnie trafny, ale Operator nie pokazał dowodu przeszukania.
9. DRIFT CYTATÓW KODU (drobne): „battleScene.ts” bez ścieżki (faktycznie `gra/src/battle/battleScene.ts`); `turnOrder` budowane ok. l. 5764–5776 (raport: 5759–5772), `cityGatedTerrainMultiplier` city-defense.ts:180 (raport: :185). Treść cytatów prawdziwa, numery przesunięte o 4–5 linii.
10. BRAMKA tsc POMINIĘTA przez Operatora (jego §9) mimo wymogu bramek z dispatchu; moje odtworzenie: 1 przedistniejący błąd TS2488 (patrz §2), nie wprowadzony przez kandydata — do zanotowania jako odchylenie od punktu odniesienia 0 błędów, nie jako regresja kandydata.

## 4. Co jest wiarygodne (bez zarzutu)
- Lustro ścieżki mocy dla składu „miasto bez muru”, struct 0 = remis, upset symetryczny (UPSET_R_THRESHOLD 1,15 / UPSET_CHANCE 0,2, TIE_EPS 0,01 potwierdzone w auto-battle-params.ts). Wynik odtwarzalny bit-w-bit.
- Scena 1v1 Wojownik: odtworzone 33,3/66,7 (losowe) i 0/100 (pewne), obrońca zadaje pierwszy cios w 100% przebiegów, wynik nie zależy od właściciela (gracz/barbarzyńca).
- Uczciwe oznaczenie NIE ZMIERZONO w §4/§7.

## 5. Podsumowanie
Pomiar odtwarzalny i uczciwie opisany, ale nie spełnia kryteriów dispatchu: brak mechanizmu w kodzie (1), 1 z ≥3 składów w scenie (2), brak kontrol rozdzielających przyczyny (3), mirror mocy nie obejmuje terenu pola/fortyfikacji (4), brak rozstępu (5). Zalecenie dla Operatora r2: ślad aktywacji rundy 1 (kto się rusza/uderza, rozbicie morale vs pierwszy cios), warianty terenu/inicjatywy, składy mieszany i dystansowy w scenie, wywołanie realnej `effectiveDefenderM` z terenem pola i fortyfikacją.

TESTY: tsc 1 błąd przedistniejący (TS2488 eventViewport.ts:38), logic 213/213, tech-tree 20/0, research 33/33, unit-replace 21/21, combat 6/6, unit-power 6/0; power-mirror cmp IDENTICAL; sonda sceny odtworzona (N=12, pomiń, losowe+pewne, FORTS=0).
BLOKADY: brak (INFRA OK: npm ci, Chromium, vite).
RUNDY: ocena rundy 1/5 Operatora.
NASTĘPNY KROK: Obrona Operatora / runda 2 wg zarzutów 1–6; następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: przedistniejący błąd tsc TS2488 w gra/src/ui/eventViewport.ts:38 (punkt odniesienia §6 mówi 0) — warto zarejestrować jako osobny drobny temat; poza zakresem tego tematu.
