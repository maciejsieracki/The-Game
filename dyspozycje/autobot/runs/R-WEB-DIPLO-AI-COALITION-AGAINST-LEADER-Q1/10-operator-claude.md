STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw GRACZOWI-liderowi (Q116=B + utoczenia 1–3 + zasada projektowa): warunki (a)–(k) z dispatchu; Normalny/Trudny; limit uczestników wg epoki gracza (Kamień 2, Brąz 3, Żelazo 4); suma sił > 80% siły gracza; rozpad przy pokoju/ustaniu zerowego Zaufania; ostrzeżenie kilka tur przed bramką 40 tur.
ZMIANY/COMMIT: commit 3abef2ccb (K2) — nowe pliki: gra/src/game/diplomacy-coalition.ts (czysta logika), gra/data/diplomacy-coalition-params.json (parametry), gra/tools/diplomacy-coalition-test.cjs (test). Ten raport: dyspozycje/autobot/runs/R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1/10-operator-claude.md. Baza 7f3bdf81a. Brak zmian w main.ts, save.ts, ai*.ts, diplomacy*.ts (haki K3 nie wykonane).
TESTY: gra/tools/diplomacy-coalition-test.cjs: 16 PASS / 0 FAIL (uruchomione z typescript 5.6.3 z katalogu scratchpad przez NODE_PATH; gra/node_modules nie jest zainstalowane w worktree). Mutanty (usunięcie każdego warunku osobno): lider, suma>80%, limit epoki, wyłączenie Łatwego, wyłączenie sojuszników gracza, Zaufanie>0, rozpad przy pokoju, flaga wyłączona — 8/8 wykryte (każdy daje FAIL). tsc --noEmit --strict na samym module: exit 0. Bramki K5 (tsc całego projektu, logic, tech-tree, diplomacy-test, ai-test i pozostałe z dispatchu) NIE URUCHOMIONE — K3/K4 nie wykonane. Pomiar K6: NIE ZMIERZONO.
BLOKADY: (1) K1 (tabela punktów zaczepienia) wykonana tylko w rozpoznaniu, bez pliku; punkty: diplomacy-zero-trust.ts (licznik Zaufania ≤0, zeroTrustBreakDue), diplomacy-military-strength.ts (compareMilitaryStrength, progPrzewagiProc), ai-ai-alliance-proposal.ts (tworzenie sojuszu AI↔AI), diplomacy-knife-in-back.ts (KNIFE, działa niezależnie). (2) K3 NIE WYKONANE: brak tick koalicji w ai/dyplomacji/main.ts, brak wypowiedzenia wojny AI→gracz, brak pola w zapisie (save.ts) i round-tripu, brak ostrzeżenia w dzienniku. (3) K4 NIE WYKONANE: teksty poradnika/encyklopedii, wikiBundle.json, wiki-rules-text-guard-test. (4) K5 bramki NIE URUCHOMIONE. (5) Automatyczny sojusz koalicyjny bez progu Zaufanie≥90/Relacja≥130 (utoczenie 2) NIE zaimplementowany; moduł tylko wybiera uczestników i sumuje siły.
RUNDY: 1/5
NASTĘPNY KROK: runda 2 — K3 (haki w ai-ai-alliance-*.ts / diplomacy*.ts / main.ts / save.ts, pole stanu koalicji z obsługą starych zapisów), potem K4 (teksty + regeneracja wikiBundle), potem K5 (bramki). Uwaga orkiestratora: K3–K5 nie mieszczą się w jednej rundzie Haiku; rozważyć podział na K3 oraz K4+K5.
DEPLOY/PUSH: NIE WYKONANO

ZAŁOŻENIA (do korekty przez orkiestratora, bez pytania właściciela):
- „Siła” = computeMilitaryStrength / compareMilitaryStrength (wejście: sila), nie Power. „Wyraźnie najsilniejszy” = przewaga 'A' wg progPrzewagiProc (domyślnie 20%) wobec KAŻDEJ AI osobno.
- „Zerowe stosunki” = relacjaDoGracza === 0 (liczbowo). Jeśli silnik trzyma relację jako etykietę, K3 musi ją zmapować na zero.
- Pokój z graczem wyklucza kandydata (rozpad, warunek h).
- Suma sił liczona tylko z wybranych uczestników (top-N wg siły w limicie epoki); koalicja powstaje tylko, gdy suma·100 > 80·siłaGracza (ścisła nierówność; dokładnie 80% nie wystarcza).
- Ostrzeżenie w turach [oknoWojenTur − ostrzezenieTur, oknoWojenTur) = tury 37–39 (oknoWojenTur=40 = bramka R1).
- Epoki w kodzie: 'stone' | 'bronze' | 'iron' (jak w ai.ts); poziomy: 'normal' | 'hard' (jak w save-label.ts / culture-religion.ts); K3 mapuje na identyfikatory silnika.

DECYZJA WYMAGANA: brak (wszystkie wartości z utoczeń 1–3 wpisane w params).

Uwaga dla orkiestratora: PYTANIA-OTWARTE.md w bazie 7f3bdf81a NIE zawiera wpisów Q114–Q116. Są na gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (linie ~32955–32985). Treść decyzji użyto z dispatchu i z tej gałęzi.

## RUNDA 2/5 (Operator HAIKU 5.5) — raport częściowy
STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw graczowi-liderowi (Q116=B + utoczenia 1–3 + zasada projektowa) — wykonanie K1→K5.
ZMIANY/COMMIT: K1 wykonane: `runs/.../K1-hooki.md` (mapa punktów zaczepienia, plik:linia), commit 526574149. Baza 5ffa5c13f (K2 z r1: moduł czysty + params + test). Brak zmian w kodzie gry w tej rundzie.
TESTY: NIE URUCHOMIONO. Brak `npm ci` w worktree (tsc, testy) — bramek K5 nie wykonano; brak testów zachowania K3 i mutantów.
BLOKADY: K3 (haki w ai/dyplomacji, main.ts, save.ts, auto-sojusz koalicyjny bez progu 90/130, wypowiedzenie AI→gracz, ostrzeżenie, rozpad, stan w zapisie) NIE wykonane — zakres większy niż pozostały budżet rundy. Otwarte punkty z K1 §G: getter poziomu trudności silnika, mapowanie epoki liczbowej→'stone|bronze|iron', predykat „sojusznik gracza”, gate typu 'wspolna' vs ALLYCAP, serializer save.ts. K4 (teksty poradnik/wiki, wikiBundle) i K5 (bramki) NIE wykonane.
RUNDY: 2/5; ostatni werdykt r1: FC FAIL (tylko K2).
NASTĘPNY KROK: runda 3 — K3 wg K1-hooki.md: najpierw rozstrzygnąć §G (getter trudności, mapowanie epoki), potem tick koalicji po processDiploCrisisQueue (main.ts ~27598) z wzorcem ownerDeclareWarOn/processDiploCrisisQueue; zapis stanu w save.ts/restoreGameFromSave; potem K4 i K5 (npm ci --ignore-scripts; tsc bez --ignoreDeprecations).
DEPLOY/PUSH: NIE WYKONANO
