# 22 — Operator, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy. Runda 4: naprawa ustaleń 1–6 Final Control r3 (21-final-control-r3.md).
ZMIANY/COMMIT: Gałąź claude-wip/d5-teksty-3d, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-3d. Baza dbfaf6865a01321d0d68dd3917aaf23a618ec077. Punkt wyjścia: HEAD 0c45d143fcfd43ff523a926ca9c6789d5c2ad2c6 (runda 3). Allowlista: wyłącznie katalog runu R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230. Zmienione pliki: `SPIS.md` (przeliczony spis, 1225 wierszy), nowy `buduj-wiersze-r4.py` (przeliczenie rundy 4), nowy `22-operator-r4.md`. Zero zmian w kodzie Rust i w `gra/`. Pliki 11, 17 i 21 (raporty Evaluatora i Final Control) są nieśledzone i NIE są dodawane do commita. SHA commita: pole `commit` wyniku.

TESTY:
- `python3 -I buduj-wiersze-r4.py --zapisz` (z `rust-port/`): `MISSING_IN_SCAN` 0, `KLUCZ_RECL` 25, `NEW` 21 (przy pierwszym przebiegu), w tym 2 wiersze z listy ustaleń 1–2 i 19 wierszy `UNIT_MODEL_TABLE`.
- Powtórny przebieg `buduj-wiersze-r4.py` (bez `--zapisz`): `NEW` 0, `MISSING_IN_SCAN` 0, liczby identyczne jak w SPIS.md (idempotencja).
- Spójność kolumn (skrypt sprawdzający, nie zapisany): 1225 wierszy po 11 kolumn; 106 wierszy NIE TEKST GRY ma `- (nie tekst gry)` w kolumnie „jak powstaje” (0 wyjątków) i `-` w kluczu (0 wyjątków); 36 wierszy `podciąg` (wszystkie tekstowe) ma w kluczu frazę `podciąg … (do potwierdzenia); proponowany: …` (0 wyjątków); `UNIT_MODEL_TABLE` 77 wpisów w `routing.rs:707–800`, wszystkie NIEROZSTRZYGNIĘTE (77/77).
- Liczby po rundzie 4 (§Liczby SPIS.md): wiersze 1225 (tabela A 199, B 1026); NIE TEKST GRY 106 (A 62, B 44); tekst 1119 (A 137, B 982); NIEWIDOCZNE OBECNIE 140; NIEROZSTRZYGNIĘTE 979; widoczne potwierdzone 0; format 248 (A 6, B 242); stały 871; klucz locales: dokładnie 250, podciąg 36, brak 585, placeholder 248 (suma 1119); web tak 477 / nie 270 / nieustalony 372; testy tak 456 / nie 291 / nieustalony 372.
- `git diff --check` (plik SPIS.md): czysto.
- Allowlista: `git diff --name-only HEAD` przed commitem: wyłącznie `SPIS.md`; nowe pliki wyłącznie w katalogu runu.
- Cargo i npm nie uruchamiano: runda nie zmienia kodu. Katalog `.target` nie powstał. Nie uruchamiano natywnej aplikacji Tauri. Nie pushowano, nie tworzono PR, nie mergowano.

ODPOWIEDZI NA USTALENIA FINAL CONTROL r3 (21-final-control-r3.md):
1. [ważne, K2] `engine/src/domain/diplomacy.rs:3786` „Traktat handlowy zawarty” — NAPRAWIONE. Wiersz 1025: TEKST, stały (literał), widoczność NIEROZSTRZYGNIĘTE z 1 skokiem (`evaluate_proposal_with_params`; pierwsze odwołanie `engine/src/domain/diplomacy_truce_flow.rs:24`), web `tak (1 pl.)` (`gra/src/game/diplomacy-proposals.ts`), testy `nie`, locales `nie` → klucz proponowany `engine-domain-diplomacy-traktat-handlowy-zawarty`, dział D6.
2. [ważne, K2] `engine/src/domain/siege_battle_adapter_body.rs:495` — NAPRAWIONE. Wiersz 1026: format z placeholderem, widoczność NIEROZSTRZYGNIĘTE. Literał wchodzi do `AdapterError::InvariantViolated` (`engine/src/domain/siege_battle_adapter.rs:57`), którego `Display` (`:60`) to `write!(f, "{self:?}")`. Czy to dociera do gracza, NIE ROZSTRZYGNIĘTO.
3. [ważne, K2 i opis] `UNIT_MODEL_TABLE` (`routing.rs`) — NAPRAWIONE. 19 brakujących wierszy (linie 717, 718, 723, 724, 727, 748, 751, 752, 756, 757, 758, 777, 780, 785, 788, 789, 790, 791, 794) dopisane jako wiersze 181–199 tabeli A, NIEROZSTRZYGNIĘTE. Opis „(58)” poprawiony na 77 w §Metoda i §Liczby. Ujawnione ograniczenie: skan v5 tych literałów nie łapie, więc dopisano je listą `RECZNE_R4` w `buduj-wiersze-r4.py`.
4. [ważne, K4] §Korekty względem rundy 3, Ustalenie 2: NAPRAWIONE. „218 (A 6, B 212)” zastąpiono wartością po rundzie 4: **248 (A 6, B 242)**, zgodną z tabelą i §Liczby.
5. [nit, K1/K2] Kolumna „jak powstaje” dla NIE TEKST GRY: NAPRAWIONE. Wszystkie 106 wierszy ma `- (nie tekst gry)`.
6. [nit, K4] Kolumna klucza dla `podciąg`: NAPRAWIONE. Wszystkie 36 wierszy tekstowych ma `podciąg … (do potwierdzenia); proponowany: …`. Wiersze NIE TEKST GRY mają `-`.
Zarzuty 1–3 (odpowiedzi): NAPRAWIONE w tabelach, liczbach i opisach, bez zmian kodu. Odpowiedź „PRZYJMUJĘ, naprawione” na zarzut 1 z rundy 3 była niepełna; zamknięta dopiero teraz (pkt 1–3). Pełny opis w §Korekty względem rundy 4 SPIS.md.

BLOKADY:
1. K2 (kompletność): skan v5 nie jest dowodem pełności. Runda 4 pokazała dwie luki (pkt 1–2 FC r3) i 19 literałów bez tokenów w FW/VOC/lexicon. Dopisanie ręczne (`RECZNE_R4`) łata te przypadki, nie zamyka problemu. Kompletność polskich literałów bez diakrytyków spoza zbiorów nie jest dowiedziona (§Metoda OGRANICZENIE).
2. K1 (widoczność): 979 wpisów NIEROZSTRZYGNIĘTE i 140 NIEWIDOCZNE OBECNIE to dowody 1-skokowe (dopisek dispatchu r1). Łańcuch do ekranu nie został prześledzony; wpisy 1025 i 1026 też są NIEROZSTRZYGNIĘTE.
3. Przydział działów: client → D2 wstępnie, do potwierdzenia przez orkiestratora. Dispatch podaje D1/D2/D6, a ZADANIA-DZIALOW przydziela silnik do D3/D4/D6 (pytanie w §Zakres).
4. SHA w dispatchu (`00-dispatch.md`) nie odpowiada commitowi rundy 1 — poza zakresem tego etapu, dispatch prowadzi orkiestrator.

RUNDY: 4/10 (rundy 1–3 wykonane wcześniej; ta runda: naprawa ustaleń FC r3, bez zmian kodu).
NASTĘPNY KROK: Evaluator r4 i Final Control r4 z tym samym ID. Sprawdzić: (a) wiersze 1025, 1026 i 181–199 (widoczność 1-skokowa, klucze, parytet); (b) §Liczby = wynik `buduj-wiersze-r4.py`; (c) brak pominięć przez niezależny skan poza `lexicon.txt`; (d) przydział client → D2 do potwierdzenia przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
