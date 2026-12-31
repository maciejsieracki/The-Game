# 16-obrona-r2 — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).
RUNDA: 2/10 (obrona na zarzuty Evaluatora r2, 15-evaluator-r2.md; ta sama gałąź i to samo ID)
COMMIT KODU: 888c0432f959d396c6f44e0f9e34be36a4c5f393 (claude-wip/d5-wioski; baza kodu 182a532dd8)

## Zarzuty i odpowiedzi

1. PRZYJMUJĘ (poprawka wykonana), K1 nadal NIE spełnione w sensie wektorów zachowania.
   Poprawka: kotwice tekstowe pięciu wymienionych gałęzi oraz pozostałych luk G1-G10 w `gen.mjs`.
   - `rust-port/engine/tests/village_rewards_web_vectors/gen.mjs:` tablica `webAnchors` (G1-G10). Każda kotwica musi występować w pinie DOKŁADNIE raz i w podanej linii; inaczej EXIT 2. Sprawdzane są też `villageRewards.ts:200`. Kotwice są zapisywane do `vectors.json` jako klucz `anchors`.
   - Dowód zapisu: `vectors.json` +62 linie, same dodania (`git diff --stat`), `pick=24 gold=15 exclude=24 spawn=6` bez zmian.
   - Test `rust-port/engine/tests/village_rewards_web_vectors.rs`, funkcja `web_branch_anchors_cover_every_gap_path`: wymusza 10 wpisów G1-G10, plik, linię i niepusty tekst. Wynik: `7 passed; 0 failed`.
   - Mutacja M3: w kopii `vectors.json` linia G7 zmieniona z 43644 na 43645 → `web_branch_anchors_cover_every_gap_path` FAILED (`G7: pinned line`, left Some(43645), right Some(43644)), EXIT 101; plik przywrócony z kopii, `cmp` potwierdza.
   - Wpis w tabeli pokrycia: `10-operator-r1.md`, tabela K1, wiersze G1-G10 (każdy z kotwicą).
   - Granica tej poprawki: kotwica pilnuje dryfu pinu, NIE zachowania gałęzi. G1-G9 leżą w `main.ts`, którego nie da się uruchomić w node; wyciągnięcie ich do `villageRewards.ts` to zmiana w `gra/`, poza allowlistą. Dlatego K1 w sensie „każdy rodzaj nagrody pokryty wektorem” pozostaje CZĘŚCIOWE.
   - DO DECYZJI CZŁOWIEKA (orkiestrator): czy kotwice tekstowe G1-G9 wystarczają jako pokrycie K1, czy zakres tematu ma zmienić się (np. wyciągnięcie gałęzi do `villageRewards.ts` w osobnym temacie, zgodnie z zapisem dispatchu „jeśli to za mało, K1 zostaje FAIL i zakres zmienia orkiestrator”). Obrona nie rozstrzyga tego sama.

2. PRZYJMUJĘ. Jedna lista luk, ta sama w nagłówku pliku i w raporcie operatora (`10-operator-r1.md`, tabela K1 i „Stan K1”). Lista (plik:linia w pinie 07d2fbd72):
   - G1 `gra/src/main.ts:31861-31863` fallback złota bez aktywnych badań (kotwica `main.ts:31862`);
   - G2 `gra/src/main.ts:31916-31917` fallback złota bez miejsca/jednostki (kotwica `main.ts:31917`);
   - G3 `gra/src/main.ts:31794`, `31804` gałęzie `ownerId` 0 vs >0 w `checkVillageRewardAt` (kotwica `main.ts:31804`);
   - G4 `gra/src/main.ts:31643` wejście gracza na ścieżkę marszu;
   - G5 `gra/src/main.ts:42537` wejście AI / miasta-państwa;
   - G6 `gra/src/main.ts:43693` odkrycie chatki przez zwiadowcę;
   - G7 `gra/src/main.ts:43644` wejście gracza po animacji ruchu;
   - G8 `gra/src/main.ts:44148` wejście gracza, pojedynczy heks;
   - G9 `gra/src/main.ts:44139` wejście gracza po ruchu bez animacji;
   - G10 `gra/src/game/villageRewards.ts:200` miasto obce (`canUnitOccupyCityHex`); `gen.mjs:192` przekazuje `cities: []`.
   Stan przed poprawką: nagłówek nie miał G4, G5, G9; tabela operatora r1 nie miała wierszy G3, G9, G10 (G2 była tylko w wierszu jednostki). Teraz obie listy są identyczne.
   Dowód: `grep -n "G[0-9]" rust-port/engine/tests/village_rewards_web_vectors.rs` (nagłówek, linie 24-44) oraz `grep -n "G[0-9]" dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/10-operator-r1.md`.
   Uwaga, nowe ustalenie: lista z rundy 1 pominęła też `main.ts:44139` (G9), które znalazłem przy weryfikacji pinu. Dodane.

3. PRZYJMUJĘ (zapisane jawnie), z ustaleniem faktycznym. Sprawdzone w tej rundzie:
   - `rustc +1.100.1 --version` → `rustc 1.100.1 (20ddd0171 2026-11-25)`;
   - binarka `/root/.rustup/toolchains/1.100.1-x86_64-unknown-linux-gnu/bin/rustfmt --version` → `rustfmt 1.11.0-stable (20ddd01716 2026-11-25)`;
   - `rustfmt +1.100.1` (rustup run) → to samo `1.11.0-stable`.
   Wniosek: formatter dostarczany z toolchainu 1.100.1 w tej maszynie sam zgłasza 1.11.0. Nie jest to shim. Etykieta „fmt 1.100.1” nie jest więc potwierdzona przez wersję formatera; zapisane w `10-operator-r1.md` i `14-operator-r2.md`. Wynik `rustfmt --edition 2021 --check` na pliku testu: EXIT 0 (po ręcznym zawinięciu jednej asercji w `web_branch_anchors_cover_every_gap_path`, rustfmt zgłosił dokładnie tę różnicę; po poprawce 0 różnic).

4. PRZYJMUJĘ. Jedna aktualna liczba: `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --own-branch claude-wip/d5-wioski` → `new-code-en: 0 hit(s); 4 warning(s)`, EXIT 0. Ostrzeżenia (wszystkie nieblokujące): `village_rewards_web_vectors.rs:69` (komentarz `jednostka`), `:84` (literał `"jednostka"`), `:154` (literał `"jednostka"` w tabeli), `:209` (`u.jednostka`). W `10-operator-r1.md` i `14-operator-r2.md` wpisana liczba 4. Liczba 3 z rundy 1 dotyczyła wcześniejszego stanu kodu.

## Zmiany w tej rundzie (allowlista: rust-port/engine/tests/**, katalog runu)

- `rust-port/engine/tests/village_rewards_web_vectors/gen.mjs` (kotwice G1-G10, zapis `anchors`);
- `rust-port/engine/tests/village_rewards_web_vectors/vectors.json` (klucz `anchors`, reszta bez zmian);
- `rust-port/engine/tests/village_rewards_web_vectors.rs` (nagłówek z jedną listą G1-G10, test `web_branch_anchors_cover_every_gap_path`, zawinięcie asercji);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/10-operator-r1.md` (tabela K1, status K1, liczba ostrzeżeń, uwaga o rustfmt);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/14-operator-r2.md` (uwaga o rustfmt);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/16-obrona-r2.md` (ten raport).
Nie zmieniano: `gra/`, `src/`, `docs/`, `WERSJE.md`, `tests/suites/g06.rs`, `Cargo.toml`. Pliki `11-evaluator-r1.md` i `15-evaluator-r2.md` są nieśledzone i nie są częścią tej poprawki (nie dodawane do commita).

## TESTY

Środowisko: `CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-wioski/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`; `cargo +1.100.1` (rustc 1.100.1); node v22.24.0; esbuild 0.25.10 (katalog narzędzi poza repo).

- Regeneracja: `ESBUILD=<esbuild 0.25.10> node rust-port/engine/tests/village_rewards_web_vectors/gen.mjs rust-port/engine/tests/village_rewards_web_vectors/vectors.json` — EXIT 0, „pick=24 gold=15 exclude=24 spawn=6”, `anchors` = 10 wpisów (wszystkie kotwice znalezione jednoznacznie w pinie na podanych liniach).
- `cargo +1.100.1 test --locked --test suite_g06 village_rewards` — 7 passed, 0 failed (w tym nowy `web_branch_anchors_cover_every_gap_path`), EXIT 0 (kompilacja 3m45s real, 6m57s user).
- `cargo +1.100.1 test --locked --test suite_guard` — EXIT 0 (w łańcuchu z `&&`; wynik końcowy łańcucha EXIT_ALL 0).
- `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` — EXIT 0, 0 ostrzeżeń.
- Mutacja M3 (opisana w pkt 1): FAILED, EXIT 101; przywrócono, `cmp` OK.
- `python3 rust-port/engine/tests/suites/generate.py --check` — OK, EXIT 0.
- `git diff --check` — EXIT 0.
- `rustfmt --edition 2021 --check` (binarka toolchainu 1.100.1, plik testu) — EXIT 0 (wersja formatera 1.11.0, zob. pkt 3).
- `check-new-code-en` — 0 blokujących, 4 ostrzeżenia nieblokujące, EXIT 0 (pkt 4).
- Nie uruchamiano suite_g08 (zmiana nie dotyka g08); nie uruchamiano natywnej aplikacji Tauri; `gra/` nie zbudowane ani nie zmienione; `npm run build/dev` nie uruchamiano.

## BLOKADY

- K1 w sensie wektorów zachowania dla G1-G9 nie jest spełnione (pkt 1). Decyzja zakresu: DO DECYZJI CZŁOWIEKA (orkiestrator).
- Naprawa silnika (checkVillageRewardAt w porcie, brak funkcji nagrody z wioski) poza zakresem, zgłoszona do D6 zgodnie z K2 (bez zmian).
- Brak blokad technicznych.

## RUNDY

2/10 (obrona r2). Poprzedni werdykt: Evaluator r2 FAIL (zarzut 1 K1, zarzuty 2-4 nity/spójność).

## NASTĘPNY KROK

Evaluator r3 na commicie 888c0432f959d396c6f44e0f9e34be36a4c5f393 (ten sam temat i gałąź) z jawną decyzją orkiestratora w sprawie zakresu K1 (pkt 1). Bez integracji, bez merge, bez push. Po bramkach usunięto `.target` w worktree tematu (dysk współdzielony).

DEPLOY/PUSH: NIE WYKONANO
