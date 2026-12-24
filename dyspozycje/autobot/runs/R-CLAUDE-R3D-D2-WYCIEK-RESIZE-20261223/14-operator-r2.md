# Operator, runda 2: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## Wynik

- **Test bitwy skrócony z ok. 43,5 s do ok. 29,5 s** (średnie z 4 przebiegów na przemian). Pokrycie się nie zmieniło: wszystkie 20 linii z licznikami jest identycznych przed i po.
- **Zapasu prawie nie ma.** Pojedyncze przebiegi trwały od 28,6 do 32,8 s, zależnie od obciążenia maszyny. Dolna granica to ok. 28,5 s i w allowliście nie da się jej obniżyć bez zmniejszania liczby klatek.
- **Integracja:** D2-5 jest już w wip, więc przy scaleniu trzeba nałożyć `adaptacja-d2-5.patch`. Odświeżyłem ją i sprawdziłem na scaleniu.

## ZMIANY/COMMIT

Commit `0983901dcab427c7bac11e0d5aac118c7777328b`, gałąź `claude-wip/d2-wyciek-resize`. Kod produkcyjny bez zmian. Ten raport nie jest zacommitowany.

| Plik | Zmiana |
|---|---|
| `src-tauri/src/gpu3d/resize_leak_tests.rs` | `game()` przyjmuje rozmiar mapy; bitwa bez narysowanej mapy używa najmniejszej |
| `dyspozycje/.../adaptacja-d2-5.patch` | ta sama treść, nowy kontekst (poprzednia przestała się nakładać przez nowy import) |

## Ustalenie 1: na co szedł czas

Pomiar przed zmianą, jeden przebieg 41,81 s:

| Część | Czas | Udział |
|---|---|---|
| Założenie sesji (`game`) | 15,1 s | 36% |
| 20 klatek bitwy, po 1,26-1,35 s | 26,0 s | 62% |
| Scena, jakość i świat testu | 0,4 s | 1% |
| Ponowne otwieranie bitwy (20 razy ok. 11 ms) | 0,2 s | poniżej 1% |
| Odczyt liczników (20 razy ok. 1 ms) | 0,02 s | ok. 0% |

- **Sesja.** Prawie cały czas to wygenerowanie domyślnej mapy 168x120; drugie założenie sesji, z mapą w pamięci, trwa 17 ms. Test bitwy tej mapy nie rysuje.
- **Klatka bitwy.** To praca procesora w rendererze skompilowanym bez optymalizacji: ok. 10 800 siatek wysyłanych od nowa co klatkę.

## Co zmieniłem

Test bitwy zakłada sesję na najmniejszej mapie kreatora („Maleńki”, 108x74). Tworzy ją ten sam generator, miasto jest założone, a jednostka wybrana. Start trwa 2,2 s zamiast 15,1 s. Nierozpoznana nazwa rozmiaru dałaby po cichu mapę domyślną, więc test sprawdza wymiary.

| Wymaganie | Stan |
|---|---|
| Co najmniej 20 zmian, 4 cykle | bez zmian: 5 stanów x 4 cykle |
| Równość cykli 2-4 bez tolerancji | bez zmian |
| Obie drogi klatki | bez zmian: 3 stany przez kopię, 2 przez odczyt i `Blitter` |
| Zmiany rozmiaru, DPI i zoomu | bez zmian: 4 poziomy zoomu |
| Pole bitwy | bez zmian: pełne 68x156 w każdej klatce |
| Testy mapy, wykrywania i bitwy nad narysowaną mapą | bez zmian: mapa 168x120 |

### Czas przed i po

Oba warianty uruchamiane na przemian, llvmpipe, obciążenie maszyny 1,0-1,9:

| Przebieg | Przed | Po |
|---|---|---|
| 1 | 43,54 s | 29,18 s |
| 2 | 41,86 s | 31,27 s |
| 3 | 44,69 s | 28,64 s |
| 4 | 43,96 s | 28,83 s |
| **Średnia** | **43,51 s** | **29,48 s** |
| Cały plik testów równolegle (1 przebieg) | 43,23 s | 30,26 s |

Wcześniejsze cztery przebiegi tego samego kodu (różnił się tylko komentarz), przy obciążeniu 1,2-2,8: 30,14 / 31,02 / 30,60 / 32,81 s.

### Czego nie da się skrócić w allowliście

20 klatek po ok. 1,3 s to 26 s, a start to ok. 2,4 s. Sprawdziłem i odrzuciłem:

- inne rozmiary bloków pamięci (4, 8 i 16 MB): bez różnicy;
- wyłączenie flag diagnostycznych wgpu i MSAA: bez istotnej różnicy;
- mniejsze pole bitwy: renderer i tak buduje pełne 68x156 (`rust-port/renderer/src/battle/field.rs`, `build_battlefield`), więc klatka się nie skraca.

Jeśli potrzebny jest większy zapas, można włączyć optymalizację `civ-renderer` w profilu dev, jak już jest dla `civ-engine` (`src-tauri/Cargo.toml:38`). Tego pliku dispatch zabrania, a zysku nie mierzyłem.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (REQUIRE_GPU=1) | 148 zielonych, 0 czerwonych, 2 pominięte (`#[ignore]`); 108,36 s; bez SKIPPED |
| Test na żądanie `battle_over_a_drawn_map...` | zielony; 162,22 s |
| `cargo clippy --features gpu3d --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check`, `git diff --cached --check` | czyste |

### Mutacje na skróconym teście bitwy

Obie dały czerwony wynik i są cofnięte przez kopię pliku.

| Mutacja kodu produkcyjnego | Zgłoszona różnica |
|---|---|
| `Blitter::upload` zatrzymuje starą klatkę | textures 4 -> 6, bind groups 2 -> 4, alokacje tekstur 4 -> 6 |
| `draw.rs`: bufor uniform zatrzymany co klatkę | buffers 6 -> 11, alokacje buforów 9 -> 14 |

### Scalenie z wip

- Próbne scalenie z lokalnie znanym `origin/rust-port-wip/civ3-claude-20261220` @ `4a8cf38491` (zawiera D2-5): bez konfliktu tekstowego.
- Na tym scaleniu, z nałożoną łatką, nowe testy: 3 zielone, 1 pominięty (na żądanie); 29,53 s za cały plik. Test woła tam prawdziwe `World::render`.
- **Sam brak konfliktu nie wystarcza:** łatkę trzeba nałożyć (`git apply`), bo bez niej test się nie skompiluje. Dwa dawne kroki ręczne w `battle.rs` i `battle_camera.rs` nie są już potrzebne.
- Pełnego `--lib` i clippy na tym scaleniu nie uruchamiałem.

## NIE_ZMIERZONO

Bez zmian względem rundy 1: `Presenter` z prawdziwą powierzchnią i swap chain, sprzętowe GPU, DX12, Metal, GL, natywna aplikacja Tauri. Prawdziwe `World::render` jest mierzone dopiero po scaleniu z wip i nałożeniu łatki.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
