STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 4/10, rola: Operator
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Poprawki z ustaleń Final Control r3 (`21-final-control-r3.md`), baza: `claude-wip/d2-podpowiedzi-r3` @ `20d9b8414f`.

- Allowlista: `src-tauri/src/gpu3d/hint.rs` (komentarz do `Hint::of_march_stop`, bez zmiany kodu), `dyspozycje/.../tabela-podpowiedzi.md`, `dyspozycje/.../22-operator-r4.md`. Poza allowlistą: 0. `gra/`: 0. `lib.rs`: 0. `map_click.rs`: 0 zmian netto.
- Ustalenie 1 (zarzut 1, „z wip”): zarzut FC **PRZYJĘTY, korekta**. Teza z raportu `18-operator-r3.md` była fałszywa. Dowód: `git blame -L 2853,2854 src-tauri/src/gpu3d/map_click.rs` na `20d9b8414f` wskazuje `9082fa6235` (revert), a ten revertuje `21268a3f12`. Linie `stopped(&texts.brak_ruchu)` i `stopped(&texts.obce_miasto)` weszły w `d401bf7c29` (r1 tego tematu, subject „r1: komunikaty po odrzuconym kliknięciu nad mapą 3D”). `git merge-base --is-ancestor d401bf7c29 cff160a02de` → NIE; `... d401bf7c29 d6812b847d` → TAK. `git show cff160a02de:src-tauri/src/gpu3d/map_click.rs | grep -c "brak_ruchu\|obce_miasto"` → 0. Zdanie „z wip, nie z tematu” w `18-operator-r3.md` jest NIEPRAWDZIWE i obowiązuje ta korekta: linie są linie tematu.
- Ustalenie 2 (zarzut 2, nit, `i18n-allow` na 2853-2854): **nie wprowadzono**. Powód: checker `tools/i18n/check-new-code-en.mjs` dispensuje wyłącznie trafienia blokujące (`if (verdict.severity === 'block' && ...)`, linie 1262-1276); ostrzeżenia nie są dispensowane (komentarz w kodzie checkera: „A warning needs no dispensation”). Znacznik `i18n-allow` na linii ostrzeżenia nic by nie zmienił, co potwierdza wynik na `hint.rs:79`, który ma znacznik i mimo to jest w ostrzeżeniach. Nazwy `texts.*` zostają (pola danych silnika, `ruch_jednostek_params().marsz.teksty`). Ostrzeżenia są nieblokujące; zmiana nazw wymagałaby zmiany `rust-port/engine` (poza allowlistą D2).
- Ustalenie 3 (gałąź fog, `main.ts:31469-31470`, prefiks „Marsz wstrzymany: ”): **rozstrzygnięte jako NIEOSIĄGALNE w porcie, udokumentowane** (wariant „udokumentować” z FC). Dowód:
  - web: `planned-march.ts:422` ustawia `stopReason = 'fog'` tylko przy `fogLimited`;
  - port: `PathTurnPlan.fog_limited` jest zawsze `None` w kodzie produkcyjnym (`pathfinding.rs:2013, 2150, 2226`); `apply_fog_to_path_plan` (`pathfinding.rs:2027-2038`) zwraca plan bez zmian (C-RUCH-Q1=B); w całym `rust-port` i `src-tauri` nie ma `fog_limited: Some(` ani innego ustawienia na `true` poza testami;
  - jedyne miejsce, gdzie port zwraca `MarchStopReason::Fog` (`pathfinding.rs:2532-2533`), jest za warunkiem `fog_limited == Some(true)`, więc nieosiągalne;
  - zmiany w kodzie: komentarz w `hint.rs` (`of_march_stop`) mówi to wprost i odsyła do tabeli; wpis w `tabela-podpowiedzi.md` (tabela „Gałęzie nieosiągalne”, wiersz `:31469-31470`, status BRAK ŹRÓDŁA / NIEOSIĄGALNE). Usunięto też błędny wiersz z tabeli „poza zakresem”, który twierdził, że gałąź fog nie dotyczy kliknięć.
  - Dodatkowy wymóg na przyszłość (w tabeli): gdyby silnik ustawił `fog_limited`, trzeba dopisać klucz ftl pl/en i test.
- Ustalenie 4 (ostrzeżenia KOD-EN, nieblokujące): **wszystkie 10 ostrzeżeń wyjaśnione, bez zmiany kodu**. Lista z checkera i klasyfikacja:
  - `hint.rs:79` (literał „Zbyt blisko innego miasta”, komunikat silnika, znacznik `i18n-allow` obecny, nadal ostrzeżenie: patrz ustalenie 2);
  - `hint.rs:109, 111, 306, 307, 308` oraz `map_click.rs:2853, 2854` (identyfikatory `texts.brak_trasy`, `texts.brak_ruchu`, `texts.obce_miasto`: pola danych silnika);
  - `map_click.rs:695` (słowo `RuchJednostka` w nazwie typu silnika);
  - `page.hint.test.mjs:30` (fragment kodu web `'/** Awans epoki gracza'` w literale cięcia pinu; znacznik `i18n-allow` jest na tej linii, ostrzeżenie nadal jest).
  Wszystkie to nazwy lub literały z danych silnika i z kodu web, nie nasz tekst UI. Zostają jako ostrzeżenia nieblokujące do decyzji orkiestratora (zob. ustalenie 2).
- Ustalenie 5 (K1.1, K1.5, K1.7 niezmierzone przez FC): pomiary poniżej, w sekcji TESTY.
- Ustalenie 6 (bramki niezmierzone przez FC): zmierzone poniżej.

## TESTY

Wszystko na stanie po tej rundzie (commit poprawki: patrz pole commit w odpowiedzi strukturalnej). Zmiana kodu tej rundy to komentarz, więc wyniki r3 dotyczące kodu pozostają ważne; zmierzono je jeszcze raz.

- `RUSTUP_TOOLCHAIN=1.100.1 cargo fmt --all -- --check`: exit 0.
- `cargo test --locked --features gpu3d --lib` (pod `flock`, `timeout 900`): `test result: ok. 421 passed; 0 failed; 14 ignored`, 444,9 s.
- `cargo clippy --locked --all-targets --features gpu3d -- -D warnings`: exit 0.
- `cargo clippy --locked --all-targets -- -D warnings`: exit 0.
- `bridge_contract`: NIE_ZMIERZONO w tej rundzie (`lib.rs` nie zmieniano od r3; wynik r3: 66 passed).
- Mutacja K1.7: w `map_click.rs` `OnRefusal::March => Hint::of_march(&e.message),` zamienione na `OnRefusal::March => None,` (1 trafienie, potwierdzone `mut-count.txt`). Wynik: `a_refused_march_says_why` FAILED (exit 101, `1 failed`). Po przywróceniu z kopii (`cmp` OK): ten sam test `ok. 1 passed` (exit 0). Test czerwienieje po cofnięciu kodu: K1.7 SPEŁNIONE.
- `node --test` z jawną listą (`src/battlePanels/page.hint.test.mjs page.test.mjs page.layer.test.mjs page.minimap.test.mjs`, w `src-tauri/frontend-v2`): `tests 36, pass 36, fail 0`.
- `npm run typecheck` (tsc): exit 0. `npm run harness:i18n`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base cff160a02de5ea6450b571f2832d9d75fceab182 --head HEAD`: exit 0, `0 hit(s); 10 warning(s)`, wyjaśnienie w ustaleniu 4.
- `git diff --check`: OK.
- K1.5 (zrzuty, `zrzuty/pomiar.json` i 4 pliki PNG): 2 wiadomości (`mh-city-no-route` krótka, `mh-march-foreign-city` długa) × 2 rozmiary okna (1280x800, 640x480). W `pomiar.json` `identicalPixels: true` we wszystkich 4 przypadkach, pozycja, rozmiar i styl (`pe: none`, `z: 320`, font 12px/17.4px) zgodne. Obejrzałem `web-port-640x480-long.png`: po lewej web, po prawej port, tekst i ramka identyczne. Zakres zrzutów to 2 z 20 kluczy; pozostałe pokrywają testy DOM (`page.hint.test.mjs`). To świadome ograniczenie zakresu zrzutów, nie błąd.
- K1.1 (tabela): treść przeczytana w całości. Sprawdzone wiersze 7 (`:31272-31275`), 12, 13, 14, 16, 17 oraz wiersz fog po poprawce; numery linii web dla fog zweryfikowane przez `git show 07d2fbd72:gra/src/main.ts | grep -n` (31469, 31470). Pozostałych linii web nie przeliczałem ponownie w tej rundzie.
- NIE_ZMIERZONO w tej rundzie: `npm run check`, `npm run harness:i18n:mutate`, `node tools/bramki-przed-push.mjs` (r3: exit 2, NIEPEŁNY; kroki Chromium/gpu3d/MSRV/Windows tylko w CI), natywna aplikacja Tauri (zakaz dispatchu). Powód: brak zmiany w frontendzie i locales w tej rundzie; wynik r3 bez zmian w tych plikach.
- Sprzątanie: `.target` w worktree usunięto po bramkach (`rm -rf`); symlink `node_modules` zostaje (ignorowany); worktree tematu nietknięty.

## BLOKADY

Brak blokad technicznych. Decyzje dla orkiestratora / Final Control, poza zakresem Operatora:

1. Ostrzeżenia KOD-EN (10, nieblokujące): zaakceptować jako nieblokujące, albo osobny temat na zmianę nazw pól danych w `rust-port/engine`. Operator nie zmienia checkera ani nie dodaje znaczników bez efektu.
2. Gałąź fog: udokumentowana jako nieosiągalna. Jeśli FC uzna, że trzeba ją obsłużyć mimo to, to osobna zmiana wymagająca klucza ftl pl/en i testu.

Różnica wobec dispatchu (zgłaszam, nie blokuje): trailer `Co-Authored-By` w commicie jest ustawiony na `Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją systemową (zamiast `Claude <noreply@anthropic.com>` z dispatchu), tak jak w r3.

## RUNDY

4/10 (limit 10 rund bez pytania, wg dispatchu).

## NASTĘPNY KROK

Final Control r4 na zakresie `cff160a02de5ea6450b571f2832d9d75fceab182..HEAD` (nowy commit Operatora r4 i `22-operator-r4.md`). Przed FC: zweryfikować korektę zdania w `18-operator-r3.md` (ustalenie 1) oraz decyzje z ustaleń 2 i 4 (orkiestrator). Integracja, push i `READY_FOR_DEPLOY` dopiero po Final Control i osobnej autoryzacji. Operator nie pushuje i nie integruje.

DEPLOY/PUSH: NIE WYKONANO
