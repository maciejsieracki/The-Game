# Evaluator, runda 1: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224
GOAL: zmierzone porównanie b) osobnego przezroczystego okna HTML nad oknem 3D i c) paneli rysowanych przez wgpu oraz jedna rekomendacja.

## Wynik

Pomiary b) i c) powtórzyły się z zapisanych źródeł, a rekomendacja b) z nich wynika. Do poprawy są trzy miejsca w dokumentach: niepełna lista elementów, szacunek 5 do 8 liczony z różnego zakresu i jeden zły numer linii. Kodu próby nie trzeba zmieniać.

Moja próba, tak jak próba Operatora, działała pod Xvfb z llvmpipe i nie potwierdza zachowania pulpitu gracza.

## Ustalenia

1. `tabela-porownanie.md` (wiersz „Koszt pracy”, uzasadnienie pkt 3), `tabela-elementy-c.md` cz. 4, `10-operator-r1.md` („Wynik”): **5 i 8 tematów nie obejmuje tego samego zakresu.** W c) temat „ustawienia i podpowiedzi (8-10)” zawiera kartę po najechaniu (element 10). Lista 5 tematów b) jej nie wymienia. W b) ta karta też kosztuje: najechanie na jednostkę wykrywa okno 3D, karta idzie za kursorem w oknie HTML, a bez kompozytora trzeba przy tym zmieniać kształt okna.
   Oczekiwane: dopisać kartę do zakresu b) i podać nową liczbę albo wyłączyć ją z obu szacunków i napisać to wprost. Zaktualizować „5 zamiast 8” we wszystkich trzech plikach.
2. `tabela-elementy-c.md` cz. 1: **lista elementów jest niepełna** (kryterium 4: wszystkie panele i ich elementy).
   - Karta oddziału pod kursorem jest tylko wspomniana pod tabelą, bez elementów. Web (`battleScene.ts:12035-12125`): nazwa, HP / maksimum, podtytuł z kategorią i rolą, wiersze Postawa, Grupa i Teren (kolor zależny od terenu), komórki z ikonami Zdrowie, Morale i Amunicja (ta tylko dla dystansowych).
   - W panelu prawym fazy `storm` brakuje tekstu „Szturm przez wyłom omija bonus muru.” (`siegeHud1E.ts`, `rightBody`).

   Oczekiwane: osobny wiersz karty z elementami i dopisany tekst.
3. `10-operator-r1.md` („Uwagi dla orkiestratora”, pkt 3) i `tabela-porownanie.md` („Ryzyko na Linux”): **źródło `src/window.rs:721` opisuje odczyt położenia** (`outer_position`), a nie jego ustawianie. Wniosek jest prawdziwy; właściwa jest linia 736 (`set_outer_position`: „Android / Linux(Wayland): Unsupported”).
   Oczekiwane: zamienić 721 na 736 w obu miejscach.

## Kryteria końca

| Kryterium | Ocena | Dowód własny |
|---|---|---|
| 1. Widoczność w b) | PRAWDA | `powtorz.sh`, kod 0. Bez kompozytora sama przezroczystość daje zawsze `000000`, kształt okna daje kolor 3D; z kompozytorem kolor 3D w obu wariantach. |
| 2. Klik w b) | PRAWDA | Cztery ustawienia dają te same wyniki co w raporcie. Kod tao i tauri dla Linux i Windows zgodny z podanymi liniami. |
| 3. Synchronizacja | PRAWDA | Zakresy w tabeli Operatora zgadzają się z jego trzema plikami `wyniki/b-*`. Mój przebieg niżej. Lista niezmierzonych jest podana. |
| 4. Zakres i koszt c) | CZĘŚCIOWO | Sprawdzone odwołania do renderera trafiają. Braki: ustalenia 1 i 2. Koszt klatki powtórzony. |
| 5. Porównanie i rekomendacja | PRAWDA, z uwagą | Wszystkie wymagane kryteria, jedna rekomendacja, warunki zmiany. Liczba tematów: ustalenie 1. |
| 6. Oznaczenia twierdzeń | PRAWDA, z uwagą | Zastrzeżenie o Xvfb jest wprost. Jedno źródło ze złą linią: ustalenie 3. |
| 7. Repo i zrzuty | PRAWDA | 29 plików, wszystkie w katalogu runu; największy zrzut 50 160 B; brak plików wynikowych. |

## Powtórzenie próby

- Własny worktree na `018325a60e`, osobny katalog roboczy, ekran `:93`. Wersje: tauri 2.11.5, tao 0.35.3, wry 0.55.1, wgpu 30.0.1.
- Skrót widoczności, klików i klawiszy: `731b97ff088d92cebac2fa60b2d3c080`, taki sam jak u Operatora.
- Zrzuty: `b1`, `b5` i `c-panele-wgpu` identyczne co do piksela. `b2`, `b3` i `b4` różnią się o 4842, 34 i 1550 pikseli; w scenie jest obracający się trójkąt. Gdzie leżą te piksele, nie sprawdzałem.

**Dodatkowa próba, inne kolory i punkty** (z kompozytorem i obszarem wejścia):
- kolory 3D `17 99 201` i `250 120 3` dały w punktach (550,250) i (350,650) `1163c9` i `fa7803`;
- klik w prawy panel (800,300) trafił do HTML;
- trzy kliki obok paneli, w tym 3 px od krawędzi lewego, trafiły do okna 3D.

**Czasy** z jednego mojego przebiegu:

| Próba | bez kompozytora | z kompozytorem |
|---|---|---|
| skok okna, mediana / maks. | 3,5 / 9,9 ms | 4,6 / 15,7 ms |
| przesuwanie po 4 i 12 px, maks. rozjazd | 4 i 12 px | 4 i 12 px |
| skok szerokości, prawy panel, mediana / maks. | 33,1 / 40,1 ms | 25,6 / 37,9 ms |
| rozciąganie, panel względem obrazu 3D, mediana / maks. | 30 / 102 px | 6 / 12 px |

Skok okna i skok szerokości bez kompozytora wyszły wolniej niż zakresy Operatora (1,7-1,9 ms i 25-27 ms). To rozrzut na obciążonej maszynie; wniosków nie zmienia.

**Koszt c)**, llvmpipe: panele 0,78-0,97 ms, minimapa 5,8 ms; klatka pusta 1,2 ms, z 4 panelami 2,6 ms, z paskiem i minimapą nowymi co klatkę 3,5 ms.

## Inne sprawdzenia

- Dziennik starć, `speedHud` i `muteHud` mają w pinie `display:'none'` i nic ich nie pokazuje. Sprostowanie Operatora do tabeli z D2-45 jest słuszne.
- Klawisz po kliku w panel zostaje w `map3d`. Bez menedżera okien X11 sam nie przenosi fokusu po kliku, więc to słaby dowód; raport słusznie oznacza wariant z menedżerem jako niezmierzony.

ZMIANY/COMMIT: brak zmian w kodzie i brak commita. Oceniany commit `018325a60e86f5e5c982179886679434f6ed2451`. Dodany tylko ten raport.
TESTY: `git diff --check b241c8c398 HEAD` bez uwag; `git diff --stat` względem bazy: tylko katalog runu; `powtorz.sh` kod 0. Bramki gpu3d i frontu pominięte zgodnie z dispatchem. Własny worktree, katalog roboczy i procesy usunięte.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona poprawia ustalenia 1-3 w dokumentach, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
