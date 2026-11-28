# R-WEB-WIKI-FOOD-GRACE-TEXT-Q1 — obrona Operatora (runda 2/5, Haiku 5.5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (tylko teksty wiki/poradnika; logika, liczby i balans nietknięte)
TEMAT: R-WEB-WIKI-FOOD-GRACE-TEXT-Q1
GOAL: teksty wiki i poradnika zgodne z zasadami po FALACH 935–941 (głód wojska od 3. tury, żywność nie blokuje końca tury, blokuje tylko skarbiec)
ZMIANY-COMMIT: kandydat a57a648c5 (bez zmian kodu); obrona: d34ae46fe (nowy test `gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs` + aktualizacja sekcji „Testy” w `dyspozycje/analizy/TEKSTY-WIKI-GLOD-LASKA-2026-11-28.md`). Czubek = d34ae46fe.
TESTY (surowe wyniki w tej rundzie):
- nowy strażnik na kandydacie: `civpedia-glod-karencja-tekst-guard-test` GREEN 8 PASS / 0 FAIL
- mutacja: `wikiBundle.json` z bazy 1b08a616c (stare teksty) → RED, 7 niespełnionych warunków (wszystkie nowe frazy i brak starych fraz)
- `civpedia-oslabienie-docs-guard-test` 7 PASS / 0 FAIL
- `glod-wojska-karencja-test` 40 pass / 0 fail
- `pr141-matrix-only-data-wiki-test` OK (15 civ, 9 stron)
- `civpedia-budynki-historia-test` 150 pass / 1 fail; to samo na bazie 1b08a616c (przywrócone pliki tekstowe) → czerwony NIEZWIĄZANY, przed diffem
- `civpedia-jednostki-j1-test` 148 pass / 14 fail; to samo na bazie 1b08a616c → czerwony NIEZWIĄZANY, przed diffem
- `tsc --noEmit` exit 0
- generator `tools/bundle-wiki-for-game.cjs` odtwarza `wikiBundle.json` bit-w-bit (brak dryfu)
- NIE ZMIERZONO: pomiar live w przeglądarce (bez zmian UI; poza zakresem tej rundy)
- Środowisko: `gra/node_modules` podlinkowane z sąsiedniego worktree (tylko do odczytu), dowiązanie usunięte po rundzie; w repo nic nie dodano

## Odpowiedzi na zarzuty Evaluatora

1. Brak testu przypinającego nowe brzmienie — PRZYJMUJĘ. Dodano `gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs` (8 warunków: frazy wymagane w haśle spichlerza, zakaz starych fraz, karencja 3 tur w §50.3, „po 3 turach głodu” w „Typowe błędy”). Dowód: mutacja na bazie daje RED 7/8 (patrz TESTY).

2. Wiki nie opisuje okna łaski 15 tur ani blokady zapisu przed pierwszym miastem — ODRZUCAM jako poprawkę w tym temacie. Dowód: sam Evaluator określa to jako „luki, nie sprzeczności”; dispatch zabrania rozszerzania treści poza poprawkę nieprawdziwych tekstów i każe zgłaszać takie przypadki w UWAGACH. Inwentarz (wiersze 14–16 w `TEKSTY-WIKI-GLOD-LASKA-2026-11-28.md`) klasyfikuje je jako „BRAK TREŚCI — NIE ZMIENIONO”. Do decyzji orkiestratora (czy wiki ma opisywać okno łaski).

3a. Komunikat bramki skarbca „zmniejsz racje” w `no-negative-stocks.ts:106` — ODRZUCAM w tej rundzie (zgłoszone). Dowód: komunikat jest składany z listy linii braków; dźwignie w `no-negative-stocks.ts:494-499` dla skarbca to podatek i rozwiązanie jednostki, a „racje” są dźwignią spichlerza. Poprawny tekst zależy więc od tego, który zasób jest w minusie, czyli wymaga zmiany logiki (zakazanej dispatchem). Pozostaje w UWAGACH.

3b. Stare „-8% przy zapasach <0” w `HANDOFF-rev-E-2026-07-03.md` — ODRZUCAM. Dowód: dokument historycznego przekazania z 2026-07-03, poza zakresem dispatchu (wiki, tooltipy, samouczek, komunikaty bramki/pomocy); Evaluator potwierdził, że nie występuje w `wikiBundle.json` (0 trafień) i nie jest pokazywany graczowi.

4. Czerwone testy `civpedia-budynki-historia` i `civpedia-jednostki-j1` — ODRZUCAM jako związane z diffem. Dowód: przywrócono na czas pomiaru pliki tekstowe z bazy 1b08a616c (7 plików, w tym `wikiBundle.json`) i uruchomiono oba testy: wynik 150/1 i 148/14 — identyczny jak na kandydacie. Oba testy porównują historię z `buildings.json`/`units.json` i katalogami `docs/encyklopedia/budynki` oraz `jednostki`, których diff nie dotyka. Przywrócono pliki kandydata (`git status` czysty poza nowym testem, przed commitem).

## Zmiany w tej rundzie
- `gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs` (nowy, tylko odczyt `wikiBundle.json`)
- `dyspozycje/analizy/TEKSTY-WIKI-GLOD-LASKA-2026-11-28.md` (sekcja „Testy”: opis nowego strażnika i wynik mutacji)
- `dyspozycje/autobot/runs/R-WEB-WIKI-FOOD-GRACE-TEXT-Q1/30-obrona-claude.md` (ten raport)

## BLOKADY
Brak dla zakresu tematu. Otwarte (do decyzji orkiestratora): zarzut 2 (luki w wiki o oknie łaski i blokadzie zapisu) oraz zarzut 3a (komunikat „zmniejsz racje” wymaga logiki).

## RUNDY
2/5 (runda 1: Operator 1b08a616c → a57a648c5, Evaluator c889ee61c: FAIL nieblokujący w 1 pkt; runda 2: obrona). Ostatni werdykt: Evaluator — zarzuty 1–4 jak wyżej.

## NASTĘPNY KROK
Ponowna ocena Evaluatora na d34ae46fe (sprawdzenie nowego strażnika i potwierdzenie mutacji), potem Final Control. Orkiestrator decyduje o zarzutach 2 i 3a.

## UWAGI-DLA-ORKIESTRATORA
- Test pamięci: w worktree przez cały czas był czysty stan (`git status` pusty przed startem). Dostarczony dispatch-dodatek i zarzuty odczytano z `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0`.
- Konflikt zasad: dispatch wymaga „NIE ZMIERZONO” dla pomiaru live; nie wykonano, bo zmiana nie dotyka UI.
- Nie wykonywano `npm run build/dev`; zależności tylko do odczytu z sąsiedniego worktree.

DEPLOY/PUSH: NIE WYKONANO
