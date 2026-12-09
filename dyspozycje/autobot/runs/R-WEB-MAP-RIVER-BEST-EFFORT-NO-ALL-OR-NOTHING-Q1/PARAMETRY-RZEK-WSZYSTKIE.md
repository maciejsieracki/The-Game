# Parametry generowania rzek — wszystkie rozmiary map × poziom (Mało / Normalnie / Dużo)

Stan: wartości AKTUALNE (cele; nic nie zmieniane). Źródło: zrzut realnych funkcji gry (params-effective-v2.md, baza dbf0f9f8e — tej bazy nie ma w moim klonie, więc NIE_ZMIERZONO ponownie na bieżącym main; stałe poniżej sprawdzone w bieżącym kodzie gen-helpers.ts).

## 0. Najważniejsze: typ mapy NIE jest parametrem rzek
W kodzie rzek nie ma osobnych wartości dla Pangea / Wysp / Kontynentów. Typ mapy wpływa tylko pośrednio: przez kształt lądu (wielkość największej masy lądu) i jedną flagę „Pangea = jedna masa lądu” (gen-helpers.ts:10344–10400), która zmienia profil pracy (liczba rund domykania, limity bezczynności) i dodaje dobudowę głównych rzek we wnętrzu (ensurePangeaInteriorMainRivers, l.10501). Wartości długości, odstępów i liczby rzek zależą od: rozmiaru mapy, poziomu rzek i wielkości danej masy lądu.
Efekt dla typów (wynika z wielkości mas lądu):
- Kontynenty: kilka dużych mas → po 1 drzewie na ~140 pól lądu (wzór niżej), profil „large-map/huge-mass” na dużych mapach.
- Wyspy: wiele małych mas → większość to ciek krótki (masy 8–56 pól) albo mini-drzewo (57+), długości celu 15/25/35 często niedostępne (hipoteza centralna, niezmierzona).
- Pangea: jedna ogromna masa → profil „pangea”, jedno wielkie pole gry dla głównych rzek, dobudowa we wnętrzu.

## 1. Rozmiary map

| rozmiar | w×h | etykieta wielkości | areaScale |
|---|---|---|---|
| malenki | 76×52 | mala | 0.443 |
| maly | 108×74 | srednia | 0.630 |
| standardowy | 168×120 | duza | 1.000 |
| duzy | 240×168 | ogromna | 1.414 |
| ogromny | 336×238 | ogromna | 1.992 |
| superogromny | 672×476 | super | 3.983 |

## 2. Parametry rzek: rozmiar × poziom

Znaczenie (po ludzku): minLen/maxLen = cel najkrótszej/najdłuższej rzeki głównej (pola); mainCell/tributaryCell = gęstość siatki pokrycia dla głównych/dopływów (mniejsza = gęściej); feederMinLen = min. długość dopływu zasilającego; hardMeanderLen = długość odcinka, po którym wymuszone jest „wyprostowanie” zakola; mouthTailLen = ostatnie pola biegu do morza; minInlandFromSea = min. odległość źródła od morza; reliefSearchMax = promień szukania źródła; expandSourceRadius = promień rozszerzania źródła; feederSourceSepMult = odstęp źródeł dopływów.

| rozmiar | Poziom | minLen | maxLen | mainCell | tributaryCell | gridTraceMinLen | feederMinLen | hardMeanderLen | mouthTailLen | minInlandFromSea | reliefSearchMax | expandSourceRadius | feederSourceSepMult |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| malenki | Mało | 10 | 30 | 10 | 5 | 5 | 4 | 4 | 3 | 2 | 6 | 1 | 0.35 |
| malenki | Normalnie | 16 | 39 | 5 | 3 | 6 | 4 | 4 | 3 | 2 | 6 | 1 | 0.35 |
| malenki | Dużo | 18 | 39 | 5 | 3 | 6 | 4 | 4 | 3 | 2 | 6 | 1 | 0.35 |
| maly | Mało | 10 | 30 | 10 | 5 | 5 | 4 | 5 | 3 | 2 | 9 | 1 | 0.35 |
| maly | Normalnie | 16 | 48 | 5 | 3 | 6 | 5 | 5 | 3 | 2 | 9 | 1 | 0.35 |
| maly | Dużo | 23 | 55 | 5 | 3 | 6 | 5 | 5 | 3 | 2 | 9 | 1 | 0.35 |
| standardowy | Mało | 15 | 45 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 14 | 2 | 0.35 |
| standardowy | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 14 | 2 | 0.35 |
| standardowy | Dużo | 35 | 90 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 14 | 2 | 0.35 |
| duzy | Mało | 15 | 45 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 20 | 3 | 0.35 |
| duzy | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 20 | 3 | 0.35 |
| duzy | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 20 | 3 | 0.35 |
| ogromny | Mało | 15 | 52 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 28 | 4 | 0.35 |
| ogromny | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 4 | 0.35 |
| ogromny | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 4 | 0.35 |
| superogromny | Mało | 15 | 104 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 28 | 5 | 0.35 |
| superogromny | Normalnie | 25 | 104 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 5 | 0.35 |
| superogromny | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 5 | 0.35 |

## 3. Stałe niezależne od poziomu i rozmiaru (z kodu, gen-helpers.ts)
| parametr | wartość | linia |
|---|---|---|
| Hierarchia drzewa: średnich na główną / małych na średnią | 4 / 4 (1:4:16) | 12065–12066 |
| Hex lądu na jedno drzewo | 140 | ~12062 |
| Limit gałęzi na rodzica (średnie / małe) | 6 / 8 | 12068–12069 |
| Cel i minimum długości średniego dopływu (pola poza rodzicem) | 12 / 6 | 12073 |
| Cel i minimum długości małego dopływu | 3 / 2 | 12074 |
| Odstęp ziaren średnich wzdłuż dużej rzeki (N, dziś stały) | 4 hex, niezależnie od mapy | 5763–5767 |
| Min. długość netto dopływu zależnie od mapy (min. wymiar <80 / <120 / reszta) | 4 / 5 / 7 | 5772–5777 |
| Odstęp ziaren małych wzdłuż średniej (M) | BRAK osobnej stałej — mała wynika z siatki tributaryCell (3 lub 5) i limitów 4 na średnią | do potwierdzenia przez Operatora (sekcja „REGUŁY ZIAREN”) |
| Min. odległość między głównymi | 3 | 5759 |
| Maks. odstęp ujść wzdłuż wybrzeża: Maleńki/Mały=5, od Standardowego 7 (dla mas ≥ 57; mniejsze 2) | patrz C1 w zrzucie | 5779–5786 |
| Próg pełnego drzewa (masa lądu ≥ 57); ciek krótki: masy 8–56, max 8 pól | 57 / 8–56 / 8 | 12076–12080 |
| Mnożnik liczby głównych: Mało 0,6 / Normalnie 1 / Dużo 3 | wzór: główne = max(1, zaokr(masa/140 × mnożnik)) | 13013, 13033 |

## 4. Liczba głównych rzek na masę lądu (wzór z kodu)
| masa lądu (pola) | Mało | Normalnie | Dużo |
|---|---|---|---|
| 5–57 | 1 | 1 | 1 |
| 100 | 1 | 1 | 2 |
| 400 | 2 | 3 | 9 |
| 2000 | 9 | 14 | 43 |

## 5. Cel pokrycia wnętrza lądu rzekami (średnia odległość pola lądu od rzeki, im mniej tym gęściej)
Poniżej progu masy 57 pól pokrycie nie jest wymagane. Wartości (avg, per poziom Mało/Normalnie/Dużo): masy 57–930 na Maleńkiej 0,68/0,55/0,50; od ~1100 pól 1,82/1,49/1,35 (dopuszczone 2% pól dalej niż 5 od rzeki). Pełne tabele per rozmiar: pomiary/params-effective-v2.md sekcja D (Maleńki, Mały, Standardowy, Duży).

## 6. Nowe (do ustalenia przez właściciela): reguły ziaren
- N = co ile heksów z dużej rzeki wypływa średnia — dziś stałe 4, bez zależności od rozmiaru mapy ani poziomu.
- M = co ile heksów ze średniej wypływa mała — dziś BRAK jawnej reguły.
- Obie wartości mają zależeć od wielkości mapy (decyzja właściciela 2026-12-09). Warianty A/B/C przygotuję po inwentaryzacji Operatora (run RIVBEST r3) i turnieju C-018.
