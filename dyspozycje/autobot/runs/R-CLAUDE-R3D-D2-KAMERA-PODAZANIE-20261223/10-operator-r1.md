STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-PODAZANIE-20261223
GOAL: kamera 3D podczas i po ruchu jednostki zachowuje się dokładnie tak jak w web.

WYNIK: temat dotyczy portu, była różnica (kryterium 3a). Web nie śledzi jednostki, ale przy każdym rozkazie marszu gracza raz
ustawia kamerę na heksie, z którego jednostka rusza, z zachowaniem odległości (main.ts:31541 -> 7108-7112, tuż przed
startAnimatedMove 31542). Okno 3D tego nie robiło; teraz robi. W trakcie i na końcu animacji kamera stoi, jak w web.

ZMIANY/COMMIT: a7c2848f09fe55cddf47402be2acf250aba27b2a (claude-wip/d2-kamera-podazanie), 3 pliki
- gpu3d/camera.rs: MarchPoint i CameraRig::focus_march_start. Skok tylko, gdy ta sama zaznaczona jednostka w tej samej sesji
  i turze stoi na innym heksie, a żadna z klatek nie pokazuje bitwy.
- gpu3d/runtime.rs: reload_world = World::reload + kamera (dotychczasowe set_map_focus przeniesione z pętli bez zmian).
  World::reload, tick_move i move_anim.rs nietknięte.
- runs/<ID>/tabela-kamera-ruch.md: rodzaje ruchu, dowody plik:linia, przegląd wszystkich 21 wywołań focusAt.

TESTY PRZED -> PO:
- src-tauri cargo test --features gpu3d --lib: 95 passed / 0 failed / 1 ignored -> 97 / 0 / 1 (dwa nowe testy).
- 5 mutacji (brak wywołania, heks celu zamiast startu, brak warunku tury, zmiana odległości, brak warunku ruchu): każda wykryta.
  Brak warunku tury wykrywa tylko test jednostkowy, bo silnik i tak kasuje zaznaczenie na koniec tury.
  Mutacje robiłem przed ostatnim przestawieniem focus_march_start w pliku (treść bez zmian); pozostałe bramki są po nim.
- clippy --lib --tests -D warnings: jedyny błąd to znany incompatible_msrv engine/bridge.rs:34; z -A clippy::incompatible_msrv czysto.
- cargo fmt --check OK, git diff --check OK. .target usunięty.
- Frontu nie testowano (bez zmian we froncie). Natywnej aplikacji nie uruchamiano (zakaz).

UWAGI:
1. W działającej grze skutku jeszcze nie widać: w frontend-v2 komenda move_unit jest tylko w typach (bridgeTypes), nic jej nie wysyła.
2. Do uzgodnienia z D2-1: cameraFocus.ts (gałąź claude-d2-focushex-fc) ma onMarchStep, dziś niepodłączony. Po podłączeniu
   kamera dostanie drugi raz ten sam heks, o ile front poda heks startu; jeśli poda pozycję po ruchu, kamera skoczy na cel,
   inaczej niż w web. Najprościej onMarchStep nie podłączać, bo robi to już okno.
3. "Brak źródła w porcie" (bez kodu): skok do następnej armii po wyczerpaniu ruchu (44203) i po włączeniu zwiedzania (26120),
   przycisk kontynuacji marszu i "idź do wodza", marsze na koniec tury, auto-zwiedzanie, ruch barbarzyńców, skok do nowej jednostki.
4. Allowlista wyklucza "runtime ruchu". Zmieniłem w runtime.rs tylko miejsce wywołania przeładowania i kamerę; jeśli RUCH-SCIEZKA
   zmienia ten sam fragment pętli, możliwy konflikt. Próbne scalenie tego commita z claude-d2-focushex-fc (camera.rs):
   bez konfliktów; bramek na scalonym drzewie nie mierzono.
5. Test sprawdza, że animacja nie rusza kamery, ale tick_move i tak nie ma do niej dostępu; to strażnik na przyszłość.
6. Stopka commita odbiega od zlecenia: jest Co-Authored-By z nazwą modelu i link tej sesji, bo tak nakazuje konfiguracja sesji.
   Zlecenie chciało tylko innego linku, bez modelu.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
