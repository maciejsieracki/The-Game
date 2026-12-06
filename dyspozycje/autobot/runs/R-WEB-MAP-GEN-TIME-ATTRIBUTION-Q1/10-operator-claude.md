STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-GEN-TIME-ATTRIBUTION-Q1
GOAL: ustalić POMIAREM, który składnik kandydata FALI 966 wydłuża generowanie mapy (pangea, Standardowy, ziarno 42, rzeki Dużo) i czy to koszt zaakceptowany w Q54=A czy nowa regresja. Temat pomiarowy: zero zmian w gra/src i gra/data.

ZMIANY/COMMIT: tylko raport i dane pomiarowe w dyspozycje/autobot/runs/R-WEB-MAP-GEN-TIME-ATTRIBUTION-Q1/ (10-operator-claude.md, pomiary/*). Zero zmian w gra/src, gra/data, gra/tools. Commit sprawdzany przez `git diff --stat` względem startowego 64c151a51.

NARZĘDZIA: gra/src/map/generator.ts (generateMap) bundlowany esbuild z gra/node_modules (npm ci --ignore-scripts w worktree). Skrypty pomiarowe poza repo, kopie w pomiary/ (build.cjs, run.cjs, drive.sh, bisect.sh). Mierzone: process.cpuUsage (user+system) i performance.now wokół generateMap, czas faz z map.mapGenTimings (genTimer), skrót SHA-256 sortowanych heksów (terenBazowy, nakladka, zloze). Każdy przebieg osobnym procesem Node, sekwencyjnie (jeden naraz). Load (os.loadavg) zapisany przed i po każdym przebiegu.

ŚRODOWISKO: maszyna 4 vCPU, współdzielona z innymi procesami (Chromium z innych sesji). Load 1-min w trakcie pomiarów 2,5–7,1 (dispatch: >4). Reguła „czekaj do load<4,5, max 6 min na stan" była stosowana w głównej serii; bisekcja działała bez czekania. Wall-time jest zawyżony obciążeniem; CPU-time jest wiarygodniejszą miarą, ale też rośnie przy rywalizacji o rdzenie. Rozrzut powtórzeń pangea Dużo i Normalnie: do 4–5% (CPU).

## 1. Punkty pomiarowe (kod = checkout istniejących commitów, bez scalania)

| Punkt | SHA | Uwagi |
|---|---|---|
| P0 | 64c151a51 | origin/main (ROBOCZA FALA 965) |
| P1 | 37f29ca5d | RIVERQ47B r5. UWAGA: baza 4aadd3f01, nie P0 (P0 nie jest przodkiem P1) |
| P2 | 9cb3e1b61 | RIVQ55C r3 (na linii z Q56A) |
| P3 | 6129d3152 | RIVQ56A r5 |
| P4 | 3eb8d8bd9 | WORLDDENSITY r4 |
| P5 | 0d3b4cdf0 | INTEG966 r1 (kandydat FALI 966) |
| BASE1 | 4aadd3f01 | kontrola: baza P1 (dodatkowy punkt) |
| C0 | 839d7e7de | kontrola: baza gałęzi Q47B/Q55C/Q56A (dodatkowy punkt) |
| SEED1ND, RIVSLOW na P0 | cherry-pick -n | KONFLIKT na P0: NIE ZMIERZONO (obie zmiany są już w P5 przez merge INTEG966; P5 zmierzono) |

## 2. Tabela główna: pangea Standardowy (168×120), ziarno 42, rzeki Dużo (high), 2 powtórzenia każdy

Mediana z 2 powtórzeń (r1, r2 podane w pomiary/20-wyniki-matrix.jsonl; różnica CPU między r1 a r2 do 4%).

| Punkt | CPU s | Ścienny s | riversMain s | riversFill s | starts s* | Skrót mapy |
|---|---|---|---|---|---|---|
| P0 | 28,1 | 27,6 | 15,5 | 3,1 | 1,6 | 765420e7 |
| BASE1 (4aadd3f01) | 29,5 | 28,8 | 16,3 | 3,7 | 1,5 | 765420e7 |
| C0 (839d7e7de) | 79,8 | 81,0 | 62,1 | 8,9 | 2,7 | 016e74ea |
| P1 | 73,0 | 72,3 | 55,1 | 8,1 | 2,5 | 016e74ea |
| P2 | 119,3 | 118,8 | 56,6 | 8,4 | 47,0 | 016e74ea |
| P3 | 115,4 | 114,3 | 54,7 | 8,1 | 44,9 | 016e74ea |
| P4 | 118,0 | 118,2 | 55,8 | 8,3 | 47,1 | 016e74ea |
| P5 | 121,2 | 122,7 | 57,7 | 8,7 | 48,9 | 016e74ea |

*starts: w kodzie etykieta fazy „starts" (generator.ts:655) obejmuje także późniejsze przebiegi po starcie: ensureRiverOutlets, purgeOpenOceanLandSpecksAndReconcileRivers, ensureReliefGridCoverage, ensureDepositGridCoverage, ensureForestGridCoverage (generator.ts:655–775, potwierdzone w 15616db13). Samo computeStartPositions i placeVillages zajmują ok. 1–3 s.

Uwaga do skrótów: P0 ma inny skrót mapy (765420e7) niż P1–P5 (016e74ea) bo RIVERQ47B zmienia rzeki. P1–P5 mają identyczną mapę dla pangea Dużo, więc różnica czasu między nimi nie wynika z innej mapy.

## 3. Pozostałe konfiguracje (matrix; pangea Normalnie 2 powt., pozostałe po 1 przebiegu)

| Punkt | pangea Normalnie CPU s (2 powt.) | kontynenty Standardowy Dużo CPU s (1) | Mały (108×74) kontynenty Dużo CPU s (1) |
|---|---|---|---|
| P0 | 41,4 | 120,9 | 20,0 |
| P1 | 103,9 | 75,3 | 15,9 |
| P2 | 128,7 | 76,2 | 15,3 |
| P3 | 121,7 | 74,3 | 15,4 |
| P4 | 123,5 | 75,9 | 15,1 |
| P5 | 134,8 | 82,5 | 16,2 |

Pangea Normalnie: riversMain P0 28,8 s → P5 87,4 s; starts P0 1,4 s → P5 32,8 s. Skrót mapy 3e931357 (P0) i 683ee0fc (P2–P5).

Obserwacja: na kontynentach i na mapie Mały wzrost jest mały lub zerowy względem P0 (kontynenty Standardowy: P0 120,9 s to pojedynczy przebieg przy load 5,5, bez odniesienia — P1–P5 75–83 s; NIE ROZSTRZYGNIĘTE czy P0 jest tu wartością odstającą, bo brak powtórzeń). Różnica w pangea dotyczy więc głównie tej konfiguracji.

## 4. Składniki skoku (pangea Dużo, CPU, P0 → P5)

Suma skoku z tabeli: 28,1 → 121,2 s = +93 s. Rozkład:
- riversMain: +42 s (15,5 → 57,7). Wnosi linia RIVERQ47B (krótkie rzeki do morza na lądach 57+, wariant B). Zakres między BASE1 (4aadd3f01, 16,3 s) a C0 (839d7e7de, 62,1 s) — baza P0 nie ma tego składnika, więc P0→P1 nie jest efektem bazy (BASE1 = P0 w CPU i w fazach). Konkretny commit w zakresie 4aadd3f01..839d7e7de NIE ROZSTRZYGNIĘTY (nie bisekcjonowany); pierwszy commit linii: 41858759e „krótkie rzeki do morza na lądach 57+ (wariant B)".
- starts (w praktyce tail po starcie): +47 s (1,6 → 48,9). Pojawia się między punktami w łańcuchu Q56A (bisekcja poniżej). Mapa jest identyczna przed i po (skrót 016e74ea na P1 i P14), więc wzrost nie wynika z innego terenu, tylko z kodu wykonywanego po starcie.
- riversFill: +5,6 s (3,1 → 8,7) — mały, w granicach zmiany rzek.
- pozostałe fazy (terrain, landSea, relief, coast, forest, deposits): bez zmian powyżej szumu.
Suma składników: 42 + 47 + 6 = 95 s, zgodnie z 93 s zmierzonymi.

## 5. Bisekcja fazy „starts" w łańcuchu 839d7e7de → 6129d3152 (pierwszy rodzic, 19 commitów; pangea Dużo, 1 przebieg każdy)

| Pozycja | Commit (skrót) | starts s | CPU s | Skrót mapy |
|---|---|---|---|---|
| 0 | 839d7e7de | 2,7 | 79,8 | 016e74ea |
| 1 | 9f0115ad0 (Q55C r1) | 2,2 | 77,6 | 016e74ea |
| 2 | 21dcf8f42 (Q55C obrona r2) | 2,5 | 73,0 | 016e74ea |
| 5 | 6635a7871 (Q56A operator r2) | 2,7 | 73,8 | 016e74ea |
| 8 | 15616db13 (Q56A r3 budżet) | 9,8 | 81,4 | 0edb351b |
| 10 | 249408858 (Q56A r3 instrumentacja) | 10,1 | 84,1 | 64469e59 |
| 12 | ee57dda0f (Q56A r4 cel pokrycia) | 9,2 | 81,9 | 64469e59 |
| 13 | 8f6f3e001 (Q56A r4 cel po tierze) | 98,6 | 167,7 | 3013ac90 (pojedynczy przebieg, load wysoki) |
| 14 | 1a328ff2e (Q56A r4 cel Ziemia) | 47,3 | 120,1 | 016e74ea |
| 17 | 57f85f60e (Q56A obrona r4) | 49,6 | 119,9 | 016e74ea |
| 19 | 6129d3152 (P3) | 44,9 (średnia) | 115,4 | 016e74ea |

Wnioski z bisekcji:
- Pierwszy skok starts (2,7 → 9,8 s) leży między pozycją 5 a 8: commity 6635a7871 → 61e8b9c00 → e22be5f83 → 15616db13. Najbardziej prawdopodobny sprawca: e22be5f83 („faza pokrycia BFS od pola docelowego do morza", +172 linii w gen-helpers.ts), ale nie zmierzono pozycji 6 i 7 osobno: NIE ROZSTRZYGNIĘTE między 61e8b9c00, e22be5f83 i 15616db13.
- Drugi, duży skok starts (9–10 s → 47 s) leży między pozycjami 12 a 14 (ee57dda0f → 8f6f3e001 → 1a328ff2e). Pozycja 13 jest w pomiarze jednorazowym (98 s, load wysoki), więc nie rozstrzygam czy skok jest w 13 czy 14: NIE ROZSTRZYGNIĘTE. Kandydat: zmiana celu pokrycia r4 (ee57dda0f / 8f6f3e001 / 1a328ff2e) — opis, nie zmiana kodu.
- Ryzyko pomiaru: pozycja 13 wykazała bardzo dużą wariancję; wymaga powtórzenia w spokojniejszym oknie, jeśli ma służyć decyzji.

## 6. Porównanie z Q54 (liczby z pytania, źródło: runs/R-WEB-MAP-GEN-TIME-COST-DECISION-Q54/FAKTY.md)

Liczby Q54 (mediany, ściennie, baza → nowa wersja z krótkimi rzekami): 168×120 pangea 14,4 s → 31,1 s (+116%); 168×120 Ziemia 33,9 s → 52,1 s (+54%); 168×120 kontynenty 56,5 s → 69,7 s (+23%); 84×60 pangea 2,3 s → 9,0 s (+287%). Cel zapisany w Q54: wzrost nie większy niż 20% — nie spełniony (według FAKTY). Opis Kierunku 1 w Q54: „kilka sekund więcej na 84×60, kilkanaście–kilkadziesiąt sekund więcej na największych mapach".

Nasze pomiary (pangea 168×120, ten sam typ mapy i rozmiar, ziarno 42):
- Normalnie: P0 41,4 s → P5 134,8 s CPU (×3,3, +226%).
- Dużo: P0 28,1 s → P5 121,2 s CPU (×4,3, +331%).
- Wartości bezwzględne P0 (41 s przy Normalnie) są ok. 2,9× wyższe niż baza Q54 (14,4 s) dla tej samej klasy mapy. NIE ZMIERZONO dlaczego: możliwe obciążenie maszyny (CPU inflation) lub inna baza. Porównuję więc przyrosty względne, nie wartości bezwzględne.

Porównanie przyrostów: Q54 podało +116% dla pangea 168×120 (wersja z krótkimi rzekami, wariant B włączony/wyłączony według FAKTY); zmierzony przyrost P0→P5 to +226% (Normalnie) i +331% (Dużo). Przyrost w ścianie „kilkanaście–kilkadziesiąt sekund więcej na największych mapach" z Q54 jest w naszej mierze +93 s CPU (Dużo) i +93 s (Normalnie: 134,8−41,4). Oceny, czy to mieści się w zaakceptowanym kosztem, nie wydaję; to decyzja właściciela. Fakty: przyrost przekracza przyrost cytowany w Q54 dla pangea i jest powyżej zakresu „kilkanaście–kilkadziesiąt sekund" w opisie kierunku 1.

Skąd różnica względem Q54: składnik starts (+47 s) z Q56A i riversMain (+42 s) z Q47B. Q54 mierzył wersję z krótkimi rzekami bez rozbicia na fazy — NIE ZMIERZONO, czy Q54 widział składnik starts (tail po starcie).

## 7. Kandydat usprawnienia (opis, bez zmian kodu)

Najbardziej obiecujący kierunek wynika z pomiaru faz: etykieta „starts" obejmuje przebiegi ensureRiverOutlets / purgeOpenOceanLandSpecksAndReconcileRivers / ensure*GridCoverage po starcie (generator.ts:655–775). Skok +47 s jest w tej części, nie w computeStartPositions ani placeVillages (1–3 s). Następny krok (nie wykonany): profil wewnątrz tych wywołań (np. licznik iteracji lub czas per funkcja) na P13/P14 oraz rozdzielenie tailu i starts w genTimer. Dla riversMain (+42 s) następny krok: bisekcja w zakresie 4aadd3f01..839d7e7de (ok. 12 commitów linii Q47B). Oba są opisane jako kandydaty, bez implementacji.

## 8. Ograniczenia i uczciwość wyniku

- Rozdzielenie na składniki jest zmierzone: riversMain i starts są mierzone wprost w fazach. Konkretne commity: riversMain — zakres, nie commit; starts — zakres 6635a7871..15616db13 i 8f6f3e001..1a328ff2e, nie pojedynczy commit.
- Kontynenty i Mały: jeden przebieg na punkt. P0 kontynenty 120,9 s to odstający punkt bez powtórzeń; nie wyciągam wniosku z różnicy P0 vs P1–P5 dla kontynentów.
- Pozycja 13 bisekcji: 98,6 s przy jednym przebiegu, wysoki load; wymaga powtórzenia.
- Maksimum poziomów: rzeki Dużo (high) to najwyższy poziom suwaka rzek (max dopuszczalny). Pozostałe suwaki: Normalnie (medium) jak w dispatchu, nie mierzono innych wartości; zgodnie z zasadą testowania maksimum mierzono rzeki na maksimum, reszta na Normalnie, bo dispatch tak zdefiniował matrix (opis w raporcie, nie zmiana).
- Kandydat „baza 49,1 s ściennie / 29,7 s CPU" z dispatchu: nasz P0 to 27,6 s ściennie / 28,1 s CPU przy niższym load; CPU zgodne w granicach ok. 5%.

## 9. Wniosek (5 zdań)

Kandydat FALI 966 (0d3b4cdf0) w pangea Standardowy 42 z rzekami Dużo kosztuje ok. 121 s CPU wobec ok. 28 s na origin/main, czyli około 4,3×, a z rzekami Normalnie 135 s wobec 41 s (3,3×). Skok składa się z trzech części: riversMain +42 s (linia RIVERQ47B, zakres commitów mierzony, commit nie wskazany), faza starts +47 s (tail po starcie: ensure* po Q56A, skok między pozycjami 5–8 i 12–14 łańcucha Q56A, commit nie wskazany) oraz riversFill +6 s. Przyrost przekracza ten, który Q54 cytuje dla pangea (+116%) i zakres „kilkanaście–kilkadziesiąt sekund" z opisu Kierunku 1, a cel Q54 (≤20%) nie jest spełniony; ocena, czy to akceptowalne, należy do właściciela. Dominującą fazą jest tail „starts" (+47 s) z Q56A, a drugim składnikiem riversMain z Q47B; oba są opisane jako kandydaty do dalszego pomiaru, bez zmian w kodzie.

## NASTĘPNY KROK
Orkiestrator: (a) decyzja właściciela o koszcie czasu względem Q54 (liczby powyżej); (b) opcjonalnie tematy pomiarowe: bisekcja riversMain w zakresie 4aadd3f01..839d7e7de; rozbicie tailu fazy starts na funkcje i powtórzenie pozycji 13 w spokojnym oknie.

RUNDY: 1/5 (Operator, Haiku)
BLOKADY: brak blokad technicznych. NIE ZMIERZONO: cherry-pick SEED1ND i RIVSLOW na P0 (konflikt, zmierzone wersje już w P5); czas w przeglądarce; wariancja pozycji 13; rozbicie na pojedyncze commity.
DEPLOY/PUSH: NIE WYKONANO
