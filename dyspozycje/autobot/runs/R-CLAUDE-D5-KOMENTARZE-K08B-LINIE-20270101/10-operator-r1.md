STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101
GOAL: Poz. 230: nieaktualne numery linii pinu 9b019a7d8 w komentarzach harnessów run-k08b-rail (uwaga poz. 213) i w sąsiednich harnessach K08B. Komentarze mają wskazywać linie potwierdzone treścią pinu, a wyniki harnessów K08B i verify-k08b-copies mają być identyczne przed i po.

ZMIANY/COMMIT:
- COMMIT: 923bc9fe68c05dbdb5c88510a444d50bccff1fc0 (gałąź claude-wip/d5-k8ln, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8ln, baza 6038e763699e6f99cc717fc1489d1b537623fc6c). Commit lokalny, bez push, bez merge, bez PR.
- ALLOWLISTA (src-tauri/frontend-v2/tools/dom-harness/*k08b*): k08b-subs.mjs, mutate-k08b-rail.mjs, run-k08b-rail.mjs, run-k08b-title.mjs, run-k08b-title-pin.mjs. Dodatkowo katalog runu (ten raport, niescommitowany).
- Zmiany wyłącznie w komentarzach i etykietach sprawdzeń; kod, podstawienia LINE_SUBS i zakresy bloków bez zmian. gra/ nietknięte (web tylko przez git show). `git diff --check` czysto.
- Poprawione numery (pin 9b019a7d8, gra/src/ui/cityPanel.ts), wybrane przykłady:
  - run-k08b-rail: klik nieaktywnej zakładki :11984-11987 -> :11975-11981; :11646 -> :11978 (activeCityPanelTab = item.id); :11644 -> :11976 (if !== item.id); CITY_PANEL_ICONS_LEFT wywołanie :11133 -> :11132 (definicja :11890); withW4TabCard :11987-12003 -> :11987-12002; rząd ikon (11954-11960, 11966-11967, 11962-11963, 11969-11972); stopka (11045, 11047, 11049, 11050); chrome (11394, 11400, 11402-11405, 11408, 11409-11412, 11411, 11414); karta W4 (11994-11999); pasek Budynki (9598, 9599, 9601, 9602, 9604-9605).
  - mutate-k08b-rail: :11616 + :11629 -> :11952 (iconPx) + :11969 (else-if); :9287-9291 -> :9607-9611 (klik/hover paska Budynki; 9287-9291 to pętla w renderPurchasableUnits).
  - run-k08b-title: resolveDetailSideHint :11607-11611 -> :11848-11852; appendSectionTitleWithDetails DOM :11618-11627 -> :11858-11868; attachInteractiveDetail :11628-11631 -> :11869-11872.
  - k08b-subs.mjs: komentarz renderCityIconRail :11941-11986 -> :11941-11985 (zakres a..b w LINE_SUBS pozostaje 11941-11986, bo 11986 to pusta linia po klamrze; kod nie zmieniony).
  - run-k08b-title-pin.mjs: nagłówek bundla „verbatim pin 86d510c66” -> „9b019a7d8” (stary pin, tylko tekst komentarza w generowanym bundlu).
- Poz. 213 (claude-d5-kpin-fc): origin/rust-port-wip/claude-d5-kpin-fc (tip 1d0272ee2f) jest już przodkiem bazy; pliki dom-harness K08B są identyczne z kpin. Nic do zaimportowania. Poprawka „edb8fb56 -> 9b019a7d8” w komentarzach jest już w bazie (ad2ce73656).
- Przy pierwszej wersji commitu bramka języka zgłosiła 17 trafień (polskie etykiety i komentarze w zmienionych liniach). Przepisano je na angielski. Pozostałe 7 linii zawiera polski tekst z pinu jako oczekiwany wynik testu (np. „Esc — szybkie zamknięcie”, „Budynki w mieście (0)”, „ℹ szczegóły”). Oznaczono je znacznikiem `i18n-allow` z powodem (pinned Polish UI text used as test expectation). Bramka zwraca 0 trafień i 7 dopuszczonych.

TESTY:
Pomiar PRZED (baza 6038e763) i PO (commit 923bc9fe). Czas CPU (user) w sekundach, obciążenie maszyny współdzielone, więc czasy mają rozrzut.
- run-k08b-rail: PRZED 87 porównań, 0 różnic, rc=0, user 0.790 s; PO 87 porównań, 0 różnic, rc=0, user 1.008 s
- run-k08b-title: PRZED 34/34 zgodnych, rc=0, user 0.688 s; PO 34/34 zgodnych, rc=0, user 0.891 s
- run-k08b-title-pin: PRZED 65/65 zgodnych, rc=0, user 0.676 s; PO 65/65 zgodnych, rc=0, user 0.807 s
- verify-k08b-copies --batch rail: PRZED OK, user 0.457 s; PO OK, user 0.541 s
- verify-k08b-copies --batch title: PRZED OK, user 0.416 s; PO OK, user 0.460 s
- verify-k08b-copies --batch owned: PRZED OK, user 0.467 s; PO OK, user 0.464 s
- verify-k08b-copies --batch purchase: PRZED OK, user 0.451 s; PO OK, user 0.481 s
- mutate-k08b-rail (tylko PO, bez pomiaru PRZED): KOREKTA (poz. 1 FC R1): wynik 23 zabite/0 równoważnych z pierwotnego raportu był błędny; harness został uruchomiony z nieistniejącym --tmp-dir, exit 1 z mkdtemp był liczony jako zabicie. Poprawny wynik: 23 mutacje, 22 zabite, 1 równoważna (scale-const, EQUIV), 0 nieoczekiwanych (zweryfikowane w R2 na 62cd53d678 z istniejącym --tmp-dir; także na bazie 6038e763).
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 6038e763699e6f99cc717fc1489d1b537623fc6c --head HEAD`: 0 trafień, 0 ostrzeżeń, 50 dodanych linii w 5 plikach, allowed 7, exit 0
- `git diff --check`: czysto
- Narzędzia: npm ci w src-tauri/frontend-v2 (worktree tematu, 60 pakietów). Pin: git archive 9b019a7d8 gra/src gra/data do katalogu w scratchpad. Cargo nie uruchamiano (brak bramki Rust), więc CARGO_TARGET_DIR nie powstał.

BLOKADY: Brak blokad technicznych. Uwaga: 7 znaczników i18n-allow to odstępstwo od zasady „zmienione linie po angielsku”. Dotyczy wyłącznie literałów z pinu używanych jako oczekiwany wynik testu. Orkiestrator może zaakceptować je jako PASS-WITH-NOTES albo zlecić osobny temat na usunięcie z nich polskich literałów (wymagałoby zmiany sposobu porównania w harnessie, czyli zmiany kodu).

RUNDY: 1/10

NASTĘPNY KROK: Evaluator (R1) weryfikuje commit 923bc9fe68c05dbdb5c88510a444d50bccff1fc0: listę numerów linii względem pinu 9b019a7d8 (git show), brak zmian poza komentarzami/etykietami, wyniki PRZED/PO oraz zasadność znaczników i18n-allow. Raport 10-operator-r1.md w katalogu runu jest niescommitowany.

DEPLOY/PUSH: NIE WYKONANO
