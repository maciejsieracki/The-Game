STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1
GOAL: pamiec wspolnej wojny ("towarzysze broni", Q115=B) - Zaufanie po zakonczonej dlugiej wspolnej wojnie, zanikajace wolno.
ROLA: Evaluator (runda 2), kandydat c9bc7cd24, baza 8228d0a6b. Brak werdyktu koncowego (FC).

ALLOWLISTA: git diff --name-only 8228d0a6b..c9bc7cd24 = docs/encyklopedia/pojecia/wspolna-wojna.md, runs/.../10-operator-claude.md, gra/src/data/wikiBundle.json (1 linia), gra/src/game/shared-war-memory.ts. Wszystko w allowliscie, brak zmian logiki gry poza zakresem, brak oslabionych testow.

TESTY (wlasny przebieg na c9bc7cd24, npm ci --ignore-scripts):
- tsc --noEmit: tylko znany blad eventViewport.ts:38 (TS2488). TS2322 z r1 naprawione.
- shared-war-memory 665/0; logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; diplomacy 149/0; ai 297/0; diplo-shared-war-cap 24/0; limit-exempt 26/0; war-limit-unit 57/0; alliance-war-call-saveload 7/0; wiki-rules-text-guard 18 PASS / 0 FAIL.
MUTACJE wlasne: (M1) usuniecie clamp 0-100 w applySharedWarMemoryTrust -> 663/2 (wykryta). (M2) poprawka przecieku z zarzutu 1 (zachowanie applied przy ponownym zapisie) -> 665/0 (NIEWYKRYTA - brak testu na ten przypadek).
DOWOD ZARZUTU 1 (transpilacja realnego modulu, skrypt w scratchpad leak.cjs): Zaufanie bazowe 40; wojna 1 konczy sie t50 (+20 -> 60); wojna 2 konczy sie t100 przy applied=20 -> wpis przepisany {endTurn:100, applied:0}; tick t101 dodaje kolejne +20 -> 80; po pelnym zaniku koncowe Zaufanie = 60 zamiast 40 (trwaly przeciek +20).

ZARZUTY:
1. gra/src/game/shared-war-memory.ts recordSharedWarMemory (l.~72): ponowne zakonczenie wspolnej wojny tej samej pary przed wygasnieciem poprzedniej pamieci nadpisuje wpis {endTurn, applied:0}, choc Zaufanie zawiera juz naliczone `applied`; wczesniejsza premia nigdy nie jest cofnieta -> trwale, kumulujace sie zawyzenie Zaufania (dowod: 60 zamiast 40; przy kolejnych wojnach rosnie do clamp 100). Lamie zasade "premia zanika". Test C (l.112) utrwala applied:0; mutacja M2 przechodzi. Wymagana poprawka + test na ponowny zapis.
2. Parametr `maks` jest martwy: bonus = min(maks, premia), a premia=20 < maks=40, wiec nic nie ogranicza sumy dla pary (patrz zarzut 1); dispatch: "maks = gorny limit premii dla pary". Brak testu sumy dla pary.
3. GOAL 4 (pomiar K: sojusze/wojny AI<->AI t60/t100 baza vs kandydat, Trudny, 8 AI): NIE ZMIERZONO w r2 (Operator wskazal czas/harness), mimo wprost polecenia w DODATKU. Brak liczb; nie uznaje za wykonane.
4. Round-trip przez serializer silnika (save -> load) pola sharedWarMemory: NIE ZMIERZONO - pkt 4 DODATKU niewykonany. Warstwa H testu to regex po tekstach zrodlowych (main.ts/save.ts), nie zachowanie; brak testu serializacji (save.ts:444/789, main.ts:43520/54263).
5. Dispatch: premia do "Zaufania/Relacji"; kod i dokumentacja tylko Zaufanie (decyzja inzynierska, udokumentowana w encyklopedii; do potwierdzenia przez orkiestratora).
6. Pokrycie pary gracz<->AI niezweryfikowane: tick i zapis w main.ts dzialaja tylko w runAiAiSharedWarProposals za bramka isWarRulesMultiwarEnabled; przy fladze OFF pamiec nie powstaje ani nie zanika. Operator sam zapisal "NIE ZWERYFIKOWANO". Brak testu zachowania.
7. Dokumentacja: dodano tylko encyklopedie (wspolna-wojna.md) + bundle; poradnik (Czesc XII par.74) bez wpisu "towarzysze broni" - dispatch wymagal "poradnik/encyklopedia"; spelnione czesciowo. wiki-rules-text-guard zielony, ale nie obejmuje nowej sekcji (brak frazy strazniczej).

BLOKADY: brak
RUNDY: ocena r2/5
NASTEPNY KROK: runda 3 Operatora: poprawic zarzut 1 (test czerwony->zielony, M2), zarzuty 3 i 4 (pomiar K lub konkretne NIE ZMIERZONO; test save/load przez serializer), zweryfikowac pare gracz-AI.
DEPLOY/PUSH: NIE WYKONANO
