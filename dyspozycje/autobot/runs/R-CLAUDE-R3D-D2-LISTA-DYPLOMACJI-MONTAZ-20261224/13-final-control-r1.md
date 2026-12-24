# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224
GOAL: Gracz otwiera w main listę dyplomacji tak jak w web i widzi odkryte państwa z danymi silnika, z jedną wspólną kopią funkcji i tekstami z i18n.

ZMIANY/COMMIT: oceniony stan 39a21ace7793e88f26c47bdb68c599ec269a5975 w świeżym worktree (usunięty). Merge-base z bazą = 3e39822e6db91eaaadacb62d82f6132705f084ba. 27 plików, wszystkie z allowlisty; `gra/`, `src-tauri/src/`, `rust-port/`, `.github/` i pozostałe `ui/**` bez zmian. Final Control nie zmieniał kodu i nie commitował.

## Zarzuty

1. **NAPRAW, wykonane i potwierdzone.** Zarzut był słuszny: web `capitalCityIdForOwner` (`main.ts:34999-35003`), `oldestCityOfOwner` (`capital-capture.ts:73-85`) i silnik `capital_city_id_for_owner` (`city_view.rs`) bez wyznaczonej stolicy biorą najstarsze miasto. `diploListMount.ts:85-89` robi to samo, po najmniejszym id. Test „no designated capital…” jest zielony. Moje mutacje (bez miasta zapasowego, bez sortowania, bez pierwszeństwa flagi) są czerwone. Wiersz w `tabela-dyplomacja.md` jest poprawiony.
2. **NAPRAW, wykonane i potwierdzone.** `treatyChipIconId` (`ui/diploUiSkin.ts:129`) dobiera ikony po polskich słowach. `diploListMount.ts:34` i `:127` podmieniają ikonę według rodzaju traktatu, a `ui/diploUiSkin.ts` jest bez zmian. Test porównuje 9 rodzajów z wynikiem `treatyChipsHtml` dla polskich etykiet, po pl i po en; jest zielony. Mutacje (bez podmiany, zła ikona handlu) są czerwone.

DO DECYZJI CZŁOWIEKA: brak.

## Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela (a), (b), (c) | Odczyt `tabela-dyplomacja.md`: 17 dróg, każda ZROBIONE albo BRAK ŹRÓDŁA; pola ze źródłem albo `GAP_*`; 6 pozycji powtórzeń. Wywołania porównane z `git grep` list HUD w pinie i z `git show 07d2fbd72:gra/src/main.ts` | spełnione |
| 2. Jedna kopia, zgodność z pinem | `grep` w `src` po nazwach i po treści: `tierLabel` tylko w `ui/diplomacyPanel.ts`; `compareDiploListEntries` i limit nazw tylko w `ui/diploListHud.ts`; `treatyDisplayLabel` i `formatDiploCivListLines` tylko w `controller/diploList.ts`. `diploList.test.mjs` zielony; jego wektory zostały, a wiersz relacji sprawdza teraz panel, który go rysuje | spełnione |
| 3. Teksty z i18n | Diff `locales/pl` i `locales/en`: te same 21 kluczy. 9 etykiet traktatów i linie karty zgodne z `diplomacy-display.ts` z pinu. Test zmiany języka zielony; mutacja bez `diploList.redraw()` czerwona | spełnione |
| 4. Montaż w main.ts i przycisk jak w web | `node --test src/main.diploList.test.mjs` na prawdziwym main.ts. Chromium 1280×800 i 1920×1080 (`node …/zrzut-chromium.mjs`): 139 elementów w web i 139 w porcie, te same prostokąty z medalionem; różni się tylko tekst podpowiedzi o audiencji. Filtr „wojna” nie ma w porcie wywołania: BRAK ŹRÓDŁA w tabeli | spełnione |
| 5. Dane tylko z GetDiploList, luki pominięte | Test wierszy: brak respektu, rekrutów, epoki i karty gracza; brak słów „silnik”, „DTO”, „rozkaz” w liście. Miasta (nazwa i położenie stolicy) pochodzą ze stanu w tej samej odpowiedzi | spełnione |
| 6. Klik wiersza i celownik | Klik, Enter i Spacja: 0 komend i wyjaśnienie dla gracza. Celownik: `focusHex` na odkrytą stolicę; nieodkryta ma osobny komunikat. Mutacja bez mgły czerwona | spełnione |
| 7. Zamykanie i wykluczanie, spóźniona odpowiedź | Test 10 dróg zamknięcia, wykluczanie z armią, wczytanie i nowa gra, naciśnięcie mapy w trakcie odczytu: zielone. Mutacje (nacisk mapy, koniec bitwy, bez sprawdzenia sesji) czerwone. Koniec tury nie zamyka listy, jak w web | spełnione |
| 8. Odświeżanie bez podwójnego odczytu | Test: jeden `get_diplo_list` po zdarzeniu, po turze i po serii zdarzeń; nowe państwo widoczne; przewinięcie i fokus zachowane. Mutacje (bez odświeżenia, bez przewinięcia) czerwone | spełnione |
| 9a. Fixture silnika, test, zrzuty | `gen-lista-dyplomacji.rs` uruchomiony ponownie na tym stanie (`cargo run`, prawdziwy most): wynik identyczny z `DIPLO_STEPS`. 12 z 12 mutacji czerwonych. Zrzuty z Chromium wykonane ponownie i obejrzane (1280 web, port i en) | spełnione |
| 9b. Testy wcześniejszych tematów | 685 testów: 684 zielone, 0 czerwonych, 1 pominięty („on demand”, pomiar). Diff testów: doszły odpowiedź `get_diplo_list` i dodatkowy odczyt w oczekiwaniach; żaden test nie usunięty | spełnione |
| 9c. Bramki | `tsc --noEmit` 0, `npm run check` 0, `typecheck:harness` 0, `git diff --check` 0, `bramki-przed-push.mjs --base 3e39822e` 0 (długie i tylko-CI nieuruchomione). `npm run harness:i18n`: kod 1, 7 błędów, ale te same 7 na bazie 3e39822e | spełnione w zakresie tematu; `harness:i18n` czerwony z bazy (uwaga 1) |

Nie da się zmierzyć: działanie w natywnej aplikacji Tauri (Escape, nacisk mapy i ruch kamery w prawdziwym oknie 3D), bo dispatch zakazuje jej uruchamiania. NIE_ZMIERZONO; sprawdzone są zdarzenia i komendy w jsdom.

## Uwagi (bez poprawki w tym temacie)

1. **`harness:i18n` jest czerwony od D2-55, nie od tego tematu, i trzeba to naprawić przed scaleniem D2-55 na wip.** Na wip 934fe170b6 wynik to PASS, na `claude-d2-panel-miasta-fc` FAIL (7), na bazie i na tym stanie te same 7. Harness żąda usunięcia wyjątków „stale” i ustawienia `appWiring` dla 7 widoków, które D2-55 zamontował. Krok działa w CI (`frontend-v2.yml`, „Harness i18n”) bez `continue-on-error`. Pliki harnessu są poza allowlistą D2-57.
2. Klik wiersza nie zamyka listy (web zamyka i otwiera audiencję). To skutek braku audiencji, zgodny z kryterium 6 i opisany w tabeli.
3. Celownik nie pokazuje nieodkrytej stolicy, choć web nie ogranicza tego mgłą. Tak każe kryterium 6; opisane w tabeli.

TESTY: jak w tabeli. Próbne scalenie (`git merge-tree`) z `claude-d2-remis-fc` (D2-61) i z wip 934fe170b6: bez konfliktów.
BLOKADY: brak dla tego tematu. Integracja czeka na D2-55 (uwaga 1).
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-lista-dyplomacji-fc i integracja przez orkiestratora po D2-55, z naprawą `harness:i18n`.
DEPLOY/PUSH: NIE WYKONANO
