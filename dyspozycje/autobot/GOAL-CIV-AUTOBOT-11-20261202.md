# Goal Civ AutoBot — 11/11 dla dziewięciu zadań

Doprowadzić każdy zakres z raportu z 2 grudnia 2026 do etapu 11/11 zgodnie ze [skalą AutoBot](runs/README.md). Utrzymywać cztery aktywne tematy łącznie, gdy są cztery kwalifikujące się zadania i dostępne sloty. W ramach jednego tematu role pracują kolejno. W kolejce Rust pierwszeństwo ma kwalifikujące się zadanie 3D. Jeden aktywny temat 3D naraz.

Ten plik przypina zadania do celu. Bieżące dowody, aktywność i decyzje zapisywać w istniejących runach oraz [wspólnej kolejce](KOLEJKA-PRZEJECIA-20261130.md). Przed uruchomieniem potwierdzić stan obu koordynatorów, bieżący ref i wolny slot. Zabezpieczyć sprawdzonym pushem wynik przed usunięciem zakończonego worktree, potwierdzić zdalny odczyt i zwolnić slot dla następnego kwalifikującego się tematu. Zapisy częściowe przechowywać na odrębnej gałęzi WIP.

## Zadania

| Zadanie | Ostatni etap i dowód | Najbliższa czynność |
|---|---|---|
| #422 / #417B — ręczny szturm Tauri | 8/11 FAIL r2. Operator r3 4/11, poprawka fortyfikacji [83daf486](https://github.com/maciejsieracki/The-Game/commit/83daf486b). Natywny test Z1 BLOCK/INFRA. | Niezależny Evaluator r3 po kontroli slotu. Z1 na działającym, uprawnionym środowisku GUI. |
| #417A r2 — tryb ręczny | 8/11 PASS w zakresie kontroli, commit [ab7071b61](https://github.com/maciejsieracki/The-Game/commit/ab7071b61) na gałęzi integracyjnej Rust. | Ustalić dowód etapu 9 dla ścieżki integracji portu, zweryfikować pełną bramkę i zakres publikacji. |
| #417A r3 — oblężenie i kolejka | 8/11 PASS w rundzie 4, [c77fe18d](https://github.com/maciejsieracki/The-Game/commit/c77fe18d) na gałęzi integracyjnej Rust. | Zweryfikować dowód integracji i aktualny wynik CI. W publikacji uwzględnić zależność od #422. |
| DYSTANS-PĘTLA | 8/11 PASS-WITH-NOTES, [a4087f332](https://github.com/maciejsieracki/The-Game/commit/a4087f332) na gałęzi integracyjnej Rust. | Potwierdzić pełną bramkę po integracji. Podłączenie resolvera do produkcyjnej walki prowadzić jako odrębny zakres zgodnie z raportem. |
| #241 — ręczny zapis | 8/11 PASS-WITH-NOTES dla T3/T10, [4148bf45](https://github.com/maciejsieracki/The-Game/commit/4148bf45). | Zweryfikować integrację narzędzi i raportów. Osobno odtworzyć pomiary głodu i zdrowia wojska T16–T30 oraz pozostałe dowody interfejsu. |
| SAVESTATEFIX — dalsza weryfikacja | 8/11 PASS-WITH-NOTES, [3e99b98c](https://github.com/maciejsieracki/The-Game/commit/3e99b98c). Sześć tur po wczytaniu zgodnych. | Odtworzyć naturalny zapis po bitwie z oczekującym wznowieniem AI. Zintegrować zweryfikowane artefakty w zakresie kontroli. |
| Wojna Kamienia od 60. tury | 8/11 PASS-WITH-NOTES, [3938b289](https://github.com/maciejsieracki/The-Game/commit/3938b289). Kandydat utrwalony jako patch. | Zastosować patch do świeżego main, sprawdzić diff oraz bramki T59/T60, Brązu i Żelaza. Po pozytywnej integracji przejść do publikacji. |
| Drugi generał w epoce Żelaza | 8/11 PASS-WITH-NOTES dla diagnostyki, [14b3f04c](https://github.com/maciejsieracki/The-Game/commit/14b3f04c). Przypadek zgłoszony pozostaje nieodtworzony. | Zintegrować dowody w zweryfikowanym zakresie. Reprodukcja wymaga zapisu sprzed odmowy albo pełnego stanu i komunikatu odmowy. |
| Znikanie zabitych jednostek Q2 | 8/11 PASS-WITH-NOTES dla kontroli, [f65ccad2](https://github.com/maciejsieracki/The-Game/commit/f65ccad2). Przypadek zgłoszony pozostaje nieodtworzony. | Potwierdzić zdalny stan istniejących artefaktów. Reprodukcja wymaga zapisu lub kroków. Pełne AUTO oblężenia pozostaje niezmierzone. |

## Ochrona pracy innych agentów

Stosować [reguły Git obu agentów](REGULY-GIT-DWA-AGENTY.md), w tym bramkę publikacji kolejnej FALI. Przed przygotowaniem FALI odczytać z jednego zdalnego SHA: main, numer poprzedniej FALI, WERSJE, START, manifest i sumę pakietu. Tuż przed pushem odczytać ponownie SHA bazy i celu oraz poprzednią FALĘ. Przy rozbieżności zachować lokalną pracę, wstrzymać push, sprawdzić nowe zmiany i ustalić numer ponownie. Zmiana wejść buildu wymaga przebudowy i ponownej weryfikacji. Wysyłać z jawnym celem zwykłym pushem, bez wymuszania, z potwierdzonym zdalnym HEAD jako rodzicem commita publikacji. Po wysłaniu ponownie odczytać SHA i sumy opublikowanych plików. Wspólne pliki zachowują najnowsze wpisy drugiego agenta.

## Sprawdzenia po rejestracji

### Wojna Kamienia od 60. tury

Etap 8/11 PASS-WITH-NOTES. Weryfikacja przed integracją, 2 grudnia 2026.

- Baza zdalna main: a063997827f7bed2082529a408fa369f571c8442.
- Final Control i patch: 3938b2896b7a1b6fbd4ff37155335dcc9636f379.
- SHA-256 patcha: 9262188193a5cb35f0d1cc281816458dd05a33bcc5d89f322b90c76f724050bc.
- Patch nakłada się czysto na bazę. git diff --check PASS.
- Siedem zestawów: stone-war-turn-60 17/17, era-war-delays 56/56, era-war-start-at-entry 35/35, era-war-bronze-player-target 45/45, wojna-wymuszona-prog-tury-gracza 15/15, forced-war-stone 34/34, forced-war-reguly-multi-turn-simulation 53/53. Razem 255/255. TypeScript noEmit PASS.
- Obie szersze bramki niewykonane w starszym sparse checkout przeszły na tej bazie.
- Kandydat przed integracją. Przed zapisem do main sprawdzić aktualną bazę, poprzednią FALĘ i brak nakładania się pracy koordynatorów.

### #422 r3

Niezależna ocena rundy 3 zapisana przez koordynatora Rust w [55b41a3b](https://github.com/maciejsieracki/The-Game/commit/55b41a3b). Etap rundy 5/11, natywne okno Z1 nadal BLOCK/INFRA. Bieżące przejście prowadzi istniejący koordynator. Odczyt tego wyniku nie uruchamia drugiego procesu na tym temacie.
