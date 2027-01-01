STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231
GOAL: Taran w uderzeniu i katapulta z głazem w locie w ustalonych chwilach wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## Werdykt

Port zgadza się z webem (dane i obraz), a sceny, test danych i bramki przechodzą. FAIL dotyczy samej kontroli: dwa ROI nie mierzą niczego, a README i raport twierdzą inaczej. Poprawka mieści się w testach i README.

## Ustalenia

1. `head@15` (grot taranu 15) jest pusty w obu scenach (`tests/gpu_web_compare/battle_machines.rs:22`, kamera `:42-45`, ROI `:117-126`). Grot chowa się za murem. `WEB_COMPARE_DROP_LABEL=head@15` daje PASS w obu scenach, w medium i high (rc 0). Usunięcie części zmienia w klatce 0 pikseli (recoil) i 5 pikseli, żaden ponad 48 (strike). W `recoil` to właśnie taran 15 jest w pełnym wychyleniu.
2. `stone@12` i `shadow:stone@12` są puste w `battle_machines_recoil` (`battle_machines.rs:29` start 0 ms, `:59` chwila 672 ms). Przy postępie 0.96 głaz jest w całości zasłonięty: usunięcie zmienia 0 pikseli, a `DROP_LABEL=stone@12` daje w `recoil` PASS (medium i high). Czerwony jest tylko `strike`.
3. Twierdzenia niezgodne z pomiarem. `tools/web_compare/README.md:2715-2716` i `:2730-2735` oraz `10-operator-r1.md`: „each stone and its ground shadow” (głaz 13 nie ma ROI cienia w żadnej scenie, `battle_machines.rs:193` pomija go po cichu) oraz „Every one FAILs” (patrz pkt 1 i 2).
4. Tabela animacji w `10-operator-r1.md` jest niepełna. Brakuje strzału katapulty w jednostki (`_doRangedAttack` `battleScene.ts:9179`; `projectileKind` `:1661` daje katapulcie `arrow`, nie głaz; port: `dynamics.rs:142`, akcja `Shot`), wypadu wręcz (`_doMeleeAttack` `:9096`) i marszu (`_doMove` `:8685`). Dyspozycja żądała każdej animacji taranu i katapulty.

Oczekiwana poprawka: przestawić kamerę, planszę albo start głazu 12 (np. 64 ms, do sprawdzenia pomiarem) tak, żeby oba groty i wszystkie głazy były widoczne w obu scenach. `DROP_LABEL` dla `head@11`, `head@15`, `stone@12/13/14`, `arm@12/13/14` ma dawać FAIL w każdej scenie osobno, w medium i high. Warto dodać asercję, że każdy taran ma części `head@`, a każda katapulta części `arm@` (filtr po pozycji lub nazwie może dziś po cichu nie znaleźć nic). Poprawić README i tabelę.

## Zmierzone przez Evaluatora (własny worktree na 0cabb4a79)

| kryterium | wynik |
|---|---|
| zakres diffu względem 68d0f354f | zgodny z allowlistą (workflow, `tests/**`, `tools/web_compare/**`, katalog runu); `renderer/src` bez zmian |
| 1. sceny w dwóch chwilach | 10 scen bitewnych przez `run.sh`, medium i high, rc 0, zero SKIPPED; `strike` 0.27/0.04/0.9928 i 0.13/0.04/0.9954, `recoil` 0.27/0.04/0.9927 i 0.13/0.04/0.9954; po 39 ROI, z zastrzeżeniami z pkt 1-3 |
| ruch po obu stronach | cała klatka strike/recoil (high, ponad 48): web 77146, Rust 77172; obejrzałem klatki: tarany i głazy są w innych miejscach, web i Rust wyglądają tak samo |
| 2. test danych | `battle_machines_web` PASS; `battle_machines_gen.mjs --check` zgodny z pinem; mutanty źródeł czerwone 5/5 (zasięg 0.2, łuk 3.4, taran bez ruchu, brak głazu, obrócone ramię), pliki przywrócone |
| 3. negatywy | `other-moment`, `ram-still`, `stone-still`: FAIL w obu scenach, medium i high; `arm@12/13/14`, `head@11`, `stone@13/14`: FAIL w obu (high); `head@15`: PASS w obu; `stone@12`: PASS w `recoil`; z `BATTLE_DATA=1` porównanie danych w stronie czerwone |
| 4. różnice w rendererze | nie znalazłem żadnej do naprawy |
| 5. dotychczasowe klatki | SHA-256 klatek Rusta, baza kontra commit: medium 101/101, high 101/101 identyczne |
| ramię katapulty bez ruchu | potwierdzone: w pinie nic poza `units.ts` nie odwołuje się do części `kt-*` |
| okno gry | `siege_tests.rs` potwierdza akcje `Ram` i `Boulder`; `gpu3d/battle.rs` `feed` -> `play_until` |

## ZMIANY/COMMIT

Brak (Evaluator nie poprawia i nie commituje). Oceniany commit: `0cabb4a79546b48e3f896f97f673e79ab62f6d16`.

## TESTY

- `cargo test --locked --all-targets`: 872 passed, 0 failed, 2 ignored; z `--features gpu -- --test-threads=1`: 1023 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy -D warnings` (bez cech, z gpu, engine_inputs), `fmt --check` (renderer, engine_inputs), `cargo +1.88 check --features gpu`: rc 0.
- `check-web-compare-high.mjs` rc 0 (103/103); `actionlint` 1.7.12 z shellcheck na `rust-renderer.yml` rc 0; `git diff --check` czysto.
- `check-new-code-en.mjs`: 0 trafień, 5 ostrzeżeń; `web-compare-pin`, `cargo-locked-check`, `msrv-spojnosc`, `rust-lint-coverage`, `rust-testy-po-lint`: zielone.
- Nie uruchomiłem: pełnego `run.sh all` z porównaniem z webem (poza 10 scenami bitewnymi opieram się na identyczności klatek Rusta), całego `bramki-przed-push.mjs`, `src-tauri` i `client` (`src` bez zmian). Aplikacji natywnej nie uruchamiałem.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Obrona / Operator: ustalenia 1-4, potem ponowna ocena.
DEPLOY/PUSH: NIE WYKONANO
