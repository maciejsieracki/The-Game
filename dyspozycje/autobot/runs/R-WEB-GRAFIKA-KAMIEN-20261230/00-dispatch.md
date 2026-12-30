STATUS: DISPATCH
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230
GOAL: Wszystkie 11 jednostek epoki kamienia ma w grze webowej grafikę o jakości wzorcowego wojownika; po integracji trafia na ROBOCZĄ, potem port Rust 1:1.

## Decyzje właściciela (2026-12-30)
- Kolejność: najpierw web (`gra/src/render/jednostki-*.ts`), potem port Rust. To świadoma zmiana web — ten temat MA edytować `gra/src/render`.
- Model: Sonnet (5.6), effort high, wszystkie role.
- Po poprawkach grafiki mają trafić do gry: po Final Control integracja i deploy WYŁĄCZNIE na ROBOCZĄ (robi orkiestrator).

## Jednostki (units.json, Epoka = Kamień)
A: Wojownik, Oszczepnik, Łucznik, Zwiadowca, Wojownik z maczugą (Chaska, Inkowie), Oszczepnik (Estólica, Inkowie)
B: Oszczepnik Zulu (Izijula), Łucznik egipski, Łucznik sumeryjski, Rydwan (woły), Taran
Dwie części, osobne Workflow, B po integracji A.

## Wymagania
- Styl: `wzorce/OPIS-ROBLOX-AVATAR.md` + render `wzorce/wojownik-fable-opus-sonnet.png` i kod `wzorce/*.model.js` (styl i poziom szczegółu, nie kopiować sylwetki na inne jednostki).
- Operator przed kodem pisze dla KAŻDEJ jednostki bardzo szczegółowy opis (sylwetka, proporcje, ubiór, broń i chwyt, kolory, tył, cechy nacji).
- Broń trzymana w dłoni, nic nie przenika, naramiennik po stronie tarczy, tył dopracowany, kolor gracza czytelny.
- Wojownik: dwustronny kamienny młot bojowy (nie maczuga). Chaska zachowuje maczugę.
- Wydajność: do ok. 30 tys. trójkątów na postać i scalanie siatek (`unitStaticMerge.ts`); zmierzyć koszt klatki przed i po.
- Po pierwszej wersji jedna runda poprawek wg konkretnych uwag i wzorca.
- Dowód wizualny: zrzuty przed/po (przód i tył) każdej jednostki w grze w przeglądarce, w katalogu runu.
- Baza: aktualny origin/main. Zakazy z R-PROC-AUTOBOT §9 (m.in. bez `npm run build`/`dev` w `gra/`, bez `git add -A`). Bez deployu i bez merge do main przez dział.

## Dopisek 1 (właściciel 2026-12-30: „po trzech subagentów do tego zadania”)
Zamiast części A/B: trzy równoległe Workflow z rozłącznymi plikami. Baza: origin/main 0eca8e685.
- G1 (`…-G1`): `gra/src/render/kamien-bazowe-opus5.ts` — Wojownik, Oszczepnik, Łucznik, Zwiadowca.
- G2 (`…-G2`): `kamien-inka-opus5.ts`, `kamien-zulu-taran-opus5.ts` — Chaska, Estólica, Oszczepnik Zulu, Taran.
- G3 (`…-G3`): `kamien-lucznicy-opus5.ts`, `braz-rydwan-woly-opus5.ts` — Łucznik egipski, Łucznik sumeryjski, Rydwan (woły).
Operator najpierw potwierdza, który builder gra naprawdę wywołuje dla każdej jednostki; jeśli leży w innym pliku, raportuje to. Allowlista: pliki swojej grupy, ewentualny nowy plik pomocniczy z przyrostkiem grupy, katalog runu. `unitStaticMerge.ts` i pliki wspólne tylko do odczytu.
Zrzuty: bez `npm run build/dev`; osobny harness (esbuild + Playwright, poza `gra/`) renderujący prawdziwe buildery przed i po, przód i tył.

## Dopisek 2 (decyzje właściciela 2026-12-30, formularz)
Temat `…-T1` (test S2): baza `rust-port-wip/web-grafika-kamien-int` @ 3a2168454. Plik allowlisty: tylko `gra/tools/memory-unit-static-merge-test.cjs` + katalog runu.
S2 (`:191`) ma sprawdzać, że draw calle B nie rosną ponad poziom z main @ 0eca8e685 (liczba bezwzględna: 4248 w tej samej scenie), zamiast progu B < 40% A. Odnośnik do tej decyzji w komentarzu testu.
Pozostałych asercji nie zmieniać ani nie wyłączać; jeśli S1 lub inna pada, zgłosić. Uruchomić test na bazie main i na gałęzi.
Deploy: właściciel zgodził się na ROBOCZĄ po naprawie testu („Tak, wgraj”); wykonuje orkiestrator.
