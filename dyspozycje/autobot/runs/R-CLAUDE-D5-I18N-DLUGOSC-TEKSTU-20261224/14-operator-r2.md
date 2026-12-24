# 14-operator-r2 — R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224
GOAL: Na ekranach podłączonych dziś do gry żaden tekst przycisku, karty ani nagłówka nie jest ucięty bez możliwości przeczytania i nie wychodzi poza swój element, w PL i EN.
ZMIANY/COMMIT: Gałąź claude-wip/d5-dlugosc-tekstu, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-dlugosc-tekstu, start 965d701c2. Zmiany w kodzie produktu (src/, locales/, Rust, gra/): BRAK. Zmiany w narzędziach: `tools/dom-harness/measure-text-length.mjs` (pomiar: panel miasta, okno ataku, lista miast, `--no-city`) i `tools/dom-harness/text-length-backend.mjs` (atrapa: sceny miasta z fixtur). Artefakty: ten raport, `14-trafienia-r2.tsv` (1200 zgrupowanych trafień), `14-zrzut-05-pl-1280x720-panel-miasta-pasek.png`, `14-zrzut-06-pl-1280x720-atak-okno.png`. Commit: patrz odpowiedź (SHA). Trailery: Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session (wg konfiguracji sesji, jak w rundzie 1; dispatch podawał `Claude <noreply@anthropic.com>`, zmiana świadoma).
TESTY: patrz sekcja 6. Pomiar 2D+3D, PL/EN, 1280x720 i 360x640; kontrola mutacją: wykryta (outside-element, hidden-text), EXIT 0.
BLOKADY: (1) DECYZJA WŁAŚCICIELA D-1: pasek chipów panelu miasta ucina treść w PL i EN przy 1280x720; ta sama reguła CSS i struktura są w webie; szczegóły w sekcji 4. (2) Lista miast nie jest podłączona w porcie: przycisk „Miasta” w toolbarze nic nie robi, więc ekranu nie da się zmierzyć (sekcja 3). Poza tematem D5, do osobnej decyzji.
RUNDY: 2/5
NASTĘPNY KROK: decyzja właściciela D-1 (sekcja 4). Po niej Evaluator 2/5 z tym samym ID. Bez decyzji nie ma PASS.
DEPLOY/PUSH: NIE WYKONANO

## 1. Pozycje z dopisku rundy 2 (punkty 1–6)

Punkt 1 (D1 dokończony): panel miasta, okno ataku i lista miast zmierzone przez prawdziwe `src/main.ts` w Chromium. Dane: `src/cityPanel.fixture.mjs` (EMPTY_CITY i CITY_WITH_UNITS), `src-tauri/src/gpu3d/testdata/city-panel.json` (zdarzenie `map3d://city-panel`), `city-attack.json` (zdarzenie `map3d://city-attack`). Panel otwierany tym samym zdarzeniem, co w teście `main.cityPanel.test.mjs`. Stan 3D (`get_map_view` = 3d), bo okno ataku wymaga widoku 3D.
- Panel miasta: 2 sceny (puste miasto, miasto z jednostkami i budynkiem) × 10 stanów (panel otwarty + 9 ikon obu szyn). Zakładki dolne `.civ-cs-tab` nie są w DOM tego układu (0 elementów po otwarciu), więc „wszystkie zakładki gracza” to 9 ikon szyn. Razem 950 tekstów na kombinację językowo-okienkową.
- Okno ataku: 18 tekstów; 2 trafienia (przycisk OBLEGAJ i jego opis), oba fałszywe alarmy (zrzut 14-zrzut-06: tekst czytelny). Wersja EN ma tę samą strukturę, zrzutu EN nie oglądano.
- Lista miast: 0 tekstów. Przycisk „Miasta” (`mapToolbarHud.ts:138`, `:155`) ma `cities: config.onOpenCities`, a nikt w porcie nie przekazuje `onOpenCities` (grep po `src/`: tylko typy i wywołania). W webie wiring jest w `gra/src/main.ts:26650` (`onOpenCities`), a `createCityListHud` w `gra/src/main.ts:26531`. Lista nie jest mierzona, bo nie jest podłączona do gry.

Punkt 2 (360x640): wypis, bez poprawek. Rozmiar okna z `src-tauri/tauri.conf.json` (`app.windows[0]`): domyślny 1280x800, `resizable: true`, brak `minWidth`/`minHeight`, czyli brak minimum w konfiguracji. 360x640 jest więc dopuszczalne przez użytkownika, ale nie jest rozmiarem domyślnym.

Punkt 3 (porównanie z webem): zrobione dla każdej utraty treści (sekcja 4). Dla tekstów w 360x640 pełne porównanie nie było potrzebne (wypis).

Punkt 4 (poprawki tylko przy utracie treści w 1280x720): utrata występuje tylko w pasku chipów panelu miasta. Próba poprawki (sekcja 4) nie daje czystego wyniku, więc NIE wprowadzono zmian w kodzie. Bez zmian w `src/`.

Punkt 5 (rozmiar skryptu): `measure-text-length.mjs` 423 linie + `text-length-backend.mjs` 95 linii = 518 linii (zlecenie: około 400). Przekroczenie wynika z punktu 1: pętla panelu miasta, okno ataku i lista (ok. 70 linii) oraz sceny miasta w atrapie (ok. 25 linii). Nie dodano nic poza tym. Do decyzji, czy zaakceptować.

Punkt 6 (tabela r2): sekcja 2.

## 2. Tabela r2: ekran × język × okno

Liczby: teksty = sprawdzone elementy z tekstem; utraty = unikalne etykiety/wartości z utratą treści (ucięte poza ekranem, zasłonięte, wychodzące z elementu); decyzje = pozycje do rozstrzygnięcia przez właściciela. „Debug” = teksty debugowego widoku `main.ts` poza allowlistą (w webie nie istnieją: `git grep "Identyfikator sesji" 07d2fbd72 -- gra/src` = 0 trafień).

| Ekran | PL 1280x720 | EN 1280x720 | PL 360x640 | EN 360x640 |
|---|---|---|---|---|
| Kreator, kroki 1–4 (2D) | 234 teksty; utraty 0; decyzje 0 | 234; 0; 0 | 234; wypis 120 (D4) | 234; wypis 118 (D4) |
| Widok gry (2D) | 24; utraty 0 (produkt); debug 14 (poza allowlistą) | 24; 0; debug 14 | 24; wypis 26 | 24; wypis 26 |
| Lista dyplomacji (2D) | 72; utraty 0; debug 29 | 72; 0; debug 28 | 72; wypis 39 | 72; wypis 37 |
| Lista armii (2D) | 41; utraty 0; debug 22 | 41; 0; debug 21 | 41; wypis 31 | 41; wypis 30 |
| Panel miasta (3D; 20 stanów) | 950; utraty 7 (Praca, Żywność, Skarbiec, Nauka, Kultura, Religia, „brak danych”); decyzje 1 (D-1) | 950; utraty 6 (Labour, Food, Treasury, Culture, Religion, „no data”); decyzje 1 (D-1) | 950; wypis 120 (ten sam pasek) | 950; wypis 125 |
| Okno ataku (3D) | 18; utraty 0 (2 fałszywe alarmy, zrzut 06) | 18; utraty 0 | 18; utraty 0 (2 fałszywe alarmy) | 18; utraty 0 |
| Lista miast (3D) | nie zmierzona: nie podłączona (0 tekstów) | jak PL | jak PL | jak PL |

Uwagi do tabeli:
- Fałszywe alarmy panelu miasta: „Rzym” (plakieta), „4” (liczba mieszkańców) i „★ Stolica” są oznaczone przez test zajęcia (hidden-text / outside-element), ale na zrzucie 14-zrzut-05 są czytelne. Nie wliczono ich do utrat.
- Tekst „przewijany” (np. lista dyplomacji w `dl-scroll`, krok 4 kreatora, zakładki w przewijanym kontenerze) to 459 trafień `*-scrollable`; nie są utratą, bo są czytelne przez przewinięcie.
- Trafienia kreatora w 1280x720 (krok 3, karta „Harappa” pod paskiem nawigacji przy przewinięciu 0) pozostają jak w rundzie 1 (F4): zależne od przewinięcia, bez utraty.

## 3. Ustalenia poza zakresem D1–D5

- Przycisk „Miasta” w toolbarze jest martwy: `mapToolbarHud.ts:138` renderuje przycisk, ale żaden kod nie ustawia `onOpenCities`, więc `createCityListHud` (`cityListHud.ts:102`) i `toggleCityListHud` (`:314`) nie są wywoływane. Web: `gra/src/main.ts:26650`. To luka portu, nie błąd długości tekstu. Zalecenie: osobny temat „podłącz listę miast”.
- Debugowy widok `main.ts` (teksty „Identyfikator sesji”, „Tura”, „Silnik zwrócił mapę…”) jest zasłonięty przez pasek narzędzi mapy na 1280x720 (126 trafień w 2D). Poza allowlistą D5 (`main.ts`), w webie nie istnieje.

## 4. Decyzja D-1: pasek chipów panelu miasta przy 1280x720

Stan: w PL i EN część chipów leży poza ekranem (lewy i prawy brzeg), część jest zasłonięta plakietą miasta, szyną ikon i panelem bocznym. Zrzut: `14-zrzut-05-pl-1280x720-panel-miasta-pasek.png`. Zrzut pokazuje urwane etykiety „rwn…”, „…k danych”, „Na…”, „…k da” oraz ukryte „Skarbiec”, „Kultura”, „Religia”.

Ta sama reguła w webie (pin 07d2fbd72, ta sama struktura w porcie):
- `gra/src/ui/cityPanel.ts:2594` `.civ-v-top-flank-row{… flex-wrap:nowrap; overflow:visible}`
- `gra/src/ui/cityPanel.ts:2595` `.civ-v-w3-chips-flank{… flex:0 0 auto; min-width:0; overflow:visible}`
- `gra/src/ui/cityPanel.ts:2647` `.civ-v-w3-chip{… white-space:nowrap; flex-shrink:0; font-size:1.56em}`
- `gra/src/ui/cityPanel.ts:11316-11317` markup dwóch flanek (lewa i prawa)
- Port (kopia REPIN): `src/ui/cityPanel/k02-styles.ts:511-515`, `:557`; `src/ui/cityPanel/k08e-topbar.ts:63-74`.

Skutek w webie nie był mierzony (web nie jest uruchamiany w tym temacie). Wnioskowanie: ta sama reguła i te same teksty dają ten sam wynik.

Eksperyment (cofnięty, `git status` czysty w `src/`): `.civ-v-w3-chips-flank` z `flex:0 1 auto; flex-wrap:wrap`. Wynik: ucięcie znika (outside-viewport 0), ale PL 1280: hidden-text 10 i overlap 6, bo chipy nachodzą na plakietę i szynę ikon (zrzut eksperymentu w scratchpadzie: `…/scratchpad/exp/pl-1280x720-city-units panel-full.png`). Sama zmiana stylu nie wystarcza, potrzebna jest zmiana układu paska. Taka zmiana zmienia wygląd PL, a kopie web są weryfikowane przez `verify-repin-ui3-copies` i `check` (w rundzie 1 zmiana CSS w kopii złamała ten sam test).

Opcje dla właściciela:
- (a) przyjąć jak w webie: zostawić, wpisać jako znany defekt webu i portu; GOAL nie jest spełniony.
- (b) zmiana układu paska w porcie (osobny temat) z aktualizacją manifestu REPIN i uzasadnieniem; zmiana wyglądu PL w tym miejscu.
- (c) poprawka w webie (`gra/`, poza tym tematem), potem repin.

Rekomendacja operatora: (c) jako źródło, albo (b) w osobnym temacie. Ten temat nie jest PASS, dopóki nie zapadnie decyzja.

## 5. Notatki o pomiarze i granicach

- Pomiar jest heurystyczny (hit-test w środku fragmentu). Fałszywe alarmy są w tabeli; ich weryfikacja zrzutem: panel (PL) i atak (PL). EN ataku bez zrzutu.
- Atrapa Rust: `get_map_view` = 3d tylko w przebiegu 3D; `get_city_panel` zwraca dane sceny z fixtur; odpowiedzi silnika mają `sessionGeneration` (bez tego panel się nie otwiera; poprawka w atrapie).
- Brak zmian w `gra/`, `locales/`, Rust i `WERSJE.md`. Cargo nie uruchamiano, więc nie było prywatnego `CARGO_TARGET_DIR` do usunięcia.
- Nie uruchomiono natywnej aplikacji Tauri (zgodnie z dispatchem).

## 6. Bramki (worktree, 2 pliki narzędzi)

- `npm run check` — EXIT 0 (w tym verify-pin-copies, verify-repin-ui2/ui3 copies: niezgodnych 0, verify-port-completeness: bez wpisu 0).
- `npm run typecheck:harness` — EXIT 0.
- `node tools/check-dom-harness-ci.mjs` — EXIT 0; `node --test tools/check-dom-harness-ci.test.mjs` — EXIT 0.
- `git diff --check` — EXIT 0.
- `tools/i18n/check-new-code-en.mjs --mode error --base 965d701c2 --head HEAD` — uruchomiono po commicie (wynik w odpowiedzi).
- Pomiar: `measure-text-length.mjs --mutate --out …r2-final.json` — EXIT 0, mutacja wykryta (outside-element, hidden-text).

## 7. Zakres względem dispatchu i ryzyka

- Brak poprawek w kodzie produktu: wynik zgodny z dopiskiem punktu 4 tylko w części „brak utraty”. Utrata istnieje (panel miasta), więc to nie jest „czysty” wynik, tylko DECISION_REQUIRED.
- Skrypt 518 linii (sekcja 1, punkt 5) przekracza zlecone około 400. Do oceny przez Final Control.
- Lista miast nie została zmierzona (nie podłączona), co zostawia część zlecenia punktu 1 niewykonaną.
