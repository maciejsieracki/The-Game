# R-WEB-GRAFIKA-BRAZ-20261230-G9 — Final Control, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9
GOAL: modele Galery i Wieży oblężniczej mają jakość co najmniej 5–6/10, w stylu klockowym jak nowe jednostki epoki kamienia z F1041.
ZMIANY/COMMIT: stan oceniany `fa84b424b369d2eb984a359d81f2bde22335f4ca`, merge-base z bazą `a7150ee5ed5ca9163bfb1c7e3ce2527b334c1061`. Poza katalogiem runu 8 plików (lista w sekcji „Zakres”). Final Control nie zmieniał kodu i nie commitował.
TESTY: `tsc --noEmit` 0; `braz-g9-modele-test.cjs` WSZYSTKO PASS; z 78 plików `gra/tools` dotyczących jednostek 53 kończy się kodem 0, 24 kończy się niezerowo tak samo na bazie, 1 (hotseat) nie skończył się w limicie (szczegóły niżej).
BLOKADY: brak dla tematu. Integracja z `origin/main` wymaga rozwiązania dwóch konfliktów (uwaga U1).
RUNDY: 3/10
NASTĘPNY KROK: ocena właściciela (dispatch: bez deployu i merge); potem osobny etap integracji z `origin/main`.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów i brak odpowiedzi, więc nie ma pozycji do orzeczenia NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Zakres (allowlista)

`git diff --name-status a7150ee5e fa84b424b`, poza `dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-G9/`:

- nowe: `gra/src/render/braz-g9-galera.ts`, `braz-g9-wieza.ts`, `braz-g9-wspolne.ts`, `gra/tools/braz-g9-modele-test.cjs`
- usunięty: `gra/src/render/galera-model.ts` (stary model Galery; grep po `gra/` nie znajduje odwołań)
- zmienione: `gra/src/render/units.ts` (importy, routing, komentarze), `jednostki-p57-wlocznie-machiny.ts` (usunięta tylko `buildSiegeTower` i jej opis w nagłówku), `gra/tools/zelazo-katapulta-real-render-test.cjs` (asercja H13)

Wszystko mieści się w allowliście. Nie ma zmian w logice gry, danych ani artefaktów builda. `git diff --check` dla `gra/` jest czysty.

Zmiana H13: dla Wieży próg `meshCount > 40` zastąpiono warunkiem „ma meshe i nie ma śladów Katapulty” (nazwy `kt-`, kotwica `machineType`); zachowano warunek różnej liczby meshy niż Katapulta. Przechwycenie Wieży przez `buildCatapult` nadal by ją zaczerwieniło (wynika z kodu asercji; osobnej mutacji dla Wieży nie uruchamiałem). H13 jako całość jest czerwone zarówno na bazie, jak i po zmianie, bo Taran ma 13 meshy przy progu 40.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Jakość co najmniej 5–6/10, styl klockowy jak F1041 | własny render `buildUnitModel` w Chromium (przed/po, 4 ujęcia, obok Wojownika i Tarana): pełne kadłuby i korpusy, załoga w stylu avatara, czytelne z kamery gry (52°) | spełnione (ocena wizualna FC; ostateczna należy do właściciela) |
| Jednostki: Galera i Wieża oblężnicza mają nowy model | skrót geometrii, macierzy i kolorów dla 75 jednostek z `units.json` i 14 kategorii, baza vs stan: różnią się tylko `Galera`, `Wieża oblężnicza` i kategoria `galera` bez nazwy | spełnione |
| Współdzielony model: własny wygląd bez zmiany pozostałych | ten sam pomiar: 86 z 89 pozycji bajtowo bez zmian; w `units.json` jest jedna jednostka morska i jedna Wieża | spełnione |
| Szczegółowy opis każdej jednostki | `opisy-jednostek.md` (6650 B), osobne sekcje Galery i Wieży: sylwetka, kadłub lub korpus, załoga, kolor gracza; zgodny z tym, co widać na renderze | spełnione (kolejność „przed kodem” niemierzalna, niżej) |
| Zrzut przed/po każdej jednostki | `zrzuty/galera-przed-po.png`, `zrzuty/wieza-obleznicza-przed-po.png` obejrzane; zgodne z moim niezależnym renderem | spełnione |
| Kolor gracza działa | render z `0x2f6fe0` i `0xd23b2e`: żagiel, pas burty, tarcze, płachta, proporce i stroje zmieniają barwę; test: 10,6% trójkątów (Galera), 5,0% (Wieża), geometria niezależna od koloru | spełnione |
| Draw calle i trójkąty przed/po, bez rażącego wzrostu | `renderer.info`: Galera 63 → 4 wywołania, 740 → 32 760 trójkątów; Wieża 46 → 4, 656 → 24 702. Odniesienie F1041: Wojownik 2 / 28 870, Taran 13 / 28 906 | spełnione (uwaga U3) |
| `tsc` zielone | `npx tsc --noEmit` w `gra/`, kod 0 | spełnione |
| Istniejące testy modeli zielone, bez nowych czerwonych | 78 plików na stanie; niezerowe powtórzone na bazie: 24 z tymi samymi kodami i tymi samymi liniami błędów (jedyna różnica: dodatkowe pole `ok` w JSON H13); `memory-static-geometry-pool-test --gra` 18 OK / 0 FAIL na obu | spełnione (brak regresji; 24 czerwone są sprzed tematu) |
| Zwrot modelu zgodny z widokiem bitwy (+Z) | `battleScene.ts:2007` (`dirYaw`, przód = +Z); test: taran Galery na +Z, pchacze Wieży na −Z; stary model Galery miał dziób na −Z | spełnione |
| Zakaz deployu i merge | 8 commitów liniowo od `a7150ee5e`, `origin/main` nie zawiera zmian tematu | spełnione |

### Czego nie dało się zmierzyć

- „Najpierw opis, potem kod”: opis i pierwsza wersja modeli są w jednym commicie `9b59970ad`.
- Zakaz `npm run build`/`dev` w `gra/` i `git add -A`: nie mam dzienników poleceń; pośrednio w diffie nie ma artefaktów builda ani plików spoza zakresu.
- „Model: Sonnet, effort high, wszystkie role”: nie wynika ze stanu repo.
- `hotseat-etap6e-render-noop-test.cjs`: przekroczył 420 s, a w powtórce 590 s (kod 124). Ramiona PRZED i PO doszły do tury 20 z tym samym `stateHash=a51b59e25d5a`, ramię mutacyjne zgłosiło BLOCK (`pollUntil(city-founded)` timeout). Na bazie nie uruchomiony. NIE_ZMIERZONO jako całość.
- Czas klatki i pamięć GPU na dużej liczbie tych jednostek: NIE_ZMIERZONO.

Skrypty w `gra/tools`, które bez argumentów kończą się błędem (m.in. `siege-panel-machines-block-fit`, `live-verify-*`, `memory-static-unit-merge-*`, `ai-army-*-live-measure`), zachowują się tak na obu stanach i nie są dowodem w żadną stronę.

## Uwagi (bez kolejnej rundy G9)

- **U1 — integracja.** Baza tematu to `a7150ee5e`, a `origin/main` (`07f8a40c5`, F1045) ma już G5–G7. `git merge-tree` daje konflikty w `gra/src/render/units.ts` (bloki importów) i w nagłówku `jednostki-p57-wlocznie-machiny.ts`. Próbne rozwiązanie w jednorazowym worktree (nie commitowane, worktree usunięty): zachować import G7, podmienić import Galery na `braz-g9-galera`, dodać import Wieży, usunąć z importu p57 zarówno `buildSiegeTower`, jak i `buildSumerianSpearman`. Po tym: `tsc` 0, testy `braz-g9`, `braz-g5`, `memory-unit-static-merge`, `unit-replace-promotion-table` z kodem 0. To praca etapu integracji (jak INT1045), nie wada tematu.
- **U2 — widok domyślny Galery.** Dziób jest teraz zwrócony ku kamerze mapy, więc domyślnie widać statek od przodu (żagiel, wiosła, taran), a nie z boku. Zwrot +Z jest potrzebny w bitwie. Do wiadomości właściciela przy ocenie.
- **U3 — trójkąty.** Wzrost jest około 40-krotny względem starych modeli, ale mieści się w poziomie jednostek F1041, a liczba wywołań rysowania spadła.
- **U4 — katalog runu.** W `wt-braz-G9` niezacommitowane są `19-evaluator-r3.md` (nie czytałem) i ten raport.

## Werdykt

PASS-WITH-NOTES. `defenseNeeded=false`: żadna uwaga nie wymaga poprawki w G9 przed integracją.

Sprzątanie: worktree kontrolne `fc-GRAFIKA-BRAZ-20261230-G9-r3`, `-base` i `-merge` usunięte.
