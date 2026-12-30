STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis (etap 1, bez zmian kodu) tekstów po polsku na stałe w rendererze, kliencie i silniku Rust, widocznych w grze EN w 3D (D5 poz. 88). Obrona r2: odpowiedź na zarzuty 1–6 Evaluatora r2 z dowodem i poprawką SPIS.md oraz skan-teksty.py.
ZMIANY/COMMIT: Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-3d`, gałąź `claude-wip/d5-teksty-3d`, baza commitu obrony 9744e18b1bef17b09ae68ba7efd6e1db2e800869. Zmienione pliki (allowlista: katalog runu): `SPIS.md` (tabele A i B przeliczone, §Liczby, §Metoda, §Korekty względem rundy 2, §Wykluczone atrybuty), `skan-teksty.py` (wykluczenie linii `#[...]`), `16-obrona-r2.md` (ten raport). Niedodane: `11-evaluator-r1.md` (nieśledzony, poza commitem jak w r2). Zero zmian w `gra/`, `rust-port/`, `src-tauri/`. SHA commita: w polu `commit` odpowiedzi.
TESTY:
- Skan po poprawce (z `rust-port/`, `python3 -I <worktree>/dyspozycje/.../skan-teksty.py <katalog>`): `engine/src` 369 linii (było 419), `renderer/src` 43, `client/src` 1; `--logi` engine 1 (playable.rs:2868).
- Porównanie zbiorów plik:linia: poprzedni skan engine vs nowy: usunięto 50, dodano 0. Wszystkie 50 usuniętych linii to `#[serde(rename = "...")]` (sprawdzone `sed` po numerze linii; 0 linii `#[` poza serde w engine/src, 0 linii `#[` w renderer/src i client/src).
- Kontrola tabel: 413 wierszy (A 44, B 369), każdy 11 komórek; każdy plik:linia z tabel jest w skanie i odwrotnie (0 brakujących, 0 nadmiarowych).
- Klucze: `grep -n 'tile-improvement-' locales/pl/common.ftl` potwierdza klucze z zarzutu 1 (:62, :66, :70, :71, :72, :73, :74); `tile-resource-ruda_zelaza` (common.ftl:37) i `hctp-ruda-zelaza` (ui-cards.ftl:19) dla capital_labels.rs:86 i :121.
- `git diff --check`: czysto (exit 0).
- Nie uruchomiono cargo ani npm (etap bez kodu). `CARGO_TARGET_DIR` nie użyty, `.target` nie powstał. Worktree tematu nie usunięto.

ODPOWIEDZI NA ZARZUTY EVALUATORA r2:

1. PRZYJMUJĘ — klucze w tabeli A (wiersze 22, 23, 24, 26, 27, 30, 32) poprawione. Dowód: SPIS.md wiersz 22 → `tile-improvement-kopalnia_miedzi`; 23 → `tile-improvement-kopalnia_zelaza`; 24 → `tile-improvement-kopalnia_cyny`; 26 → `tile-improvement-kopalnia_zlota`; 27 → `tile-improvement-oboz_lowiecki`; 30 → `tile-improvement-lodzie_rybackie`; 32 → `tile-improvement-droga_brukowana` (wartości dokładnie równe literałom, `locales/pl/common.ftl:62,66,70–74`). Przyczyna błędu: skrypt przebudowy nie parsował kluczy zawierających `_` (regex `[a-z0-9-]`), więc dopasowywał podciągi innych kluczy. Regex poprawiony na `[a-z0-9_-]`, dopasowanie dokładne. Wiersz 25 (`Kamieniołom`) też ma teraz dokładny klucz `tile-improvement-kamieniolom`.

2. PRZYJMUJĘ — wiersze tabeli B dla `capital_labels.rs:86` i `:121` („Ruda żelaza”): klucz `tile-resource-ruda_zelaza` (`locales/pl/common.ftl:37`) jest na liście jako pierwszy. Dowód: SPIS.md wiersze 349 i 358 → „istniejący: `tile-resource-ruda_zelaza`, `hctp-ruda-zelaza`”. Klucz `tile-resource-ruda` (wartość „Ruda”) nie figuruje. Drugi dokładny klucz `hctp-ruda-zelaza` (`locales/pl/ui-cards.ftl:19`) zostawiony świadomie: też ma wartość „Ruda żelaza”, a kolumna pokazuje wszystkie klucze z dokładną wartością.

3. PRZYJMUJĘ — dopasowanie zmienione z zawierania na dokładne. Kolumna „w locales/pl” ma `tak` (wartość bloku = literał), `podciąg (do potwierdzenia)` (literał tylko w tekście bloku), `nie`, `-` (placeholder). Kolumna klucza: „istniejący” tylko dla `tak`; „podciąg … (do potwierdzenia); proponowany …” dla podciągów. Dowód: SPIS.md §Metoda (bullety „w locales/pl” i „klucz locales”), liczby w §Liczby: dokładne 133, podciąg 22, brak 251 (w tym 84 placeholdery), razem 406. Uwaga: liczba „101 z 157” z zarzutu dotyczy poprzedniej bazy; po usunięciu 50 linii atrybutów i poprawce regexu kluczy `_` wynik to 133 dokładne na 406 wpisach tekstu. Oba czynniki opisano w §Korekty względem rundy 2.

4. PRZYJMUJĘ — linie `#[...]` wykluczono w `skan-teksty.py` (nowa gałąź `if s.startswith('#['): continue`, z uzasadnieniem w docstringu i komentarzu). Dowód: `engine/src` 419 → 369; 50 usuniętych linii to wszystkie `#[serde(rename …)]`, np. `engine/src/data/economy_society.rs:895` (`Źródło / budynek`) i `units_combat.rs:57` (`Jednostka`). Lista 50 linii w SPIS §Wykluczone atrybuty. Liczby przeliczone we wszystkich kolumnach: NIE TEKST GRY 7 (było 13; −7 serde, +1 wiersz 39), tekst 406 (było 450), widoczność NIEWIDOCZNE 60 + NIEROZSTRZYGNIĘTE 346 (było 61 + 389), parytet web: występuje 234 / nie 31 / nieustalony 141, testy: 208 / 57 / 141, klucze 133 / 22 / 251. ODRZUCAM w tej części nic: nie było zarzutu, który wymagałby odrzucenia.

5. PRZYJMUJĘ — wiersz 39 (`renderer/src/battle/siege_towers.rs:422`, `Wieza ({})`) przeniesiony do NIE TEKST GRY jako identyfikator wewnętrzny. Dowód łańcucha: `siege_towers.rs:420–424` — `tower_projectile_kind` buduje `nazwa = format!("Wieza ({})", …)` i przekazuje ją jako zapasowy argument do `projectile_kind(cat, jednostka.unwrap_or(&nazwa))`; `renderer/src/battle/dynamics.rs:142–165` — `projectile_kind` zwraca enum `ProjectileKind` (Pilum/Sling/Javelin/Arrow) po `norm_name` i `contains`; jedyny runtime-owy wywołujący to `client/src/lib.rs:1305` (`tower_projectile_of` → enum). Napis nie jest wyświetlany. Wiersz: `| 39 | … | - (nie tekst gry) | NIE TEKST GRY (identyfikator wewnętrzny …) | … | - | - | - | - |`.

6. PRZYJMUJĘ (fakt), poprawka po stronie orkiestratora — dispatch podaje SHA `9744e18b1b4f1fc8a4a0d1f9d4e4a0a6c0b2d6d1`, który nie istnieje. Faktyczny HEAD tematu: `9744e18b1bef17b09ae68ba7efd6e1db2e800869` (`git rev-parse claude-wip/d5-teksty-3d`). Dispatch nie jest w zakresie Obrony; SPIS podaje poprawny SHA w nagłówku (`poprzednia wersja: commit 9744e18b1bef…`) i w §Korekty względem rundy 2.

BLOKADY:
1. K1 częściowo (bez zmian wobec r2): 346 wpisów (32 renderer/client, 314 engine) ma widoczność rozstrzygniętą na 1 skok i oznaczoną NIEROZSTRZYGNIĘTE; pełny łańcuch do ekranu nieprześledzony (etap 2). Widoczne potwierdzone: 0. Decyzja właściciela z dopisku do dispatchu (1-skokowy dowód w etapie 1) jest w SPIS §Pytanie do decyzji właściciela.
2. Dział client → D2 wstępnie; silnik wg ZADANIA-DZIALOW (D3/D4/D6), dispatch podaje D1/D2/D6 — do potwierdzenia przez orkiestratora.
3. Ograniczenia metody K2 (SPIS §Metoda): polskie słowa bez diakrytyki spoza listy nie są łapane; literały wielowierszowe i `concat!` nie są sprawdzane systematycznie.
4. Parytet: 141 wpisów tekstu bez ustalonego parytetu (placeholder `{…}`, `\u{…}` lub krótki tekst).
5. Plik `11-evaluator-r1.md` pozostaje nieśledzony w worktree; decyzja o dołączeniu należy do orkiestratora.
6. Kolumna „klucz locales” jest propozycją; zapis do `locales/pl` w etapie 2. Klucze z podciągiem wymagają potwierdzenia.
7. Commit trailer: system nakazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano wersję z instrukcji systemowej (Haiku 5.5) i `Claude-Session`; rozbieżność do decyzji orkiestratora.

RUNDY: 2/10 (obrona r2 po zarzutach Evaluatora r2). Ostatni werdykt: FAIL (Evaluator r2, zarzuty 1–6 w tej rundzie).
NASTĘPNY KROK: Evaluator r3 na commicie obrony (ten sam ID): sprawdzić klucze wierszy 22–32 i 349/358, dokładność dopasowania, liczby §Liczby oraz wykluczenie atrybutów w skan-teksty.py. Potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
