# #422 / #417B · Operator r1/5 · ręczne rozkazy podczas szturmu

```text
STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1
GOAL: Ręczna komenda ze skonfigurowanego UI Tauri przez most i produkcyjną sesję do SiegeLoop.
```

Bramka natywnego okna pozostaje zablokowana przez host. Raport zamyka wykonane pomiary r1 i zachowuje zakres dla niezależnego Evaluatora.

Dispatch `a90c938b6948923a8cf529382af55e904f9c859f`. Baza `c77fe18d4d091815ccdefce060122fd2ce8ba542`. Pin WEB odczytany przez Git `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. SHA-256 tekstu sceny i drzewa importów wykonanego przez generator `3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d`.

## Kod

- `9b2d6100476f809f47603319bf9775af6258a1ce` przekazuje ustalony cel i migawkę zagrożeń do zwykłego marszu. Cele pośrednie muszą mieć dodatni zapas względem ostrzału i być wolne oraz przechodnie. `ManualRecord` obserwuje decyzję.
- `f95b08420457e13f69c0f9225fa942a0881cc06d` uruchamia istniejący port kolejki na zegarze `SiegeLoop`. Ponowienie po 40 ms, kompletacja przez `BodyDone`/`BodyTail` lub timery kroków, `acted` w callbacku i licznik odświeżenia. Oczekująca zwykła aktywacja zachowuje kolejność przy trwającym rozkazie.
- `6610e9b4aacd3bead7b05d9891a74c7cc7481cdb` dodaje `ControlSiegeBattle` w produkcyjnym moście i odtwarzanie operacji sesji. `StartSiegeStorm` otwiera planowanie dla żywego dowódcy strony gracza. Kanoniczne `UnitDto.isGeneral` przechodzi przez Save/Load. Bramka wejścia odrzuca złą fazę, obcą stronę, niedostępnego wykonawcę i nieprawidłowy cel. `Skip` kończy bieżącą pracę kolejki przed przejściem do AUTO.
- `c8c47dcf6cfeee6e542427af4061fab797fc0366` podłącza produkcyjny `src-tauri/frontend` wskazany przez `tauri.conf.json`. Pole, dostępność oddziałów i kolejka czytają odpowiedzi silnika. Formularz wysyła istniejącym `engine_command` rozkazy natychmiastowe i odłożone. Menu pozwala użyć obecnego `LoadGame`, by wczytać stan z dowódcą. Typy klienta v2 pokrywają addytywny kontrakt w `7e3c3a21ba27bfe13b5e8c25787b7f3e76754f3e`.
- `e1d2d302159c8e22ed0c6cbfb17286433e434611` dodaje pomiar pełnej bitwy na pinie i kontrolę Save/Load dowódcy. Drzewo `d2c28b1d00f618502cf83a47dfb588e2c24a5cb5`, drzewo engine `7ff0d78b4d3bc45207778390ce9dc18f9a38f60d`.

- `11e22a8d9b45d672af4746ac4fe599e522f51788` czyści flagę dowódcy przy pozostałych usunięciach jednostki i rozszerza pomiar na oba tryby ręcznego marszu.
- Kandydat kodu `670fb11ee48861256f5cde95af2c416d649e648d`, drzewo `497043873693925b370c26877d84fd75a8fd687b`, engine `db24ce17698c3dfc34ae5e30103999401b4f32ae`, `src-tauri` `783247e4a06bbcbe686cd4b9ccfa35a7561d0a4e`. Zakończenie synchronicznego `Hold` przy zwykłej aktywacji pozostawia kolejkę bez blokady. Rzeczywista animacja pozostaje objęta `busy`.

## Dowody wykonania

| Pomiar | Wynik |
| --- | --- |
| Format i Clippy | `cargo +1.97.0 fmt --all -- --check` i `cargo +1.97.0 clippy --offline --all-targets -- -D warnings` EXIT 0 na `670fb11e`. Clippy z jednym jobem, 3m19s. |
| Pełna bramka silnika | `cargo +1.97.0 test --offline --all-targets` EXIT 0 na `670fb11e`, 563 zestawy, 4438 testów PASS, jeden oznaczony jako ignorowany. Pierwszą próbę z dwoma jobami przerwał `SIGKILL` przed testami. Przebieg z jednym jobem uruchomiono przy 8 672 206 848 B wolnego. Czysty log `422-final-test-retry.log` SHA-256 `6d5288e508e2326cd4ec79a755a1eb1908433f171d277fa3f434a8186b94ac62`. |
| Pomiary celowane kandydata | Osobny odczyt wykonanych binarek z `670fb11e` dał `bridge_contract` 10/10, pełny pin ręczny 1/1 i realny most z poprawionym `busy` 1/1 (EXIT 0). |
| `bridge_contract` | 10/10 PASS na kandydacie. Nowa komenda, selekcja adaptera, odpowiedzi poza bitwą i poprzednie kształty JSON. |
| `p6_k5loop_wiring_b` | 16/16 PASS na kandydacie. Rzeczywisty `EngineBridge<CivEngineAdapter>` odrzucił sterowanie obrońcą i skrajną współrzędną. Oddział odcięty zajętością pozostał na polu, drugi maszerował w kierunku strzelca na murze i odświeżył kolejkę po `done`. Próba zgłasza rozkaz podczas rzeczywistego kroku 240 ms. Oczekujący oddział ma `acted=false` przy `vNow=272`, a w klatce `288` kolejka kończy rozkaz i emituje odświeżenie. Osobna próba `Hold` pozostawia `busy=false`. AUTO, odtwarzanie bez cache, Finish i aktywny Save zachowują bramki. |
| `p4_417a_manual_body_vectors` | 5/5 PASS, obie ścieżki marszu i dotychczasowe wektory ciała. |
| `p4_save_load_bridge` | 31/31 PASS. W nowym E2E Save → Load odtwarza `isGeneral` z kanonicznego stanu. |
| Pełna bitwa z jednym dowódcą piechoty i jednym strzelcem | Pin wykonywał `_endDeployPhase`, `_executeQueuedOrders` i `_siegeWalkTo` z predykatem przeciw strzelcowi na murze `(40,65)`. Ruchy `(11,77)` przy 0 ms, `(11,76)` przy 320, `(11,75)` przy 640, `done` przy 880. Po `skip` remis w turze 150. Bity HP, stany końcowe, wyłom i liczba rzutów zgodne z Rust. Ręczny marsz porównano w trybie przyrostowym i atomowym, oba zgodne. Finisz obu prób prowadził produkcyjny tryb przyrostowy. Plik `manual_siege_full_vectors.json` SHA-256 `9173e0b79dbf4ceffcad3c11a2351934c85e9acd466071bb1d3daa110a84bcc2`. |
| Regeneracja | `WIRING_A_MANUAL_ORDER_422=1 WIRING_A_OUT=<plik> TYPESCRIPT_JS=<typescript.js> node rust-port/engine/tests/p6_k5loop_wiring_a_gen.mjs`, potem `cmp` z wersją śledzoną. Identyczny wynik. |
| Skonfigurowany DOM | `node --check` EXIT 0. W odizolowanym jsdom rzeczywiste zdarzenia formularza wczytanej strony wysłały koperty startu oraz `submit` i `execute_queued` właściwym `engine_command`. Jednostka `0` pozostała dostępna, obrońcy trafili wyłącznie do listy celów. Stan przyjętych DTO zmienił liczbę w kolejce i dostępność formularza. Sonda miała zamiennik transportu Tauri. |
| Typy i kontrole klienta | `npm ci --ignore-scripts` ze śledzonym lockiem i całe `npm run typecheck` EXIT 0. `npm run check` EXIT 0 po uzupełnieniu sparse checkoutu siedmioma już śledzonymi pomiarami P5. |
| Kompilacja Tauri | `cargo +1.97.0 check --manifest-path src-tauri/Cargo.toml` EXIT 0 (2m28s), na podpisanym sysroocie GTK 3.24.49, WebKit/JavaScriptCore 2.54.3 i Soup 3.6.5. `--locked` EXIT 101, ponieważ śledzony lock bazowy nie odzwierciedla zależności silnika, w tym `civ-view-model` i `tracing-attributes`. Odtworzono lock po pomiarze. Osobny link próby C GTK/WebKit EXIT 0. |

## Mutacje

Na `670fb11ee48861256f5cde95af2c416d649e648d` oba testy wykazały oczekiwany błąd po mutacji (EXIT 101 po uruchomieniu testu).

- Usunięcie przekazania migawki zagrożeń do marszu spowodowało synchroniczne skonsumowanie rozkazu. Pełny wektor wskazał `acted` przed oczekiwanym `done`. SHA-256 logu `b37b341aa5f4d855a1ce133007d632fedbdfb64d87e63698f9dd61e76fe78901`.
- Zmiana timera busy 40 → 80 ms pozostawiła oczekującego strzelca bez `acted` w klatce 288 ms. Wykrył to test rzeczywistego mostu. SHA-256 logu `a75b6d394e4ed38ba483242c19fb3a1cfb3babcb798c6c7f929dfa7c0981b675`.

Przywrócono źródło zgodne z drzewem kandydata przed bramką.

## Granice wyniku

- Natywne okno Tauri pozostaje niezmierzone. `Xvfb` zwrócił `Cannot establish any listening sockets`. Niezależna próba `socket(AF_UNIX)` zwróciła `EPERM`. Kompilacja i sonda DOM to oddzielne pomiary. Niezależny preflight Playwright zakończył proces Chromium kodem 127, bo `/usr/bin/chromium` wskazywał na brakujący plik wykonywalny, a cache Playwright go nie zawierał.
- Dodatkowy przebieg pinu z pięcioma jednostkami wręcz, strzelcem i taranem ujawnił różnicę we wstępnym rozstawieniu `a3`. Jednostka w pinie zaczynała na `(14,78)`, a w Rust na `(10,78)`. Pin przesuwa tę grupę przez `_initDeployUI` → `_autoGroupDeployByKind` → `_groupSelected`. To istniejący brak autogrupowania rozstawienia z P6-SIEGE-TAKTYKA, pozycja 35.19 i D-ST-3, audyt Final Control `4f16b5a1ffe447c95f544614f0a64cee15407e70`. Wektor bez autogrupy obejmuje kolejkę i pełen przebieg bitwy przy zgodnym wejściu. [Rejestr audytu](../../../rust-port/p6/P6-SIEGE-TAKTYKA.md)

Wykonane binarki kandydata pozostają do niezależnego pomiaru w `/workspace/scratch/62ccd77a6698/target-422/debug/deps`. `Cargo` zakończył pracę. Dowód odnosi się do drzewa engine `db24ce17698c3dfc34ae5e30103999401b4f32ae`.
