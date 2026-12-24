# 23-evaluator-r4 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone (cel z 00-dispatch.md, bez zmian).
ZMIANY/COMMIT: Oceniany commit 9dce47649104234c72c17ce244dd8dcecc4b870c (runda 4, Q1–Q4; poprzedni 270f3ff63). Diff 8db48a40..9dce476: 33 pliki, +4341/−88 (w tym runs/ i tabele TSV). Diff samej rundy 4 (9dce476^..9dce476): 15 plików, +715/−31.
  Allowlista: locales/en/data.ftl; src-tauri/frontend-v2/src/{main.ts, controller/saveLoad.test.mjs, ui/engineTextKeys.ts, ui/newGameFlow.ts, ui/rivalsPanel.ts, ui/rivalsPanel.test.mjs}; src-tauri/frontend-v2/tools/** (dom-harness, i18n-*, repin-ui3-manifest.json, verify-repin-ui3-copies.test.mjs); runs/. Brak zmian w Rust, gra/ i workflow (git diff -- gra pusty).
  Uwaga: main.ts i saveLoad.test.mjs leżą poza wąskim sformułowaniem „tylko miejsca pokazujące pola klasy d”, ale są potrzebne (przekazanie tryT do renderRivalsPanel i zmiana regexu testu). Uznaję je za mieszczące się w zakresie.
TESTY (pomiar w świeżym worktree na 9dce476; node_modules: npm ci w src-tauri/frontend-v2):
  - tsc --noEmit: exit 0; tsc -p tools/dom-harness/tsconfig.json: exit 0.
  - node --test (wszystkie src/ i tools/ *.test.mjs): 501 pass, 0 fail.
  - src/ui/rivalsPanel.test.mjs: 7/7 pass.
  - Mutacje Q3 (kopia pliku, przywrócona, cmp): M1 civ-part bez tłumaczenia → 5 fail; M2 sufiks bez tłumaczenia → 3 fail; M3 bez wykluczenia nazw miast → 1 fail. Po przywróceniu 7/7.
  - npm run test:i18n: 7/7 pass. npm run check: exit 0.
  - npm run harness:i18n: WYNIK PASS. harness:newgame: exit 0 (nieaktualne=0). harness:mapa-duza: exit 0.
  - npm run harness:i18n:mutate: exit 2 — „BŁĄD MUTACJI — podmiana trafia 0 razy w src/main.ts” dla M22; pozostałe 28 mutacji CZERWONE (oczekiwane). Na bazie 8db48a40 ten sam polecenie: exit 0, M22 CZERWONY. Patrz finding 1.
  - Repin (wyjścia --out porównane bajt w bajt z bazą 8db48a40, web-dir: git archive gra/src gra/data z 9b019a7d8 dla ui3*, z 8db48a40 dla ui2c; gra/ nie zmienione w zakresie): ui2c 746 różnic (identycznie jak baza); ui3b 37 różnic (identycznie jak baza, zbiór 37 bez zmian); ui3c 0; ui3d 0.
  - check-new-code-en.mjs --base 8db48a40: exit 0, tryb warn, 63 ostrzeżeń (patrz nit b).
  - git diff --check 8db48a40..9dce476: czysty.
  - Inwentarz: node tools/i18n-dto-text-fields.mjs → exit 0; wygenerowany TSV bajt w bajt = 11-inwentaryzacja-r4.tsv (296 wierszy + nagłówek). Klasy: a=25, b=4, c=7, d=13, e=0, f=247; suma 296, w tym 3 wiersze spoza inwentarza (wszystkie d): RivalsState.ownerLabels[].label, RivalsState.startPlan.aiOwners[].displayName, CivOption.religia.
  - L1 (mutacja narzędzia): dołożony import ui/empireDetailPanel.ts w kopii main.ts → 6 pól przechodzi f→e (e=6, f=241); test mutacji w i18n-dto-text-fields.test.mjs jest zgodny.
  - Dane silnika: separator „ · ” (U+00B7) i „miasto-państwo” (NFC) w rust-port/engine/data/derived/display-names-params.json zgodne z LABEL_SEPARATOR i CITY_STATE_SUFFIX_PL w rivalsPanel.ts; etykieta silnika = base + separator + sufiks (format_entity_display_name, rust-port/engine/src/domain/state.rs:1508).
  - Klucze EN: 15/15 nazw cywilizacji (data-civ-name-*, locales/en/data.ftl:131–145) i 15/15 wyznań (data-civ-religion-*, :300–314). PL: 0 kluczy data-civ-name-*, data-civ-religion-*, data-city-state (PL bez zmian).
  - Q1: EN obleczenie → „siege” (walka_atak/obrona), kult_slonca_inti → „Cult of the Sun (Inti)”; PL nietknięte; literówka „obleczenie” na liście K3 (22-operator-r4.md, pozycja 5).
  - Q2: civNameDisplay (engineTextKeys.ts) używany wspólnie przez newGameFlow.ts i rivalsPanel.ts (bez kopiowania). aiOwners.displayName przechodzi przez localizeOwnerLabel.
  - Nie uruchamiano natywnej aplikacji Tauri ani cargo (zgodnie z dispatchem).
BLOKADY: finding 1 (czerwony harness:i18n:mutate, regresja z tej rundy). Brak innych blokad. Nie ma decyzji właściciela.
RUNDY: 4/5 (ocena rundy 4). Po FAIL została 1 runda (5/5, ostatnia).
NASTĘPNY KROK: Operator, runda 5/5: poprawka finding 1 (jednowierszowa zmiana w tools/dom-harness/mutate-i18n-panels.mjs), bez zmiany zakresu; potem Evaluator i Final Control z tym samym ID. Po zmianie: npm run harness:i18n:mutate musi dać exit 0.
DEPLOY/PUSH: NIE WYKONANO.

## Ustalenia

1. [FAIL, defenseNeeded] tools/dom-harness/mutate-i18n-panels.mjs:243–244 (mutacja M22): pola `from` i `to` nadal szukają starego importu „import { availableLanguages, getLanguage, onLanguageChange, setLanguage, t } from './i18n';”. Runda 4 zmieniła ten import w src/main.ts (dodano tryT), więc podmiana trafia 0 razy i `npm run harness:i18n:mutate` kończy się exit 2 („BŁĄD MUTACJI”). Na bazie 8db48a40 exit 0. Oczekiwana poprawka: w obu polach (`from` i `to`) zamienić `setLanguage, t }` na `setLanguage, t, tryT }`. Zweryfikowane lokalnie na kopii worktree (potem przywrócone): exit 0, 29 mutacji CZERWONE, w tym M22.

## Nity (nie blokują)

a. src-tauri/frontend-v2/src/ui/rivalsPanel.test.mjs, test „language switch: the panel is redrawn…”: test tylko dwa razy renderuje panel przez setLanguage; nie sprawdza ścieżki subskrypcji i przerysowania z main.ts. Przerysowanie pokrywają scena rivals-redraw w harness:i18n oraz regex w saveLoad.test.mjs. Rozważyć zmianę nazwy testu albo osobne pokrycie.
b. check-new-code-en (tryb warn, exit 0): 63 ostrzeżenia. Z rundy 4: literały PL w rivalsPanel.test.mjs (dane testu i oczekiwania), CITY_STATE_SUFFIX_PL w rivalsPanel.ts:51 (wymagany literał PL zgodny z danymi silnika) i polski przykład w nagłówku rivalsPanel.ts:10. Pozostałe ostrzeżenia pochodzą z rund 2–3.
c. P7 (dostępy przez any) nie zostało przeze mnie zmierzone ponownie: w src/ poza testami jest 11 plików z jawnym `any` (m.in. ui/cityPanel/k06b-deps.ts, ui/empireDetailPanel.ts, ui/postBattleSummary.ts, controller/k07bWiring.ts). Operator r3 podaje 0 w 71 plikach osiągalnych; nie zweryfikowałem osiągalności tych plików.

## Sprzątanie

Worktree oceny (eval-N-TEKSTY-SILNIK-20261224-r4 i -base w scratchpadzie) usunięte po pomiarach. Commit nie został zmieniony, nic nie zcommitowano ani nie wypchnięto.
