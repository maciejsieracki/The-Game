# Wypowiadanie wojny

## Metadane

| Pole | Wartość |
|------|---------|
| id | `wypowiedzenie-wojny` |
| tytuł | Wypowiadanie wojny |
| kategoria | Dyplomacja |
| poradnik_ref | Część XII §79.1 |
| json_ref | `diplomacy-war-peace-params.json`, `diplomacy-military-strength-params.json`, `diplomacy-tick-params.json`, `war-rules-params.json`, `diplomacy.json` |
| stan | Stan na 2026-11-13 (weryfikacja w kodzie) |

---

## Wiki‑S

**Wojnę wypowiada się** wobec innej cywilizacji. Gracz decyduje sam. AI wypowiada wojnę, gdy ma wrogie nastawienie, **Zaufanie** pary spadło poniżej **30** i ma **przewagę siły militarnej** nad drugą stroną (armia, rekruci i wygrane bitwy, patrz **Siła militarna** w haśle **Moc (Power) i jej podział na wojskowy i gospodarczy**). Gdy Zaufanie pary utrzymuje się na **zerze** przez kilka tur, silniejsza strona wypowiada wojnę po tym czasie, a gracz nigdy nie zostaje wciągnięty w wojnę automatycznie. Wojna wymuszona przez epokę ma własne zasady startu.

---

## Wiki‑M

### Kiedy AI może wypowiedzieć wojnę (przypadek zwykły)

AI wybiera wojnę (priorytet 4 w `decideAIDiplomacy`, `ai.ts`, ok. linii 7340), gdy jednocześnie:
- nie toczy już wojny z tą cywilizacją, nie ma z nią zablokowanego pokoju i nie ma paktu o nieagresji;
- nie działa okno wczesnej fazy: przez pierwsze **25** tur (`AI_MAJOR_EARLY_NO_WAR_TURNS`) AI nie wypowiada wojny drugiej głównej cywilizacji AI (wojny z graczem i ataki na miasta-państwa nie są objęte tym oknem);
- ma wrogie nastawienie (`willingnessWar > 0`);
- **Zaufanie pary jest poniżej 30** (`wypowiedzenieZaufanie.progZaufaniaWojny`);
- **jej przewaga siły militarnej wynosi co najmniej próg**: bazowo **20%** (`progPrzewagiProc`), przesunięty o charakter cywilizacji i obcięty do zakresu **10–35%** (agresywna AI wypowiada przy mniejszej przewadze, ostrożna przy większej);
- jej agresja archetypu wynosi co najmniej **0,5** (`ai.ts`, `PROG_WOJNA_AGRESJA`, z mnożnikiem trudności).

Relacja i zwykły wskaźnik siły (respekt względny) nie wchodzą już do tej bramki.

### Hamulec zerowego Zaufania (wojna po N turach)

- Licznik kryzysu liczy **kolejne tury, w których Zaufanie pary wynosi 0** (`p6.kryzysProgZaufania = 0`). Relacja nie steruje licznikiem.
- Liczba tur **N** pochodzi z profilu cywilizacji: `clamp(round(8 − 0,5 × dip_prog_wojny), 3, 7)`, czyli **od 3 do 7 tur** (dla wartości bazowej `dip_prog_wojny = 5` wychodzi **6**). Dla pary brane jest wyższe N z dwóch profili; gracz ma profil bazowy.
- Gdy licznik dojdzie do N, wojnę wypowiada **silniejsza strona wg siły militarnej** (remis rozstrzyga armia, potem kolejność identyfikatorów).
- **Gracz nigdy nie wypowiada wojny automatycznie z hamulca.** Gdy silniejszą stroną jest AI, gracz dostaje jedno ostrzeżenie na epizod zerowego Zaufania (komunikat z liczbą tur do wojny).
- **„Nóż w plecy”** (Normalny i Trudny, AI z Epoki Brązu i wyższej): gdy silniejszy jest gracz, słabsza AI z zerowym Zaufaniem nie atakuje, dopóki gracz prowadzi wojnę z inną cywilizacją. Wtedy ta słabsza AI może wypowiedzieć wojnę graczowi (wpis w karcie zdarzeń: „Nóż w plecy: zerowe Zaufanie, wojna na innym froncie”). Bez wojny gracza z kimś innym para nadal czeka w kolejce.
- Hamulec wyłącza się, gdy Zaufanie wzrośnie powyżej zera albo gdy para już jest w wojnie.
- **Koalicja przeciw liderowi** (Normalny i Trudny; na Łatwym nie występuje): gdy jesteś wyraźnie najsilniejszy militarnie (żadna cywilizacja komputera osobno cię nie przewyższa), cywilizacje z **niskim Zaufaniem** do ciebie (poniżej 10 ze 100), bez żadnych umów z tobą i niebędące twoimi sojusznikami, mogą się zjednoczyć. Koalicja powstaje tylko wtedy, gdy suma ich sił przekracza **80%** twojej siły. Liczba uczestników zależy od twojej epoki: **Kamień do 2**, **Brąz do 3**, **Żelazo do 4**. Uczestnicy zawierają ze sobą sojusz koalicyjny automatycznie (bez zwykłego progu Zaufania i Relacji; limit sojuszy nadal obowiązuje), a nie mogą być ze sobą w wojnie ani w blokadzie pokoju czy rozejmu. Dostajesz **ostrzeżenie** w dzienniku zdarzeń na **3 tury** przed wypowiedzeniem wojny. Wojny koalicji nie wybuchają przed **turą 40**, a w Kamieniu cywilizacja komputera prowadzi najwyżej jedną wojnę naraz. Koalicja **rozpada się**, gdy uczestnik zawrze z tobą pokój lub rozejm albo jego Zaufanie do ciebie wzrośnie do 10 lub więcej. Chronią cię dobre relacje i sojusze: nie wchodzą do koalicji cywilizacje, którym ufasz i które ufają tobie. Ryzyko osamotnienia rośnie, gdy rośniesz w siłę i nie masz przyjaciół.
- W wojnie Zaufanie pary **tkwi na zerze** (tick go nie podnosi), a licznik kryzysu nie liczy: para w wojnie ma licznik 0 i brak ostrzeżenia. Licznik ruszy dopiero po pokoju i ponownym spadku Zaufania do zera.
- Pole N nie występuje w `diplomacy-tick-params.json` (dawne `p6.kryzysTurDoWojny` usunięto jako martwe): silnik podaje N z profilu wojny pary (`main.ts`, `diploBrakeCrisisStep`). Flaga w kodzie (`DIPLO_TICK_WAR_BRAKE_ENABLED_DEFAULT`, `diplomacy-tick-war-brake.ts`) ma wartość **włączoną**; pole `flagaDomyslna` w JSON nie jest czytane.

### Bramki wojen wymuszonych przez epokę

- Wojny wymuszone przez epoki (Kamień, Brąz, Żelazo) startują dopiero od **tury 40** (licząc od wejścia właściciela w epokę).
- W epoce **Kamienia** może trwać tylko **jedna** wojna naraz.
- Każda cywilizacja może mieć **jedną** wymuszoną wojnę na epokę.
- **Sojusznik jest chroniony przed wojną epoki:** cywilizacja, z którą masz sojusz (obronny lub pełny), nie zostanie wybrana na cel wymuszonej wojny epoki, także gdy sojusz łączy ją z komputerem. Wojna epoki nie zrywa sojuszu z trzecią cywilizacją.

### Plusy i minusy

**Dla gracza**
- Plus: wojnę możesz wypowiedzieć, kiedy chcesz, więc masz pełną kontrolę nad momentem ataku.
- Plus: bramki epokowe chronią przed falą wojen na starcie gry.
- Minus: wypowiedzenie wojny bez ostrzeżenia kosztuje **−10 Wiarygodności** i karencję jednej tury.
- Minus: wojna zeruje Zaufanie wobec wroga, więc odbudowa relacji trwa długo.
- Minus: długie zerowe Zaufanie z silniejszym AI kończy się wojną, której nie wypowiedziałeś sam; zostaje tylko ostrzeżenie.

**Dla AI**
- Plus: AI z przewagą siły i niskim Zaufaniem może wypowiedzieć wojnę bez czekania na wrogość gracza.
- Minus: hamulec zerowego Zaufania opóźnia wojnę o N tur od chwili, gdy Zaufanie spadło do zera.

### Etykiety nastawienia przy niskim Zaufaniu

Wrogi poniżej Zaufania 10, Nieufny przy Zaufaniu 10–29 (szczegóły: hasło **Relacja**). W wojnie etykieta to zawsze Wrogi.

### Zasady wdrożone z decyzji właściciela (2026-11-13)

- Wypowiedzenie wojny przez AI wymaga Zaufania poniżej **30** i przewagi siły militarnej co najmniej progu (20%, z przesunięciem charakteru 10–35%). Samo Power ani Relacja nie wystarczają.
- Przy Zaufaniu **0** przez N tur (3–7 wg profilu) silniejsza strona wypowiada wojnę. Gracz nigdy automatycznie.
- Słabsza strona o więcej niż próg siły nie wypowiada wojny sama (poza wojną epoki): bramka wymaga przewagi AI, więc słabsze AI nie spełnia warunku.

---

## Przykład liczbowy

Dwie cywilizacje, AI ma przewagę siły 25% (powyżej progu 20%), Zaufanie pary spada z 12 na 8 w jednej turze, potem na 0. Licznik zerowego Zaufania rośnie co turę. Po N tur (N z profilu pary, od 3 do 7) silniejsza AI wypowiada wojnę, a gracz dostaje wcześniej jedno ostrzeżenie. Gdyby Zaufanie wzrosło do 1 przed upływem N tur, licznik się zeruje.

---

## Poradnik‑L

→ `docs/PORADNIK-GRACZA/12-dyplomacja.md` §79.1

---

## Parametry

| Wartość | Skąd (plik:klucz) |
|--------:|-------------------|
| 30 | `diplomacy-war-peace-params.json:wypowiedzenieZaufanie.progZaufaniaWojny` |
| 20 | `diplomacy-military-strength-params.json:progPrzewagiProc.wartosc` |
| 10 | `diplomacy-war-peace-params.json:przesuniecieProguWojnyCharakter.min` |
| 35 | `diplomacy-war-peace-params.json:przesuniecieProguWojnyCharakter.max` |
| 0 | `diplomacy-tick-params.json:p6.kryzysProgZaufania` |
| 0.5 | `kod:ai-prog-wojna-agresja` |
| 25 | `kod:ai-early-no-war-turns` |
| 8 | `diplomacy-war-peace-params.json:hamulecRelacji.bazaN` |
| 0.5 | `diplomacy-war-peace-params.json:hamulecRelacji.wagaProgWojny` |
| 3 | `diplomacy-war-peace-params.json:hamulecRelacji.minN` |
| 7 | `diplomacy-war-peace-params.json:hamulecRelacji.maxN` |
| 40 | `war-rules-params.json:delayInterCivWarsUntilTurn` |
| 1 | `war-rules-params.json:maxConcurrentWarsStone` |
| 1 | `war-rules-params.json:maxEraForcedWarsPerCivPerEra` |
| -10 | `diplomacy.json:params.wiarygodnoscN1BezOstrzezenia` |
| 1 | `diplomacy.json:params.wiarygodnoscN1KarencjaTur` |

Wiersze o progach Relacji (`progWojnyRelacji`, `hamulecRelacji.progKryzysuMinusPunkty`) zostały w JSON jako informacja. Nie sterują już wojną.

---

## Historia / decyzje

Hasło zweryfikowane w kodzie 2026-11-13 (R-WEB-DIPLO-CIVPEDIA-Q1, runda 3). Zasady „Zaufanie 30 / przewaga siły / zero przez N tur” są wdrożone (R-WEB-DIPLO-WAR-DECLARE-ZERO-TRUST-Q1, R-WEB-DIPLO-WAR-CHARACTER-THRESHOLD-Q1), zgodnie z DECYZJĄ WŁAŚCICIELA 2026-11-13. Bramka AI (`ai.ts`) nie używa już progu rw ani Relacji <30. Stara wersja hasła opisywała hamulec po Relacji i wczesne okno 25 tur; nie była zgodna z kodem.

Rozbieżność usunięta (R-WEB-DIPLO-TRUST-WAR-N6-CLEANUP-Q1): martwe pole `kryzysTurDoWojny` z `diplomacy-tick-params.json` zostało usunięte; N pochodzi wyłącznie z profilu wojny pary. Pole `flagaDomyslna: false` w JSON nadal nie jest czytane przez kod (flaga w kodzie jest włączona). Hasło podaje stan faktyczny z kodu.
