STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223
GOAL: Gdy trwa gra i aktywne jest okno main, klawisze kamery z webu ruszają kamerą 3D tak samo jak w web, z tymi samymi wyjątkami.

ZMIANY/COMMIT: oceniany 0b929acf4a4dfcf9c6a42e22f620eae77704c49c, baza f4e4568f0. Cały diff przeczytany, wszystkie pliki są na allowliście. Kodu nie zmieniałem, nic nie commitowałem.

WYNIK: wad w zakresie tematu nie znalazłem. Obrona nie jest potrzebna.

KRYTERIA
1. Tabela web → port: PRAWDA. Kluczowe wiersze sprawdzone w pinie 07d2fbd72: `camera.ts:222-231`, `cityUxFrame.ts:122-146`, `main.ts:44285`, `:44867`, `:44995`.
2. Naciśnięcie i zwolnienie → ruch i zatrzymanie: PRAWDA. Ten sam fixture (80 kroków) przechodzi przez faktyczny `main.ts` w jsdom i przez `parse_input` w Rust, z pomiarem ruchu po każdym kroku. Test nie wywołuje samej komendy Tauri.
3. Brak wysyłania w polu tekstowym, kreatorze i na ekranie startowym: PRAWDA. Panel miasta i bitwę obsługuje istniejący kod Rust, wspólny dla obu okien.
4. Przejście fokusu w obu kierunkach: PRAWDA na poziomie funkcji i fixture, także dla spóźnionego powtórzenia.
5. Lista zamknięta z `main`: PRAWDA. Mysz, kółko, fokus, rozmiar i inne klawisze są odrzucane, także `KeyW`.
6. Widok 2D: PRAWDA. Nic nie jest wysyłane poza zwolnieniem klawisza wciśniętego jeszcze w 3D; domyślna akcja zostaje.
7. Testy czerwienieją po cofnięciu poprawki: PRAWDA (mutacje niżej).

TESTY (własny świeży worktree)
- `cargo test --features gpu3d --lib`: 113 passed, 0 failed, 1 ignored.
- clippy `--lib --tests -D warnings`, bez `incompatible_msrv`: 0 błędów. `cargo fmt --check`, `git diff --check`: czysto.
- `node --test` (src, tools): 231/231. `tsc --noEmit`: 0 błędów.
- Mutacje frontu, 7 z 7 czerwone: bez podpięcia, bez blokady pola, bez warunku gry, bez warunku 3D, bez pamięci wciśniętych, bez czyszczenia na `blur`, bez `keyup`.
- Mutacje Rust, 4 z 4 czerwone: filtr bez klawiszy (2 testy), brak zwolnienia przy przejściu do map3d (2), lista otwarta (1), brak zwolnienia przy przejściu do main (2).
- Próbne scalenie z D2-21 (3f15e101f): bez konfliktów, node 242/242. Z D2-21 i zdalnym wip d2dfefdb9: bez konfliktów, tsc 0 błędów, node 242/242. D2-21 jest już w tym wip. Rust po scaleniu nie był uruchamiany.
- Własna próba po scaleniu (nie w commicie): `w`, Spacja, puszczenie `w` dały `keyDown w`, `keyUp w` i jeden `focusHex`. Nasłuchy sobie nie przeszkadzają.
- Stanu PRZED nie mierzyłem; liczby 110 i 227 pochodzą z raportu Operatora.

UWAGI (nie wymagają Obrony)
1. Operator podał 243 testy po scaleniu z D2-21, ja mam 242. Prawdopodobnie doliczył swoją jednorazową próbę; tego nie potwierdziłem.
2. Poza allowlistą, do osobnego tematu: `src-tauri/frontend-v2/tools/native-harness/run-gpu3d-proba.mjs:107-109` oczekuje odrzucenia `w` z `main`, więc punkt 4 natywnej próby będzie czerwony. Poprawka: wysłać z `main` `mouseUp`. W `.github` nie ma wywołania tej próby.
3. Poza allowlistą: komentarz `src-tauri/src/lib.rs:399-400` („only the `map3d` window steers the camera”) jest nieaktualny.
4. Blokada pola tekstowego jest świadomą różnicą wobec webu (kryterium 3 dispatchu). Obejmuje też listę wyboru języka (`languageSwitch.ts:30`): dopóki ma ona fokus, klawisze nie ruszają kamery.
5. Po zmianie okna z wciśniętym klawiszem ruch wznawia dopiero następne powtórzenie klawisza. To skutek dwóch okien, opisany w tabeli.
6. NIE_ZMIERZONO: natywne okna, czyli rzeczywista kolejność zdarzeń fokusu i klawiszy. Wpięcia `focus_inputs` w `on_event` nie obejmuje żaden test; sprawdziłem je tylko czytaniem kodu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
