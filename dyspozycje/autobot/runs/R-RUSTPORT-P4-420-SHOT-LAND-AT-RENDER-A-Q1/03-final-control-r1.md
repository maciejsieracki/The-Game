# #420 Rust — Final Control A r1/5

## Werdykt

**PASS — Część A.** Kontrola końcowa potwierdza wąski kontrakt testu klienta
Rust/Tauri; nie stwierdzono blokady ani legalnego błędu produktu. Lista
zarzutów jest pusta. W tej rundzie nie złożono odpowiedzi ani części Obrona.

## Tożsamość i zakres

- Kontrolowany, zapieczętowany worktree: `run-420-preflight-20261202`,
  detached i czysty.
- `HEAD`: `d3db9be93a5c2d3ae4b8d2459a1b3b018e074d8e`.
- Wskazany zdalny commit: `2da07c10529e2487c5da47093d7b35304c903fd0`.
- `rust-port/client/tests/siege_battle_client.rs` ma w obu commitach blob
  `84c67e205216c2208a40f892c84b72a8a01335a3`; porównanie blobu jest czyste.
- Diff kontrolowanego commita zawiera tylko test oraz raport, w granicach
  allowlisty. Brak zmian produktu, zależności, rendererowej animacji,
  natywnej powłoki i producenta hit/miss.

## Niezależne odtworzenie

Z cwd `rust-port/client`, bez Cargo, uruchomiono dokładnie gotową binarkę:

`target-rust420-preflight/debug/deps/siege_battle_client-6e09bffbeaa43022 fq_speed_bridge_strzal_w_locie_i_callback_obrazen --exact`

Wynik: exit `0`, `1 passed`, `0 failed`, `34 filtered out`.
Odtworzenie z `--nocapture` dało identyczny dowód:

`shot_t0=135360 shot_land_at=135744 damage_t0=135760 target=0 damage=2 wall_before=135744 wall_after=135760`.

Kod testu używa rzeczywistego `RenderClient`, `BridgeSource` i
`EngineBridge<CivEngineAdapter>` z deterministyczną sceną. Asercje obejmują
żywy cel i strzał w locie na siatce 1×, brak akcji/ramki/odpowiedzi/czasu przy
`SetSiegeBattleSpeed`, jedną autentyczną akcję `Damage` po zmianie na 2×,
kolejność, brak konkurencyjnego `Shot`, różne `Shot.land_at` i `Damage.t0`,
brak błędu playbacku oraz etykietę z zegara klienta przy callbacku.

## Bramy i granica werdyktu

Z zapisanych dowodów `420-evidence.log`, `420-full-test.log` i raportu
operatora: fmt PASS, Clippy `-D warnings` PASS, pełny lockowany zestaw PASS
(`24 + 8 + 35 = 67` testów; doc-tests `0`).

PASS dotyczy wyłącznie Part A i tego autentycznego scenariusza klienta. Osobna
Część B byłaby uzasadniona dopiero przez reprodukowalny błąd produktu na tej
ścieżce (odrzucony playback, zgubiony lub źle przypisany callback, błędne
stemple/zegar etykiety) albo przez zakres spoza A, taki jak wybór hit/miss i
wektory producenta #424, wygaśnięcie rendererowej animacji lub natywna
powłoka. Żaden z tych warunków nie wystąpił; B nie jest otwierana.
