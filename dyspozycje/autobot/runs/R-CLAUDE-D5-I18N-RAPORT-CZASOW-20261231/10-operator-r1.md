STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231
GOAL: Poz. 132: src-tauri/frontend-v2/src/ui/perfReport.ts miał polskie napisy na stałe; przenieść na klucze Fluent (PL i EN), tak jak reszta frontendu. Tekst PL bez zmian znak w znak.
ZMIANY/COMMIT: commit 98ed1ca66d (gałąź claude-wip/d5-raport-czasow, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-raport-czasow). Allowlista: src-tauri/frontend-v2/src/ui/perfReport.ts; src-tauri/frontend-v2/tools/dom-harness/mutate.mjs (wzorzec mutacji M6 do nowej formy t('prr-build-stamp')); locales/pl/ui-misc3.ftl i locales/en/ui-misc3.ftl (nowa sekcja "src/ui/perfReport.ts", 43 linie każdy, klucze prr-*). Brak zmian w gra/, Rust, WERSJE.md. Raport 10-operator-r1.md zapisany w worktree, niezacommitowany (pozostaje w drzewie roboczym).
  Mechanizm: 28 podmian w perfReport.ts; import { t } from '../i18n'; // i18n-overlay; liczby podawane jako String(...) (Fluent nie formatuje grupowania). Nakładka i18n (tools/i18n-overlay.mjs) odwraca plik do bajtów sprzed zmiany: pinnedBytes = 11908 B, sha256 6cfdd727072fc70e… = portSha256 w tools/repin-r4-exclusions.json, więc ledger R4 bez zmian. Zweryfikowane diffem odwróconego pliku z kopią oryginału (identyczne).
  Zakres: nagłówki i etykiety raportu, linie podetapów (alokacja/pryzmy/relief, styled/brzeg/pustynia/fin, scalMerge/collapsed/skipMerged/skipLight), WALL-CLOCK, Niemierzone, stempel builda, przycisk Pobierz ponownie/Zamknij, chip i tytuł modala, domyślne słowa w nazwie pliku (mapa, swiat, nieznany).
TESTY:
  PRZED (stash zmian, ten sam sprzęt, real/user): typecheck 4.46 s / 7.99 s; test:i18n 0.42 / 0.50; check 16.34 / 19.80; harness:i18n 3.39 / 3.79.
  PO (commit 98ed1ca66d): typecheck 4.35 s / 8.49 s; test:i18n 0.44 / 0.51; check 16.71 / 20.70; harness:i18n 3.53 / 4.08.
  Wynik: npm run typecheck EXIT 0; npm run test:i18n: pass 7, fail 0; npm run check EXIT 0 (w tym verify-pin-copies, verify-repin-ui2/ui3 copies, verify-repin-r4-exclusions, verify-port-completeness); npm run harness:i18n: WYNIK PASS (klucze brak w en 0, brak w pl 0); node --test src/i18n/*.test.mjs src/ui/*.test.mjs src/controller/*.test.mjs: 344 pass, 0 fail; node tools/i18n/check-new-code-en.mjs --base 042e469dbd --mode error: 0 trafień, 0 ostrzeżeń, 47 linii dodanych w zakresie, mode=error; git diff --check czysty.
  K1: brak polskich napisów na stałe w perfReport.ts poza nazwami identyfikatorów kodu i regexem slugLabel (istniejąca linia /ł/g, nieruszona); tekst PL odtworzony bajt w bajt (odwrócenie nakładki = plik sprzed zmiany).
  K2: EN dodany w locales/en/ui-misc3.ftl; klucze EN = PL (parity); testy i18n zielone.
  K3: typecheck, check, node --test, harness:i18n zielone; check-new-code-en 0 blokad.
  Nie wykonano: npm run harness (dom-harness/run.mjs) — wymaga --pin-dir z gra/src i gra/data z edb8fb56, a gra/ jest poza zakresem tego tematu (bez kopiowania z gra/ w worktree); przez to mutacja M6 nie była uruchomiona (zmieniono tylko jej wzorzec). Brak zmian Rust, więc bramki cargo nie były wymagane i nie uruchamiano ich; CARGO_TARGET_DIR nie powstał. Brak uruchomienia natywnej aplikacji Tauri.
BLOKADY: brak blokad technicznych. Ograniczenia znane (nie blokują K1-K3):
  1. Zmiana języka w trakcie widoczności chipa: tekst chipa ustawiany jest przy tworzeniu (ensurePerfReportChip) i nie odświeża się po civ:language-changed do przeładowania. Dodanie subskrypcji onLanguageChange złamałoby odwracalność nakładki (ledger R4 wymagałby aktualizacji), dlatego nie dodano. Do rozstrzygnięcia w osobnym temacie, jeśli ma być wymagane.
  2. Data w raporcie nadal formatowana locale 'pl-PL' także w EN (argument toLocaleString musi zostać literałem, żeby nakładka odwracała plik bajt w bajt).
  3. Etykiety faz generatora (mapGenPhaseLabels) i etykiety podkroków post-scene pochodzą z danych katalogu/wywołującego, nie z tego pliku; nie były tłumaczone tutaj.
  4. Poza zakresem tematu, ale w tym samym katalogu: src-tauri/frontend-v2/src/ui/sceneTimingReport.ts nadal zawiera polskie napisy (np. "Kod raportu działa — sprawdź F12 [civ-perf]"). Do osobnego tematu.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (PL/EN, zakres K1-K3, sprawdzenie odwrócenia nakładki i pomiarów), potem Final Control; integracja orkiestratora po FC.
DEPLOY/PUSH: NIE WYKONANO
