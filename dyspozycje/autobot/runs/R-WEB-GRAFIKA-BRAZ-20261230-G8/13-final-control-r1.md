# Final Control, runda 1 — R-WEB-GRAFIKA-BRAZ-20261230-G8

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G8
GOAL: modele Impi, uThulwana, Wojownik z toporem, Procarz (Huaracoc), Gwardzista z champi i Królewska Gwardia w stylu klockowym z F1041, jakość co najmniej 5–6/10
ZMIANY/COMMIT: e5ec17bca5747982128d43abc734d82b88af1420 (claude-wip/braz-G8), baza a7150ee5e; 33 pliki, wszystkie w allowliście. FC nie zmieniał kodu i nie commitował.
TESTY: tsc EXIT 0; braz-g8-modele-test 89/0; test Zulusów 74/1 (ta sama porażka 0a jest na bazie); 20 dalszych testów daje na bazie i na stanie końcowym te same kody wyjścia i liczniki; hotseat-etap6e NIE_ZMIERZONO.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora; ocena wyglądu przez właściciela
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia o zarzutach

### 1. Mutacja M7 nie jest pojedyncza — NAPRAW (naprawa już wykonana i potwierdzona, nic nie zostaje)

- Test w wersji sprzed poprawki (f6b870807), uruchomiony na bieżących źródłach z `--skip-vite`: M7 czerwieni H1, H2, H5, H6, H7, H9, H10, H11 i H13. Teza potwierdzona.
- Stan e5ec17bca, pełny bieg: M7 czerwieni wyłącznie H7, M0 PASS, 74 pass / 1 fail. Baza a7150ee5e (`--skip-vite`): M7 też wyłącznie H7, 72 pass / 1 fail. Teza odpowiedzi potwierdzona.
- Jedyna porażka to 0a (Drużynnik: `ad` = 4). Jest identyczna na bazie.
- Zastrzeżenie do uzasadnienia zarzutu: M1, M3, M4, M8, M10, M11 i M13 także na bazie czerwienią po kilka asercji, a nagłówek testu (linie 36–40) to dopuszcza. Poza zakresem tematu.

### 2. Nieaktualne nagłówki — NAPRAW (naprawa już wykonana i potwierdzona, nic nie zostaje)

- `jednostki-p2-inka.ts`: wzmianki o toporniku i Huaracocu zostały tylko jako odesłanie do `braz-g8-inka.ts` (linia 10). CHULLO, topór, proca, burgund i orejones: brak trafień.
- `jednostki-p57-wlocznie-machiny.ts`: „Impi ~450 tri” usunięte, tytuł „WLOCZNIK SUMERU (1)”, Impi tylko jako odesłanie do `braz-g8-zulu.ts`.
- Docblock `buildAxeWarriorInka` w `units.ts` opisuje nowy model.
- Diff f6b870807..f4532ba4c w `gra/src/render` to same komentarze. Komentarz „getGWMNecklace bez wywołań już przed G8” zgadza się z bazą (w bazie jest tylko deklaracja i definicja).

## Kryteria końca

Dispatch G8 nie ma dopisków rund. Odsyła do kryteriów G1; wzięto je z `R-WEB-GRAFIKA-BRAZ-20261230-G1/00-dispatch.md` (commit 3d8a1cb4a).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Jakość co najmniej 5–6/10, styl klockowy F1041 | własny render przed/po w Chromium (przód, kamera 52°, tył, zbliżenie 65°): nowe modele mają twarz, strój, broń i tarczę, są wyraźnie lepsze od starych i różnią się między sobą | spełnione (ocena wzrokowa; rozstrzyga właściciel) |
| Sześć jednostek z listy trafia w nowe modele | `node tools/braz-g8-modele-test.cjs`: 89/0, nazwy PL i EN (topornik bez reguły EN, stan sprzed tematu) | spełnione |
| Własny wygląd, bez zmiany pozostałych | własny skrypt: hash geometrii, transformacji i kolorów dla 75 jednostek × 2 kategorie, baza i stan końcowy: zmienione 8 z 150 wpisów, wszystkie to sześć jednostek z listy | spełnione |
| Bardzo szczegółowy opis każdej jednostki | `opisy-jednostek.md`: sześć jednostek (poza, głowa, strój, broń, tarcza, kolor gracza) | spełnione |
| Zrzut przed/po, obraz w katalogu runu | `zrzuty/`: sześć plików `*-przed-po.png` i zestawienia; obejrzane `zestawienie-kamera-gry.png` i `kolory-gracza.png`, zgodne z własnym renderem | spełnione |
| Kolor gracza działa | dwóch graczy: na każdej z sześciu inny jest dokładnie jeden mesh; render niebieski i czerwony, także z tyłu | spełnione |
| Draw calle i trójkąty przed/po, bez rażącego wzrostu | tabela niżej; draw calle spadają, trójkąty rosną do poziomu modeli Kamienia | spełnione względem wzorca F1041 (patrz uwaga 1) |
| tsc zielony | `npx tsc --noEmit -p tsconfig.json`: EXIT 0 | spełnione |
| Testy modeli zielone | 89/0; 74/1; 20 testów identycznie na bazie i po zmianie | spełnione w zakresie tematu: brak nowych czerwonych (patrz uwagi 2 i 3) |
| Allowlista | `git diff --name-status a7150ee5e e5ec17bca`: modele i routing w `gra/src/render`, nowe `braz-g8-*.ts`, dwa testy w `gra/tools`, katalog runu; `git diff --check` poza katalogiem runu bez uwag | spełnione |
| Bez `git add -A` | pliki w commitach 88ec8098e, f6b870807, f4532ba4c, e5ec17bca: żadnych obcych | spełnione (ocena po skutku) |
| Bez deployu i merge | `git branch -r --contains 88ec8098e`: pusto; lokalnie tylko claude-wip/braz-G8 | spełnione |

### Kryteria, których nie da się zmierzyć

- Zakaz `npm run build` / `npm run dev` w `gra/`: repo nie zapisuje historii poleceń (w worktree tematu nie ma `gra/dist`, to nie dowód).
- „Przed kodem napisz opis”: opis i kod są w jednym commicie 88ec8098e, kolejności nie widać.
- Model Sonnet, effort high: stopki commitów mówią Sonnet 5.6; effortu repo nie zapisuje.

### Draw calle i trójkąty (własny pomiar)

| Jednostka | Draw calle | Trójkąty z bliska | Wersja daleka |
|---|---|---|---|
| Impi | 36 → 2 | 458 → 26 412 | 9 706 |
| uThulwana | 38 → 2 | 568 → 32 678 | 11 078 |
| Wojownik z toporem | 35 → 2 | 420 → 25 252 | 9 742 |
| Procarz (Huaracoc) | 33 → 2 | 396 → 20 976 | 7 778 |
| Gwardzista z champi | 38 → 2 | 456 → 24 490 | 9 473 |
| Królewska Gwardia | 62 → 2 | 788 → 25 552 | 9 998 |

## Uwagi (bez poprawki przed integracją)

1. Trójkąty rosną około 32–58 razy. Jednostki epoki kamienia mają 19 350–31 998, więc poziom jest ten sam; uThulwana przekracza maksimum o około 2%.
2. Testy czerwone tak samo na bazie i po zmianie: `memory-static-geometry-pool-test` (EXIT 2), `unit-card-3d-preview-coverage-test` (brak loadera `.webp`) oraz po 1–2 porażki w testach żelaza: celtowie (oba), germanie, jeździec z oszczepami, katapulta, konnica asyryjska, śródziemnomorze.
3. `hotseat-etap6e-render-noop-test`: na stanie końcowym nie zakończył się w około 15 minut mimo `timeout 240` (proces zignorował SIGTERM); zatrzymałem go. NIE_ZMIERZONO.
4. Z góry (kamera gry) ciemne włosy wewnątrz opasek wyglądają jak płaska czarna płyta. Sprawdzone promieniem na pięciu jednostkach: to pełna bryła, nie dziura (topornik ma hełm). Do oceny właściciela.
5. `origin/main` (e420cfe82) poszedł dalej niż baza; `git merge-tree --write-tree origin/main e5ec17bca` kończy się bez konfliktów. Testów na scalonym drzewie nie uruchamiano.

## Werdykt

PASS-WITH-NOTES. Oba zarzuty były zasadne i są już usunięte w e5ec17bca. Obrona nie ma nic więcej do naprawy.
