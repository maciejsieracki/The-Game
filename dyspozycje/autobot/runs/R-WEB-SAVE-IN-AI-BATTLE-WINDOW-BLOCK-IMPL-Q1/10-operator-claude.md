# R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1
GOAL: w oknie przedbitewnym ataku komputera (tura AI czeka na rozstrzygnięcie bitwy) zapis jest niedostępny (przycisk Zapisz w oknie wyszarzony z wyjaśnieniem; Menu→Zapisz, Ctrl+S, autozapis i dialog odrzucane); po rozstrzygnięciu bitwy zapis działa. Decyzja Q51=A.
BAZA: origin/main 269a985da (ROBOCZA 67c9d856, FALA 954)
KOD: commit 7cfaf3791 (gra/src/main.ts, gra/src/ui/preBattle.ts, gra/tools/save-block-ai-attack-window-test.cjs)
DOWÓD ŻYWY: gra/tools/savestate-live-r3.cjs (z gałęzi dispatchów, bez zmian), commit tego raportu (runs/.../live-war-4242-*.json, war-save-4242-okno-przedbitewne.png)

## ZMIANY-COMMIT

- `gra/src/main.ts`: nowy predykat `isSaveBlockedByAiAttackWindow()` = `aiTurnAwaitingBattle || aiCmdResume != null`; bramki w `persistSaveToSlot` (wspólna ścieżka zapisu, dialog i przyciski), `doQuickSave` (Ctrl+S i przycisk w oknie), autozapisie (pominięcie z `console.warn`), `openSaveGameDialog` (menu pauzy) i w gałęzi błędu dialogu zapisu. Komunikat: „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy”. Trzy wywołania `showPreBattle` otrzymały `saveBlockedNote: preBattleSaveBlockedNote`.
- `gra/src/ui/preBattle.ts`: nowa opcja `saveBlockedNote?: () => string | null`; gdy zwraca tekst, przycisk Zapisz jest `disabled` i pod przyciskami pojawia się wyjaśnienie. Bez zmiany formatu zapisu i bez zmiany logiki tury AI.
- `gra/tools/save-block-ai-attack-window-test.cjs`: test strukturalny (9 asercji na źródle + 8 mutacji, każda musi czerwienić test). Wynik: REAL_FAIL=0 MUTANT_FAIL=0.
- Poza commitem (plik z dispatchu, niezmodyfikowany): `gra/tools/savestate-live-r3.cjs` nie został dodany do commita; jest w worktree jako narzędzie testu.

Predykat wybrany zamiast zmiany `isSaveBlockedByBattle`: ta funkcja jest też używana przy ustawianiu zasadzki (`canSetAmbush`), więc rozszerzenie jej zmieniłoby poza zakresem zapisu.

## TESTY

- `tsc --noEmit`: exit 0 (po zmianach).
- `logic-test.cjs`: 213 PASS (213/213).
- `tech-tree-test.cjs`: 20 pass, 0 fail.
- `research-test.cjs`: PASSED 33 / FAILED 0.
- `unit-replace-archer-slinger-test.cjs`: 51 OK, 0 FAIL.
- `combat-test.cjs`: All sanity checks passed.
- `unit-power-test.cjs`: 6 pass, 0 fail.
- Istniejące testy blokady zapisu: `battle-save-disabled-test.cjs` 8 PASS / 0 FAIL; `pre-battle-save-test.cjs` OK; `save-block-pre-capital-test.cjs` PASS=26 FAIL=0 (w pierwszej wersji 1 FAIL, bo bramka w openSaveGameDialog została wstawiona w złym miejscu; przestawiono przed bramką stolicy, test zielony).
- `save-block-ai-attack-window-test.cjs`: REAL_FAIL=0, MUTANT_FAIL=0 (8/8 mutacji czerwieni).

### Test żywy (Chromium, Playwright, tryb war, seed 4242, Trudny, battleAlwaysManual=true, T0=5)

Bundle: vite build do `/tmp/wf714-save-window/dist` (zmiana) i `/tmp/wf714-save-window/base-dist` (baza 269a985da), oba z `node ./node_modules/vite/bin/vite.js build`.

| Wariant | przycisk Zapisz w oknie | wynik zapisu (roundTrip) | toast |
|---|---|---|---|
| BAZA 269a985da | aktywny | `saved: true` (ZAPISUJE w oknie) | „Zapisano · tura 6” |
| ZMIANA 7cfaf3791 | wyszarzony | `saved: false` | brak |

- Zrzut okna (OBEJRZANY): `runs/R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1/war-save-4242-okno-przedbitewne.png`. Przycisk ZAPISZ wyszarzony, pod przyciskami napis „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy”. Okno: „Wróg atakuje — Broni się: obrona miasta Rzym”, tura 6.
- Dane: `live-war-4242-BASE.json` (czerwono na bazie), `live-war-4242-FIX.json` (zielono po zmianie). Oba: `windows` = okno widoczne w turach 5 i 6, `awaiting: true` w chwili kliku.

### NIE_ZMIERZONO

- Menu pauzy → Zapisz w oknie ataku AI (live): nie mierzone; pokryte kodem i testem strukturalnym.
- Ctrl+S w oknie (live): nie mierzone.
- (ii) po rozstrzygnięciu bitwy zapis działa i wczytanie daje zgodną turę (6 tur, porównanie z kontrolą): NIE_ZMIERZONO. Harness nie ma wariantu zapisu po bitwie.
- (iii) zwykły zapis poza oknem bez zmian (A2, T5): NIE_ZMIERZONO w tej rundzie.
- (iv) tryb domyślny (bitwy automatyczne, brak okna): NIE_ZMIERZONO w tej rundzie.
- Mutacja żywa (zdjęcie bramki w buildzie i czerwony wynik żywy): NIE_ZMIERZONO; mutacja strukturalna wykonana.
- Poziom maksymalny: harness używa `difficulty: 'Trudny'` (najwyższy podany poziom w ustawieniach startu) i `battleAlwaysManual: true`, jak w SAVESTATE r3. Nie sprawdzono, czy w UI jest wyższy poziom trudności.

## BLOKADY

Brak blokad technicznych. Podpis commita działał (commit 7cfaf3791 podpisany, bez `--no-gpg-sign`).

## UWAGI / ZAŁOŻENIA

- Autozapis (punkt d): w bieżącym przepływie autozapis startuje po zakończeniu tury, zwykle poza oknem ataku AI. Gdy okno jest otwarte w chwili autozapisu, autozapis jest pomijany z komunikatem w konsoli, bez ponowienia. Nie zmieniono tego zachowania; do decyzji orkiestratora, czy przesunąć autozapis na po rozstrzygnięciu.
- Przycisk w oknie: stan wyszarzenia wyliczany jest w chwili budowy okna. Zrzut pokazuje wyszarzenie, więc w tym przypadku flaga była już ustawiona przy otwarciu okna.
- Poza zakresem: w `doQuickSave` komunikat o zablokowanym zapisie to ten sam komunikat co w oknie ataku; w bitwie gracza nadal działa komunikat „Zapis niedostępny w trakcie bitwy”.

## NASTĘPNY KROK

Evaluator: sprawdzić diff 269a985da..7cfaf3791 (allowlista), test strukturalny i zrzut. Dla pełnego PASS dodać żywe przypadki (ii)–(iv) i menu/Ctrl+S (NIE_ZMIERZONO powyżej).

DEPLOY/PUSH: NIE WYKONANO
