STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 3/10, rola: Final Control
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

- Badany stan: `20d9b8414faa623affb172f763f19822e85c8854` (gałąź `claude-wip/d2-podpowiedzi-r3`), świeży worktree odłączony, usunięty na końcu.
- Zakres review: `cff160a02de5ea6450b571f2832d9d75fceab182` (baza zakresu wg DOPISKU RUNDA 3). Baza izolacji `84bef02256986285d7963ea759a5a1bac8b1e146` jest przodkiem stanu.
- Allowlista: 32 pliki zmienione względem cff160a02, wszystkie w allowliście (`runs/R-CLAUDE-R3D-…/**`, `locales/{pl,en}/map-hint.ftl`, `src-tauri/frontend-v2/**`, `src-tauri/src/gpu3d/{map_click,mod,runtime}.rs`, `gpu3d/hint.rs`, `gpu3d/testdata/**`). Poza allowlistą: 0.
- `gra/`: 0 zmian. `src-tauri/src/lib.rs`: 0 zmian względem cff160a02 (bridge_contract nie jest wymagany w tym zakresie).
- `git diff --check cff160a02de5ea6450b571f2832d9d75fceab182 HEAD`: OK.
- Ostatni commit tematu w stanie: `20d9b8414f` (korekta wpisu o wip w obronie). Nie commitowano niczego w tej roli; nie poprawiano kodu.

## TESTY

Pomiary Final Control (wszystko na 20d9b8414f):

1. `node --test` na jawnej liście (w `src-tauri/frontend-v2`, z symlinkiem node_modules): `src/battlePanels/page.hint.test.mjs page.test.mjs page.layer.test.mjs page.minimap.test.mjs`: tests 36, pass 36, fail 0.
2. `RUSTUP_TOOLCHAIN=1.100.1 cargo test --locked --features gpu3d --lib -- gpu3d::hint gpu3d::map_click` (pod `flock cargo.lock`, `timeout 900`): `test result: ok. 43 passed; 0 failed; 0 ignored; 392 filtered out`. W tym `gpu3d::map_click::tests::a_refused_click_reaches_the_window_over_the_map`, `a_refused_first_city_says_why`, `a_refused_march_says_why`, `a_refused_attack_says_why`, `the_last_message_wins_and_a_silent_click_keeps_it`.
3. `cargo fmt --all -- --check`: exit 0.
4. `node tools/i18n/check-new-code-en.mjs --base cff160a02de5ea6450b571f2832d9d75fceab182 --head HEAD`: exit 0, `new-code-en: 0 hit(s); 10 warning(s)`. Ostrzeżenia: `page.hint.test.mjs:30`, `hint.rs:79,109,111,306,307,308`, `map_click.rs:695,2853,2854`.
5. Usunięte nazwy testów względem cff160a02: 0 w `map_click.rs`, `mod.rs`, `runtime.rs`, `battle_panels.rs`, `panel_window.rs`, `page.test.mjs`, `page.layer.test.mjs`, `page.minimap.test.mjs`.
6. Pary PL/EN kluczy `mh-*`: 20 i 20, równe. Brak klucza użytego w kodzie, którego nie ma w `pl/map-hint.ftl`.

Nie uruchomione przez Final Control (poza zakresem tej roli lub zbyt kosztowne pod wspólnym lockiem): `cargo clippy` (z cechą i bez), pełny `cargo test --lib`, `npm run typecheck`, `npm run check`, `harness:i18n`, `harness:i18n:mutate`, `tools/bramki-przed-push.mjs`, mutacja testu. Raport Operatora podaje ich wyniki; FC ich nie zweryfikował.

## KRYTERIA KOŃCA (K1)

Źródło kryteriów: `00-dispatch.md` w `d6812b847d` (sekcja KRYTERIA KOŃCA, pkt 1-5) oraz DOPISEK RUNDA 3/10 (w tym pliku nie ma dopisków z rund 1 i 2). Pkt 1 mierzony tylko w zakresie istnienia pliku: katalog raportów nie był czytany (zakaz zakresu FC).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 `tabela-podpowiedzi.md`: przypadek → web (plik:linia, tekst, czas) → port przed/po → ZROBIONE/RÓŻNICA/BRAK ŹRÓDŁA | `git cat-file -e HEAD:…/tabela-podpowiedzi.md`: istnieje. Treść nieoceniona (katalog raportów poza zakresem FC). | NIE ZMIERZONO (treść); istnienie spełnione |
| K1.2 Teksty PL identyczne z web | Porównanie 20 kluczy `pl/map-hint.ftl` z literałami web @07d2fbd72: `main.ts` 16447, 31233, 31249, 31268, 31273, 31491, 31513, 32387, 32543, 32575, 32691, 32693, 32697; stałe `gra/src/game/cities.ts:1283-1307`, `first-player-city.ts:7`, `army-stack-limit.ts:222`, `planned-march.ts:399,411,523`. Zgodne: wszystkie poza gałęzią „Marsz wstrzymany:” (poniżej). | NIESPEŁNIONE (1 gałąź: fog, `main.ts:31469`) |
| K1.3 EN przez locales | Pary kluczy pl/en równe (20/20). Brak brakującego klucza w kodzie. | SPEŁNIONE |
| K1.4 Komunikat nad oknem 3D, bez przechwytywania kliknięć i klawiszy, bez fokusu, znika po czasie, drugi zastępuje pierwszy | `node --test` page.hint.test.mjs: „takes no mouse” (pointer-events:none, brak focusu, tabIndex -1, brak przycisków), „a second message takes the place…”, „a battle takes the message away”: wszystkie zielone. Pomiar na poziomie DOM, nie wizualny. | SPEŁNIONE (poziom testów DOM) |
| K1.5 Zrzuty Chromium: port i web obok siebie, dwa rozmiary, różnice wypisane | Istnienie 4 plików PNG w `zrzuty/`: tak. Zawartość i różnice nieocenione (katalog raportów poza zakresem FC). | NIE ZMIERZONO (treść) |
| K1.6 Test przez prawdziwą pętlę okna i silnik (odrzucony klik → komunikat) | `cargo test … gpu3d::map_click` → `a_refused_click_reaches_the_window_over_the_map` ok (43/43). | SPEŁNIONE |
| K1.7 Test czerwienieje po cofnięciu (mutacja) | Mutacja nie wykonana przez FC w tej rundzie (koszt kompilacji pod wspólnym lockiem). | NIE ZMIERZONO |
| K1.8 Istniejące testy nie usunięte ani nie osłabione | Usunięte nazwy testów: 0 (8 plików). Zmiany w `mod tests` map_click.rs dotyczą importów; treść istniejących testów nie była badana semantycznie. | SPEŁNIONE (nazwy); osłabienie: CZĘŚCIOWO |
| K1.9 Bramki zielone | Zmierzone przez FC: fmt OK, diff-check OK, node --test 36/36, KOD-EN exit 0, cargo test subset 43/43. Niezmierzone: clippy, pełny --lib, tsc, npm run check, harnessy i18n, bramki-przed-push. | CZĘŚCIOWO |
| BRAMKI/zakres: allowlista, gra/ nietknięte, bez zmian lib.rs | 32/32 plików w allowliście; `gra/`: 0; `lib.rs`: 0. | SPEŁNIONE |
| Bez natywnego uruchamiania Tauri | Brak śladu w tej roli; nie da się zmierzyć z zewnątrz. | NIE ZMIERZONO |
| Reguła przeciw samooszukiwaniu (natywne okno, Windows) | Dotyczy wpisu w raporcie Operatora, nie mierzalne przez FC. | NIE ZMIERZONO |

Kryteria niespełnione: K1.2 (gałąź fog). Kryteria nie zmierzone z powodu zakresu: K1.1, K1.5 (treść), K1.7, natywne.

## OBJECTIONS (rozstrzygnięcia)

Zarzut 1 (raport 18-operator-r3.md, „z wip, nie z tematu” dla map_click.rs:2853-2854): **NAPRAW** (korekta raportu). Teza FAŁSZYWA.
- `git blame -L 2850,2858 20d9b8414f -- src-tauri/src/gpu3d/map_click.rs`: linie 2853-2854 pochodzą z `9082fa6235` (commit na gałęzi tematu, cofnięcie `21268a3f12`).
- `9082fa6235` nie jest przodkiem `cff160a02de` ani `84bef02256`.
- `git show cff160a02de:src-tauri/src/gpu3d/map_click.rs | grep brak_ruchu|obce_miasto`: brak trafień. Linie nie istniały w wip, więc nie są „z wip”.
- Checker KOD-EN też traktuje je jako linie własnych commitów (ostrzeżenia `map_click.rs:2853`, `:2854`).

Zarzut 2 (nit: polskie identyfikatory `texts.brak_ruchu`, `texts.obce_miasto` w map_click.rs:2853-2854; 2855 poza checkerem): **NAPRAW** (opcjonalnie; NIE blokuje integracji). Zarzut prawdziwy: checker zwraca ostrzeżenie, a identyfikatory są polskimi słowami. Nie są to nazwy testów. Nie zalecam zmiany na angielskie nazwy: `texts.*` to pola danych silnika (`ruch_jednostek_params().marsz.teksty`, `hint.rs`), więc zmiana nazwy wymaga zmiany struktury danych. Właściwa droga: `// i18n-allow: <powód>` w tej samej linii. Taki wariant był w `21268a3f12` i został cofnięty w `9082fa6235`; FC nie zna powodu cofnięcia (nie czytał raportów). Decyzja po stronie Obrony, z uzasadnieniem.

## USTALENIA DODATKOWE (poza zarzutami)

A. Gałąź „Marsz wstrzymany:” (fog) nie jest obsłużona. Web: `main.ts:31469-31471` — dla `stopReason === 'fog'` komunikat `'Marsz wstrzymany: ' + detail`, 3500 ms. Port: `rust-port/engine/src/domain/playable_movement.rs:519` emituje prefiks „Marsz wstrzymany: ” dla fog, ale `hint.rs` `Hint::of_march_stop` robi `strip_prefix("Marsz przerwany: ")`, więc dla fog zwraca `None` i komunikat nie pojawia się. Brak klucza ftl dla tego prefiksu. Dosiągalności z kliknięcia NIE zweryfikowano w tej rundzie; to ustalenie wymaga odpowiedzi Operatora/Obrony (osiągalne → brakująca gałąź; nieosiągalne → udokumentować w tabeli K1.1 jako BRAK ŹRÓDŁA/NIEOSIĄGALNE). Wpływ: K1.2 niespełnione.

B. Ostrzeżenia KOD-EN poza zarzutem 2 (`hint.rs:79,109,111,306,307,308`, `map_click.rs:695`, `page.hint.test.mjs:30`): ten sam typ (polskie słowa w kodzie), nieblokujące. Raport Operatora ich nie wymienia; Obrona powinna je uwzględnić w tej samej korekcie albo zaznaczyć jako świadomą decyzję.

C. Zgodność wartości z web (sprawdzone i zgodne): czasy 2500 (found), 3500 (march no route, stopped, city hidden, enemy, no movement, target hidden), 3800 (foreign city, stack limit), 4000 (besieges). Przypadek `main.ts:16454` (3000 ms) jest nieosiągalny z klikania, bo `tryFoundPlayerCityAt` wywoływane jest po `fc.ok`; port używa 2500 zgodnie z `:16447`/`:32501`.

D. Różnice świadome i udokumentowane w kodzie: z-index stały 320 (web dynamiczny 320/600/9950/10030 zależnie od menu, paneli i bitwy; port nie rysuje tych okien w tym oknie); `textContent` zamiast `innerHTML`; brak odroczenia zdarzeń końca tury (`shouldDeferEotEvents`). Ostatnią pozycję powinna wskazać tabela K1.1 — tu nie zweryfikowano.

## BLOKADY

Brak blokad procesowych. Stan nie jest gotowy do integracji z powodu zarzutu 1 (fałszywa teza w raporcie) i ustalenia A (gałąź fog, do rozstrzygnięcia przed integracją).

Sprzątanie FC: worktree `/tmp/claude-0/s/463370339795/scratchpad/fc-IEDZI-NAD-MAP3D-20261230-r3` usunięty (`git worktree remove --force`, `prune`); symlink `node_modules` usunięty; `.target` w `/tmp/claude-0/s/463370339795/scratchpad/d2-70/.target` usunięty. Worktree tematu `d2-70` i gałąź `claude-wip/d2-podpowiedzi-r3` nietknięte.

Uwaga o zakresie: FC w trakcie pracy otworzył `18-operator-r3.md` przez `git show` (zanim zastosowano zakaz czytania katalogu raportów). Treść tej rundy nie była wykorzystana poza zarzutem 1, który już ją opisuje. Pliku `20-obrona-r3.md` FC nie czytał.

## RUNDY

3/10 (runda Final Control). Limit 10 rund bez pytania (wg dispatchu). Werdykt wraca do Obrony/Operatora z tym samym ID.

## NASTĘPNY KROK

Obrona r3 → Operator r4 (ta sama gałąź, bez zmian poza wskazanymi): (1) skorygować zdanie o pochodzeniu linii 2853-2854 w raporcie Operatora; (2) rozstrzygnąć gałąź fog (ustalenie A): dodać obsługę prefiksu `Marsz wstrzymany: ` z kluczem ftl pl/en i testem, albo udokumentować nieosiągalność; (3) opcjonalnie `i18n-allow` na 2853-2854 z powodem; (4) zaznaczyć ostrzeżenia KOD-EN z ustaleniem B. Potem ponowny Final Control na tym samym ID, z pełnym pomiarem K1.1 i K1.5 (wymaga treści raportów — do wykonania przez rolę, która je czyta).

Integracja, push i `READY_FOR_DEPLOY`: dopiero po przejściu Final Control i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
