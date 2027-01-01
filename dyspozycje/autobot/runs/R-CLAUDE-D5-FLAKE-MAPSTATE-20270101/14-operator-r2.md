# 14-operator-r2 — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność `src-tauri/frontend-v2/src/main.mapState.test.mjs` (z poz. 198, nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.

## ZMIANY/COMMIT

Poprawka ustaleń Final Control r1 (punkty 1–4). Bez zmian w kodzie testu, `tools/**`, `gra/` i `src-tauri/frontend-v2/src/`.

Zmienione pliki (allowlista: katalog runu):
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/10-operator-r1.md`: dopisany akapit o niezależności od strefy czasowej (TZ) i o proweniencji danych (punkty 1 i 4).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/14-operator-r2.md`: ten raport.

SHA commitu Operatora r2: `bd15a8edc92ed35299ea46156c12db94b04dea58` (gałąź `claude-wip/d5-flms`, HEAD przed Obroną r2). Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-flms`. Dodane pliki wskazane po nazwie (bez `git add -A`). Worktree nie usunięte.

Baza runu `5018a5b10b1cd78d7a332805e673d8b38171631d` jest zgodna z dispatchem (`git show 61c74de5c8:dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/00-dispatch.md`, linia 9: `BAZA: 5018a5b10b1cd78d7a332805e673d8b38171631d`; `git cat-file -t` → `commit`). `bd15a8edc9` to skrócony SHA commitu Operatora r2 (`bd15a8edc92ed35299ea46156c12db94b04dea58`), nie baza.

## TESTY

Punkt 1 (definicja kD i wariant 2027-01-28): kD = 2027-01-01T12:00Z, `TZ=Pacific/Kiritimati`, LANG=C, zgodnie z `13-final-control-r1.md:6` (gałąź `rust-port-wip/claude-d5-tdat-fc`). Uzasadnienie: tylko ta definicja dała obserwowaną czerwień (135/136, rc=1). Wariant 2027-01-28 23:59Z, UTC, pl_PL: w rundzie 2 niezmierzony; zmierzony w rundzie 3 (Obrona r3, wiersz „tdat” w `10-operator-r1.md`): 20/20 zielone, z ograniczeniem locale (pl_PL niezainstalowany).

Punkt 1 (strefa czasowa), przebiegi Operatora r2, wykonane w tej rundzie, ten sam preload zegara (`FAKE_NOW_ISO=2027-01-01T12:00:00Z`), bez obciążenia, `node --test src/main.mapState.test.mjs` w `src-tauri/frontend-v2`:

| TZ | przebiegi | wynik | wall (s) |
|---|---|---|---|
| `TZ=Pacific/Kiritimati` | 3 | 3/3 zielone: rc 0, 23 pass, 0 fail, 1 skipped | 14,5; 15,0; 14,9 |
| `TZ=UTC` | 3 | 3/3 zielone: rc 0, 23 pass, 0 fail, 1 skipped | 14,5; 14,3; 14,4 |

Wniosek: w tych dwóch strefach test jest zielony 6/6. Nie jest to dowód pełnej niezależności od TZ (zmierzono dwie strefy); wniosek ogranicza się do nich.

Punkt 2 (kontrakt nagłówków): w `10-operator-r1.md` są nagłówki `## TESTY: wyniki (K1)`, `## BLOKADY` (bez „I OGRANICZENIA”), wiersz `RUNDY: 1/10` oraz linie STATUS, DOMAIN, TEMAT, GOAL, ZMIANY/COMMIT, NASTĘPNY KROK, DEPLOY/PUSH. Zmiany wykonała Obrona r1; w tej rundzie sprawdzono je ponownie, bez korekty.

Punkt 3 (bramka języka): `node tools/i18n/check-new-code-en.mjs --base 5018a5b10b --head <HEAD>` daje 0 trafień, ale obejmuje 0 plików i 0 linii kodu (zakres to wyłącznie pliki `.md` runu). Wynik NIE dowodzi czystości kodu; w tym temacie kodu nie zmieniano, więc bramka nie ma czego sprawdzać. Wynik podano z tym zastrzeżeniem w `10-operator-r1.md`.

Uzupełnienie (Obrona r2, zarzut 3): szerszy zakres, bramka z `--base 073c6b2323^ --head HEAD` (ostatni commit zmieniający `src-tauri/frontend-v2/src/main.mapState.test.mjs`: `073c6b2323`): `new-code-en: 0 hit(s); 0 warning(s); 9655 in-scope added line(s) in 138 file(s) checked; own commits 16; ... mode=error`, rc 0; JSON `/tmp/claude-0/s/978716030049/scratchpad/flms-gate.json` (hits 0). Plik testu nie wchodzi do tego zakresu (jego linie przyszły scaleniem, bramka ich nie liczy). Osobny odczyt bez bramki: `grep -nP '[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]' src-tauri/frontend-v2/src/main.mapState.test.mjs` daje 2 linie (369: `/Miasto założone/` w asercji, 388: polski tekst Fluent z `// i18n-allow: expected Polish Fluent text`); obie są istniejącym kodem, nie nowym w tym temacie.

Punkt 4 (proweniencja danych):
- Wiersze tabeli K1 w `10-operator-r1.md` są pomiarem Operatora r1 (80 przebiegów: 20 bez obciążenia, 20 pod 6 pętlami obciążającymi, 40 przebiegów w układzie 20 iteracji × 2 równoległe procesy) oraz 2 przebiegi bazowe. Operator r1 nie mierzył CPU osobno dla każdej serii.
- Seria „Pomiar FC” (20 normalnych, 20 pod obciążeniem, 20 równoległych w 5 procesach × 4 rundy, 6 w dwóch strefach, wszystkie zielone) jest NIEZWERYFIKOWANA i WYŁĄCZONA z dowodu: `13-final-control-r1.md` (tdat) linia 6 zawiera tylko kD 135/136, ponowienie 3/3 i base 2/2; tej serii nie ma w FC ani w innych plikach runu tdat. Nie jest podstawą żadnego wniosku w tym raporcie (korekta ustaleń FC, punkt 1; patrz `18-operator-r3.md`). Wyłącznie przebiegi wymienione w tabeli K1 (Operator r1) i wiersze TZ (Operator r2) są dowodem.
- Mutacja diagnostyczna (60 ms, 16 fail) pochodzi wyłącznie z pomiaru Operatora r1 (kopia testu, usunięta). FC jej nie powtórzył, Operator r2 też nie.
- Ewaluator i Obrona r1 nie powtórzyły danych tabeli K1.

## BLOKADY

- Flake NIE został odtworzony: 80 przebiegów Operatora r1 (kD i pod obciążeniem) oraz 6 przebiegów Operatora r2 (dwie strefy), 0 czerwieni. Przyczyna nie została ustalona. Bez odtworzenia nie ma poprawki testu (K2).
- Czerwień FC (135/136, rc=1 na poziomie pliku) nie została odtworzona przez żadnego z Operatorów.
- Wariant 2027-01-28 23:59Z UTC pl_PL nie jest zmierzony w tym temacie.
- Poz. 217 nie jest zamknięta w rejestrze; rejestr prowadzi orkiestrator.
- Brak danych CPU (user+sys) dla serii obciążonych.

## RUNDY

RUNDY: 2/10

## NASTĘPNY KROK

Evaluator: sprawdzić punkty 1–4 w tym raporcie oraz akapit dopisany do `10-operator-r1.md` (po tabeli K1). Final Control: zdecydować, czy przyjąć „nie odtworzono w 86 przebiegach (80 r1 + 6 r2), kD z FC” jako zamknięcie K1/K2, czy zlecić rundę z zapisem stderr przy czerwieni (punkt 4 analizy w `10-operator-r1.md`).

DEPLOY/PUSH: NIE WYKONANO
