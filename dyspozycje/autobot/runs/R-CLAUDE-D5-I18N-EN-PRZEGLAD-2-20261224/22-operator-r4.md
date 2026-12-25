# 22-operator-r4 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
BAZA: dd506badbeef13247714bc5666d9e8c6c91336d5 (HEAD gałęzi claude-wip/d5-en-przeglad-2 przed tą rundą)
GAŁĄŹ / WORKTREE: claude-wip/d5-en-przeglad-2, /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2 (nie usuwany)
PIN WEBU DO SENSU: 07d2fbd72 (P2); 9b019a7d8 tylko dla repin

ZMIANY/COMMIT:
- Runda 4 to poprawka ustaleń Final Control z poprzedniej rundy (pozycje 1–3 w poleceniu). Kod, locales/**, testy i harnessy nietknięte.
- Pliki w commicie (git add konkretnych plików, bez -A):
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-obrona-r3.md
    - §1 pkt 4 (ustalenie 2 FC): uzasadnienie przepisane. Web rozwija pojęcie pełną nazwą „Punkty nauki” (gra/src/main.ts:1829, `label: 'Punkty nauki'`; gra/data/buildings.json:801, „punkty Nauki”); skrót PN jest w web tylko w pojedynczych miejscach (gra/src/game/diplomacy-audience-actions.ts:101). Werdykt DO DECYZJI CZŁOWIEKA zostaje.
    - §1 pkt 6 (ustalenie 3 FC): opis parytetu poprawiony. PL ma cztery kategorie (one, few, many, other), EN dwie (one, other) o identycznym tekście; test K2 wymaga selektora w obu językach, nie tej samej liczby wariantów.
    - §2 słowniczek (ustalenie 1 FC): 52 wiersze → 42 wiersze tabeli + jedna linia pod tabelą z 10 jednoznacznymi rzeczownikami bez odrzuconych wariantów (Cywilizacja, Armia, Dyplomacja, Spichlerz, Kamieniołom, Targowisko, Mennica, Świątynia, Akwedukt, Koszary). Wiersze Heks i Kafel zostają rozdzielone i oznaczone uwagą (patrz nowe ustalenie niżej).
    - §3 P5 (ustalenie 1 FC): deklaracja poprawiona na 42 wiersze tabeli + 10 w linii = 52 pozycje; przekroczenie ok. 40 pojęć (o 2) jawnie uzasadnione.
    - §6: nowe ustalenie Operatora r4 (tile/hex), patrz niżej.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-przeglad-r1.tsv
    - jedna wartość w kolumnie uwaga (wiersz ui-empire.ftl / edpl-handel-handel): opis selektora poprawiony na „dwa warianty (one, other) o tekście „from trade”” zamiast „czterech kategoriach”. Liczba wierszy bez zmian: 5060 danych + nagłówek, 9 kolumn w każdym wierszu.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/22-operator-r4.md (ten raport)
- Trailery commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` (wg bieżących zasad atrybucji sesji, jak w 18-operator-r3 i 20-obrona-r3). Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; różnica dotyczy tylko nazwy współautora.
- Nie dodane: 13-final-control-r1.md, 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md (nieśledzone pozostałości poprzednich ról).
- Zmiany w Rust, workflow, gra/, WERSJE.md, .github, locales/**, testach: 0.
- SHA commita: w polu `commit` wyniku (raport nie może zawierać własnego SHA).

TESTY:
- `git diff --check` (przed commitem i po poprawce literówki): RC 0.
- `git diff --name-only`: tylko dwa pliki w runs/ (20-obrona-r3.md, 20-przeglad-r1.tsv) plus nowy raport 22-operator-r4.md. Allowlista OK.
- Liczba wierszy tabeli słowniczka w §2 (awk, bez nagłówka i separatora): 42. Liczba pozycji w linii jednoznacznych rzeczowników: 10.
- Liczba wierszy tsv: 5061 linii = nagłówek + 5060 danych; każdy wiersz ma 9 pól (sprawdzone po zmianie).
- Bramki kodu (test:i18n, harness, repin, node --test, cargo test rust-port/i18n) NIE uruchamiano ponownie w tej rundzie: zmiana dotyczy wyłącznie plików dokumentacyjnych w runs/, nie dotyka kodu, locales/** ani oczekiwanych tekstów w testach. Wyniki z rundy 3 (20-obrona-r3, §TESTY) pozostają aktualne dla tego samego kodu (commit 516c1428a, kod bez zmian od f60dcd7dd).
- Katalog CARGO_TARGET_DIR (.target) w worktree nie istnieje; nic do usunięcia.

BLOKADY:
- Brak blokad technicznych.
- Nowe ustalenie Operatora r4 (poza listą FC r3, nie naprawione w tej rundzie): pojęcie mapy heks/kafel ma w EN dwie nazwy. `tile` występuje w 134 wierszach locales/en, `hex` w 83, np. k08c-praca-praca-to-surowiec-z: „from surrounding tiles (👤 on hexes)”; hex-title = „Tile q=…” przy PL „Kafel q=…”. To łamie cel („to samo pojęcie nazywa się wszędzie tak samo”). Ujednolicenie zmienia kilkadziesiąt do ok. 200 linii locales/en oraz możliwe oczekiwane teksty w testach i harnessach, więc nie zrobiono go cicho w tej rundzie. Decyzja wymagana: jedna nazwa (tile albo hex) i zakres zmian, do rozstrzygnięcia przez Evaluatora r4 / Final Control r4.
- Decyzje właściciela bez zmian: zarzut 4 (rozwinięcie skrótu „SP”, prezentacja) i zarzut 8 (PL „Latwy” i fragment „/ EN:” w ng-city-limit-hint, poza allowlistą P3).
- CI po pushu: NIE WYKONANO (P7, nie push).

RUNDY: 4/5. Poprzedni werdykt: FAIL (Evaluator r3), następnie ustalenia Final Control r3 (1–3), wszystkie trzy wykonane w tej rundzie.

NASTĘPNY KROK: Evaluator r4 na nowym commicie: sprawdzić §1 pkt 4 i 6, tabelę §2 (42 wiersze + linia 10 rzeczowników), §3 P5 oraz wiersz edpl-handel-handel w tsv; wylosować 100 kluczy „dobrze” z 4946 wierszy (jak w regule anty-samooszukiwania); rozstrzygnąć nowe ustalenie tile/hex. Potem Final Control r4.

DEPLOY/PUSH: NIE WYKONANO
