# 10-operator-r1 — R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223
GOAL: gracz nie widzi skrótu „P-A”; dwa teksty zmienione wg wariantu A (decyzja właściciela 2026-12-23); pozostałe teksty z nazwami z kodu tylko wypisane z propozycjami A/B/C, bez zmian w locales.
RUNDA: 1/5
BAZA: 2dfd846dc (gałąź poz. 27, rust-port-wip/claude-d5-numer-zgl-fc)
WORKTREE: /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-tech (gałąź claude-wip/d5-teksty-tech)

## ZMIANY/COMMIT

Commit: 44f23369770dac1cb9ca8117af900a492a8b5b06 („D5 teksty-tech: usunięcie skrótu P-A z dwóch tekstów dla gracza (wariant A)”), gałąź claude-wip/d5-teksty-tech, na bazie 2dfd846dc. Drzewo po commicie czyste.

Allowlista (6 plików, add po nazwach, bez add -A):
- locales/pl/ui-panels.ftl:27 — pow-subtitle: „Siła imperium — punkty obiektywne · ranking · Respekt %” (było: „…punkty obiektywne (P-A) · ranking…”)
- locales/en/ui-panels.ftl:27 — pow-subtitle: „Empire strength — objective points · ranking · Respect %”
- locales/pl/ui-empire.ftl:483 — edpl-pkt-kanon-p-a: „pkt (bez mnożnika epoki)” (było: „pkt (kanon P‑A · bez mnożnika epoki)”, łącznik U+2011)
- locales/en/ui-empire.ftl:483 — edpl-pkt-kanon-p-a: „pts (without era multiplier)”
- src-tauri/frontend-v2/tools/i18n-web-divergence.json — dwa wpisy pl (K2), reason zawiera „decyzja właściciela 2026-12-23, wariant A”; webValue sprawdzone bajt w bajt względem gra/src/ui/powerOverlayHud.ts (pow-subtitle) i gra/src/ui/empireDetailPanel.ts (edpl-pkt-kanon-p-a).
- src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs — K3: funkcja messageHits (wspólna dla numerów i P-A), PA_RE/paIn/paHits/leakIn; nowe testy: „żadna wartość pl ani en nie zawiera skrótu P-A z dowolnym łącznikiem”, wzorzec P-A (łapie - ‐ ‑ – — −, nie łapie P-AUTO/XP-A/P-A2/kanonP-A), mutacja (P‑A dopisane do kopii locales). K4 (divergenceViolations) sprawdza teraz leakIn zamiast samego ticketIn, bo webValue wpisów P-A nie ma numeru zgłoszenia. Istniejące asercje (ticketIn, kanon P-A poza wzorcem) nie zmienione.

Brak zmian w src/, gra/, WERSJE.md, parity-v2, workflow. Klucze bez zmian nazw.

Uwaga o stopce commita: dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano linię z nagłówka atrybucji systemowej (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`) + `Claude-Session: …`, bo nagłówek systemowy ma pierwszeństwo przed treścią dispatchu.

Raport (ten plik) nie jest w commicie, bo zawiera SHA commita.

## REGUŁA PRZECIW SAMOOSZUKIWANIU: teksty z realnego wywołania t()

Wywołania w kodzie: src/ui/powerOverlayHud.ts:168 `t('pow-subtitle')`; src/ui/empireDetailPanel.ts:3913 `i18nT('edpl-pkt-kanon-p-a')`.
Wynik `createI18n()` z src/i18n/core.ts (ten sam translator, którego używa src/i18n/index.ts), osobno dla PRZED (locales z 2dfd846dc, git archive) i PO (worktree):

PRZED:
- pl t(pow-subtitle) = "Siła imperium — punkty obiektywne (P-A) · ranking · Respekt %"
- pl t(edpl-pkt-kanon-p-a) = "pkt (kanon P‑A · bez mnożnika epoki)"
- en t(pow-subtitle) = "Empire strength — objective points (P-A) · ranking · Respect %"
- en t(edpl-pkt-kanon-p-a) = "pts (P-A canon · without era multiplier)"

PO:
- pl t(pow-subtitle) = "Siła imperium — punkty obiektywne · ranking · Respekt %"
- pl t(edpl-pkt-kanon-p-a) = "pkt (bez mnożnika epoki)"
- en t(pow-subtitle) = "Empire strength — objective points · ranking · Respect %"
- en t(edpl-pkt-kanon-p-a) = "pts (without era multiplier)"

Pliki: /tmp/claude-0/s/978716030049/scratchpad/tt-gates/show-t-pre.txt oraz show-t-post.txt.

Skan skrótu P-A w całym locales i w widocznym src: w locales tylko te cztery linie (pl/en × 2 klucze). W src/ wystąpienia P-A są wyłącznie w komentarzach (diplomacyAudience.ts:144, hud.ts:198, power-labels.ts:5, powerOverlayHud.ts:2); nie zmieniano.

## TESTY (PRZED → PO)

Warunki: bramki PRZED uruchomione przed jakimikolwiek zmianami; PO po wszystkich zmianach. Przebiegi równoległe, bo na 4 rdzeniach działają inne tematy, więc czasy są tylko orientacyjne.

| Bramka | PRZED (baza) | PO |
|---|---|---|
| typecheck | EXIT 0 | EXIT 0 |
| check (verify-pin-copies, repin-ui2/ui3, r4-exclusions) | EXIT 0, niezgodnych=0 | EXIT 0, niezgodnych=0 |
| test:i18n | 7/7 pass | 7/7 pass |
| harness:i18n | WYNIK: PASS, wall 22,9 s, CPU 2,25 s | WYNIK: PASS, wall 26,9 s, CPU 2,13 s |
| harness:newgame | solo: EXIT 0, oczekiwane=127, known_bug=6, nieoczekiwane=0, nieaktualne=0. Przebieg równoległy: EXIT 143 (SIGTERM z zewnątrz, przyczyny nie ustalono, nie ubijałem cudzych procesów) | równolegle: EXIT 0, oczekiwane=127, known_bug=6, nieoczekiwane=0, nieaktualne=0 |
| node --test (wszystkie *.test.* w src i tools) | 288/288 pass | 291/291 pass (+3 nowe testy K3) |
| tools/i18n-ticket-number.test.mjs | nowy zestaw testów na starych locales: 7/8, czerwony test K3 P-A, 4 trafienia | 8/8 pass |
| git diff --check | EXIT 0 | EXIT 0 |

Wynik K3 na bazie (czerwony): pl/ui-panels.ftl:27 pow-subtitle „P-A”; pl/ui-empire.ftl:483 edpl-pkt-kanon-p-a „P‑A”; en/ui-panels.ftl:27 pow-subtitle „P-A”; en/ui-empire.ftl:483 edpl-pkt-kanon-p-a „P-A”.

Cargo: nie uruchamiano (żadna bramka tematu go nie wymaga). node_modules w worktree zainstalowany przez npm ci (ignorowany przez git), nie usuwany.

## KRYTERIA KOŃCA

- K1: spełnione. Teksty bajt w bajt jak w dispatchu; usunięty fragment to „ (P-A)” / „kanon P‑A · ” / „P-A canon · ” / „ (P-A)”; spacje i znaki poza nim bez zmian; nazwy kluczy bez zmian.
- K2: spełnione. Dwa wpisy pl w i18n-web-divergence.json, reason z „wariant A”, bramki porównujące z webem zielone (check, harness:newgame bez nieoczekiwanych różnic, harness:i18n PASS).
- K3: spełnione. Test „żaden P-A z dowolnym łącznikiem w locales” czerwony na bazie (4 trafienia), zielony po zmianie.
- K4: SPEŁNIONE po rundzie 1 (Obrona): pełna tabela per klucz w `10b-k4-tabela-r1.md` (112 kluczy: 102 z propozycjami A/B/C i tekstami PL/EN, 10 fałszywych trafień z uzasadnieniem). Bez zmian w locales. Układ A/B/C wymaga decyzji właściciela (12-obrona-r1.md, pkt 3).
- K5: NIE WYKONANO (przebieg CI po pushu przez dział).

## K4 — teksty dla gracza z nazwami z kodu (lista, BEZ zmian w locales)

### Zakres skanu
Wartości wszystkich wiadomości locales/pl i locales/en (*.ftl, bez komentarzy #). Zmienne Fluent `{ $… }` pominięto, bo są zastępowane wartością i nie są widoczne (np. `{ $MAX_ULEPSZENIA_P }`, `{ $HANDEL_KORUPCJA_ }`, `{ $basePw }`, `{ $buildingNames }`). Wzorce: camelCase, UPPER_SNAKE, snake_case, nazwy plików .ts/.mjs, znaczniki w `backtick`, CamelCase typów, id kebab-case, wywołania `fn()`.

Wynik (poprawiony w rundzie 1, Obrona): 112 unikalnych kluczy z trafieniami w skanie (257 wierszy: 136 pl, 121 en). 103 z nich jest w tt-gates/k4-keys.txt (pl). Poza tą listą jest 9 kluczy: 8 trafień tylko w EN (skróty „e.g.” i „end-of-turn”) oraz kcs-zdrowie-dodaje-do-wzrost (skrót „p.p”, pl i en). Poprzednie zdanie „pl i en mają te same klucze i tokeny” oraz liczba 115 (103 + 12 snake_case) były błędne. Pełna surowa lista: /tmp/claude-0/s/978716030049/scratchpad/tt-gates/k4-keys.txt oraz k4-scan.txt. Klasyfikacja wszystkich 112 kluczy: 10b-k4-tabela-r1.md.

Fałszywe trafienia (bez zmian): `p.p` w kcs-zdrowie-dodaje-do-wzrost (skrót „punkty procentowe”), `e.g` w kilku kluczach EN (ang. „e.g.”), `end-of-turn` (zwykły angielski), `cs-prog-hint` w spr-postep-prog-hint i `civ-emp-foot` w edpl-grupy-wg-building-group (nazwy klas CSS w znaczniku, nie są tekstem widocznym).

### Układ A/B/C (robocza definicja, do potwierdzenia)
Definicji A/B/C nie ma w repo (rejestr D5 poz. 41 nie jest w worktree), więc przyjęto:
- A: usunąć nazwę kodu z nawiasu lub znacznika; zdanie zostaje bez niej.
- B: zastąpić nazwę kodu brzmieniem dla gracza (glosariusz niżej).
- C: usunąć podpowiedź techniczną (status haka, „nie ponawiamy X”, nazwę funkcji); zostaje tylko efekt widoczny dla gracza.

### Glosariusz B (PL → proponowane brzmienie / EN → proponowane brzmienie)
- handelBrutto → handel brutto / gross trade
- handelNetto, handel_netto → handel netto / net trade
- strataKorupcji → strata z korupcji / corruption loss
- pieniadzNetto, pieniadzNetto_miast → pieniądz netto / net money (EN: netMoney_cities → net money of cities)
- doBudynkow → część na budynki / share for buildings
- doPuli → część do puli / share to the pool
- splitPraca → podział Pracy / labour split; productionProgress → postęp produkcji / production progress
- wzrostUlamkowy → ułamkowy wzrost / fractional growth
- PorPct → Porządek % / Order %; SzPct → Szczęście % / Happiness %; PrawPct → Prawo % / Law %; waga_Sz → waga szczęścia / happiness weight; waga_Prawo → waga prawa / law weight
- koszt_racji → koszt racji / ration cost; produkcja_brutto → produkcja brutto / gross production
- skarb_z_handlu → skarb z handlu / treasury from trade
- maxHP → maks. HP / max HP
- fieldPower → siła pola / field power; unitId → identyfikator jednostki / unit ID
- CreateSession → tworzenie gry / creating the game; RenderClient → podgląd mapy / map preview
- sessionId → identyfikator sesji / session ID; sessionGeneration → numer generacji sesji / session generation number
- civId, civName → identyfikator, nazwa cywilizacji; unsupportedFeatures → lista nieobsługiwanych funkcji
- Rust (jako nazwa warstwy) → silnik / the engine; NOT_IMPLEMENTED → jeszcze nie działa / not implemented yet
- found_first_city → zakładanie pierwszego miasta; save_game → zapis gry; load_game → wczytanie gry; render_session → podgląd sesji
- localStorage → pamięć przeglądarki / browser storage; IndexedDB → (pojęcie przeglądarkowe, borderline: zostawić albo „pamięć przeglądarki”)
- preBattle → ekran przed bitwą / pre-battle screen

### Rodziny i propozycje

**R1 — Sesja i nowa gra (widoczne przez src/main.ts, src/ui/newGameFlow.ts; reszta do potwierdzenia, czy trafia do UI).**
Klucze: start-sending, start-notice, ng-unsupported-note, ng-civ-none, session-map-preview, session-render-info, session-render-data, session-map-aria, session-id, session-civ-id-missing, session-civ-name-missing, session-unsupported-missing, error-no-session-id, error-no-generation, error-stale-render, create-unconfirmed-title, err-load-no-generation.
- start-sending (PL „Wysyłanie jednego CreateSession do Rust…”): A „Wysyłanie jednego żądania do silnika…”; B „Tworzenie nowej gry…”; C bez komunikatu (zostaje wskaźnik postępu). EN „Sending a single CreateSession to Rust…”: A „Sending a single request to the engine…”; B „Creating the new game…”; C bez komunikatu.
- start-notice (długi, PL i EN): A — zdania o „serde”, „Rust 6”, „NOT_IMPLEMENTED” i „CreateSession” zastąpić: „Pole rywali jest nieedytowalne: silnik używa wartości domyślnej 6 i pole jeszcze nie działa.”; zdanie o miastach-państwach zostaje; B — jak A, plus opis z glosariusza; C — tylko: „Ustawienia „Wymagaj rozpatrzenia ofert przed końcem tury”, „Wojna epoki z udziałem gracza” i „Automatyzacja budowy” są w tym kreatorze nieaktywne. Podgląd i hot-seat nie są dostępne.”
- ng-civ-none (PL „…(epokaWejscia + kaskada).”): A „…(zasada wejścia w epokę + kaskada).”; B „…(zasada wejścia w epokę i kaskada).”; C „Brak cywilizacji dostępnych w tej epoce.” EN „(era entry rule + cascade)” analogicznie.
- session-map-preview: A „Mapa poniżej jest zbudowana z danych tej odpowiedzi. To podgląd SVG, nie obraz natywnej sceny 3D.”; B „Mapa poniżej jest zbudowana z danych podglądu mapy…”; C „Podgląd SVG, nie obraz natywnej sceny 3D.”
- session-render-info: A „Odebrano mapę { $width } × { $height } i pierwszą ramkę tury { $turn } (generacja { $generation }).”; B „Podgląd mapy odebrał mapę … dla numeru generacji sesji { $generation }.”; C „Odebrano mapę i pierwszą ramkę tury { $turn }.”
- session-map-aria (aria-label, dla czytników ekranu): A „Mapa { $width } × { $height }”; B „Mapa …, generacja sesji { $generation }”; C jak A.
- Błędy error-* / session-* / err-load-no-generation (PL „Rust zwrócił odpowiedź bez sessionId…”): A „Silnik zwrócił odpowiedź bez identyfikatora sesji.”; B jak A z glosariuszem; C „Błąd komunikacji z silnikiem. Nie ponawiamy polecenia.”

**R2 — Handel i formuły w mieście (kcs-* w ui-city.ftl; duplikaty k08d-* w ui-city3.ftl; k04c-zamoznosc-*, k08d-wealth-*, k05b-podzial-*, k04d-gospodarka-*).**
Kopie tych samych tekstów: kcs-X ↔ k08d-handel-X (ui-city ↔ ui-city3). Klucze: kcs-handelbrutto-daninalblgen-pol, kcs-stratakorupcji-handelbrutto-ha, kcs-handelnetto-handelbrutto-strat, kcs-nauka-floor-handelnetto-nauka, kcs-skarb-z-handlu-floor, kcs-floor-handelnetto-handel-zamoz, kcs-algorytm-podzialu-daninalblgen, kcs-trasy-handlowe-z-budynkiem, kcs-bez-aktywnych-tras-handlowych, kcs-docelowo-dystans-miasta-cap, kcs-podziel-handelnetto-suwakami-s, kcs-suwak-ui-adjusthandelsplit, kcs-kroki-co-10-handel, kcs-handelbrutto (ui-city:190) i ich k08d-* (ui-city3:143–174), k04c-zamoznosc-wejscie-strumien-z-daninalblge (508), k04c-zamoznosc-brutto-z-pol-bonus (516), k04c-zamoznosc-podzial-daninalblgen-handel-za (517), k08d-wealth-wejscie-strumien-z-daninalblge (304), k08d-wealth-podzial-daninalblgen-handel-za (314), k04d-gospodarka-pieniadznetto-podatki-handel-n (575), k04d-gospodarka-skarbiec-pieniadznetto-miast-w (576, EN netMoney_cities), k05b-podzial-pieniadznetto-podatki-handel-n (ui-city2:196), k05b-podzial-skarbiec-pieniadznetto-miast-w (ui-city2:197), k08d-handel-skarb-z-handlu-floor (152).
- Wzory „handelBrutto = Σ … pól”: B „handel brutto = Σ { $daninaLblGen } pól”; A „Suma { $daninaLblGen } z pól”; C usunąć wiersz wzoru.
- „strataKorupcji = handelBrutto × …”: B „strata z korupcji = handel brutto × …”; A „Strata z korupcji = handel brutto × …”; C usunąć wiersz.
- „nauka = floor(handelNetto × %Nauka) + budynki ← …”: B „nauka = floor(handel netto × %Nauka) + budynki ← …”; A „nauka = floor(z handlu netto × %Nauka) + budynki ← …”; C usunąć wiersz.
- „Algorytm podziału { $daninaLblGen } (cityYieldPerTurn)”: A „Algorytm podziału { $daninaLblGen }”; B „Algorytm podziału { $daninaLblGen } (plony miasta na turę)”; C jak A.
- „Suwak UI (adjustHandelSplit)”: A „Suwak UI”; B „Suwak podziału handlu”; C „Suwak podziału handlu”.
- „Kroki co 10% (HANDEL_PCT_STEP). Suma zawsze 100%.”: A = B „Kroki co 10%. Suma zawsze 100%.”; C jak A.
- „Trasy handlowe z budynkiem: +… do handelBrutto (…)”: B „… do handlu brutto (…)”; A „… do handlu brutto (…)”; C pominąć nawias.
- „skarb_z_handlu = floor(handelNetto × %Skarb)”: B „skarb z handlu = floor(handel netto × %Skarb)”; A „skarb z handlu = floor(z handlu netto × %Skarb)”; C usunąć wiersz.
- „pieniadzNetto = podatki + handel_netto + budynki − utrzymanie”: B „pieniądz netto = podatki + handel netto + budynki − utrzymanie”; A „Pieniądz netto = podatki + handel netto + budynki − utrzymanie”; C usunąć wzór.
- „Skarbiec += Σ pieniadzNetto_miast − wydatki” (EN „Treasury += Σ netMoney_cities − expenses”): B „Skarbiec += Σ pieniądz netto miast − wydatki” (EN „Treasury += Σ net money of cities − expenses”); A „Skarbiec += suma pieniędzy netto miast − wydatki”; C „Skarbiec += suma z miast − wydatki”.
- „Podziel handelNetto suwakami…”: B „Podziel handel netto suwakami: …”; A „Podziel handel netto suwakami: …”; C jak A.
- Pozostałe zdania prozą (bez identyfikatora w nawiasie) zmieniane tylko słowami z glosariusza (B = A).

**R3 — Porządek, szczęście, prawo i religia (PorPct, SzPct, PrawPct).**
Klucze: k04c-kultura-religia-laczy-sie-z (ui-city:303), k04c-porzadek-porpct-waga-sz-szpct (362), k04c-porzadek-porpct-spada-kary-na (370), k04c-porzadek-progi-porpct-efekty-gameplay (372), k04c-porzadek-przelicza-na-szpct-i (398), k04c-porzadek-liczy-porpct-od-tego (399), k04c-porzadek-efekty-zdejmuja-sie-od (400), k04c-porzadek-porpct (401, sama etykieta), k06b-garnizon-prawpct-do-100-cap (ui-city2:235), k08e-karty-b-* (ui-city3:459, 467, 469, 495, 496, 497, 498), k04c-kultura-brak-danych-silnika-hak (334, patrz R5), k08d-religia-brak-danych-silnika-hak (207, patrz R5).
- „PorPct ≈ waga_Sz × SzPct + waga_Prawo × PrawPct”: B „Porządek % ≈ waga szczęścia × Szczęście % + waga prawa × Prawo %”; A = B (identyfikatory są skrótami wyświetlanymi jako etykiety); C „Porządek zależy od szczęścia i prawa.”; EN („Order% ≈ weight_Hap × Hap% + weight_Law × Law%”): B „Order % ≈ happiness weight × Happiness % + law weight × Law %”.
- Etykieta „PorPct”: B „Porządek %”; EN „Order %” (już dziś „Order%”, do ujednolicenia).
- „Przelicza na SzPct i PrawPct (skala zależy od epoki).”: B „Przelicza na Szczęście % i Prawo % (skala zależy od epoki).”; A „Przelicza na szczęście i prawo (skala zależy od epoki).”; C usunąć zdanie.
- „PorPct spada → kary …”: B „Porządek % spada → kary …”; A „Porządek spada → kary …”; C „Przy skrajnym spadku bunt.”
- „Liczy PorPct — od tego zależą …”: B „Liczy Porządek % — od tego zależą …”; A „Liczy porządek — od tego zależą …”; C usunąć zdanie.
- „Progi PorPct (efekty gameplay)”: B „Progi porządku (efekty w grze)”; A „Progi porządku”; C jak A.
- „PrawPct do 100% (cap)”: B „Prawo % do 100% (limit)”; A „Prawo do 100% (limit)”; C „Prawo do 100%”.

**R4 — Praca i kolejka produkcji (doBudynkow, doPuli, splitPraca, productionProgress, pieniadzNetto).**
Klucze: k08c-praca-dobudynkow-round-praca-budynki (ui-city3:74), k08c-praca-dopuli-praca-dobudynkow-nigdy (75), k08c-praca-algorytm-splitpraca-production (84), k08c-praca-dobudynkow-idzie-do-kolejki (86), k08c-praca-dopuli-trafia-do-zapasu (87), k08c-praca-kolejka-pusta-cala-praca (88), k08c-praca-kolejka-zajeta-postep-dobudynk (89), k04d-gospodarka-dobudynkow-round-praca-budynki (ui-city:539), k04d-gospodarka-dopuli-praca-dobudynkow-nigdy (540).
- „doBudynkow = round(praca × %Budynki)”: B „część na budynki = zaokrąglenie(praca × %Budynki)”; A „Część na budynki = zaokrąglenie(praca × %Budynki)”; C usunąć wzór.
- „doPuli = praca − doBudynkow (nigdy nie gubi reszty)”: B „część do puli = praca − część na budynki (nigdy nie gubi reszty)”; A „Część do puli = praca − część na budynki (nigdy nie gubi reszty)”; C „Reszta pracy nie przepada.”
- „Algorytm (splitPraca + productionProgress)”: B „Algorytm podziału Pracy i postępu produkcji”; A = B; C „Algorytm podziału Pracy”.
- „doBudynkow idzie do kolejki produkcji … co turę.”: B „Część na budynki idzie do kolejki produkcji (budynki, jednostki) co turę.”; A = B; C bez zmian zdania, bez identyfikatora (już wolne).
- „doPuli trafia do zapasu Pracy imperium …”: B „Część do puli trafia do zapasu Pracy imperium …”; A = B.
- „Kolejka pusta: cała Praca miasta (doBudynkow + doPuli) …” / „Kolejka zajęta: postęp += doBudynkow; …; reszta → doPuli.”: B z „część na budynki” / „część do puli”; A = B; C usunąć nawiasy z nazwami, zostawić zwykłe zdania.
- EN wszystkich powyższych (toBuildings, toPool, labour, progress) — wzorcowo już po angielsku; zmienić tylko nazwy z camelCase na zwykłe „share for buildings / share to the pool”.

**R5 — Funkcje w przygotowaniu i haki silnika (widoczne statusy).**
Klucze: k04b-queue-wymaga-wpiecia-onpurchasebuild (ui-city:233), k04b-surowce-podglad-czeka-hak-getresourcea (252), k04c-kultura-brak-danych-silnika-hak (334), k08d-religia-brak-danych-silnika-hak (207), urc-needs-engine (ui-panels:200), k06b-garnizon-auto-przydzial-pol-assignworke (ui-city2:271).
- urc-needs-engine (PL „Wymaga podpięcia onPurchaseUnit przez silnik”): A „Wymaga podpięcia przez silnik”; B „Wymaga obsługi przez silnik (w przygotowaniu)”; C ukryć status zamiast go pokazywać (decyzja produktowa). EN „Requires the engine to provide onPurchaseUnit”: A „Requires engine support”; B „Requires engine support (in preparation)”; C ukryć.
- k04b-queue-wymaga-wpiecia-onpurchasebuild („Wymaga wpiecia onPurchaseBuilding przez silnik”): A/B/C jak urc-needs-engine.
- k04b-surowce-podglad-czeka-hak-getresourcea („PODGLĄD — czeka hak getResourceAccess”): A „PODGLĄD — czeka na obsługę przez silnik”; B = A; C „PODGLĄD”.
- k04c-kultura-brak-danych-silnika-hak („Brak danych silnika (hak getReligionState) — wartości z parametrów powyżej.”): A „Brak danych silnika — wartości z parametrów powyżej.”; B = A; C „Wartości z parametrów powyżej.”
- k08d-religia-brak-danych-silnika-hak („Brak danych silnika (hak getReligionState).”): A „Brak danych silnika.”; C usunąć.
- k06b-garnizon-auto-przydzial-pol-assignworke („Auto-przydział pól (assignWorkedTiles)”): A „Auto-przydział pól”; B „Automatyczny przydział pól”; C = A.

**R6 — Zasoby i magazyn (backticks i identyfikatory w nawiasach).**
- kcs-koszt-surowcowy-budynku-koszt (ui-city:125): PL „Koszt surowcowy budynku (`koszt_surowce`): tylko magazyn państwa (suma po wszystkich miastach).” A „Koszt surowcowy budynku: tylko magazyn państwa (suma po wszystkich miastach).”; B „Koszt surowcowy budynku (surowce z magazynu państwa): …”; C „Koszt surowcowy budynku: tylko magazyn państwa.”
- kcs-potencjal-szare-zloze-widoczne (ui-city:117): „… koszt budowy (`koszt_surowce`) też stamtąd.” → A „… koszt budowy też stamtąd.”; B „… koszt budowy też z magazynu państwa.”; C usunąć zdanie o kosztach.
- kcs-ulamek-ponizej-1-zostaje (ui-city:101) i k08e-magazyn-ulamek-ponizej-1-zostaje (ui-city3:509): „(wzrostUlamkowy)” → A usunąć nawias; B „(ułamkowy wzrost)”; C jak A.
- EN (`koszt_surowce`, wzrostUlamkowy, analogicznie): A „(…)” bez identyfikatora; B „(fractional growth)”.

**R7 — Błędy kontraktu silnika: siła pola (ui-errors.ftl, 11 kluczy, pl i en).**
Klucze: err-field-power-fields, -finite, -not-number, -not-object, -missing, -units, -count, -entry, -unit-id, -order, -no-entry. Źródło: src/controller/fieldPower.ts (FieldPowerError, klucze tekstu). Widoczność: przez errorMessage, do potwierdzenia, czy dochodzi do UI.
- Przykład „fieldPower: { $where } musi mieć dokładnie pola attack, defense, total.”: A „Siła pola: { $where } musi mieć pola: atak, obrona, suma.”; B jak A z „identyfikator jednostki” zamiast unitId; C „Błąd odpowiedzi silnika.” (szczegóły tylko w logu). Rekomendacja: C dla gracza.
- Analogicznie dla pozostałych: fieldPower → „siła pola”, unitId → „identyfikator jednostki”, GetFieldPower → „pobranie siły pola” (B), a C = ogólne „Błąd odpowiedzi silnika.”

**R7b — Błędy zakładania miasta i zapisu/wczytania (ui-errors.ftl:21–23, 27–30).**
- err-found-city-no-response-state („Rust zwrócił odpowiedź bez stanu po found_first_city; nie ponawiamy komendy.”): A „Silnik zwrócił odpowiedź bez stanu po zakładaniu miasta; nie ponawiamy polecenia.”; C „Nie udało się założyć miasta. Nie ponawiamy polecenia.”
- err-found-city-generation, err-found-city-frame (render_session): A „Odpowiedź z zakładania miasta należy do innej sesji; nie ponawiamy polecenia.” / „Podgląd po zakładaniu miasta zwrócił ramkę z innej sesji.”; C „Odpowiedź z innej sesji; nie ponawiamy polecenia.”
- err-save-no-text (save_game): A „Silnik zwrócił odpowiedź zapisu bez tekstu zapisu; nic nie zapisano.”; C „Zapis nie powiódł się; nic nie zapisano.”
- err-load-no-state (load_game): A „Silnik zwrócił odpowiedź wczytania bez stanu; nie ponawiamy polecenia.”; C „Wczytanie nie powiodło się.”
- err-load-frame: A „Podgląd po wczytaniu zwrócił ramkę z innej sesji.”; C „Wczytanie nie powiodło się.”
- EN (err-found-city-generation, err-load-no-state, err-load-no-generation): analogicznie, „Rust” → „the engine”, nazwy poleceń → „load game / found city”.

**R8 — Interfejs i przeglądarka.**
- edpl-grupy-wg-building-group (ui-empire:539; PL „Grupy wg `BUILDING_GROUP_ORDER` (building-upgrades.ts):”, EN „Groups by `BUILDING_GROUP_ORDER` (building-upgrades.ts):”): A PL „Grupy wg kolejności budynków:”, EN „Groups by building order:”; B PL „Grupy wg kolejności grup budynków:”, EN „Groups in building-group order:”; C usunąć stopkę.
- sld-idb-warning (ui-panels:119, „⚠ IndexedDB niedostępne w tej karcie …”): A zostawić (pojęcie przeglądarkowe; borderline); B „⚠ Pamięć przeglądarki niedostępna w tej karcie …”.
- pbe-zapis-nieudany-brak-localstora (ui-panels2:142, PL „Zapis nieudany (brak localStorage?)”, EN „Save failed (no localStorage?)”): A PL „Zapis nieudany (brak pamięci przeglądarki?)”, EN „Save failed (no browser storage?)”; C = A. Uwaga: nazwa klucza zawiera „localstora”, nie jest widoczna; bez zmian nazwy.
- ucss-procmaxhp-maxhp-na-ture (ui-cards2:235, „−{ $procMaxHp }% maxHP na turę”): B „−{ $procMaxHp }% maks. HP na turę”; A = B.
- ucss-ulamek-maxhp (ui-cards2:237, „, ułamek maxHP)”): B „, ułamek maks. HP)”; A = B.
- smpl-prebattle-bitwa-z-murem (ui-cards2:283, „preBattle · bitwa z murem”): A „bitwa z murem”; B „ekran przed bitwą · bitwa z murem”; C = A.

**R9 — Nie widoczne, bez zmiany.**
- spr-postep-prog-hint (ui-cards:175): klasa CSS `cs-prog-hint` w znaczniku HTML (tekst „Postęp:” widoczny, klasa nie).
- edpl-grupy-wg-building-group: klasa `civ-emp-foot` w znaczniku (tekst patrz R8).
- Fałszywe trafienia (patrz wyżej): kcs-zdrowie-dodaje-do-wzrost (`p.p`), `e.g` w kilku kluczach EN, end-of-turn (ui-city3:542).

### Podsumowanie K4
- Rodzin: 9 (R1–R9). Kluczy z trafieniem: 112 (103 z k4-keys.txt + 9 z pełnego skanu). Z nich 102 ma propozycje A/B/C per klucz w 10b-k4-tabela-r1.md; 10 to fałszywe trafienia lub klucze bez nazwy z kodu w widocznym tekście (spr-postep-prog-hint oraz 9 kluczy z tabeli dodatkowej). Poprzednia liczba 115 była błędna (patrz wynik powyżej).
- Rekomendacja robocza: B dla formuł i etykiet (wzory czytelne dla gracza), C dla haków i komunikatów o błędach silnika (gracz ich nie potrzebuje), A tam, gdzie zdanie działa bez nazwy. Wybór układu i ostateczne brzmienia: decyzja właściciela; w locales nic nie zmieniano.
- Pełne brzmienia per klucz (PL i EN, A/B/C, „= A”/„= B” gdy identyczne) są w 10b-k4-tabela-r1.md. Rodziny R2, R3, R7 i R9 nie są już opisane tylko regułą: każdy klucz ma wiersz (dodano w rundzie 1).

## BLOKADY
- K5 (przebieg CI na gałęzi) — NIE WYKONANO; po pushu przez dział.
- Decyzja właściciela: układ A/B/C i brzmienia pozycji z K4 (nie blokuje zamknięcia tematu; w tym temacie nie zmieniano ich).
- Definicja A/B/C przyjęta roboczo (nie ma jej w repo); do potwierdzenia. Sprawdzone w rundzie 1: w repo „ABC” oznacza format pytań do właściciela (.cursor/rules/abc-pelna-forma.mdc; .claude/skills/civ-autobot/SKILL.md:135–148), a nie warianty brzmienia tekstów. Dlatego układ K4 wymaga decyzji właściciela (pkt 3 w 12-obrona-r1.md).
- Brak blokad technicznych.

## RUNDY
1/5. Bez FAIL, bez rerunów. Ostatni werdykt: brak (pierwsza runda).

## NASTĘPNY KROK
Evaluator (ten sam ID, runda 1), potem Final Control. Po ich werdykcie orkiestrator integruje commit 44f23369770dac1cb9ca8117af900a492a8b5b06 po poz. 27 (zgodnie z dispatchem). Decyzja właściciela o układzie A/B/C dla K4 jako osobny wątek.

DEPLOY/PUSH: NIE WYKONANO
