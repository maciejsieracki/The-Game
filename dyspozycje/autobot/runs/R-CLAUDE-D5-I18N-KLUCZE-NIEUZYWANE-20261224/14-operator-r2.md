# 14-operator-r2 — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: krótkie narzędzie podaje wiarygodną listę kluczy locales/ bez użycia, z podziałem na pewne i niepewne; niczego nie usuwa. Runda 2: naprawa ustaleń Final Control r1 (pkt 1-5), bez zmiany kodu narzędzia.

ZMIANY/COMMIT:
- Commit korekty: 187a73700b74806b40dfa8718982c13a0ebfc325 (gałąź claude-wip/d5-klucze-nieuzywane, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-klucze-nieuzywane). Poprzedni commit: 35788571a (obrona r1). Baza: d86cc2de092a1414e03ceed181b736e68ca9fa9f. Nie wypchnięty.
- Zakres korekty (add konkretnych plików, bez git add -A): dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224/10-operator-r1.md (sekcja KOREKTA R2; zdanie o untracked zaktualizowane), 12-obrona-r1.md (dopisany do commita; sprostowanie punktu 2, pełna komenda bramki w TESTY, sekcja KOREKTA R2), gates-obrona-r1.txt (bramka check-new-code-en z i bez --base, test narzędzia 11/11).
- Kod narzędzia nie zmieniany: src-tauri/frontend-v2/tools/i18n-unused-keys.mjs (284 linie), i18n-unused-keys.test.mjs (148 linii), i18n-keys.mjs (jak r1). Brak zmian w locales/, src/, gra/, gra-robocza/, workflow, Rust.
- Trailery commita: użyto atrybucji systemowej sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>), nie linii z dispatchu (Claude <noreply@anthropic.com>). Powód: reguła atrybucji z kontekstu sesji nadpisuje wcześniejsze wskazania; linia z dispatchu pochodzi z treści skryptu workflow. Claude-Session jak w dispatchu. Jeśli orkiestrator chce linię z dispatchu, to zmiana tylko wiadomości commita.
- 14-operator-r2.md (ten raport) leży w worktree bez commitu, jak 10-operator-r1.md w r1, żeby nie zmieniać SHA. Pole ZMIANY/COMMIT wskazuje SHA końcowy kodu i dokumentów.
- Worktree tematu zachowany. Brak katalogu .target (Cargo nie uruchamiano, brak zmian w Rust).

NAPRAWA USTALEŃ FINAL CONTROL r1:
1. Raporty kontraktu w commicie: 12-obrona-r1.md i 10-operator-r1.md są w commicie 187a73700. 11-evaluator-r1.md dla tego tematu NIE ISTNIEJE (ani w worktree, ani w indeksie, ani w historii `git log --all`; pliki o tej nazwie są tylko w runs innych tematów). Operator nie pisze raportu Evaluatora, więc go nie odtwarza. Brak jest jawny w 12-obrona-r1.md (KOREKTA R2, pkt 1) i w 10-operator-r1.md (KOREKTA R2).
2. Sprostowanie: teza „w commicie jest tylko POLE-BITWY” była fałszywa i jest usunięta. Dowód (git ls-tree HEAD): gra-robocza/Gra-ROBOCZA.html (69 881 460 B) i gra-robocza/Gra-ROBOCZA-POLE-BITWY.html (57 298 763 B) są w indeksie. Liczby: pełny checkout HEAD = 149 plików >2 MB; po filtrze narzędzia (bez binariów, plików generowanych, locales/, dyspozycje/) = 140; sparse worktree = 138, bo dwa pliki gra-robocza/ mają skip-worktree i nie ma ich na dysku (140 − 2). Wyniki klas bez zmian: klasa e czyta indeks (git grep --cached), więc obejmuje też te pliki.
3. Bramka check-new-code-en: komenda z dispatchu bez --base kończy się kodem 2 („error: --base is required (or LANG_LINT_BASE)”). Zapisana poprawna bramka: `node tools/i18n/check-new-code-en.mjs --base d86cc2de092a1414e03ceed181b736e68ca9fa9f --head HEAD --mode error` → „new-code-en: 0 hit(s); 436 in-scope added line(s) in 3 file(s)”, exit 0. Pomiar przy HEAD 35788571a; korekta nie zmienia kodu.
4. Panele niepodłączone do gry (dispatch U6, „zostają”): zapisane w 12-obrona-r1.md (pkt 4) i 10-operator-r1.md. Klucze takich paneli mają trafienia w src/, więc są klasy a (reguła przeciw samooszukiwaniu z dispatchu). W proposal() (tools/i18n-unused-keys.mjs:201-209) nie ma osobnej kategorii, bo narzędzie ich nie wyodrębnia. Lista do usunięcia = klasa e (1 klucz, ttvw-zelazo); do ręcznego sprawdzenia = klasa d (3 klucze: turn-counter, units-count, menu-quit). W tym przebiegu nie wyłoniono kluczy d ani e należących do paneli. Nie zmieniano kodu: punkt wymagał zapisu.
5. U4 w literalnej formie: próbka 30 kluczy klasy e jest niemożliwa, bo klasa e ma 1 klucz. Sprawdzono: (a) pełną klasę e, 1/1: ttvw-zelazo, `git grep -F --cached ttvw-zelazo` poza locales/ i dyspozycje/ = 0 trafień; untracked = 0 trafień; git blame: commit 5e0845a87. (b) Kierunek przeciwny: 30 kluczy klasy a w sample-u4.tsv (pierwsze użycie w kodzie front, każde z t()/tx()/i18nT() albo literału tabeli); plik ma 32 linie: nagłówek, 30 wierszy klasy a i 1 wiersz klasy e. Wynik: pełna klasa e zbadana; próbka 30 jest dla klasy a i nie spełnia literalnej formy U4.

TESTY (korekta r2; kod bez zmian, dane z gates-obrona-r1.txt):
- node --test tools/i18n-unused-keys.test.mjs (z src-tauri/frontend-v2): 11/11 ok, exit 0.
- node tools/i18n/check-new-code-en.mjs --head HEAD --mode error (bez --base, dispatch): exit 2, wymagany --base.
- node tools/i18n/check-new-code-en.mjs --base d86cc2de092a1414e03ceed181b736e68ca9fa9f --head HEAD --mode error: 0 trafień, 436 linii w 3 plikach, exit 0.
- git diff --check d86cc2de092a1414e03ceed181b736e68ca9fa9f HEAD: exit 0 (cały temat). Przy add: usunięto spacje na końcu linii w 12-obrona-r1.md (dziedziczone z r1; git diff --check zgłaszał je w pliku raportu).
- Wcześniejsze wyniki r1 (test:i18n 7/7, typecheck, check, node --test 35/35, narzędzie exit 0) nie były ponawiane, bo kod się nie zmienił; pozostają w gates-obrona-r1.txt.
- Narzędzie: wynik r1 bez zmian (5059 kluczy; a=4649, b=0, c=406, d=3, e=1).

BLOKADY: brak blokad technicznych.

DO DECYZJI CZŁOWIEKA (nierozstrzygnięte w tej rundzie, blokują integrację, nie rundę):
- (a) U1: walker prefiksów (tools/i18n-unused-keys.mjs, frontPrefixes) to odstępstwo od „rząd 150 linii”: 284 + 148 linii. Akceptacja albo przeniesienie zbierania prefiksów do i18n-keys.mjs.
- (b) ttvw-zelazo: zaszyte etykiety epok („Żelazo”: techTreeView.ts:145, k01a-fundament.ts:721, buildingAdapter.ts:88) to osobny temat; tutaj klucz ma kind value-in-front i propozycję „check by hand”, nie usuwanie.
- (c) Zapis U4 (próbka 30 w klasie e vs kierunek przeciwny): patrz pkt 5 korekty; decyzja, czy wymóg dotyczy klasy e, czy kierunku przeciwnego.

NASTĘPNY KROK: Final Control r2 na commicie 187a73700b74806b40dfa8718982c13a0ebfc325 w worktree wt-klucze-nieuzywane (sprawdzić pkt 1-5 z ustaleń r1). Po Final Control: integracja wyłącznie orkiestratora. Decyzje (a) i (b) wymagają człowieka przed integracją.

RUNDY: 2/5. Wynik rundy 2: naprawa wykonana, bramki zielone, brak nowych FAIL.

DEPLOY/PUSH: NIE WYKONANO. Brak push, brak PR, brak merge do wip, brak zmian w gra/ i gra-robocza/, brak uruchomień CI.
