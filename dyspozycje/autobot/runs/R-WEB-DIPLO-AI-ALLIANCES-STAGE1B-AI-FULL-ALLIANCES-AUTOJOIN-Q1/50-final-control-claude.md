STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1
GOAL: sojusze AI↔AI jako formalne traktaty (CZĘŚĆ 1) + automatyczne wejście sojuszników PEŁNYCH do wojny sojusznika z twardymi wyjątkami R1/R2 i bez kary Wiarygodności (CZĘŚĆ 2); CZĘŚĆ 3 wydzielona do ALLY1D.
ZMIANY/COMMIT: kandydat e666f9031a93bae1f6e1547b57df38b342f8623e; baza e2b748765d26ea4b7c8dde53fbeb5c5af883f55a jest jego przodkiem (git merge-base --is-ancestor: TAK). git diff --stat: 15 plików, +1015/-102. Wszystkie w allowliście (gra/src/game/*, main.ts, gra/data/diplomacy-alliance-war-params.json, gra/tools/*-test.cjs, wikiBundle.json, docs/encyklopedia, runs/<ID>/). ai-params.json NIE zmieniony (zarzut 7 zamknięty: flaga jest w diplomacy-alliance-war-params.json, w allowliście `gra/data/diplomacy*.json`). Raport FC: ten plik.

TESTY (własne uruchomienie na e666f9031, gra/, npm ci wykonane; maksymalny poziom: testy wykonawcze nie mają suwaków trudności, flaga sojuszPelnyWejscieAutomatyczne=true = stan docelowy):
- tsc --noEmit: tylko znany eventViewport.ts:38 (TS2488); poza tym 0 błędów
- 6 bramek referencyjnych: logic 213/213, tech-tree 20/0, research 33/33, unit-replace 21/21, combat 6/6, unit-power 6/0
- alliance-war-join-loop 32/0; alliance-war-wiring-ast 23/0; alliance-full-auto-join 16/0; alliance-war-obligation 14/0
- ai-ai-alliance-proposal-exec: ALL GREEN (mutanty wykryte); ai-ai-alliance-surcharge: ALL GREEN (D8 naprawione); ai-ai-alliance-tick 19/19, mutanty 8/8; ai-ai-alliance-limit OK, mutanty 4/4 + wiring 4/4
- city-state-alliance 74/0; ai-test 297/0; diplomacy-test 149/0; diplo-tick-war-brake 51/0; zero-trust: diplo-war-declare 45/0, unit 44/0, save-roundtrip 11/0; era-war-pairing-alliance 19/0; wiki-rules-text-guard 18 fraz PASS, 0 FAIL
- WŁASNE MUTACJE wiringu main.ts (zrobione przez FC, przywrócone, git status czysty):
  MF (usunięcie interCivWarBlockedForAi z bramki pętli) -> AST 21/2 WYKRYTE
  MK (usunięcie warLimitAllowsDeclaration) -> AST 21/2 WYKRYTE
  MG (honors bez sojuszPelny) -> AST 21/2 + exec 15/1 WYKRYTE (wykonawczo)
  MH (bezKary:false) -> AST 21/2 WYKRYTE
  MI (joinAllyToWar bez sojuszPelny) -> AST 21/2 WYKRYTE
  MJ (pelnyAutomatyczny:false) -> exec 15/1 WYKRYTE (wykonawczo)
  ME (wartość flagi false w JSON) -> NIEWYKRYTE przez 3 testy tematu (16/0, 23/0, 32/0) — patrz UWAGA 1

OCENA ZARZUTÓW (bez etykiet ról):
1 (wiring tylko regexy, pętla niewykonywana) — ZAMKNIĘTY. Pętla wyciągnięta do alliance-war-join-loop.ts i wykonywana w teście (32/0); wiring main.ts sprawdzany AST, nie regexem (main.ts nie da się uruchomić w node); moje mutacje MF/MG/MH/MI/MJ/MK wykryte.
2 (brak macierzy) — ZAMKNIĘTY. Macierz wykonawcza obecna w alliance-war-join-loop/full-auto-join (64 komórki wg obrony; własne uruchomienie 32/0 + 16/0); mutacja MF (R1/R2) już wykrywana.
3 (flaga nietestowana wykonawczo) — ZAMKNIĘTY CZĘŚCIOWO (UWAGA 1): ścieżka flagi OFF jest testowana na czystej funkcji (MJ wykryta), ale sama wartość w JSON nie jest sprawdzana (ME niewykryte).
4 (brak mutacji wiring) — ZAMKNIĘTY: 13 mutantów AST + 7/7 pętli + 4/4 planu zgłoszone przez obronę; 6 z 7 moich niezależnych mutacji wykryte.
5 (wojna epoki a sojusznik, kolizja z Q114/decyzją 2026-11-22) — ODDAL: NIE jest wadą kandydata. Kod (ai.ts ~7349, decyzja właściciela 2026-11-22 „sojusz NIE blokuje wojny epoki”) przeczy zdaniu dispatchu „sojusze wykluczają wojnę epoki”; tekst Q114 właściciela sam zawiera obie tezy (wojna epoki może trafić sojusznika AI i wtedy jego sojusznicy wchodzą). Operator słusznie nie zmieniał zachowania; testy E1–E3 utrwalają stan obecny (era-war-pairing-alliance 19/0). Wymaga pytania ABC do właściciela przez orkiestratora (język gry: „czy zaprzyjaźniona cywilizacja może zostać wylosowana jako cel wojny epoki?”).
6 (kara Wiarygodności przy wejściu) — ZAMKNIĘTY: planDeclarationCredibility + bezKary dla sojuszu pełnego (brak N2, brak ostatniePrzewinienieWobecNas, n1Zastosowany=true); testy planu C1–C6; mutacja MH wykryta. Skutek liczbowy w pełnej grze: NIE ZMIERZONO.
7 (ai-params.json poza allowlistą) — ZAMKNIĘTY: plik bez diffu względem bazy; flaga w diplomacy-alliance-war-params.json.
8 (braki zakresu) — ODDAL: tabela regresji jest w 30-obrona-claude.md; test „tick-brake” = diplo-tick-war-brake-test 51/0. KROK 4 (pomiar 40–60 tur, ≥3 ziarna, Trudny, bloki > połowy cywilizacji) NIE ZMIERZONO (FC też nie uruchomił: dispatch dopuszczał „jeśli zdążysz”; wymaga dłuższego harnessu). Warunek DECISION_REQUIRED o blokach pozostaje NIESPRAWDZONY.

UWAGI:
1. Wartość flagi w diplomacy-alliance-war-params.json nie jest chroniona testem (mutacja ME przechodzi). Niski priorytet: dopisać asercję odczytującą JSON (true) w alliance-war-wiring-ast lub full-auto-join.
2. W obowiązku 'attacked' (obrona ofiary) sojusznik sojuszu PEŁNEGO też wchodzi automatycznie (sojuszPelny=kind==='sojusz_pelny'); zgodne z Q114, ale rozszerza zasięg poza literę „declared_war” — warto potwierdzić w pomiarze.
3. Brak zmiany kodu przy wojnie epoki: zachowanie sojuszników wokół wojny epoki wg decyzji 2026-11-22.

BLOKADY: brak blokad technicznych. Warunki przed DEPLOY: (a) pomiar KROK 4 (bloki, wspólne wojny; ALLIANCEMEAS #434 / osobny temat pomiarowy), (b) decyzja właściciela w sprawie zarzutu 5.

RUNDY: FC po rundzie obrony 3 (kandydat e666f9031); limit 5 rund niewyczerpany.
NASTĘPNY KROK: integracja orkiestratora (po ustaleniu decyzji z zarzutu 5 i pomiaru bloków; kandydat jest kompletny dla CZĘŚCI 1–2, CZĘŚĆ 3 = ALLY1D), potem bramki integracyjne.
UWAGI-DLA-ORKIESTRATORA: patrz UWAGI 1–3 wyżej; brak nowych sesji/zadań.
DEPLOY/PUSH: NIE WYKONANO
