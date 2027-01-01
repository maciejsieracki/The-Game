STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101
GOAL: Runda 3 wg ustaleń Final Control z rundy 2 (`17-final-control-r2.md`, sekcja 2): (1) przepisać tezę o 1392 trafieniach (Wniosek, pkt 10/11 i pkt 6 sekcji 5 w `10-operator-r1.md`; odpowiedź 1 w `16-obrona-r2.md`) jako polskie komentarze i literały frontu = i18n frontu (DZIALY D5, linia 10), z otwartym pytaniem tylko o katalog działu kodu frontu, status sporne zostaje; (2) opisy w `d5-dzialy.sh` (linie 28, 30, 57, 59) bez „not tools, CI or i18n” oraz wyjście „i18n frontu” zamienione na „frontend i18n”; (3) jedna wersja wyniku: ten raport zastępuje liczby z `14-operator-r2.md`; (4) zapis kontroli web (pin 07d2fbd72) dla dwóch pozycji do decyzji właściciela. Dispatch (K1–K3, granice) bez zmian.
ZMIANY/COMMIT: allowlista = katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/`. Zmienione: `d5-dzialy.sh` (tylko tekst opisów i komentarz; logika, liczby i wyjście liczbowe bez zmian), `10-operator-r1.md` (tylko zdania o 1392, sekcje 1, 2, 3, 5 pkt 6), `16-obrona-r2.md` (odpowiedź 1 i BLOKADY, dwie linie). Nowy: `18-operator-r3.md` (ten raport). Commit na gałęzi `claude-wip/d5-jddz` w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-jddz`, tylko konkretne ścieżki (`git add <ścieżka>`), bez `git add -A`. Nieśledzone `11-evaluator-r1.md`, `15-evaluator-r2.md`, `17-final-control-r2.md` NIE są w commicie. `gra/` nietknięte; kod produktu nietknięty. Poza katalogiem runu: 0 zmienionych plików.
TESTY:
- `bash -n d5-dzialy.sh`: OK.
- `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh` z korzenia worktree: rc 0; `CHECK OK: sum of departments = gate total; D5 section hits = classified total`; `CHECK OK: parts are disjoint line ranges, each <= max`. Liczby bez zmian względem rundy 2: suma 29582; U09 851 (U09-a 3–1645 284; U09-b 1657–3160 284; U09-c 3161–4432 283); D1 142, D2 14, D3 590, D4 25, D5 15617, D6 13194.
- Statusy D5 (po zmianie opisów): reguła domyślna 13732 (w tym `src-tauri/frontend-v2/src/ui` 7088), sporne 1866, katalog/DZIALY 19; kontrola 13732 + 1866 + 19 = 15617.
- Sporne wszystkich działów: 7951 (D2 6, D3 307, D4 9, D5 1866, D6 5763); status treść (plik:linia): 195 (D3 190, D4 5); katalog 19; reguła domyślna 13732; suma 21897 = suma sekcji D5 bramki (7951 + 195 + 19 + 13732). Dawna „heurystyka” 208 została rozbita: każde trafienie ma teraz plik:linia albo status sporne (zarzut 1 FC/Evaluatora r3).
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base b2830a7fef --head HEAD --mode error` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked`, 0 trafień.
- Polskie znaki w `d5-dzialy.sh`: `grep -nP '[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]'` bez trafień; znaki spoza ASCII: 0.
- `git diff --check`: czysto. `git diff --name-only b2830a7fef` poza katalogiem runu: 0.
- Cargo i npm nie uruchamiano (brak zmian w kodzie produktu); nie powstał `.target`, nic do usunięcia.
- Weryfikacja zarzutu 1 na próbce: `controller/audio.ts:1–10` to polskie komentarze (P5.6 itp.); `controller/commands.ts` ma polskie komentarze w nagłówku; `viewmodel/types.ts:2–7` polskie komentarze; `battlePanels/page.test.mjs:55,89,91` polskie literały UI; `rendering/visibleMap.ts:23,27,35` polskie komentarze JSDoc. Liczba plików z polskimi znakami w `controller/`: 63 (łącznie z testami).

ZMIANY W TEKŚCIE (co i gdzie):
- `10-operator-r1.md`, wiersz 26 (sekcja 1, pkt 10): „kod aplikacji frontu, nie tools/CI/i18n” → „polskie komentarze i literały kodu frontu = i18n frontu, DZIALY D5 linia 10; sporne tylko co do działu wg katalogu; runda 3”.
- `10-operator-r1.md`, wiersz 27 (pkt 11): dopisano, że ten sam powód (i18n frontu) dotyczy pkt 10, a otwarte jest tylko to, czy kod katalogów ma iść do D2/D3.
- `10-operator-r1.md`, wiersz 44 (sekcja 2): „kod aplikacji frontu bez adresu w DZIALY 1392” → „polskie komentarze i literały frontu (i18n frontu) … status sporne co do katalogu działu 1392”.
- `10-operator-r1.md`, wiersz 56 (sekcja 3): etykieta 1392 zmieniona na „polskie komentarze i literały frontu = i18n frontu … sporne tylko co do katalogu działu; poprawka rundy 3”.
- `10-operator-r1.md`, wiersz 60 (Wniosek): zdanie o 1392 przepisane: to i18n frontu przypisane D5 przez DZIALY.md:10, nie narzędzia ani CI; status sporne, bo otwarte jest tylko pytanie o katalog kodu (controller, viewmodel, rendering, battlePanels, src/).
- `10-operator-r1.md`, wiersz 81 (sekcja 5, pkt 6): nagłówek „Polskie komentarze i literały kodu frontu (i18n frontu, DZIALY D5 linia 10; status sporne co do katalogu działu; 1392)”; decyzja właściciela: przenieść kod katalogów do D2/D3/D1 czy zostawić D5 (i18n).
- `16-obrona-r2.md`, odpowiedź 1 (wiersz 24) i BLOKADY (wiersz 15): fałszywe zdanie „nie tools/CI/i18n, DZIALY nie przypisuje ich D5” zastąpione zdaniem o i18n frontu; dopisano notę korekty rundy 3.
- `d5-dzialy.sh`: wiersz 28 (komentarz), wiersze 30, 57, 59 (opisy `printf`): „app code, not tools, CI or i18n; DZIALY names no department for it” → „frontend i18n (Polish comments and literals, DZIALY D5 line 10); department of frontend code disputed (owner decision)”; wiersz 61: „i18n frontu” → „frontend i18n”. Status `disputed` i liczby bez zmian.
- `d5-dzialy.sh`, zarzut 1 (heurystyka): funkcja `dept_of` sprawdza treść pliku (`evidence_line`): `r3d_*`/`view_*` → D3 status treść, gdy jest import `bridge::`/`civ_view_model`/`overlays_view`/`city_view`/`render_frame`; `p6_d4_*` → D4 status treść, gdy jest import `civ_engine::domain::(map_generator|mapgen|playable_map_gen)`; bez takiej linii status sporne. `src-tauri/src/render_payload*.rs` → treść przy `civ_view_model`. Nowa reguła `p6_d4_terrain8_state.rs` → D6 sporne (import `ai_turn`, plik:linia 11). Wynik: treść 195 (D3 190 w 11 plikach, D4 5 w 3 plikach), sporne +13 (D3 4 w `view_overlays_siege_wonder_save.rs`, D4 9 w 4 plikach). Działy bez zmian: D3 590, D4 25, D5 15617, D6 13194, suma 29582.
- `terrain8`: gate podaje ten plik tylko jako ostrzeżenie (`ostrzezenie, komentarz, "Brak"`, raport linia 4359, sekcja D5), nie jako trafienie; nie liczy się w żadnym dziale. Reguła D6 jest dopisana, żeby przyszły rerun nie przypisał go D4.
- `d5-dzialy.sh`, zarzut 2: basis dla `rust-port/view-model/*` (253), `rust-port/client/*` (35) i `rust-port/spike-gpu-embed/*` (6) wprost mówi „inference from the directory name; DZIALY does not name it; owner decision”; status sporne.

ZASTĄPIENIE LICZB Z `14-operator-r2.md` (ustalenie 3 FC r2):
- Sporne (disputed) wszystkich działów: było 6257 → jest 7951 (D2 6, D3 307, D4 9, D5 1866, D6 5763; po rozbiciu heurystyki, zarzut 1 r3).
- Reguła domyślna (`default rule`): było 15413 → jest 13732 (po wydzieleniu 3D-plików 529 i 1392 frontu do disputed; `ui/` 7088 zostaje default rule).
- Sekcja 3 w starym podziale (8036/8348) zastępuje podział z `10-operator-r1.md` sekcja 3: 8348 = 303 (D3 sporne) + 3 (D3 heurystyka) + 6 (D2 sporne) + 1392 (frontu, sporne co do katalogu) + 6644 (reguła domyślna: harnessy 6361, tools/** 137, .github 69, src-tauri/frontend 67, i18n 8, rust-port/i18n 2).
- Obowiązująca wersja wyniku: suma 29582; D5 po podziale 15617 = 13732 + 1866 + 19. `14-operator-r2.md` pozostaje zcommitowany jako zapis historyczny; liczby z niego nie obowiązują.

WERYFIKACJA WEB (pin 07d2fbd72; ustalenie 4 FC r2):
- 5763 trafień `rust-port/engine/tests/*`: pin zawiera 12 plików pod `rust-port/engine/tests/`, a web (`gra/`) nie ma testów silnika Rust. Web nie rozstrzyga działu; pozostaje decyzją właściciela (D5 czy D6).
- 7 plików frontu z identyfikatorami 3D (529 trafień): web `gra/src` zawiera 111 plików z identyfikatorami 3D/WebGPU/kamery (np. `gra/src/perf/hardwareProfile.ts`, `gra/src/ui/perfTestPanel.ts`). To nie rozstrzyga, które wywołania są „wywołaniami 3D” z DZIALY D2: DZIALY przypisuje D2 wywołania 3D frontu, a web nie zawiera podziału na działy. Pozostaje decyzją właściciela per plik.
- Wniosek: web nie rozstrzyga żadnej z dwóch pozycji; DECISION_REQUIRED zasadny dla obu. Nie jest to zarzut wobec Operatora, lecz brakujący zapis z rundy 1, uzupełniony tutaj.

BLOKADY:
- Brak blokad technicznych.
- Decyzje właściciela (sporne, nie rozstrzygane tutaj): (a) 5763 trafień `rust-port/engine/tests/*` jako D5 czy D6; (b) 529 trafień w 7 plikach frontu z identyfikatorami 3D (`ui/entityCards/renderer.ts` 289; `controller/bridgeTypes.ts` 114, `turnEvents.ts` 46, `siegeEnd.test.mjs` 34, `commands.ts` 31, `cityAttack.test.mjs` 14, `cityPick.test.mjs` 1) jako D2 czy D5; (c) kod frontu katalogów controller, viewmodel, rendering, battlePanels i plików `src/` (1392 trafień, i18n frontu w D5): czy przenieść kod do D2/D3/D1 wg katalogu, czy zostawić D5.
- Residuum języka (nit, poza zakresem zarzutu): polskie identyfikatory działów z DZIALY.md (`CI-NARZEDZIA-I18N`, `SILNIK-DTO`, `ROZGRYWKA`, `OKNO`, `MAPGEN`), nazwa `uruchom-mape.sh` i statusy „sporne/regula domyslna” w danych wyjściowych zostają, bo są identyfikatorami z DZIALY.md i bramki.

RUNDY: 3/10
NASTĘPNY KROK: Evaluator (runda 3) na commicie tematu (gałąź `claude-wip/d5-jddz`), potem Final Control. Orkiestrator: decyzje właściciela (a), (b), (c) z sekcji BLOKADY.
DEPLOY/PUSH: NIE WYKONANO
