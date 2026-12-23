# OBRONA r3: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3 SILNIK-DTO, poz. 25), obrona rundy 3/5
GOAL: odpowiedzieć na pięć zarzutów Evaluatora r3 (`19-evaluator-r3.md`, werdykt PASS-WITH-NOTES), naprawić te trafne, nie zmieniać kodu poza allowlistą tematu, a zarzut zależny od intencji allowlisty zostawić jawnie do rozstrzygnięcia.
BAZA: 3fcb4417e (gałąź `claude-wip/d3-karta`, worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-karta`). SHA końcowego commita: pole `commit` wyniku (nie wpisywany tutaj, bo commit zawiera ten raport).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. Zdanie w `14-operator-r2.md:72` było nieprawdziwe dla całego pliku. Sprawdzone skryptem (`python3 -I`, pin `git show 07d2fbd72:gra/data/units.json` vs `rust-port/engine/data/units.json`, 75 rekordów w obu): pola karty (`meleeAttack`, `meleeDefence`, `piercing`, legacy `Atak`, `Obrona`, `Przebicie`) różnią się WYŁĄCZNIE w Falandze (7/5, 12/10, 4/2 wg kolejności pin/silnik). `fieldPower` różni się w 9 rekordach: Falanga, Procarz, Procarz (Huaracoc), Łucznik, Łucznik akadyjski, Łucznik asyryjski, Łucznik egipski, Łucznik nubijski, Łucznik sumeryjski. Zdanie zastąpione treścią z zarzutu: „różnica w polach karty tylko w Falandze; `fieldPower` dodatkowo w 9 rekordach, lista w 18-operator-r3.md §3” (plik `dyspozycje/.../14-operator-r2.md:72`, cytat po edycji). Lista z 9 rekordami jest w `18-operator-r3.md` §3, więc 14 i 18 są zgodne.

2. PRZYJMUJĘ. `rust-port/view-model/src/unit_card.rs:101`: zdanie „który jest podzbiorem z dokładnie tymi kluczami” zastąpione przez „który ma dokładnie te same klucze co ten DTO”. Dowód: `UnitCardBridgeDto` (`bridgeTypes.ts:169`) ma klucze `unitId, unitType, combat, badges, vitals, gaps`; Rust `UnitCardDto` (`unit_card.rs`, struct z `rename_all = "camelCase"`) ma te same sześć pól. Ta sama usterka była też w `src-tauri/frontend-v2/src/controller/bridgeTypes.ts:165-168` (doc `UnitCardBridgeDto`: „Podzbiór `UnitCardDto` z `viewmodel/types.ts`”). Jest błędna, bo most ma pole `gaps`, którego front `UnitCardDto` (`viewmodel/types.ts:1326-1339`) nie zna, a most nie niesie siedmiu pól frontu (`label`, `category`, `owner`, `power`, `status`, `displayName`, `buildingBonusLabel`). Poprawiono na „NIE jest podzbiorem …” z wyliczeniem obu różnic. To poprawka w tej samej klasie błędu, wykonana proaktywnie i wskazana osobno.

3. DO DECYZJI CZŁOWIEKA (FC). Fakty: `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts` zmieniono w rundzie 1, commit `4ef2ead66` (+8/-1: import `UnitCardBridgeDto`, kind `get_unit_card` w `RUST_COMMAND_KINDS`, licznik 22→23, `_CmdUnitCard`, fixture, pole `unitCard` w `_EngineResponse` i `_NarrowResponse`). Plik jest w diffie tematu i jest objęty `tsc --noEmit` (`tsconfig` include `src`, EXIT 0). Moja odpowiedź r2 (`16-obrona-r2.md:30`: „nie na allowliście rundy 2” i „Nie zmieniano go”) jest NIEPRAWDZIWA w części „nie zmieniano go”: plik był zmieniany w rundzie 1. Historycznego raportu nie edytuję; korektę zapisuję tutaj. Argument za zatwierdzeniem: allowlista rundy 1 (`00-dispatch.md`, sekcja ALLOWLISTA) dopuszcza „`controller/bridgeTypes.ts` … z testami”, bramki dispatchu wymieniają „testy bridgeTypes”, a zmiana dotyczy wyłącznie komendy `get_unit_card` (karta jednostki), bez innych kind. Czy słowo „z testami” obejmuje plik asercji typów `*.typetest.ts`, to kwestia intencji allowlisty, której artefakt sam nie rozstrzyga. Rekomendacja: zatwierdzić jako test typów `bridgeTypes`. Kodu w tej odpowiedzi nie zmieniano.

4. PRZYJMUJĘ (fakt potwierdzony), NIE NAPRAWIONO w tej rundzie: poza allowlistą tematu. Dowód z pinu (`git show 07d2fbd72:gra/src/game/unit-card-stats.ts`): `function roundCardStat` jest w linii 71 (nie 65, jak w `rust-port/engine/src/domain/unit_health.rs:144`), `export function effectiveMaxHp` w linii 85 (nie 79, jak w `unit_health.rs:157`). Dodatkowe wystąpienie tego samego błędu, którego Evaluator nie wymienił: `unit_health.rs:11` (doc modułu, `effectiveMaxHp (unit-card-stats.ts:79)`). Plik `rust-port/engine/src/domain/unit_health.rs` nie jest na allowliście tematu, więc zmiana byłaby poza zakresem (granica R-PROC-AUTOBOT §9). Zostaje do osobnego tematu (dług dokumentacyjny), zgodnie z oceną Evaluatora „nie blokuje”. Wynik testów nie zależy od komentarzy.

5. PRZYJMUJĘ. `rust-port/engine/tests/unit_card_gen_web_vectors.mjs:29-31`: po `fs.mkdtempSync(...)` dodano `process.on('exit', () => fs.rmSync(outDir, { recursive: true, force: true }))`. Handler `exit` działa zarówno po normalnym zakończeniu, jak i po `throw` (np. „closure escapes gra/src”, „unit missing in web data”), a stdout z wynikiem jest już zapisany. Dowód: `node rust-port/engine/tests/unit_card_gen_web_vectors.mjs > .../scratchpad/karta-gen-r3.json`: EXIT 0, pin `07d2fbd72`, 13 przypadków; liczba katalogów `/tmp/unit-card-web-*` przed uruchomieniem 3, po uruchomieniu 3 (bez przyrostu; przed poprawką każde uruchomienie zostawiało jeden katalog, bo kod nie wywoływał usunięcia). `node --check` EXIT 0.

## ZMIANY/COMMIT

Gałąź `claude-wip/d3-karta`, commit w worktree tematu. `git add` konkretnych plików (bez `git add -A`):
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/14-operator-r2.md` (linia 72: zdanie o danych, zarzut 1)
- `rust-port/view-model/src/unit_card.rs` (linia 101: doc `UnitCardDto`, zarzut 2)
- `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` (linie 165-168: doc `UnitCardBridgeDto`, zarzut 2, ta sama usterka)
- `rust-port/engine/tests/unit_card_gen_web_vectors.mjs` (linie 29-31: sprzątanie katalogu tymczasowego, zarzut 5)
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/20-obrona-r3.md` (ten raport)

Nie dodano: `17-final-control-r2.md` i `19-evaluator-r3.md` (nieśledzone, poza commitem). Zmiany wyłącznie komentarze/doc oraz jedna linia sprzątania w narzędziu testowym. Brak zmian w zachowaniu kodu silnika i frontu. `gra/`: 0 zmian. Diff: 4 pliki, 7 wstawień, 4 usunięcia (przed dodaniem raportu).

## TESTY (po zmianach, worktree 3fcb4417e + poprawki tej rundy)

| Bramka | Wynik |
|---|---|
| `git diff --check` | EXIT 0 |
| `node --check unit_card_gen_web_vectors.mjs` | EXIT 0 |
| generator wektorów z pinu (`node rust-port/engine/tests/unit_card_gen_web_vectors.mjs`) | EXIT 0, 13 przypadków, pin 07d2fbd72; brak nowego katalogu tymczasowego |
| front `npx tsc --noEmit` (src-tauri/frontend-v2) | EXIT 0 (obejmuje `bridgeTypes.typetest.ts`) |
| front `npm run check` | EXIT 0 |
| front `node --test src/controller/unitCard.test.mjs` | 8 pass, 0 fail |
| view-model `cargo fmt --check` | EXIT 0 |
| view-model `cargo test` | EXIT 0, wszystkie zestawy zielone |
| view-model `cargo clippy --all-targets -- -D warnings` | EXIT 0 |

Nie uruchamiano ponownie testów engine: w tej rundzie nie zmieniano kodu Rust engine ani logiki frontu; zmiany Rust (view-model) są komentarzami doc. Wynik engine z rundy 3 (Evaluator r3: 44/44 `bridge_contract`, 242 `--lib`) pozostaje tym samym kodem. Cargo: `CARGO_TARGET_DIR` w worktree tematu, katalog `.target` usunięty po bramkach. Pliki pomocnicze w scratchpad: `karta-cmp-units.py`, `karta-pin-units.json`, `karta-gen-r3.json`, `karta-*-r3.log`.

Weryfikacja zarzutów danymi (nie z pamięci): skrypt porównania `units.json` (patrz pkt 1), `grep -n` na pinie (`roundCardStat` :71, `effectiveMaxHp` :85), `grep` na `unit_health.rs` (:11, :144, :157).

## BLOKADY
- Zarzut 3: zatwierdzenie `bridgeTypes.typetest.ts` jako testu typów allowlisty wymaga decyzji FC/właściciela. Bez tego plik zostaje poza jednoznacznie zatwierdzonym zakresem.
- Zarzut 4: `unit_health.rs:11, :144, :157` (błędne numery linii w pinie) poza allowlistą tematu, nie naprawione; dług dokumentacyjny do osobnego tematu.
- Dane Falangi (`engine/data/units.json` vs pin, D4): GOAL dla karty Falangi nadal niespełniony (atak 5 zamiast 7, obrona 10 zamiast 12, przebicie 2 zamiast 4; Moc pola też). Korekta danych to decyzja człowieka, poza tym tematem.
- Atrybucja commita: użyto trailerów z wytycznej sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: …`), a nie literału `Co-Authored-By: Claude <noreply@anthropic.com>` z treści zlecenia. Wytyczna sesji ma pierwszeństwo; jeśli orkiestrator wymaga literału, poprawić przed integracją.

## RUNDY
3/5 (obrona r3). Poprzedni werdykt: Evaluator r3 PASS-WITH-NOTES (defenseNeeded=true).

## NASTĘPNY KROK
Final Control r3, ten sam ID, gałąź `claude-wip/d3-karta`, commit z polu `commit`. FC: rozstrzygnąć zarzut 3 (allowlista `bridgeTypes.typetest.ts`) i odnotować dług zarzutu 4 w rejestrze. Integracja dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO
