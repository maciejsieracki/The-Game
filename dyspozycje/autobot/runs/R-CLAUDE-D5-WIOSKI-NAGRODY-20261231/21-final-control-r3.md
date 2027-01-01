# 21-final-control-r3 — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).
ZMIANY/COMMIT: stan badany d50555db51 (gałąź claude-wip/d5-wioski). Baza 8a8d6d0ba0 jest przodkiem HEAD. Zakres diff względem bazy: 12 plików, wszystkie w allowliście (`rust-port/engine/tests/**` oraz katalog runu). Poza allowlistą: 0 plików. `git diff --check` EXIT 0. Final Control nie zmienił kodu ani nie commitował; worktree `fc--WIOSKI-NAGRODY-20261231-r3` usunięty, katalog `.target` usunięty.
RUNDA: 3/10 (Final Control r3, weryfikacja stanu d50555db51)
NASTĘPNY KROK: integracja orkiestratora wg R-PROC-AUTOBOT (bez push/merge/PR tutaj). Przed integracją: decyzja orkiestratora o rozumieniu K1 (patrz niżej, pkt K1 i uwaga 1).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Lista zarzutów w dispatchu: brak. Odpowiedzi na zarzuty: brak. Nie ma numerów do orzekania (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA).

Ustalenia z Final Control r2, które Operator wykonał w rundzie 3, zweryfikowane na faktycznym stanie:
- Pkt 1 (numery ostrzeżeń check-new-code-en): `77, 92, 162, 217` — zgodne z wynikiem `tools/i18n/check-new-code-en.mjs` (EXIT 0, 0 hit, 4 warning).
- Pkt 2 (zakres `checkVillageRewardAt`): `gra/src/main.ts:31794-31972` — w pinie 07d2fbd72 linia 31794 to `function checkVillageRewardAt(...)`, linia 31972 to `    }` zamykające funkcję. Regeneracja `vectors.json` daje plik bajtowo identyczny z committed (cmp OK).

## K1 — tabela pomiarów (kryterium: lista rodzajów nagród z web plik:linia + pokrycie wektorem)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: rodzaje nagród z web (plik:linia) | `git show 07d2fbd72:gra/src/game/villageRewards.ts`: typ `'zloto' \| 'tech' \| 'jednostka'` w linii 26; `pickVillageReward` w liniach 79-87 (wagi 50/30/20, progi). Zgodne z listą w nagłówku `village_rewards_web_vectors.rs`. | spełnione |
| K1b: pokrycie rodzajów nagród wektorem zachowania | `cargo +1.100.1 test --locked --test suite_g06 village_rewards`: 7 passed, 0 failed (w tym `pick_table_follows_pinned_thresholds`, `gold_tech_and_unit_for_era_follow_pinned_formulas`, `exclude_truth_table_matches_pinned_rule`, `spawn_scenarios_follow_pinned_rule`). Gałęzie zachowania w pinie (zloto/tech/jednostka, ruch, wejście gracza/AI) mają wektory dla `villageRewards.ts`. | spełnione (funkcje czyste z `villageRewards.ts`) |
| K1c: gałęzie w `main.ts` (G1-G9) i `villageRewards.ts:200` (G10) | Kotwice w pinie zweryfikowane ręcznie: `main.ts:31862`, `31917`, `31804`, `31643`, `42537`, `43693`, `43644`, `44148`, `44139` oraz `villageRewards.ts:200` — tekst kotwic występuje w tych liniach. Test `web_branch_anchors_cover_every_gap_path` — ok (10 wpisów). Brak wektora zachowania dla G1-G9 (logika w `main.ts`, nieuruchamialna w node). | spełnione wg dopisku D5 (kotwice G1-G10 jako pokrycie); patrz uwaga 1 |

Kryterium niemierzalne w tej rundzie: zachowanie gałęzi G1-G9 (wymagałoby uruchomienia `main.ts`/przeglądarki); nie jest to wymagane przez dopisek D5 ani przez allowlistę, i nie uruchamiano natywnej aplikacji Tauri.

## K2 — różnice port vs web (plik:linia)

| kryterium | pomiar | wynik |
|---|---|---|
| K2a: brak funkcji nagrody w porcie | `git grep -i -E 'village_reward\|villagereward\|pick_village\|hut_reward' d50555db51 -- rust-port/engine/src` — 4 trafienia, wszystkie to flaga/konfiguracja (`mapgen/generate.rs:1204`, `mapgen/params.rs:958`, `playable.rs:437`, `playable.rs:503`); brak logiki pick/gold/spawn/exclude. | spełnione |
| K2b: znacznik braku w porcie | `rust-port/engine/src/domain/playable.rs:510`: `"villageRewardsEnabled:NOT_IMPLEMENTED"` — zgodnie z opisem. | spełnione |
| K2c: naprawa silnika poza tematem | Allowlista: 0 zmian w `rust-port/engine/src`. Zgłoszenie do D6 zgodnie z dispatchem. | spełnione |

## K3 — bramki

| bramka | polecenie i wynik | wynik |
|---|---|---|
| testy wektorowe | `cargo +1.100.1 test --locked --test suite_g06 village_rewards` — 7 passed, 0 failed, EXIT 0 | spełnione |
| mutacja czerwieni | W kopii `vectors.json` zmieniono `"line": 31862` na `31863` (pierwsze wystąpienie, G1). `cargo test ... village_rewards` → `web_branch_anchors_cover_every_gap_path` FAILED (`G1: pinned line`, left Some(31863), right Some(31862)), EXIT 101. Plik przywrócony z kopii, `cmp` OK, `git status` czysty. | spełnione |
| suite_guard | `cargo +1.100.1 test --locked --test suite_guard` — 36 passed, 0 failed, EXIT 0 | spełnione |
| clippy | `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` — EXIT 0 | spełnione |
| fmt | `rustfmt +1.100.1 --edition 2021 --check tests/village_rewards_web_vectors.rs` — EXIT 0 | spełnione |
| generate --check | `python3 rust-port/engine/tests/suites/generate.py --check` — `OK: grupy i Cargo.toml zgodne z generatorem`, EXIT 0 | spełnione |
| regeneracja wektorów | `ESBUILD=<esbuild 0.25.10> node .../gen.mjs <out>` — EXIT 0, `pick=24 gold=15 exclude=24 spawn=6`; wynik bajtowo identyczny z committed `vectors.json` | spełnione |
| git diff --check | `git diff --check d50555db51~3 HEAD` — EXIT 0; `git diff --check 8a8d6d0ba0 HEAD` — EXIT 0 | spełnione |
| check-new-code-en | `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --own-branch claude-wip/d5-wioski` — `0 hit(s); 4 warning(s)`, EXIT 0; ostrzeżenia na liniach 77, 92, 162, 217 | spełnione (ostrzeżenia nieblokujące) |

Uwaga do bramki fmt: Operator i Obrona r2 zapisali „fmt 1.100.1”. Obrona r2 ustaliła, że formatter z toolchainu 1.100.1 raportuje `rustfmt 1.11.0-stable`. Ta etykieta nie zmienia wyniku (EXIT 0), ale nie jest potwierdzeniem wersji formatera; nie jest to wada tej rundy.

## Uwagi (nie wymagają poprawki przed integracją)

1. K1 w ścisłym sensie („każdy rodzaj nagrody pokryty wektorem zachowania”) nadal NIE jest spełnione dla G1-G9: wektory zachowania nie sięgają `main.ts`, a kotwice pilnują tylko dryfu pinu, nie zachowania gałęzi. Dispatch (dopisek D5 po r3) rozstrzyga, że kotwice G1-G10 wystarczają do K1, i ten dopisek uwzględniono. To jest decyzja orkiestratora, nie pomiar; zapisuję ją jako „DO DECYZJI CZŁOWIEKA” w zakresie interpretacji K1 (patrz pkt 1 w tabeli K1c), bez wpływu na wynik PASS-WITH-NOTES.
2. Testy pisane ręcznie (`expected_pick`, `expected_exclude`, `spawn_reference`) nie są generowane z pinu; generator sprawdza tylko kotwice. Opisane w nagłówku pliku, zgodne z kodem.
3. Brak zmian w `gra/`, `src/`, `docs/`, `WERSJE.md`; brak merge, PR, push. Deploy/push: NIE WYKONANO.

## RUNDY

3/10. Poprzedni werdykt: Final Control r2 (ustalenia 1-2 do naprawy, 3 do decyzji orkiestratora). Obecny werdykt: PASS-WITH-NOTES, defenseNeeded=false.
