STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-HARNESSY-20270101
GOAL: Usunąć 52 trafienia polskiego kodu w nowych liniach pięciu harnessów dom-harness (czerwone CI "Code language", run 53102623758), bez zmiany zachowania harnessów i bez zmian poza allowlistą (src-tauri/frontend-v2/tools/dom-harness/**, katalog runu).
ZMIANY/COMMIT: Oceniany tip gałęzi claude-wip/d5-kodh to fecc250dec7d048ae792c5a6df22432d9f228dbe (raport operatora, dokłada tylko 11-operator-r1 w katalogu runu). Kod: commit a96244c5d73b3a751e247f6caf6e498ac97e7752 (baza dispatchu f2d8a01ccca4abf3673b444f76363452d67b130a, 5 plików, 52 wstawienia / 52 usunięcia, wszystkie w allowlistcie):
  - src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs (linia 29: komentarz i pole loc)
  - src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs (linie 31-32, 44-46: komentarze)
  - src-tauri/frontend-v2/tools/dom-harness/prove-k08c-owned-39-rownowaznosc.mjs (linie 3-8: nagłówek)
  - src-tauri/frontend-v2/tools/dom-harness/run-k06b-units.mjs (linie 139, 210-211, 213-214: komentarze; linie 213-214 dostały marker `i18n-allow`)
  - src-tauri/frontend-v2/tools/dom-harness/run-k08c-owned-purchase-pin.mjs (komentarze, teksty check() w liniach 341 i 349, tekst błędu atrapy w linii 127 "K08C-MUT: no stub for rule", komentarze w generowanym kodzie)
  Poza allowlistą: nic (git diff --stat f2d8a01ccc..fecc250dec7: tylko powyższe 5 plików oraz pliki runu). Zmiany logiki, nazw check(), kluczy rejestru, pinów i wartości liczbowych: brak (zweryfikowane przez przegląd pełnego diffu; w kodzie zmieniono wyłącznie komentarze, teksty komunikatów i jeden opis loc).
TESTY:
  1. Odtworzenie bramki (tools/i18n/check-new-code-en.mjs, tryb error, zakres jak operator: base 75dfccb1451b, head, fallback origin/main, own-branch, unlinted-ref):
     - PRZED (head 7e0ef22df2): EXIT 1, "new-code-en: 52 hit(s)" — odtworzone, zgodne z CI.
     - PO (head a96244c5d7): EXIT 0, "0 hit(s); 1063 in-scope added line(s)".
     - PO, tip oceniany (head fecc250dec): EXIT 0, "0 hit(s); 66 own commits".
     - Zakres własnego commitu (a96244c5d7~1..HEAD): EXIT 0, "0 hit(s); 52 in-scope added line(s) in 5 file(s)".
     - Uwaga o bazie: CI używa bazy, której nie da się odtworzyć 1:1 w tym klonie (kandydat-gałąź civ3 wskazuje nowszy tip). Baza 75dfccb1 (pierwszy rodzic "Merge wip docs") daje dokładnie 52 trafienia PRZED, więc jest wiarygodnym zastępnikiem.
  2. node --check na 5 zmienionych plikach: OK. git diff --check f2d8a01ccc..HEAD (src-tauri): czysto.
  3. Testy po npm ci w worktree (--ignore-scripts): tools/k-odstepstwa.test.mjs 12/12; razem z dom-harness/baseline-compare, unit-names i check-dom-harness-ci: 49/49 pass. Test tools/i18n/check-new-code-en.test.mjs: 126/126 pass.
  4. K3 (zachowanie bez zmian), pomiar własny, porównanie base f2d8a01 vs head fecc250:
     - prove-k08c-owned-39-rownowaznosc.mjs: EXIT 0, jsIdentyczne=true (k08b-owned.ts:39).
     - run-k08c-owned-purchase-pin.mjs --pin-dir <git archive 9b019a7d8 gra/src gra/data>: base EXIT 0 "61/61 zgodnych", head EXIT 0 "61/61 zgodnych". Diff wyjść: tylko dwie etykiety check (hover.ownedRow.right, hover.purchaseInfo.noData) — zmienione zgodnie z commitem; wynik liczbowy i statusy OK bez zmian.
     - run-k06b-units.mjs --pin-dir <git archive edb8fb56 gra/src gra/data>: base i head dają identyczne wyjście (EXIT 1, te same 3 linie DIFF #24 renderBuildList) — rozbieżność istnieje przed zmianą, nie jest skutkiem tego tematu.
     - Mutacje (mutate-k08c-literals.mjs) NIE uruchomiono w całości: mutuje wyłącznie src/ui/cityPanel/k08b-owned.ts i k08b-purchase.ts (nie pliki harnessów), identyfikatory mutantów są po plik:linia tych plików, a zmienione pliki harnessów nie zmieniają ani kodu mutowanego, ani werdyktu ZABITA/PRZEŻYŁA (zmienione są tylko etykiety check() i komunikaty). Ryzyko ocenione jako niskie.
  5. Nie uruchomiono natywnej aplikacji Tauri; cargo nie dotyczy (brak zmian w Rust); nie powstał katalog CARGO_TARGET_DIR.
BLOKADY: Brak blokad kodu.
  - Niezgodność identyfikatora: dispatch podaje oceniany commit fecc250dec01b2d2e2e1b1e9f6f1a2dfa5ab2b3c, którego nie ma w repozytorium (git: bad object). Prefiks fecc250dec odpowiada realnemu tipowi gałęzi claude-wip/d5-kodh: fecc250dec7d048ae792c5a6df22432d9f228dbe. Oceniono ten realny tip. Orkiestrator powinien w kolejnych rundach podawać pełny, istniejący SHA.
  - Niezgodność pinu: dispatch podaje pin 07d2fbd72, ale run-k08c-owned-purchase-pin.mjs wymaga pinu 9b019a7d8 (nagłówek "pin 9b019a7d8 gra/src/ui/cityPanel.ts" w k08b-owned.ts). Z 07d2fbd72 harness kończy się BLAD-HARNESU (zakres renderBuildingsOwned nie pasuje). Ocenę K3 wykonano na 9b019a7d8.
RUNDY: 1/10
NASTĘPNY KROK: Final Control weryfikuje ten sam zakres (allowlista, bramka PRZED/PO, K3) i decyduje o integracji; opcjonalnie pełna mutacja k08c przed merge (nie wykonana tutaj). Orkiestrator: poprawić SHA i pin w dispatchu kolejnej rundy. Ustalenia tej rundy nie wymagają poprawki kodu.
DEPLOY/PUSH: NIE WYKONANO

Uwagi procesowe (bez wpływu na werdykt):
  - Trailer commita: operator użył "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>" (zgodnie z regułą systemową), a dispatch podawał "Co-Authored-By: Claude <noreply@anthropic.com>". Wybór operatora jest zgodny z obowiązującą regułą atrybucji.
  - Nowa linia komentarza z "budynki wybudowane" (run-k08c-owned-purchase-pin.mjs, nagłówek K08C-MUT r1) ma to słowo w backtickach; checker klasyfikuje takie cytaty jako "quoted" (nie trafienie). Wynik 0 trafień w PO potwierdzony.
  - Zostawione świadomie: 2 ostrzeżenia "ustaw" w identyfikatorze ustawRegulyKontrolera (run-k08c-owned-purchase-pin.mjs:16 i :127) — nie blokują, identyfikator istniejący.
