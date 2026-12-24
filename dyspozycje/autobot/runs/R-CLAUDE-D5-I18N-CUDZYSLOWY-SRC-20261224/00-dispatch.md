# 00-dispatch — R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224

TEMAT: R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 8db48a40c5a2de63f953cc5d46dc8e952f5bee38
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cudzyslowy, gałąź claude-wip/d5-cudzyslowy

## WYZWALACZ
Rejestr D5 poz. 29. Dwa teksty kończą się otwierającym « w locales, a zamykający » jest dopisany w src/, więc wersja angielska pokazuje polskie cudzysłowy i nie da się tego poprawić samym tłumaczeniem:
- `sld-overwrite-1` (locales/*/ui-panels.ftl:115; src/ui/saveLoadDialog.ts:330, także `?` po nazwie),
- `bmhd-technologia` (locales/*/ui-panels2.ftl; src/ui/buildModeHud.ts:710).
BAZA = poz. 44 (I18N-NAZWY-Z-KODU, te same pliki locales); integracja po niej.

## NAJPIERW
Przejrzyj src-tauri/frontend-v2/src pod kątem innych miejsc, w których kod dokleja do tekstu z t()/tx() znak językowy: cudzysłów (», ”, "), pytajnik, dwukropek, przecinek, nawias zamykający parę otwartą w locales. Wypisz listę (plik:linia, klucz, PL, EN). Napraw tylko pary cudzysłowów; resztę podaj jako listę w raporcie.

## GOAL
Zdanie z cudzysłowem jest w całości w locales, a angielska wersja ma angielskie cudzysłowy proste ("…", jak w pozostałych tekstach locales/en).

## KRYTERIA KOŃCA (binarne)
- K1: oba klucze (i ewentualne dalsze pary cudzysłowów) mają zmienną z nazwą w środku zdania, np. `sld-overwrite-1 = Nadpisać istniejący zapis «{ $label }»?`; kod nie dopisuje cudzysłowu ani pytajnika.
- K2: PL wynik znak w znak jak przed zmianą (test z nazwą zapisu zawierającą polskie litery, cudzysłów i `{`); w wyniku nie ma znaków izolacji U+2068/U+2069, chyba że były przedtem. Uwaga na HTML: jeśli przed zmianą nazwa była escapowana, nadal jest, i nie jest escapowana dwa razy.
- K3: EN: `Overwrite the existing save "X"?` i `Technology: "X"`.
- K4: strażnik (test) czerwieni się, gdy tekst w locales ma otwierający cudzysłów bez zamykającego lub odwrotnie; wyjątki tylko jawne, z powodem. Pokaż czerwień na bazie.
- K5: istniejące testy zielone: node --test, npm run check, test:i18n, typecheck, typecheck:harness, harness:i18n, harness:newgame, harness:mapa-duza, repin-ui2c/ui3b/ui3c/ui3d bez różnic względem bazy.
- K6: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie pisz „sprawdzono całość”, jeśli wynik pochodzi z grepa; podaj wzorzec. Test ma czerwienieć po przywróceniu starego kodu (pokaż mutację).

## ALLOWLISTA
locales/{pl,en}/*.ftl (tylko te klucze), src-tauri/frontend-v2/src/ui/{saveLoadDialog,buildModeHud}.ts i pliki z dalszymi parami cudzysłowów, testy obok nich, src-tauri/frontend-v2/tools/ (strażnik, test, listy odstępstw i manifesty, jeśli zmienia je ten tekst), raporty w runs/<ID>/.

## BRAMKI
K5 oraz tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Zmienne: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Komentarze w nowym kodzie po angielsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU — K3 (2026-12-24)
Wariant A. K3 brzmi: angielska wersja używa angielskich cudzysłowów typograficznych “…”. Błąd był w zleceniu: większość tekstów locales/en ma już “…”, a istniejąca reguła tools/i18n-overlay.test.mjs zabrania prostego `"` w EN, gdy nie ma go w PL. Klucze, które w PL i EN miały proste cudzysłowy (kcs-/k08e-…-regen-max-…), zostają proste. PL kończy cudzysłów prostym `"` jak dotąd (zgodność z webem znak w znak).
Dział przeczytał cały diff locales i src (22 klucze + mlo-save-label): brzmienia bez uwag. Lista z sekcji 2b raportu (nawiasy, dwukropki) przechodzi do poz. 46.
Następny krok: Final Control rundy 1.
