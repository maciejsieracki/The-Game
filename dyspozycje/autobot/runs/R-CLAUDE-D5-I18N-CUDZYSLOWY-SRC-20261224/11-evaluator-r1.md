# 11-evaluator-r1 — R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224
GOAL: zdanie z cudzysłowem w całości w locales; angielska wersja z prostymi cudzysłowami "…"; PL znak w znak jak przed zmianą; strażnik czerwony na bazie.
OCENIANY COMMIT: 5fcc0bfef89627abfdd641a2ffd3cbeabf29bd28 (claude-wip/d5-cudzyslowy), baza 8db48a40c5a2de63f953cc5d46dc8e952f5bee38.
ZMIANY/COMMIT: 34 pliki, +439/-78. Diff przeczytany w całości i porównany z allowlistą: locales/{pl,en}/ui-*.ftl; src-tauri/frontend-v2/src/ui/*.ts (w tym cityPanel/); src-tauri/frontend-v2/src/i18n/i18n-cudzyslowy.test.mjs (nowy); tools/repin-ui3-manifest.json, tools/repin-r4-exclusions.json, tools/verify-repin-r4-exclusions.test.mjs; runs/<ID>/10-operator-r1.md. Poza allowlistą: nic. gra/, WERSJE.md, Rust nietknięte. Evaluator nie zmieniał kodu i nie commitował.

## Kryteria końca

K1 PASS. sld-overwrite-1 (PL: `Nadpisać istniejący zapis «{ $label }»?`) i bmhd-technologia (PL: `Technologia: «{ $techLabel }»`) mają zmienną w zdaniu. Kod nie dopisuje », ?, ani cudzysłowu. Sweep wzorcowy po src/ (bez *.test.*), wynik 0 trafień poza komentarzami i pozycjami poza zakresem: `(t|tx|i18nT)\([^)]*\)\s*\+\s*['"\`][»”„«"]`; `\}[»”„«]`; `(t|tx|i18nT)\([^;]*?\)\s*[»”„«"]`; `\$\{(t|tx|i18nT)\(...\)\}"` poza atrybutami HTML; glify w kodzie niekomentarzowym. Jedyny trafiony glif w kodzie, nie przez t(): diplomacyAcceptanceBalance.ts:28 (twardy tekst PL, pre-existing, poza zakresem). Wynik pochodzi z wzorców, nie z ręcznego przeczytania wszystkich plików z t(.

K2 PASS. Guard i sld-overwrite-1 / bmhd-technologia / mlo-save-label / dnml-zamknij-to-okno-i sprawdzają PL znak w znak (7/7 testów zielonych). src/i18n/core.ts:29 ma `useIsolating: false`, więc brak U+2068/U+2069. PL bajty zmienionych kluczy zostają takie same jak przed zmianą (porównanie diffu PL przed/po). mapLoadingOverlay: escapeHtml wywoływany raz, jak przed zmianą.

K3 NIE SPEŁNIONE, wymaga decyzji właściciela. Angielska wersja używa cudzysłowów typograficznych “…”, a nie prostych "…", jak wymaga dispatch. Dotyczy to sld-overwrite-1 (locales/en/ui-panels.ftl), bmhd-technologia, dnml-zamknij-to-okno-i, dnml-umowa-wymiany-pw-zamknij, dnml-dar-pw-otwiera-sie (locales/en/ui-panels2.ftl), mlo-save-label (locales/en/ui-panels.ftl) oraz kilkunastu innych kluczy z diffu. Sprzeczność z istniejącą regułą: tools/i18n-overlay.test.mjs:96-108 („English UI texts: same variables as Polish and no new markup or attribute delimiters”) odrzuca `"` w EN, gdy wartość PL tego klucza nie zawiera `"`. Kluczy sld-overwrite-1, bmhd-technologia, mlo-save-label i dnml-zamknij-to-okno-i PL nie zawiera. Zweryfikowałem, że proste `"` w tych kluczach EN oblewa ten test. Literalne spełnienie K3 wymaga więc zmiany reguły testu (zmiana progu). Stan bazowy locales/en: 81 linii z prostym `"` i 62 z `“`, więc premisa dispatchu „jak w pozostałych tekstach locales/en” jest tylko częściowo prawdziwa.

K4 PASS. Strażnik: test „locales: every quote pair opened in a message is closed in the same message” w src/i18n/i18n-cudzyslowy.test.mjs. EXCEPTIONS pusta. Na bazie 8db48a40c (nowy test skopiowany do osobnego worktree): 1 pass / 6 fail. Przykłady: `en/ui-city.ftl:kcs-regen-max-parametr-balansu: """ is never closed`, `en/ui-city2.ftl:k06b-kolejki-ustaw-jako-aktualnie-budowane: "“" is never closed`. Mutacja locale (nowe locales przy starym kodzie src, worktree bazowy): strażnik sprawdza tylko locales, więc przy nowych locales jest zielona (7/7). Regresję starego kodu w src łapie istniejący tools/i18n-parity.test.mjs (K3, „brak zmiennej $…”) dla buildModeHud.ts:710, k06b-kolejki.ts:249 i 257, diplomacyNegotiationModal.ts:323, saveLoadDialog.ts:330. Uwaga informacyjna, nie wada.

K5 PASS z notą. Wyniki w świeżym worktree 5fcc0bfef, npm ci w src-tauri/frontend-v2:
- node --test tools/i18n-*.test.mjs tools/verify-*.test.mjs tools/i18n/check-new-code-en.test.mjs: 154 pass / 0 fail.
- node --test src/i18n/i18n-cudzyslowy.test.mjs: 7 pass / 0 fail.
- npm run check: exit 0 (verify-repin-r4-exclusions: wyłączeń=2215, niezgodnych=0).
- npm run test:i18n: exit 0. npm run typecheck: exit 0. npm run typecheck:harness: exit 0.
- npm run harness:i18n, harness:newgame, harness:mapa-duza: exit 0.
- harness:repin-ui2c: różnic=0, exit 0. harness:repin-ui3c: różnic=0, exit 0. harness:repin-ui3d: różnic=0, exit 0 (web z git archive 9b019a7d8 gra/src gra/data).
- harness:repin-ui3b: exit 1, różnic=37, PIX_różnych=6, webVectorsSha256=08e0c960de6171b1f0c53bf2b148a557b82212fcfa1670958d535ff58fe95623. Ta sama liczba i ten sam hash na bazie 8db48a40c, więc commit nie zmienia wyniku. Czerwień sprzed tematu. Literalnie „zielone” nie jest spełnione także na bazie; „bez różnic względem bazy” jest spełnione.
- tools/i18n/check-new-code-en.mjs --base 8db48a40c: exit 0, mode=warn, 8 ostrzeżeń, wszystkie w src-tauri/frontend-v2/src/i18n/i18n-cudzyslowy.test.mjs (linie 101, 105, 115, 118, 119, 129, 135, 144). To polskie literały oczekiwanego tekstu w asercjach, nie komentarze. Brak wpływu na bramkę.
- git diff --check 8db48a40c HEAD: exit 0.
Czasów (wall/CPU) nie porównywano, bo kryteria o nie nie pytają.

K6 NIE DOTYCZY. Brak push, brak CI.

## Ustalenia

1. [K3, decyzja właściciela] Angielskie cudzysłowy są typograficzne “…”, a dispatch wymaga prostych "…". Plik:linia: locales/en/ui-panels.ftl (sld-overwrite-1, mlo-save-label), locales/en/ui-panels2.ftl (bmhd-technologia, dnml-*), oraz pozostałe klucze EN z diffu. Test i18n-cudzyslowy.test.mjs asertuje też typograficzne (sld-overwrite-1 → `“X”`, bmhd-technologia → `“Iron”`, mlo-save-label → `“Autosave”`).
   Oczekiwana poprawka zależy od decyzji, nie od Obrony:
   - Opcja A: zaakceptować “…” jako nowe K3. Zmienia się kryterium w dispatchu; kod i testy bez zmian.
   - Opcja B: proste "…" w EN dla kluczy z “…” (zmiana w locales/en/*.ftl), zmiana reguły w tools/i18n-overlay.test.mjs:96-108 (zmiana progu, osobna decyzja), zmiana asercji w i18n-cudzyslowy.test.mjs dla trzech kluczy. Bez decyzji właściciela Obrona nie może wybrać B.

## Uwagi bez wpływu na werdykt

- Bajty PL z zamykającym ASCII `"` (19 kluczy) są zachowane świadomie, bo K2 wymaga znak w znak. Zamiana na ” byłaby zmianą PL i wymagałaby decyzji (zgodne z pkt B raportu operatora).
- Lista z NAJPIERW (sekcja 2b raportu operatora): spot-check czterech pozycji zgodny z kodem (saveLoadDialog.ts:310, diplomacyPanel.ts:234, hexTileYieldSection.ts:96, diplomacyAcceptanceBalance.ts:26-28). Pozostałych nie sprawdzałem pojedynczo.
- Dodatkowy `"` w EN edpl-wiersz-suma-srednia (empireDetailPanel.ts:1999) został usunięty; EN ftl ma domknięte „The “TOTAL / AVERAGE” row”, więc kod nie dopisuje już znaku. Zweryfikowane.
- Operator zgłosił K3 jako PASS-WITH-NOTES. Zgodnie z dispatchem kryterium binarne nie jest spełnione, więc werdykt to DECISION_REQUIRED, nie PASS-WITH-NOTES.

## Sprzątanie i izolacja

Worktree oceny (eval--CUDZYSLOWY-SRC-20261224-r1) i worktree bazowy (eval-r1-base) zostaną usunięte po zapisie raportu. Worktree wt-cudzyslowy nietknięty poza tym raportem (plik nieśledzony, nie commitowany). Cargo nie uruchamiano, więc CARGO_TARGET_DIR nie powstał. Natywnej aplikacji Tauri nie uruchamiano. Aplikacja nie była uruchamiana w przeglądarce poza headless harnessami z gałęzi.

RUNDY: 1/5
NASTĘPNY KROK: decyzja właściciela w sprawie K3 (opcja A albo B). Po decyzji operator w rundzie 2 (to samo ID) dostosowuje EN i ewentualne reguły, następnie Evaluator r2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO
