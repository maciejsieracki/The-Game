# Tabela: lista dyplomacji, web @07d2fbd72 → port

Skróty: `main.ts`, `hud.ts`, `diploListHud.ts` = pliki `gra/src/` z pinu; „mount” = `src/controller/diploListMount.ts`, „panele” = `src/controller/cameraFocusPanels.ts`, „front” = `src/main.ts` portu.

## (a) Drogi otwarcia i zamknięcia

| Web | Co robi | Port | Stan |
|---|---|---|---|
| `main.ts:26675`, `:8506` medalion paska | czyści zaznaczenie; otwarta lista „wszyscy” → zamknij; inaczej zamknij inne panele i otwórz | panele `toggleDiploList` | ZROBIONE |
| `hud.ts:2041` licznik wojen na medalionie | liczba znanych państw w wojnie z graczem | `getWarBadge` = wpisy `tier` 0 | ZROBIONE |
| `main.ts:8519` filtr „wojna”: z karty wydarzenia `diplo-wars` (`:18996`) i chipu „wojna” (`:26641`) | otwiera listę wrogów | panel wydarzeń i górny pasek nie są zamontowane, więc nic go nie wywołuje; panel filtr obsługuje | BRAK ŹRÓDŁA |
| `main.ts:26639` `onOpenDiplomacy` górnego paska, `:26642` chip sojusz/pakt | jak medalion | górny pasek nie jest zamontowany | BRAK ŹRÓDŁA |
| `main.ts:25477`, `:25502` powrót z audiencji | otwiera listę | nie ma audiencji | BRAK ŹRÓDŁA |
| `diploListHud.ts` krzyżyk, Escape (`escapeOverlayStack`) | zamyka listę, zaznaczenie zostaje | ten sam panel; Escape z okna 3D przez `mapWindowKeys.ts` | ZROBIONE |
| `hudPanelDismiss.ts` naciśnięcie poza listą | zamyka; pasek medalionów pominięty | ten sam kod; mapa 3D przez `mapPress.ts` → `mapPressed` | ZROBIONE |
| `main.ts:8486` `closeAllMapToolbarModes` | inna lista paska zamyka tę listę i odwrotnie | armia ↔ dyplomacja, panel miasta | ZROBIONE dla paneli, które port ma |
| `main.ts:7146`, `:7154`, `:32478` `dismissToolbarSidePanels` | miasto, „miasto czy jednostka”, „oblegaj czy szturm” | `hideLists` wołane przez `cityPanelMount`, `cityPick`, `cityAttack` | ZROBIONE |
| `main.ts:7241`, `:22543` zaznaczenie jednostki | zamyka dyplomację | wybór z listy armii, Spacja, `selectUnitIf` | ZROBIONE |
| scena bitwy zasłania mapę | listy są zamknięte od kliknięcia ataku | `siegeEnd.closeChoices` → `hideLists` (zamyka też listę armii) | ZROBIONE |
| `main.ts:26580` klik wiersza | zamyka listę, otwiera audiencję | wiersz wyjaśnia, że audiencji jeszcze nie ma; bez komendy; lista zostaje | BRAK ŹRÓDŁA (audiencja) |
| `main.ts:35121` celownik | zamyka listę, kamera na stolicę bez zmiany odległości, komunikat | mount `focusCapital` | ZROBIONE dla odkrytej stolicy |
| koniec tury | `advanceSeat` listy nie zamyka | lista zostaje otwarta, nowe dane | ZROBIONE |
| `main.ts:13913` zmiana fotela | zamyka | port nie ma drugiego fotela | BRAK ŹRÓDŁA |
| nowa gra, wczytanie (`:9708`) | zamyka | `diploList.drop()` | ZROBIONE |
| brak w web: ekran błędu nowej gry (D2-62) | — | front `showNewGameError`: `diploList.drop()` i `cityPanelHost.close(false)` | ZROBIONE |
| `main.ts:8551`, `:8564`, `:21570` nauka, Civpedia, kultura, budowa, lista miast | zamykają listę | paneli nie ma w `main` | BRAK ŹRÓDŁA |

## (b) Pola

| Pole | Źródło | W porcie |
|---|---|---|
| nazwa | `entries[].name` | tak; po angielsku przez `localizeOwnerLabel` (jak lista rywali) |
| poziom relacji, czerwony wiersz | `tier` | tak |
| zaufanie | `zaufanie` | tak |
| obywatele, armia | `population`, `armyCount` | tak |
| kolor nazwy | `kolorHex`; brak → `GAP_KOLOR_ZAPASOWY` | tak; bez koloru zwykły kolor tekstu |
| miasto-państwo (kolejność) | `isCityState`; niepełne: `GAP_FLAGA_MIASTA_STARTOWA` | tak |
| traktaty | `treatyKinds` | tak; ikona chipu z rodzaju traktatu, ta sama po polsku i po angielsku |
| wojny / sojusze / handel | `warPartnerIds`, `alliancePartnerIds`, `tradePartnerIds`, „Ty” = `viewerOwnerId`; kolejność: `GAP_KOLEJNOSC_PARTNEROW` | tak |
| proporczyk | z polskiej nazwy, jak web | tak |
| ich respekt, nasz respekt | `GAP_RESPEKT_KIERUNKOWY` | pominięte |
| kultura | `GAP_ETYKIETA_KULTURY` | pominięte |
| epoka | `GAP_ETYKIETA_EPOKI` | pominięte |
| rekruci | `GAP_REKRUCI` | pominięte |
| karta „Twoje państwo” z nagłówkiem „Znane cywilizacje” | `GAP_PODSUMOWANIE_GRACZA` | pominięte |
| kto jest na liście | kontakty; `GAP_KONTAKTY`, `GAP_BARBARZYNCY`, `GAP_ELIMINACJA`, `GAP_BRAK_ETYKIETY` | wpisy silnika bez zmian |
| położenie stolicy | `state.cities` z tej samej odpowiedzi (`isCapital`; bez wyznaczonej stolicy miasto właściciela o najmniejszym `id`, jak web `main.ts:34999-35003` i silnik `city_view.rs:300`), mgła z ramki | tylko gdy heks tego miasta jest odkryty; „Brak stolicy” tylko bez żadnego miasta |

Web celownika nie ogranicza mgłą (`main.ts:35103`). Port pokazuje wtedy „Nie znasz jeszcze położenia stolicy…”, bo tak każe kryterium 6.

## (c) Usunięte powtórzenia

| Funkcja lub stała | Była w `controller/diploList.ts` i w | Jest tylko w |
|---|---|---|
| `tierLabel`, `TIER_LABEL` | `ui/diplomacyPanel.ts` | `ui/diplomacyPanel.ts` |
| `compareDiploListEntries` | `ui/diploListHud.ts` | `ui/diploListHud.ts` |
| `DIPLO_LIST_RELATION_SHOW_MAX` | `ui/diploListHud.ts` | `ui/diploListHud.ts` |
| `formatRelationRow` (inna nazwa, ta sama treść co wiersze w `render()`) | `ui/diploListHud.ts:372-385` | `ui/diploListHud.ts` |
| etykiety wierszy „Wojny / Sojusze / Handel”, „Ty”, „brak” | klucze `dlhd-*`, `dpl-ty` | `locales/` |
| `treatyDisplayLabel`, `formatDiploCivListLines` | nie były powtórzone | `controller/diploList.ts`, teksty `dlist-*` w `locales/` |

`DIPLO_LIST_MAX_TIER` i `DIPLO_TREATY_KINDS` zostały w dekoderze: to granice kontraktu odpowiedzi.
Pilnuje tego test „jedna kopia…” w `diploList.test.mjs`: szuka treści, nie nazw.
