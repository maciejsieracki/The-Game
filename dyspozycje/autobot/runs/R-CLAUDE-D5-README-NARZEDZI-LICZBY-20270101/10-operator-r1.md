STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101
GOAL: Poz. 229: tools/README.md ma nieaktualne liczby i opis bramek; poprawić je i dodać test pilnujący zgodności tabeli z mapą bramek (tools/bramki-przed-push.map.json) i z .github/workflows.
ZMIANY/COMMIT: commit 118ea4398a (gałąź claude-wip/d5-rdme, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rdme), baza 336e74620c (dispatch).
  Allowlista: tools/** i katalog runu. Pliki w commicie: tools/README.md (zmiana), tools/README-tabela.test.mjs (nowy).
  Ten raport (dyspozycje/autobot/runs/R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101/10-operator-r1.md) jest niezacommitowany.
  gra/ nietknięte, web tylko przez odczyt. Brak push, merge, PR, deployu.

POMIAR PRZED (K1, niezgodności README vs mapa i workflowy, plik:linia w wersji e07baf905c):
  1. tools/README.md:47 wiersz bridge-contract.yml: rozbieżności 0, mapa (workflowy.bridge-contract.yml.rozbieznosci) ma 2.
  2. tools/README.md:51 wiersz frontend-v2.yml: rozbieżności 38, mapa ma 50.
  3. tools/README.md:51 wiersz frontend-v2.yml: brak bramki frontend-v2-harnesy-repin (jest w workflowy.frontend-v2.yml.lokalne).
  4. tools/README.md:62-63 czasy tools-testy-wszystkie (45 s, 62,6 s) i liczba 932 testy w 27 plikach: nie do sprawdzenia testem, usunięte.
  5. tools/README.md:67 liczba 27 plików i 932 testy: nie do sprawdzenia testem, usunięte.
  6. tools/README.md:68 liczba 88 testów w bramki-przed-push.test.mjs: nie do sprawdzenia testem, usunięta (plik ma 89 testów).
  Pozostałe wiersze (lokalne, rozbieżności, „tylko CI”) zgodne z mapą: code-language, dependency-audit, rust-engine, rust-lint, rust-renderer, tools-testy, tauri-gpu3d, tauri-windows, msrv, tauri-windows-check, actionlint, cargo-locked.
  Potwierdzenie: skrypt porównania z tą wersją README daje dokładnie pozycje 1-3 (plik: bridge-contract.yml, frontend-v2.yml).
  Opcje i kody wyjścia opisane w README (--plan, --pelne, --wszystkie, --bez-dlugich, --tylko, --bramka, kody 0/1/2, domyślna baza) zgodne z kodem.

ZMIANY (K2):
  - tools/README.md: wiersz bridge 0 -> 2; wiersz frontend-v2 38 -> 50 i dodana bramka frontend-v2-harnesy-repin; usunięte liczby testów i czasy (wyżej pkt 4-6); dodany wpis o nowym teście.
  - tools/README-tabela.test.mjs (nowy): parsuje tabelę, porównuje z mapą i plikami .github/workflows/*.yml (gates, rozbieżności, „tylko CI”, brak wiersza, brak wpisu w mapie). Test 1: tabela zgodna (real). Kontrole negatywne (mutacje w pamięci, bez zmian plików): nowa bramka w mapie bez wpisu; zmiana liczby rozbieżności; usunięte „tylko CI”; usunięty wiersz README; plik workflow bez wpisu w mapie; parser bez sekcji.

POMIAR PO:
  - tools/README-tabela.test.mjs: 7/7 zielone.
  - Ten sam test na wersji README sprzed zmiany (e07baf905c): wykrywa pozycje 1-3 (potwierdzenie czerwieni na realnym defekcie).
  - Kontrola negatywna: 5 mutacji w testach (nowa bramka, rozbieżności, „tylko CI”, usunięty wiersz, workflow bez wpisu w mapie), każda czerwieni test.
  - Wszystkie tools/**/*.test.mjs osobno (29 plików, find tools -name '*.test.mjs'): kod wyjścia 0 i 0 niepowodzeń w każdym. Bramka tools-testy-wszystkie sprawdza też plik bez testów: żaden plik nie jest pusty.
  - tools/i18n/check-new-code-en.test.mjs: 135/135 zielone; tools/i18n/check-new-code-en.mjs (bramka języka, zakres commitów): 0 trafień, 144 linie dodane w 1 pliku sprawdzone.
  - bramki-przed-push.test.mjs: 89/89; bramki-dlugie.test.mjs: 12/12.
  - git diff --check HEAD~1 HEAD: czysto.
  - Czas: test README-tabela ok. 60 ms; pełny przebieg 29 plików trwa kilka minut (bramki-przed-push.test.mjs najdłuższy), pomiar real/CPU nie był celem tematu i nie porównywano go z innymi tematami pod obciążeniem.
  - Cargo nie był uruchamiany (brak zmian w Rust), więc CARGO_TARGET_DIR nie powstał i nic nie usuwano.
  - Natywna aplikacja Tauri nie była uruchamiana. node_modules nie były potrzebne.

TESTY: szczegóły w sekcji POMIAR PO.

BLOKADY: brak.
  Uwaga: kolumna „tylko CI” i „rozbieżności” sprawdzają tylko liczbę i obecność wpisu, nie treść powodów; treść nadal weryfikuje test mapy (bramki-przed-push.test.mjs).
  Uwaga: test mapy nie sprawdza jeszcze, czy wpisy „Część tylko CI” w README są zgodne z mapą słowo w słowo. To świadomie poza zakresem (tekst opisowy, nie kryterium K2).

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ten sam TEMAT, ta sama gałąź claude-wip/d5-rdme, commit 118ea4398a) weryfikuje K1-K3 i kontrolę negatywną; Final Control po werdykcie.
DEPLOY/PUSH: NIE WYKONANO
