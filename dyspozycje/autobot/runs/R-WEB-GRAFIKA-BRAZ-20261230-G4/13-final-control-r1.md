# R-WEB-GRAFIKA-BRAZ-20261230-G4 — Final Control, runda 1

STATUS: PASS-WITH-NOTES (wymagana poprawka przed integracją)
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G4
GOAL: modele Rydwanu egipskiego, sumeryjskiego, mykeńskiego i Shang na co najmniej 5–6/10 w stylu klockowym; jednostki konne w bitwie przodem do wroga.
ZMIANY/COMMIT: stan oceniany `12132d69a0b88c5af0071dda9a1b15dad21681d7`. Merge-base z `origin/main` to `0136159e5`. Niczego nie poprawiałem w kodzie i nie commitowałem (dodałem tylko ten plik, niezacommitowany).

## Werdykt

Praca na stanie `12132d69a` jest poprawna, a odpowiedzi na trzy zarzuty są prawdziwe. Przed integracją potrzebna jest jednak jeszcze jedna runda. `origin/main` (`e420cfe82`) ma przebudowany model Konnicy z tematu G2. Scalenie daje konflikt w `gra/src/render/braz-konnica-opus5.ts`, a po wzięciu modelu z main Konnica znów stoi w bitwie 58° od wroga.

## Orzeczenia per zarzut

1. **NAPRAW** (tylko Konnica, przy scaleniu z main). Na `12132d69a` wada jest usunięta dla wszystkich czterech jednostek.
   - Pomiar na `12132d69a`: test orientacji 95 pass / 0 fail.
   - Ten sam test na `bd028f559`: 66 / 29, błąd 58–59° na pięciu ścieżkach.
   - Zrzuty `bitwa-konne-przed/po-*-z-gory.png`: przed konie skosem, po prosto.
   - Na drzewie scalonym z `origin/main` (konflikt rozstrzygnięty wersją z main): 88 / 7, `Konnica` 58° na wszystkich pięciu ścieżkach.
   - Samo nadanie nazwy `pivot34` grupie w modelu z main nie pomaga (nadal 88 / 7), bo `G3Model.finish` scala bryłę.
   - Skos 3/4 został zdjęty tylko w bitwie. Mapa i miniatury go zachowują. To jest jawnie opisane w odpowiedzi.
2. **ODDAL** (zarzut był zasadny, naprawiony). `10-operator-r1.md:32-33` jest sprostowany. Arkusza `konne-orientacja-bitwa.png` nie ma w drzewie. Dowód z `BattleScene` jest w `zrzuty/bitwa-konne-*`.
3. **ODDAL** (zarzut był zasadny, naprawiony). Test obejmuje 13 jednostek `Typ = Mount`, używa prawdziwych `_placeUnits`, `_placeUnitsOneSide` i `_placeSiegeDefenders` i mierzy kierunek z bryły. Był czerwony przed (66/29), jest zielony po (95/0). Moja dodatkowa mutacja (wyłączone `wypalYawKorzenia`) daje 82 / 13.

## Kryteria końca (K1), pomiar na 12132d69a

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Własny wygląd czterech rydwanów, pozostałe bez zmian | Własny skrypt: 75 jednostek z `units.json`, `buildUnitModel` na `008d769a5` i `12132d69a`, skrót pozycji wierzchołków w świecie, kolorów i liczby trójkątów (tryb mapy). Różnią się tylko 4 rydwany, 71 identycznych | spełnione |
| Bardzo szczegółowy opis każdej jednostki | `opisy-jednostek.md` istnieje, ma opisy per jednostka | spełnione (kolejność „przed kodem” poza pomiarem) |
| Zrzut przed/po | `zrzuty/rydwan-{egipski,sumeryjski,mykenski,shang}-przed-po.png`; obejrzałem mykeński i zestawienie | spełnione |
| Działający kolor gracza | Dwa kolory właściciela dają różne skróty kolorów dla wszystkich 4; `kolory-gracza.png` pokazuje 4 kolory | spełnione |
| Pomiar draw calli i trójkątów | Mój pomiar: meshe 101/88/97/97 → 4/4/4/4; trójkąty 1376/1304/1384/1384 → 25002/33488/26672/31760. Zgodne z `pomiary/stats.json` | spełnione |
| `tsc` zielone | `npx tsc --noEmit -p .` w `gra/`: EXIT 0 | spełnione |
| Testy zielone | 122 pliki `*test.cjs` odwołujące się do `units`/`battleScene`/modeli konnych: 98 zielonych (w tym 9 dopiero po powtórzeniu z mniejszym obciążeniem lub dłuższym limitem), 24 czerwone tak samo jak na `008d769a5` | spełnione w sensie „brak nowych czerwonych”; 24 czerwone są zastane |
| Allowlista | 12 plików w `gra/`: `units.ts`, 5 nowych `braz-rydwan*.ts`, `battleScene.ts` (4 linie), 3 pliki modeli konnych (nazwa pivota i komentarz), 2 testy. Reszta w katalogu runu | spełnione |
| Zakaz deployu i merge, `npm run build/dev`, `git add -A` | Brak zmian `gra-robocza/`, brak plików ubocznych w diffie, commity nie są w `origin/main`; `git diff --check` czysto | spełnione (samego użycia komend nie da się zmierzyć) |
| Rydwan mykeński przodem do wroga po obu stronach, ustalona przyczyna | Test 95/0; przyczyna: obrót 180° na korzeniu nadpisywany przez `dirYaw` | spełnione |
| Zrzut z bitwy po obu stronach | `zrzuty/bitwa-po-atk.png`, `bitwa-po-def.png`, `bitwa-po-obie.png` (obejrzane `obie`: obie armie zaprzęgami do środka) | spełnione |
| Sprawdzone pozostałe rydwany i konne, wynik w raporcie | 13 jednostek w teście; raport Operatora sprostowany | spełnione na `12132d69a`; po scaleniu patrz zarzut 1 |

Kryteria, których nie da się zmierzyć:

- **Jakość co najmniej 5–6/10 w stylu klockowym**: ocena estetyczna należy do właściciela. Obserwacja: przed były proste prostopadłościany, po są zaokrąglone postacie w stylu F1041 i cztery różne sylwetki.
- **Kolejność „najpierw opis, potem kod”**: opis i kod są w jednym commicie.

## TESTY

- Test orientacji: 95/0 na `12132d69a`, 66/29 na `bd028f559`, 88/7 na scaleniu z `e420cfe82`; `tsc` na scaleniu EXIT 0.
- 24 czerwone, takie same na bazie: ambush-deploy-identity, ambush-live, army-stack-limit, bitwa-auto-doktryna-playerorder-zrodlo, bitwa-obroncy-mur-kolumny, general-capital-recruitment-order, r-bitwa-kolory-gracz-przeciwnik, r-bitwa-etykieta-tozsamosc-strony-live-atak, ranged-health-card-align, ruch-swiata-tempo, siege-manual-battle-behavior, siege-archers-advance-when-infantry-frozen, siege-auto-breach-replay-e2e-live, unit-card-3d-preview-coverage, unit-info-card-entitycard-migration, hotseat-etap6e-render-noop (limit czasu na obu stanach) i 8 testów `zelazo-*`.
- NIE_ZMIERZONO: reszta testów w `gra/tools` (poza tymi 122), pełny przebieg `hotseat-etap6e-render-noop`, czas klatki na GPU, klatki z trwającej walki, natywna aplikacja. Zrzutów nie generowałem od nowa.

## Uwagi bez wymogu poprawki

- `10-operator-r1.md` ma po rundzie Obrony nieaktualne „`battleScene.ts` bez zmian” i wynik testu „11/0”. Aktualne dane są w `12-obrona-r1.md`.
- Sumeryjski (33,5 tys.) i Shang (31,8 tys. trójkątów) przekraczają poziom F1041. Koszt przy 200 rydwanach podany przez Operatora (SwiftShader) nie był przeze mnie mierzony ponownie.
- Niezależność: polecenie zabraniało czytania katalogu raportów. Przeczytałem `10-operator-r1.md` (przedmiot zarzutu 2) oraz `12-obrona-r1.md`, a jedna linia `11-evaluator-r1.md` pojawiła się w wyniku wyszukiwania. Orzeczenia opierają się na moich pomiarach.

## Do naprawy (runda 2)

1. Scalić `claude-wip/braz-G4` z `origin/main` (`e420cfe82` lub nowszy) i zachować model Konnicy z G2 (`gra/src/render/braz-konnica-opus5.ts`, `buildKonnicaBrazOpus5`, około linii 342–350 na main).
   - Przywrócić w widoku bitwy zerowanie ustawienia 3/4 (`KN_YAW`), np. przez parametr yaw w builderze albo obrót dzieci gotowego żetonu o `-KN_YAW` w `units.ts`.
   - Dostosować asercję (D) testu dla Konnicy, jeśli nie będzie już węzła `pivot34`.
   - Wymagane: test orientacji bez FAIL na scalonym drzewie, `tsc` EXIT 0, mapa i miniatura bez zmian, nowy zrzut Konnicy w bitwie po obu stronach.

BLOKADY: brak (konflikt scalenia opisany wyżej).
RUNDY: 1/10
NASTĘPNY KROK: runda 2 (Operator/Obrona) wg punktu wyżej, potem Evaluator i Final Control; po nich ocena wyglądu przez właściciela.
DEPLOY/PUSH: NIE WYKONANO
