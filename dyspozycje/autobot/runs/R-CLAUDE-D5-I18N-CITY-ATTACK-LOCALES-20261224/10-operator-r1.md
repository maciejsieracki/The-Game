# 10-operator-r1 — R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224
GOAL: Teksty ataku na miasto są w locales/{pl,en}/ jak wszystkie inne, a osobna ścieżka ładowania (cityAttackText.ts) znika; gracz widzi dokładnie te same teksty.
BAZA: 35f34c28a741b761a8e6ca874d3a70e7da39a456
COMMIT: 69eed688b87c1ead836be5692f9c9f020fe2d191 (gałąź claude-wip/d5-city-attack-locales, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-city-attack-locales)

## ZMIANY/COMMIT

Allowlista: locales/{pl,en}/** (przeniesione teksty), src-tauri/frontend-v2/src/i18n/** (usunięcie loadera), src-tauri/frontend-v2/src/controller/cityAttack.ts oraz cityAttack.test.mjs. Nic poza allowlistą. gra/ nietknięte. Rust (rust-port/i18n) bez zmian.

- `git mv` src-tauri/frontend-v2/src/i18n/{pl,en}/city-attack.ftl → locales/{pl,en}/city-attack.ftl (100% podobieństwa, treść bez zmian).
- `git rm` src-tauri/frontend-v2/src/i18n/cityAttackText.ts.
- src-tauri/frontend-v2/src/controller/cityAttack.ts: `import { attackText } from '../i18n/cityAttackText'` → `import { t } from '../i18n'`; 13 wywołań `attackText(` → `t(` (parametry bez zmian).
- src-tauri/frontend-v2/src/controller/cityAttack.test.mjs:
  - test kształtu PL/EN (dawny :411) przepisany na `../../locales/${lang}/city-attack.ftl`, asercja 9 kluczy zachowana;
  - nowy test „the storm texts read through t are the same as before the move to locales/” — 9 kluczy × PL/EN z argumentami użytymi w kodzie, porównanie z tekstami sprzed przeniesienia (wartości wzięte z ftl w kodzie bazowym, nie z nowych plików). Teksty zapisane jako escape `\uXXXX` (test-data bez polskich znaków w nowym kodzie, wymóg check-new-code-en).

Kontrola L3 (kolizje): grep `^storm-… =` po locales/ — brak kolizji. Rust: rust-port/i18n/src/lib.rs ma jawną listę tylko common.ftl i menu.ftl; te teksty nie są używane przez Rust, więc lista nie wymaga zmiany. Front ładuje wszystkie locales/*/*.ftl przez glob (src/i18n/index.ts), więc nowe pliki są w środowisku automatycznie.

Pomiar PRZED/PO tekstów: 72 renderowania (9 kluczy × PL/EN × 4 zestawy argumentów) przez @fluent/bundle z ftl bazowych (PRZED) i z locales/ (PO): 72 klucze, różnic 0.

L5 (odświeżanie przy zmianie języka): bez zmiany zachowania. `t` i poprzedni `attackText` czytają język globalny w momencie wywołania. Komunikaty toastów powstają przy wyświetleniu. Etykieta „Niedostępne: oblężenia…” (turnSiegeOff) jest ustawiana raz przy otwarciu okna wyboru, tak jak przed zmianą; okno wyboru nie jest w startRedraws, więc nie odświeża się przy zmianie języka — stan przed i po identyczny (uwaga, nie regresja).

## TESTY

PRZED (baza 35f34c28a) → PO (69eed688b, końcowy commit). Czasy: real / user [s], warunki współdzielone z innymi tematami (4 rdzenie).

- `npm run typecheck`: PRZED exit 0 (3.26 / 6.19) → PO exit 0 (3.93 / 7.55)
- `npm run typecheck:harness`: PRZED 0 (2.03 / 4.10) → PO 0 (2.35 / 4.57)
- `npm run check` (w tym verify-*): PRZED 0 (13.67 / 15.79) → PO 0 (13.81 / 16.35); po amendzie ponownie 0 (22.18 / 16.06)
- `npm run test:i18n`: PRZED 0 (0.36 / 0.38) → PO 0 (0.35 / 0.36)
- `npm run harness:i18n`: PRZED 0 (2.87 / 3.41) → PO 0 (2.90 / 3.12); K4: użyte klucze 4504, brak w en 0, brak w pl 0
- `npm run harness:i18n:mutate`: PRZED 0 (79.12 / 88.07) → PO 0 (108.63 / 88.45); oczekiwane czerwienie mutacji identyczne (5 linii `not ok` w obu)
- `node --test` wszystkich 75 plików *.test.mjs: PRZED 665 testów, 664 pass, 1 skipped, 0 fail (121.26 / 149.42); PO 666 testów, 665 pass, 1 skipped, 0 fail (146.97 / 147.07); po amendzie 666 / 665 / 1 / 0 (170.66 / 154.92). Nowy test: +1.
- `node --test src/controller/cityAttack.test.mjs`: 20/20 pass (po escape literałów).
- `cargo test --locked` w rust-port/i18n: PRZED 6 passed (zimny build) → PO 6 passed (0.20 s real, build z cache, Rust bez zmian). .target usunięty po bramce.
- `node tools/i18n/check-new-code-en.mjs --base 35f34c28a --head HEAD --mode error`: pierwszy przebieg 9 trafień (polskie znaki w literałach testu) → po escape 0 trafień, 34 dodane linie sprawdzone, exit 0. `check-new-code-en.test.mjs`: 60 pass, 0 fail.
- `git diff --check` (worktree i 35f34c28a..HEAD): czysto.
- Mutacja L4: w locales/en/city-attack.ftl usunięty klucz `storm-siege-off` → czerwone: „own texts have the same keys…”, „the storm texts read through t…”, „key parity pl <-> en”, „every key used by the front sources exists in pl and en”, „real locales keep parity…”, „real front sources pass exactly the variables… (K3)” (6 fail, exit ≠ 0). Plik przywrócony, sha256 zweryfikowany.
- Grep bez pozostałości: brak `cityAttackText`, `attackText(`, `i18n/{pl,en}/city-attack` poza dyspozycjami, gra/ i zarchiwizowanymi dokumentami.

Testy w przeglądarce / natywnej aplikacji nie były wymagane ani wykonywane (dispatch: bez uruchamiania Tauri).

## BLOKADY

Brak blokad technicznych. Uwagi:
1. Trailery commita: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano linie atrybucji z nagłówka sesji systemowej (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: …`), bo ten nagłówek reguluje atrybucję commitów. Jeśli Evaluator/Final Control wymaga dosłownie linii z dispatchu, wymagany jest amend (zmiana tylko wiadomości).
2. Raport (ten plik) jest w worktree jako nieśledzony plik i nie został wchodzony do commita, żeby nie zmieniać SHA kodu. Do dołączenia przez orkiestratora, jeśli ma trafić na gałąź.
3. node_modules w src-tauri/frontend-v2 zainstalowane przez npm ci w worktree tematu (nieśledzone, ignorowane przez git).

## RUNDY

1/5. Ostatni werdykt: brak (runda Operatora). Limit nieprzekroczony.

## NASTĘPNY KROK

Evaluator (11-evaluator-r1.md) — niezależna weryfikacja commita 69eed688b względem kryteriów L1–L6 i reguły przeciw samooszukiwaniu. Final Control po Evaluatorze. L6 (CI po pushu) — NIE WYKONANO, poza zakresem agentów.

DEPLOY/PUSH: NIE WYKONANO
