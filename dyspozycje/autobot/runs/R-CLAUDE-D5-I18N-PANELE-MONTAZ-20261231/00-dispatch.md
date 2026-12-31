# 00-dispatch — R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231

TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 45642ad8c9acbe0afa4d58f06ee129507a2dde03 (zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta, gałąź claude-wip/d5-panel-miasta

## WYZWALACZ
Rejestr D5 poz. 66; w main.ts zamontowany jest panel miasta (cityPanelHost). Pozostałe panele (imperium, dyplomacja, nauka) sprawdź i opisz, jeśli nie zamontowane.

## GOAL
W grze EN zamontowany panel miasta nie pokazuje polskich tekstów; wiadomo to z pomiaru znacznikiem (narzędzie z poz. 43).

## KRYTERIA
- K1: pomiar znacznikiem PRZED dla panelu miasta w EN i PL (liczby i lista tekstów); spis, które panele są zamontowane (plik:linia).
- K2: teksty frontendu przeniesione na klucze (PL dosłownie z weba); teksty z silnika tylko spisane z plik:linia dla właściciela.
- K3: test PL/EN; mutacja czerwieni; npm typecheck, check, harness:i18n, harness:newgame, node --test tools, KOD-EN, git diff --check zielone.

## ALLOWLISTA
src-tauri/frontend-v2 (panel miasta, i18n, harness, testy), locales/pl i en, katalog runu.

## PLAN TESTÓW
K3; bez aplikacji natywnej.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Panel, który się nie otworzył w harnessie, ma zero trafień i to nie jest wynik.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.

## DOPISEK 2026-12-31, RUNDA 2 (instrukcja działu)
Zrób K1–K3 w tej rundzie, sekcja po sekcji (sam rozmiar nie jest powodem BLOCK). Pomiar: dodaj scenę znacznikową dla zamontowanego panelu miasta (cityPanelHost/cityPanelSections) w tools/dom-harness/i18n-dto-marker-entry.ts albo zrzuć tekst DOM z testu montażu w EN i PL. Potem klucze dla tekstów frontendu (PL dosłownie z weba), testy i mutacja. Czego nie zdążysz, wypisz jako listę z plik:linia; status PASS-WITH-NOTES z liczbami przed i po. Dispatch jest na tej gałęzi lokalnej; to wystarcza.
