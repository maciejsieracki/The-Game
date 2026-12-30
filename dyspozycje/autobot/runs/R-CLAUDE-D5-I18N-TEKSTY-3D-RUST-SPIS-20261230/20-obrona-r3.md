# 20 — Obrona, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy. Ta runda: odpowiedź na zarzuty 1–3 Evaluatora r3.
ZMIANY/COMMIT: Gałąź claude-wip/d5-teksty-3d, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-3d, baza ff8bec952de948805edb4fbc75f5aa73308ce2f3. Allowlista: wyłącznie katalog runu. Zmienione: `SPIS.md`, `skan-teksty.py` (skan v5), `lexicon.txt` (+7 słów), nowy `buduj-wiersze-r3.py` (przelicza tabele i liczby), nowy `20-obrona-r3.md`. Zero zmian w kodzie Rust i w `gra/`. Pliki `11-evaluator-r1.md` i `17-final-control-r2.md` są nieśledzone w worktree i NIE są dodawane do commita. SHA commita: pole `commit` wyniku (raport jest częścią tego commita).
TESTY:
- `python3 -I skan-teksty.py renderer/src` → 179; `client/src` → 1; `engine/src` → 1024 (z `rust-port/`).
- `buduj-wiersze-r3.py` (bez `--zapisz` i z `--zapisz`): `MISSING_IN_SCAN` 0; tabela A 180 wierszy, tabela B 1024 wierszy; razem 1204 = liczba linii skanu 1204 (w skanie 2 powtórzone linie w `engine/src`, zgodnie z tabelą).
- Liczby z §Liczby wyliczono skryptem z tabel i sprawdzono niezależnym parsowaniem pliku: wiersze 1204, NIE TEKST GRY 106 w pliku.
- Wszystkie lokalizacje cytowane w zarzucie 1 mają wiersz w tabeli (sprawdzone `grep` po pliku SPIS.md).
- `git diff --check`: czysto. `git status`: zmiany tylko w katalogu runu.
- Cargo i npm nie uruchamiano: runda nie zmienia kodu. Nie uruchamiano natywnej aplikacji Tauri.
BLOKADY:
1. Kompletność polskich tekstów bez diakrytyków NIE jest dowiedziona (§Metoda, OGRANICZENIE). Skan łapie (a) diakrytyki, (b) `pl_words`, (c) `lexicon.txt`, (d) słowa funkcyjne FW, (e) słownik PL z `locales/pl` bez słów z en_US i z `locales/en`. Polskie słowo spoza tych zbiorów bez diakrytyku nie jest łapane. W kandydatach są też literały angielskie łapane przez (e); mają widoczność mechaniczną i wymagają klasyfikacji językowej w etapie 2.
2. Zarzut 3: wpisy `UNIT_MODEL_TABLE` (58 wierszy) oznaczono NIEROZSTRZYGNIĘTE, nie potwierdzono ich wyjścia na ekran. Sprawdzono `renderer/src/map_units/token.rs`: nie wyświetla `as_str()` ani nazwy typu. Pełny łańcuch nie został prześledzony.
3. Widoczność 80 nowych wierszy (945–1024) jest mechaniczna (1 skok, funkcja otaczająca + pierwsze odwołanie), zgodnie z dopiskiem dispatchu. Nie jest to dowód widoczności.
4. Przydział działów (D2 dla `client`, D3/D4/D6 dla silnika zamiast D1/D2/D6 z dispatchu) nadal do decyzji orkiestratora.
5. SHA w dispatchu (`9744e18b1bef…`) to commit r1, nie HEAD gałęzi. Poza zakresem obrony. HEAD przed commitem tej rundy: `ff8bec952de948805edb4fbc75f5aa73308ce2f3`.
6. Odstępstwo od dispatchu: trailer `Co-Authored-By` ustawiono na `Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z linią atrybucji systemu (jak w commicie operatora r3). Dispatch podawał `Claude <noreply@anthropic.com>`. Orkiestrator może to skorygować.

RUNDY: 3/10
NASTĘPNY KROK: Evaluator r3 (ponownie): (a) kompletność skanu v5 wobec polskich literałów bez diakrytyków, zwłaszcza spoza FW, VOC i `lexicon.txt`; (b) reguła KLUCZ (25 wpisów) i reguła UNIT_MODEL_TABLE (58 wpisów NIEROZSTRZYGNIĘTE); (c) liczby §Liczby względem tabeli. Następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora r3

1. PRZYJMUJĘ — skan v5 (`skan-teksty.py`): dodano słowa funkcyjne FW (`nie, jest, wymaga, zbyt, brak, juz, istnieje, moze, …`), słownik PL projektu VOC (tokeny z `locales/pl`, których nie ma w `/usr/share/hunspell/en_US.dic` ani w `locales/en`), oraz 7 słów do `lexicon.txt` (`zly, pary, blokada, klucz, przemarszu, wojskowy, dopracowania`). Dowód: skan v4 dawał 996 kandydatów w `engine/src`, skan v5 daje 1024. Wszystkie lokalizacje z zarzutu mają wiersz w tabeli B, numery 945–1024: `diplomacy.rs` 3438, 3488, 3592, 3634, 3668, 3723, 3832, 3841, 3865, 3875, 3898, 3906; `diplomacy_nap_trust.rs` 156, 175, 195; `diplomacy_locks.rs` 105, 247; `playable.rs` 3660, 3700; `dto_bridge.rs` 87, 89 (plik to `engine/src/domain/dto_bridge.rs`; ścieżka `engine/src/bridge/dto_bridge.rs` z zarzutu nie istnieje); `turn_war_inputs.rs` 140, 492; `turn_war_dipl_steps.rs` 726; `render_frame.rs` 215; `civ_names.rs` 261; `map_view.rs` 83; `city_capture_apply.rs` 470; `siege_tactics_loop.rs` 2429, 2444, 2447, 2450, 2453, 2456; `siege_transfer.rs` 60, 92, 98, 109, 115, 177, 199. Liczby przeliczone w §Liczby. Brak zarzutu o `Ograniczenie`: zostaje jawnie opisane (§Metoda), kompletność nie jest zamknięta.

2. PRZYJMUJĘ — reguła 2 w §Metoda: literał będący argumentem `.get(...)`, `.get_mut(...)`, `.contains_key(...)`, `.remove(...)`, `.entry(...)` to klucz danych, NIE TEKST GRY. Skan oznacza klasę `KLUCZ`; 25 wpisów przeklasyfikowano (kolumna widoczności `NIE TEKST GRY (klucz danych: …)`, „jak powstaje” `- (nie tekst gry)`, klucz `-`). Dowód: `engine/src/domain/economy_city_terrain.rs:172`, `.get("Teren")` — wiersz 579 SPIS.md, widoczność NIE TEKST GRY. Liczby przeliczone: NIE TEKST GRY 106, tekst 1098.

3. PRZYJMUJĘ (oznaczenie) — `routing.rs:707–800` (`UNIT_MODEL_TABLE`, 58 wierszy z polskimi nazwami w kluczach) nie są już NIE TEKST GRY, tylko NIEROZSTRZYGNIĘTE (`wpis UNIT_MODEL_TABLE, routing.rs:707–800; klucz dopasowania model_for; wyjście do ekranu nie potwierdzone`). Reguła 1 zawężona do `has()`, `==` i `norm_name` poza tabelą. Dowód na brak potwierdzenia wyjścia: `renderer/src/map_units/token.rs` nie wyświetla `as_str()`, a pełny łańcuch nie jest prześledzony, więc wpisy zostają NIEROZSTRZYGNIĘTE zgodnie z propozycją zarzutu.

## Uwagi do wykonania

- Przy regeneracji wykryto błąd własnego skryptu `buduj-wiersze-r3.py` (zapis tylko nowych wierszy, bez zapisu reklasyfikacji). Naprawiono przed commitem: zmienione istniejące wiersze są zapisywane w miejscu. Dowód: wiersz 579 po poprawce ma klasę NIE TEKST GRY.
- Wiersze dopisane w tej rundzie: 80 (numery 945–1024). Ich widoczność, klucze i parytet są mechaniczne (§Metoda).
