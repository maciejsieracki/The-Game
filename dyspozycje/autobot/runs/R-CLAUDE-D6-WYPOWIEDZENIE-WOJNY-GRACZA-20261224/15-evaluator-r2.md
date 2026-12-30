R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: raport Evaluatora, runda 2/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda declare_war gracza zmienia stan sesji jak web playerDeclareWarOnOwner (pin 07d2fbd72, gra/src/main.ts:13152-13186), z tymi samymi odmowami i kolejnością kroków; kontakty jak web (dwa zbiory per fotel).

ZAKRES OCENY
- Oceniany commit: 248bc3dad58ecf22e4f531dbf6b864fd9d6cc118 (gałąź claude-wip/d6-wojna-gracza). Po nim na gałęzi dopisano tylko commity dispatchu (ad2747f04, 181a32b9d, ea82aa3a3, zmiana wyłącznie w 00-dispatch.md); kod jest identyczny.
- Diff tematu liczony względem wip, z którym scalono (562caeb4b, drugi rodzic merge 248fad1c1): 29 plików, 2339 dodań, 106 usunięć. Mieści się w allowliście: bridge.rs, domain/**, tests/**, bridgeTypes.typetest.ts, commands.ts, runs/**. Brak zmian w gra/ i w Cargo.toml.
- Worktree ewaluacyjny (detach 248bc3dad) utworzono i usunięto po ocenie.
- Zapis raportu do pliku nie został wykonany: instrukcja subagenta zabrania pisania plików raportu .md. Treść jest w tym polu.

TESTY (zmierzone przeze mnie)
- cargo +1.100.1 test --locked --no-fail-fast (cały engine, CARGO_BUILD_JOBS=2): 5787 passed, 1 failed, 8 ignored. Jedyna porażka: p4_save_load_bridge::stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele (tests/p4_save_load_bridge.rs:724), zob. pkt 2. Zgodne z raportem operatora.
- Testy tematu w suite_g11 (moduł p6_wojna_gracza): 68 ok, 0 failed. Zielone m.in.: most_declare_war_na_kontakcie_z_tury (K1), most_odmowa_bez_kontaktu_nie_zmienia_stanu_przez_adapter, odmowa bez kontaktu i z kodem no_contact, powtorne_wypowiedzenie_wojny_jak_web_bez_straznika, szturm_na_miasto_wlasciciela_po_wypowiedzeniu, zapis_i_odczyt_w_trakcie_wojny_daje_te_same_kolejne_tury (K6), formalny_kontakt_powstaje_przy_odkryciu_w_turze, odkrycie_przed_migawka_nie_daje_formalnego_kontaktu, trwaly_zbior_wyeliminowanych_przezywa_zapis, eliminacja_usuwa_kontakt_i_odmawia_wojny, handel_z_czlowiekiem_wymaga_formalnego_kontaktu (lib), civ_engine_adapter_odrzuca_declare_war_bez_kontaktu_z_kodem, mock_adapter_odrzuca_declare_war_i_rejestruje_wywolanie.
- cargo +1.100.1 fmt --check: exit 0.
- python3 tests/suites/generate.py (rust-port/engine): "zapisano 0 plik(ów)", zestawy zgodne.
- Frontend (src-tauri/frontend-v2, npm ci w worktree): tsc --noEmit exit 0; npm run test:i18n exit 0; npm run check exit 0 po pobraniu obiektów git pinów (9b019a7d8, 86d510c66, dde5e903). Operator dostał exit 1 z powodu brakujących obiektów, nie kodu tematu.
- i18n-kod-en: node tools/i18n/check-new-code-en.mjs --base 562caeb4b --head HEAD --mode error: exit 1, 99 błędów, 79 ostrzeżeń (CZERWONA).
- Nie zmierzone przeze mnie: clippy --all-targets -D warnings, cargo check rust-port/client i src-tauri --lib, MSRV 1.88, pełny tools/bramki-przed-push.mjs, pomiar tury AI przed i po, mutacja producenta. Raport operatora podaje clippy EXIT 0 i check EXIT 0; nie potwierdzam.

OCENA KRYTERIÓW
- K1 (produkcyjna ścieżka, kontakt z tury): SPEŁNIONE. Ręcznie wstawiona jednostka AI jest wyjątkiem A zaakceptowanym przez FC. Kontakt powstaje w advance_turn i jest sprawdzony w sejwie. Czerwień na bazie wynika z kodu (base odrzuca declare_war), nie zmierzyłem jej.
- K2 (kroki z asercjami): CZĘŚCIOWO. Odwet, zerwanie rozejmu, flaga agresora i przyczyna, licznik „bez wojny” (P4), karta wydarzenia: pokryte. Kara za zerwanie umów i krok (b') w grze: brak (pkt 4).
- K3 (odmowy bez zmiany stanu, własne kody): SPEŁNIONE dla no_contact na moście i w porcie; peace_locked ma kod w kodzie, bez testu mostu (pkt 5e).
- K4 (kontakty z widzenia, trwałe, w tych samych chwilach, per fotel): CZĘŚCIOWO. Implementacja: ruch, koniec tury, zdobycie miasta, założenie miasta, nowa gra, wczytanie, zapytania o klatkę. Brak listy 69 punktów refreshFog i testów wielu foteli (pkt 5). Przeglądem potwierdziłem, że nowa gra i wczytanie (refreshFog przed migawką) zgadzają się z webem.
- K5 (przypadki, których web nie blokuje): CZĘŚCIOWO. Odrzucenia są jawne; brak testu celu będącego fotelem człowieka (pkt 5c). Barbarzyńców nie ma w PlayableState, co potwierdza war_world_view.rs (uwaga w komentarzu zgodna z kodem).
- K6 (atak/szturm po wypowiedzeniu; zapis w trakcie wojny): SPEŁNIONE (testy zielone).
- K7 (bridgeTypes/typetest, tsc, testy frontu): SPEŁNIONE. Typy odpowiadają odpowiedzi mostu (BridgeRefusal: peace_locked | no_contact); tsc, test:i18n i check zielone.
- K8 (zmiany istniejących testów, pomiar wpływu na AI): NIESPEŁNIONE (pkt 3, 8).

ZGODNOŚĆ Z WEBEM (sprawdzone na pinie 07d2fbd72)
- Kolejność odmów i kroków w playerDeclareWarOnOwner (main.ts:13152-13186): pokój, kontakt, (a) kara i odwet, (b) zerwanie umów, (b') sojusznicy, (c) relacja, (d) przyczyna, pruneTribute, karta, pruneInvalid. Port zgodny.
- Kontakt wg diplomacyLayerForOwner z getDiplomaticContacts (zbiór odkrytych, main.ts:22523): port używa zbioru odkrytych; zgodne.
- Listy stałych NEGOTIATION_PEACE_REQUIRED (diplomacy-proposals.ts:2167) i TRIBUTE_PROPOSAL_ACTIONS: zgodne z negotiation_prune.rs.
- negotiationStillValid (diplomacy-proposals.ts:2669): kolejność reguł zgodna.
- Wczytanie i nowa gra: refreshFog, potem initDiplomaticContactSnapshot (main.ts:46152-46153 i 11008-11009): zgodne. Uwaga: web w nowej grze wywołuje to pod warunkiem !skipRenderRefresh; port zawsze. Różnica nieistotna dla testów.
- Licznik „bez wojny” (P4) zerowany dla obu stron: zgodne.

ZNALEZISKA (numerowane, także w polu findings)
1. [bramka i18n-kod-en czerwona] 99 błędów w 16 plikach. Oczekiwana poprawka: przetłumaczyć komentarze, nazwy testów i literały kodu na angielski; teksty gry oznaczyć `i18n-allow: <powód>` lub wpisem w tools/i18n/kod-en-dopuszczenia.tsv. Wynik: exit 0 na zatwierdzonym commicie.
2. [czerwony test] tests/p4_save_load_bridge.rs:724. Decyzja orkiestratora o allowliście testu i aktualizacji oczekiwania (z cytatem webu) albo jawna akceptacja czerwieni.
3. [K8 i A4] brak pomiaru tury AI, brak mutacji producenta (overlays.rs ok. :470-475 przyznaje brak), test A4 na funkcji, nie na turze, wstrzyknięte kontakty w db2/db3 (p6_tura_ai_db2.rs:117-127, p6_tura_ai_db3.rs:199-210) bez pomiaru.
4. [K2] p6_wojna_gracza.rs:1231-1260 bez asercji kary za zerwanie umów; krok (b') tylko modułowo (p6_wojna_gracza.rs:528).
5. [K4, K5, A5, K3] brak testów: explored kontra current visible, trwałość po utracie widzenia, wiele foteli, cel = fotel człowieka, kod peace_locked na moście; brak listy 69 punktów refreshFog.
6. [mock] bridge.rs:2435-2438 odrzuca declare_war starym komunikatem; przypięte przez p6_cred_hak_bridge.rs:46-58. Produkcja (bridge.rs:2148-2149) poprawna. Decyzja: podpiąć mock albo uzasadnić.
7. [odświeżenie na odczycie i przed kontrolą odmów] bridge.rs:2223-2225 i :2243-2245 zmieniają stan przy zapytaniach; playable.rs:3031 odświeża przed sprawdzeniem odmów (web nie). Odmowy cofane migawką. Decyzja FC wymagana przez dispatch B pkt 13-14.
8. [kształt odpowiedzi ruchu] tests/r3d_ruch_sciezka_kontrakt.rs (ok. :537-560): odpowiedź ruchu zawiera state.war, gdy wróg jest widoczny; test usuwa klucz z przypiętego zestawu. Pokrycie K8 wątpliwe. Decyzja FC.
9. [poza allowlistą, następstwo] rust-port/engine/src/domain/diplo_list_view.rs:92-100 czyta płaską listę; DTO kontaktów pozostaje puste. Zarejestrować jako D3-55, nie naprawiać w tym temacie.
10. [raport operatora] „20 blokujących” zamiast 99; „suite_g12” zamiast suite_g11 (tests/suites/g11.rs:98).

ŚRODOWISKO (informacja)
- Moje pobrania git fetch --depth=1 pinów 9b019a7d8, 86d510c66 i dde5e903 dopisały trzy wpisy do wspólnego /home/user/The-Game/.git/shallow. Nie cofałem tego: te commity nie mają lokalnie rodziców, więc wpis graniczny jest spójny z tym, co pobrano. Do decyzji orkiestratora.

BLOKADY
- Gałąź wymaga poprawek w pkt 1-5 przed kolejnym przeglądem. Pkt 6-9 wymagają decyzji orkiestratora lub FC.

RUNDY: 2/5
NASTĘPNY KROK: Operator rundy 3 usuwa czerwień i18n-kod-en (pkt 1), rozstrzyga allowlistę p4 (pkt 2), dopisuje brakujące asercje K2, K4, K5, A5 (pkt 4-5), wykonuje pomiar tury AI i mutację producenta (pkt 3). Następnie Evaluator r3 na nowym commicie, pełny cargo test i bramki.
DEPLOY/PUSH: NIE WYKONANO
