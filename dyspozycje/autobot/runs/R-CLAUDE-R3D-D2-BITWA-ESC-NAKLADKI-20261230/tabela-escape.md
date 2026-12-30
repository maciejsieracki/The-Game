# Tabela Escape — R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230 (D2-91)

Web: pin `07d2fbd72`, ścieżki względem `gra/src/`. Escape wciśnięty w oknie 3D (`map3d`).
Mechanizm web (wspólny dla wszystkich wierszy): jeden nasłuch w fazie capture,
`ui/escapeOverlayStack.ts:59-66`: stos niepusty -> zamknij wierzch i `stopPropagation`; nie pyta o bitwę
ani o `repeat`.

Port przed: `MapKey::route` zatrzymywał w bitwie Escape w oknie 3D, chyba że otwarty był panel miasta.
Port po: w bitwie Escape zawsze idzie do `main`; bez panelu miasta ze znacznikiem `overlayOnly`
(`window_keys.rs`); `main` zamyka wierzch stosu, a przy pustym stosie nie robi nic (`mapWindowKeys.ts`).

Stany: B+O = bitwa, nakładka otwarta; B+Z = bitwa, zamknięta; M+O = mapa, otwarta; M+Z = mapa, zamknięta.

## 1. Stany bez żadnej nakładki (wspólne)

| Stan | Web (plik:linia) | Port przed | Port po | Wynik |
|---|---|---|---|---|
| B+Z, pusty stos | `main.ts:43910-43927`: `dismissPlayerUnitSelectionIfAny` zwraca false w bitwie (`:7138`, `:6742`), zaznaczenie zostaje; bitwa: `battle/battleScene.ts:17408` reaguje tylko w trybie ataku-marszem | nic (klawisz zostaje w oknie 3D) | nic: `main` dostaje `overlayOnly`, przy pustym stosie wraca od razu (bez blur, bez `clearSelection`) | ZROBIONE |
| B+Z, tryb atak-marszem | `battle/battleScene.ts:17408-17414` | brak trybu ręcznego | bez zmian | RÓŻNICA (tryb ręczny nie jest przeniesiony, D2-83) |
| M+Z | `main.ts:43924` zdejmuje zaznaczenie | zdejmuje | zdejmuje (bez zmian) | ZROBIONE |

## 2. Nakładki montowane w `main` portu

| Nakładka (id) | Web: push (plik:linia) | B+O przed | B+O po | M+O przed/po | Wynik |
|---|---|---|---|---|---|
| Lista armii (`army-list`) | `ui/armyListHud.ts:306` | zostaje otwarta | zamyka | zamyka / zamyka | ZROBIONE (test `mapWindowKeys.test.mjs`) |
| Lista dyplomacji (`diplo-list`) | `ui/diploListHud.ts:434` | zostaje otwarta | zamyka | zamyka / zamyka | ZROBIONE (test) |
| Lista miast (`city-list`) | `ui/cityListHud.ts:273` | zostaje otwarta | zamyka | zamyka / zamyka | ZROBIONE (test) |
| Panel miasta (`city-panel`) | `ui/cityUxFrame.ts:271` | zamyka (D2-65) | zamyka (ta sama droga, bez znacznika) | zamyka / zamyka | ZROBIONE, bez zmian |
| Karta encji w trybie dialogu (z panelu miasta) | `ui/entityCards/renderer.ts:713` | zamyka, gdy otwarty panel pod spodem | jak przed; bez panelu także zamyka | zamyka / zamyka | ZROBIONE (mechanizm stosu; bez osobnego testu) |
| "Oblegać czy szturmować?" (`city-attack-choice`) | `ui/cityAttackChoice.ts:234` | zostaje otwarta | zamyka (anuluj) | zamyka / zamyka | ZROBIONE (test; w grze wybór szturmu zamyka to okno przed bitwą) |
| "Miasto czy jednostka?" (`city-unit-pick`) | `ui/cityUnitPick.ts:261` | start szturmu zamyka okno (Rust wysyła `Close`) | gdyby jeszcze stało, zamyka | zamyka / zamyka | ZROBIONE (test `siege_tests.rs`: klawisz idzie do `main`) |

B+Z dla każdej z nich = wiersz "B+Z, pusty stos" z sekcji 1. M+Z = wiersz "M+Z".

Po zamknięciu nakładki klawisz nie idzie dalej: nasłuch stosu robi `stopPropagation`, więc `attachGameKeys`
nie zdejmuje zaznaczenia; okno 3D (wątek renderu) nie dostaje tego naciśnięcia w ogóle
(`Gpu3dHandle::take`: klawisz gry idzie tylko do `main`). `keyUp` Escape idzie do kamer jak dotąd i nic nie robi.

Przytrzymanie: web nie sprawdza `repeat`, więc każde powtórzenie zamyka następny wierzch; port tak samo
(test "one press closes the top overlay only, a repeat the next one").

## 3. Nakładki web na stosie, których port nie montuje

Stan przed i po taki sam: nie da się ich otworzyć w `main` portu. Gdy zostaną zamontowane z `pushOverlay`,
obejmie je ta sama droga. Wynik dla wszystkich: RÓŻNICA (nakładka nie jest zamontowana w porcie).

| id | Web (plik:linia) | Uwaga |
|---|---|---|
| `army-merge` | `ui/armyMergePanel.ts:317` | brak w paczce `main.ts` |
| `army-merge-pick` | `ui/armyMergePickPanel.ts:182` | brak w paczce |
| `army-split` | `ui/armySplitPanel.ts:343` | brak w paczce |
| `army-stack-prompt` | `ui/armyStackPrompt.ts:189` | brak w paczce |
| `city-capture-notice` | `ui/cityCaptureNotice.ts:304`, `:368` | brak w paczce |
| `city-foreign-pick` | `ui/cityForeignPick.ts:240` | brak w paczce |
| `unit-foreign-pick` | `ui/unitForeignPick.ts:241` | brak w paczce |
| `unit-replace-picker` | `ui/unitReplacePicker.ts:252` | brak w paczce |
| `unit-info-card` | `ui/unitInfoCard.ts:155` | brak w paczce |
| `improvement-build-confirm` | `ui/improvementBuildConfirm.ts:83` | brak w paczce |
| `build-mode` | `main.ts:16545` | tryb budowy nieprzeniesiony |
| `civ-elim-notice` | `ui/civElimNotice.ts:100` | brak w paczce |
| `triumph-city-state-notice` | `ui/triumphCityStateNotice.ts:112` | brak w paczce |
| `wonder-completed-notice` | `ui/wonderCompletedNotice.ts:88` | brak w paczce |
| `tech-discovery` (i karta boczna) | `ui/techDiscoveryNotice.ts:651`, `:752`, `:957` | w paczce, nic go nie otwiera |
| `tech-tree` | `ui/techTreeView.ts:1112` | brak w paczce |
| `science-picker` | `ui/sciencePicker.ts:1647` | w paczce, nic go nie otwiera |
| `science-hub` | `ui/scienceHubHud.ts:758` | w paczce, nic go nie otwiera |
| `wiki-hub` | `ui/wikiHubHud.ts:607` | brak w paczce |
| `power-overlay` | `ui/powerOverlayHud.ts:228` | otwiera go tylko `createHud`, którego port nie woła |
| `empire-overlay` | `ui/empireOverlayHud.ts:77` | w paczce, nic go nie otwiera |
| `empire-detail-panel` | `ui/empireDetailPanel.ts:4433` | w paczce, nic go nie otwiera |
| `diplo-audience` | `ui/diplomacyAudience.ts:2488` | w paczce, nic go nie otwiera |
| `diplo-pair-summary` | `ui/diplomacyPanel.ts:533` | w paczce, nic go nie otwiera |
| `diplo-trade-basket` | `ui/diplomacyTradeBasket.ts:2578` | w paczce, nic go nie otwiera |
| `save-load-dialog` | `ui/saveLoadDialog.ts:385`, `:614` | port ma panel w widoku, nie nakładkę |
| `game-pause-menu` | `ui/gamePauseMenu.ts:215` | brak w paczce |
| `hot-seat` | `ui/hotSeatHandoff.ts:117` | brak w paczce |
| `pre-battle` | `ui/preBattle.ts:268` | brak w paczce (D2-51) |
| `post-battle-summary` | `ui/postBattleSummary.ts:570` | brak w paczce (D2-53) |
| `siege-map` | `ui/siegeMapPanel.ts:400` | brak w paczce |

Ekran końca bitwy portu (`controller/siegeEnd.ts`) nie jest na stosie (w web też nie); przy otwarciu zamyka
listy i panele, więc Escape pod nim nie robi nic, jak przed zmianą.

## 4. Escape wciśnięty w oknie `main` (poza GOAL, bez zmian)

Otwarta nakładka: stos ją zamyka (bitwa i mapa), jak w web. Pusty stos w bitwie: `main` odsyła Escape do
okna 3D, które w bitwie go ignoruje (zaznaczenie zostaje, jak w web). Uwaga niżej w raporcie.
