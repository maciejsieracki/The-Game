# 12-obrona-r1 — R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225
GOAL: Każda scena web_compare jest w CI sprawdzana w jakości high albo ma jawny wyjątek z powodem; brak jednego i drugiego czerwieni CI z nazwą sceny.
RUNDA: 1/5 (Obrona; baza 50cd57139, gałąź claude-wip/d5-lista-high, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lista-high)

## ODPOWIEDZI NA ZARZUTY EVALUATORA (11-evaluator-r1)

1. PRZYJMUJĘ — strażnik po cichu pomijał tokeny stałej SCENES spoza klasy `[a-z0-9_-]*`.
   Dowód odtworzony przed poprawką: `"Mutant"` dodane na końcu listy (`"owner_colors", "Mutant"`) → strażnik exit 0, „57 scenes in SCENES”. Po poprawce: exit 2, `::error::web-compare high guard: SCENES token "Mutant" is not a scene name of the class [a-z_-] (as run.sh reads it)`.
   Poprawka: tools/check-web-compare-high.mjs:24-45 (`parseSourceScenes`): element stałej po podziale przecinkami musi pasować do `^"([^"]*)"$`, a nazwa do `^[a-z_-]*$`; inaczej wyjątek z nazwą tokenu (exit 2 przez `main`). Końcowy przecinek (legalny w Rust) jest zdejmowany, nie tworzy sceny. Test: tools/check-web-compare-high.test.mjs, „source: a token outside the class [a-z_-] …” (`"Mutant"`, `"mutant2"`, `"a b"`, `bare`, pusty element → błąd z tokenem) oraz „source: a trailing comma …”.
   Uwaga do zarzutu: run.sh zachowuje się różnie zależnie od pozycji tokenu. Zmierzone na kopiach `gpu_web_compare.rs` (bez zmian w repo): `"Mutant"` jako 2. element → `run.sh --list-scenes` nie wypisuje listy, exit 1; `"Mutant"` jako ostatni → lista 57 scen, bez „Mutant” (ciche pominięcie, exit 0). Obie ścieżki są teraz zablokowane przez strażnik.

2. PRZYJMUJĘ — rozjazd klas znaków. Wybrana poprawka po stronie strażnika (zawężenie do klasy run.sh), bez zmiany run.sh.
   Dowód odtworzony przed poprawką: `"mutant2"` (2. element) → strażnik exit 0 przy liście high zawierającej `mutant2`; `run.sh --list-scenes` → exit 1, bez listy. Po poprawce: strażnik exit 2 z komunikatem `SCENES token "mutant2" is not a scene name of the class [a-z_-]` (w obu wariantach pozycji: 2. element i ostatni).
   Poprawka: tools/check-web-compare-high.mjs:24-27 — `SCENE_NAME = /^[a-z_-]*$/` (ta sama klasa co run.sh `list_scenes`: `"[a-z_-]+"` i `"[a-z_-]*"`). Test CLI: „cli: a SCENES token outside the class [a-z_-] fails the run with exit 2, the token named” (`"Mutant"` w prawdziwym pliku → exit 2, nazwa w stderr).
   Zakres: run.sh nie został zmieniony (allowlista, zakres tematu). Dodanie cyfr do nazw scen wymagałoby poszerzenia run.sh i zostaje na kolejną rundę, zgodnie z zarzutem; teraz taka nazwa czerwieni strażnik, więc nie ma luki w CI. Żadnej decyzji właściciela ten punkt nie wymaga.

## ZMIANY/COMMIT

- Commit: 340b506f1d2f90970f06bf5cfe1ef96d00605174 (gałąź claude-wip/d5-lista-high, na 50cd57139).
- Pliki (allowlista tematu: tools/ strażnik z testem): tools/check-web-compare-high.mjs (+15/-3), tools/check-web-compare-high.test.mjs (+24).
- Nie zmieniono: gra/, rust-port/renderer/tests/gpu_web_compare.rs, run.sh, README.md, high-exceptions.txt, workflow rust-renderer.yml, tools/bramki-przed-push.map.json, progów, presetu, polecenia run.sh, wymogu MSAA, WEB_COMPARE_SCENES/QUALITY/OUT.
- Plik 11-evaluator-r1.md i ten raport są nieśledzone w katalogu runu (nie wchodzą do commita).

## TESTY

- Przed poprawką (odtworzenie): F (`"Mutant"` na końcu) exit 0; G (`"mutant2"`) exit 0 przy liście high z `mutant2`.
- Po poprawce, rzeczywiste repo: `node tools/check-web-compare-high.mjs` → exit 0, „57 scenes in SCENES, 57 in the high step, 0 excepted”, „every scene of SCENES is in the high step or excepted with a reason”.
- Po poprawce, mutanty: `"Mutant"` (2. element i ostatni) → exit 2 z nazwą tokenu; `"mutant2"` (2. element i ostatni, z listą high) → exit 2 z nazwą tokenu.
- `node --test tools/check-web-compare-high.test.mjs` → 21/21 (było 18; +3 nowe).
- Nowe testy na starym strażniku (HEAD 50cd57139 w kopii): test parsera „token outside the class” nie przechodzi (sprawdza, że test łapie defekt). Pozostałe niepowodzenia w kopii są skutkiem braku prawdziwych plików repo w kopii, nie defektem.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 338/338 (Evaluator: 335; +3 nowe testy).
- `git diff --check` → czysto.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 50cd57139` → 0 trafień, exit 0.
- Nie uruchamiano: cargo, web_compare, natywnej aplikacji Tauri, npm (zmiana dotyczy wyłącznie plików .mjs w tools/; workflow i run.sh bez zmian, więc actionlint i shellcheck nie były potrzebne). Prywatny CARGO_TARGET_DIR nie powstał, więc nie było czego usuwać.

## BLOKADY

Brak blokad technicznych.

## RUNDY

1/5. Obrona zużyła rundę 1 (ta sama runda co Operator i Evaluator, bez nowego limitu). Werdykt Evaluatora r1: PASS-WITH-NOTES, z ustaleniami 1 i 2, oba przyjęte i naprawione.
DECYZJA WYMAGANA: nie.

## ODCHYLENIE OD DISPATCHU (do wiadomości orkiestratora)

Stopka commita: zgodnie z atrybucją z reguły systemowej sesji użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast `Co-Authored-By: Claude <noreply@anthropic.com>` z treści zadania. Druga linia `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` jest bez zmian. Jeśli orkiestrator wymaga dosłownej formy z zadania, trzeba przepisać commit (amend), co nie zmienia treści kodu.

## NASTĘPNY KROK

Final Control na commicie 340b506f1 z tym samym ID (ponowna weryfikacja zarzutów 1 i 2 oraz bramek z tej sekcji), potem integracja przez orkiestratora. Ta rola nie wystawia READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/ ani web.
