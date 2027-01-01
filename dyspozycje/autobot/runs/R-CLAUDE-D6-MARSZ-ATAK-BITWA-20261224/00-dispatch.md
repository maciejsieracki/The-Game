# DISPATCH R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Po dojściu jednostki gracza do celu marszu z atakiem silnik ustawia tylko `attack_pending`, a plan marszu zostaje (rust-port/engine/src/domain/playable_movement.rs, ok. 745-775). W webie w tej chwili rusza bitwa, więc w porcie gracz nie może stoczyć bitwy w polu.

## GOAL
Po odcinku marszu z atakiem silnik otwiera bitwę w polu tak jak web tryLaunchMarchAttack → openPlayerMapUnitAttack (pin 07d2fbd72), a gracz może ją rozstrzygnąć automatycznie z tym samym skutkiem na mapie co w webie.

## NAJPIERW (web, git show 07d2fbd72:gra/src/main.ts)
1. 31132-31143 (tryLaunchMarchAttack), 31655-31668 i 44180-44196 (oba wołania), 31051-31056 (clearPlannedMarch z force).
2. 33396-33402 (openPlayerMapUnitAttack, zgoda na wojnę), 33404-33560 (openPlayerMapUnitAttackCore: kotwica ataku combatAnchorFor, odmowa dla zaokrętowanej, składy, teren, premia struktury, szanse, warunki; doMapAutoResolve; showPreBattle) oraz dalszy ciąg tej funkcji aż do obsługi odwrotu z okna przed bitwą.
3. 33697 (applyMapBattleOutcomeWithSummary), 33785-33802 (rosterFieldPowerM, effectiveDefenderM), 33964 (doAutoPowerMapBattle), 34431-34700 (applyMapBattleOutcome: straty, zdjęcie jednostek, wejście zwycięzcy, odwrót przegranego, kredyt i pozostałe skutki, w kolejności webu).
4. gra/src/game/auto-battle-power.ts, gra/src/game/post-battle-map.ts, gra/src/units/battleRoster.ts.
5. Port: ai_turn_attack.rs (rozstrzygnięcie wg siły i składy, już przeniesione; nagłówek wymienia jawne odstępstwa), playable_movement.rs, siege_battle_apply.rs (wzorzec trwającej bitwy w sesji i blokady komend), test p4_1h_move_q6.rs (przypina lukę).
Używaj gotowych funkcji; nie pisz drugiej wersji wzorów.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Marsz z atakiem, który kończy się w odległości najwyżej 1 od istniejącego i WIDOCZNEGO celu, otwiera w stanie sesji oczekującą bitwę w polu i kasuje plan marszu z force. Cel nieistniejący, niewidoczny albo dalej niż 1: bitwa się nie otwiera, zachowanie jak web. Osobny test na każdy przypadek, test K1 czerwony na bazie.
K2. Składy obu stron, kotwica ataku, odmowa dla zaokrętowanej (jeśli stan portu to pole ma), teren i premia struktury jak web; dane bitwy (skład, teren, szanse, hex, możliwość odwrotu) dostępne w odpowiedzi mostu, addytywnie.
K3. Komenda mostu rozstrzygająca bitwę automatycznie: wynik, straty, usunięcie jednostek, ruch zwycięzcy i odwrót przegranego na mapie jak web; ziarno losowości w stanie i sejwie, powtarzalnie (DEC-5). Wektory z generatora uruchamiającego kod pinu, bez ręcznej edycji.
K4. Rezygnacja z okna przed bitwą: skutek jak w webie (co z planem marszu, ruchem i składem); ustalić z pinu i przypiąć testem.
K5. Co wolno, gdy bitwa czeka (koniec tury, inne ruchy, zapis): ustalić z pinu i odwzorować. Zapis i odczyt sejwu z czekającą bitwą: jak web; jeżeli web w tym stanie nie zapisuje bitwy, opisz to z linią.
K6. Brak stanu wojny: web pyta o zgodę (withPlayerWarConsent, 33397). Silnik zwraca jawną odmowę z kodem maszynowym i nie zmienia stanu; samo wypowiedzenie wojny robi komenda declare_war (temat D6-52, w toku, nie ruszać).
K7. Test w p4_1h_move_q6.rs przypinający lukę zmieniony z uzasadnieniem z webu; bridge_contract i typy frontu (bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts) zgodne; tsc --noEmit zielone.
K8. Jawna lista skutków webu, których stan portu nie ma gdzie zapisać, z linią webu. Bez cichych wartości domyślnych.

## POZA ZAKRESEM (część B i inne pozycje)
Rozegranie sceny „Pole bitwy” (BattleScene onBattlefield): tylko opis w raporcie, czego brakuje w stanie. Łup po bitwie (D6-55), awans weterana (D6-56), marsze na koniec tury (D6-23), atak AI na gracza, okna i kliknięcia we froncie (D2).

## ALLOWLISTA
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/** (poza render_frame.rs, view DTO i mapgen), rust-port/engine/tests/** (nowe p6_marsz_bitwa*.rs i ich wektory, bridge_contract.rs, testy przypinające lukę, wynik generatora grup i jego blok w rust-port/engine/Cargo.toml), src-tauri/frontend-v2/src/controller/bridgeTypes.ts, bridgeTypes.typetest.ts i commands.ts (tylko typy), dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/**.
Zakaz: gra/, render, mapgen, gpu3d, pliki danych.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-marsz, gałąź claude-wip/d6-marsz-bitwa, baza 59b222ed952bec5f4e0e6cab7670b2ba8716edf4. W toku są D6-21, D6-29a i D6-52: dodają komendy do bridge.rs i bridge_contract.rs, więc nowe wpisy dodawaj na końcu list.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test na ręcznie ustawionej czekającej bitwie nie dowodzi K1: droga musi iść komendą MoveUnit przez most. Zasad, których web nie ma, nie dodawaj.

## CO JEST WADĄ
Blokuje: skutek inny niż w webie, cicho pominięty krok, odmowa zmieniająca stan, naruszenie allowlisty, czerwona bramka. Styl i numer linii przesunięty o kilka wierszy to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu, pushu.

## BRAMKI
- Po zmianie zestawu plików rust-port/engine/tests/*.rs: w rust-port/engine `python3 tests/suites/generate.py` i zatwierdź wynik; tests/suites/* nie edytuj ręcznie.
- Pełny `cargo test --locked --no-fail-fast` silnika RAZ po ostatniej zmianie kodu w etapie, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach; clippy --all-targets -D warnings; fmt --check; git diff --check. Toolchainy 1.97.0 i 1.100.1.
- MSRV 1.88.0: kompiluje się biblioteka silnika, bridge_contract, src-tauri, client, view-model, i18n.
- tsc i testy frontu, jeśli zmieniono typy.
- Z katalogu głównego worktree `node tools/bramki-przed-push.mjs`: podaj kod wyjścia i pozycje niesprawdzone.
- Raport etapu zapisz w dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/ i zatwierdź w commicie.

## REGUŁY STAŁE D6 (wklejane do każdego dispatchu)
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim jakakolwiek rola zapisze DECISION_REQUIRED, „do decyzji człowieka” albo pytanie, sprawdza kod webu na pinie (git show 07d2fbd72:..., git grep ... 07d2fbd72 -- gra/src). Jeśli web rozstrzyga, rób dokładnie jak web i zapisz to w raporcie z plikiem i linią. Pytanie wolno zadać tylko, gdy widać konflikt, nierozwiązany problem albo coś, czego web nie przedstawia, lub gdy dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko); wtedy raport podaje, czego szukano w webie i gdzie. Pytanie „czy zrobić jak w webie” jest zakazane.

- PROCESY: maszynę dzielą trzy tematy naraz. Zatrzymuj wyłącznie własne procesy, po PID zapisanym przy starcie. Zakaz `pkill`, `killall` i `kill` po nazwie programu lub wzorcu („cargo test”, „cargo clippy”, „bramki-przed-push”): 2026-12-24 takie polecenie przerwało testy innego tematu.

## DOPISEK (rozstrzygnięcia działu po Evaluatorze r1, to samo ID)
1. Zarzut 5, fort i posterunek: rozstrzyga web, structureDefenseBonusFor (main.ts:32961-32988). Heks z ulepszeniem `fort` daje obrońcy +100%, `posterunek` +50%, bitwa ma się odbyć. Odmowa rozkazu na takim heksie jest wadą do naprawy w tym temacie.
2. Zarzut 5, heks z miastem: zajęcie i szturm miasta to osobne pozycje rejestru (53, 54, 73). Tutaj zostaje jawna odmowa z kodem i bez zmiany stanu, wpisana do listy K8 z linią webu. To nie jest pytanie do właściciela ani powód do FAIL.
3. Zarzut 9 (pkill): fakt odnotowany, przerwane testy innych tematów dział powtórzył. Nie blokuje tematu; obowiązuje reguła PROCESY na dole reguł stałych. Ponowne naruszenie będzie wadą.
4. Pozostałe zarzuty rozstrzygać według webu, każdy z plikiem i linią.

## DOPISEK: reguły od wip 25752064e (2026-12-24, wszystkie role od następnego etapu)
Przed końcem tej rundy dołącz wip: `git fetch -q --depth=400 origin rust-port-wip/civ3-claude-20261220`, potem `git merge FETCH_HEAD` w tym worktree.
- KOD PO ANGIELSKU (od wip 25752064e, CI code-language.yml blokuje): w nowych i zmienionych liniach kodu (rust-port, src-tauri, tools, .github) komentarze, nazwy testów i identyfikatory po angielsku, bez polskich słów i liter. Polskie dane gry w kodzie: dopisek `i18n-allow: <powód>` w linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (wolno go dopisać, należy do allowlisty). Raporty, dispatch i opisy commitów zostają po polsku. Dotyczy wszystkich linii dodanych w commitach tematu, także w poprzednich rundach: przetłumacz je bez zmiany działania. Sprawdzenie (po dołączeniu wip z tą regułą): `node tools/bramki-przed-push.mjs`, krok i18n-kod-en ma być zielony, na zatwierdzonym commicie.
- TOOLCHAIN: wywołuj wersję jawnie (`cargo +1.100.1 ...`, jak CI); nie zmieniaj `rustup default`, bo maszynę dzielą trzy tematy.
- LAS JAKO NAKŁADKA (zapowiedź D4-7 TERENY-8): wariant `PlayableTerrain::Forest` zniknie, las będzie polem `forest` kafla. W nowym kodzie nie opieraj się na Forest jako terenie: teren i las czytaj przez istniejące funkcje przyjmujące kafel, a gdy takiej nie ma, zamknij odczyt w jednej małej funkcji. Istniejących użyć nie przerabiaj; po wejściu D4-7 na wip dział przebazuje temat.

## WZNOWIENIE 2026-12-30 (po limicie użycia; to samo ID i ta sama runda)
Dołączony wip e5fad4d3f; to jest baza bramek: `node tools/bramki-przed-push.mjs --base e5fad4d3f`. Logów testów nie commituj (streszczenie w raporcie wystarcza).
Final Control r2 dał PASS-WITH-NOTES. Runda 3 zamyka jego uwagi 1-8 (kod w 0f99b2616) i potwierdza stan po dołączeniu wip.

## DOPISEK, RUNDA 5 (rozstrzygnięcie działu D6, to samo ID)
Pytań do właściciela nie ma.
1. Czerwona bramka bridge-contract-cjs jest naprawiona na wip (commit fba0026e82, D3-42). Dołącz świeży wip (git fetch origin rust-port-wip/civ3-claude-20261220 i git merge FETCH_HEAD; tests/suites tylko generatorem) i pokaż, że bramka jest zielona.
2. Fort po bitwie: web zdobywa fort przez zajęcie heksa (main.ts:34615 sweepFortCaptures), a port ma funkcję apply_fort_capture_by_occupation (fort_territory.rs:134). Wywołaj ją w ścieżce zwycięstwa w bitwie w polu i dodaj test (web rozstrzyga, bez pytania). Obóz barbarzyńców zostaje nazwaną luką (poz. 8).
3. Nazwy plików p6_marsz_bitwa* i identyfikatory istniejącego portu w ostrzeżeniach i18n zostają (to nie wada). Skrypt wektorów K3 poza CI zostaje jako uwaga dla integratora.
4. Na końcu: pełny test silnika, testy klienta, clippy, fmt, node tools/bramki-przed-push.mjs --base <dołączony wip>. Logów nie commituj.
