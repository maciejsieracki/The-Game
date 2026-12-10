STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; Evaluator nie wydaje werdyktu końcowego)
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: niezależna ocena kandydata 261903183 (baza 886a4736a): czy pomiar koalicji/pamięci jest rzetelny, a werdykt ŻYWA/MARTWA poparty danymi.
ZMIANY-COMMIT: ten plik. Kandydat 261903183 vs baza 886a4736a: 44 pliki, WSZYSTKIE pod runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/ (allowlista OK); `git diff --stat 886a4736a 261903183 -- gra` puste = zero zmian gra/, brak osłabionych testów (kandydat nie dotyka testów).

## Co sprawdziłem SAM
- Allowlista i brak zmian gra/: jw.
- tsc / 5 bramek referencyjnych / testy tematu: NIE URUCHAMIANE — kandydat nie zawiera zmian gra/, więc bramki kodowe są bez znaczenia; dispatch nie definiuje testów jednostkowych tematu. Mutacja testów dowodowych: nie dotyczy (brak testów).
- instrument-v2.patch: `git apply --check` na drzewie 261903183 (gra == baza) -> APPLY_OK. Patch jest odczytowy (decideCoalition/isCoalitionCandidate wołane tylko do logu; hak __coalMeasure.setTrust/setState/setMemory to kopia pomiarowa poza repo).
- Przeliczyłem histogramy powodów z SUROWYCH coaldbg.jsonl niezależnym skryptem: natural-trust {lider 28, brak_uczestnikow 41}; trust0 s4242 (v1 i rt) {lider 26, brak 2, ok 13, suma_sil 18}; s7 {26, 2, ok 16, suma_sil 15}; n100 {lider 42, brak 2}; pasywny s4242 {lider 99} — ZGODNE z raportem. Maks. stosunek 4,876/4,95/3,503/1,276, maks. AI z Zaufaniem<=0 = 1/7/7/1 — zgodne.
- Zdarzenia: s4242 utworzona t30, rozpad t43; s7 utworzona t30, rozpad t46; dziennik: ostrzeżenie t37, wojna Sumerowie t40, koniec t43 — zgodne. Próg lidera: min stosunek przy lider=true 1,22–1,29, maks. przy lider=false 1,06–1,11 (trust0: 0,544) — zgodne z progiem ok. 1,2.
- Cytaty plik:linia na 886a4736a: diplomacy-coalition.ts:79-80, :84-97, :282-284; main.ts:12830, :12892, :27118 — wszystkie zgodne.
- decl.jsonl s7: gateDetail limitNaturalnych_dopuszcza:false, evaluateInterCivWarGate:'ok', wojnyAtakujacego niepuste — potwierdza hamulec nr 3.
- Round-trip: roundtrip.jsonl (coalEqual/memEqual true, stan zerowany przed wczytaniem) — zgodne z raportem.

## ZARZUTY (numerowane)
1. Raport, wiersz PASYWNY s4242: „gracz 122,5 pkt vs AI 1000–5000+, stosunek 0,02–0,12" jest NIEDOKŁADNY. Surowe dane (dane/seed4242/coaldbg.jsonl): playerSila 92,5 (t2) -> 152,5 (t26–t58) -> 70 (t66–t74) -> 0 (od ok. t82); siła AI 82,5–7165; stosunek 1,0 (t2) … 0,035 (t42) … 0 (po t82). Wniosek jakościowy (lider = powód 99/99) pozostaje prawdziwy; liczby w wierszu do poprawki. Nieopisane: pasywny gracz od ok. t82 ma siłę 0.
2. Etykieta werdyktu „koalicja ŻYWA mechanicznie" opiera się na scenariuszu SZTUCZNYM (300 klonów od t27 + hak setTrust=0 u 7 AI co turę od t30). Naturalna droga do Zaufania<=0 u >=2 AI (np. agresja gracza, zerwane umowy) NIE została zmierzona; wariant naturalny zmierzono tylko na s4242 (s7 naturalnego nie uruchomiono — raport to przyznaje). Dla celu (5) „żywa czy martwa w zwykłej grze" uczciwsze brzmienie: „w partii AUTO nie powstaje (0/99, 0/41 tur lidera); mechanizm działa po sztucznym spełnieniu warunków". Orkiestrator nie powinien czytać „ŻYWA" jako „zachodzi w realnej grze".
3. Hamulec nr 3 (limit 1 wojny naturalnej) potwierdzony gateDetail tylko na s7; na s4242 decl.jsonl ma wyłącznie napis bramka_wojen_R1_R2_limit bez szczegółów — raport to zaznacza, ale pkt 3 „Co blokuje" uogólnia („ten sam komunikat") na s4242 bez dowodu przyczyny (limit vs R1/R2).
4. Przykład pamięci „s4242 t52: 5 wpisów (w tym 7-13 endTurn 56)" nie odpowiada żadnemu wierszowi t52 w danych: v1 t52 ma 3 wpisy, rt t52 ma 2 wpisy w coaldbg (4 w roundtrip.jsonl); wpis 7-13/endTurn 56 występuje dopiero w późniejszych turach v1. Drobna nieścisłość etykiety tury; maks. 5 wpisów jednocześnie potwierdzone.
5. Luki dla celu (4)/(3) dispatchu — raport jawnie „NIE ZMIERZONO": round-trip bez jednoczesnej koalicji i niepustej pamięci; rozpad przez pokój z graczem; sojusze koalicyjne (f); poziomy Normalny/Łatwy. Koszty jednostek „wysoki" (maksimum) NIE użyte — uzasadnienie „nie wpływa na warunki koalicji" jest hipotezą, nie pomiarem (świadome odstępstwo od zasady maksimum, opisane).
6. Raport podaje bundle /home/user/vb-meas-inst2 — nie istnieje już; liczby weryfikowalne z danych w repo, ale pełne odtworzenie wymaga ponownej budowy z patchy.

Nie znaleziono: zmian gra/ poza zakresem, osłabionych testów, sprzeczności liczb agregatów z surowymi danymi, błędnych cytatów plik:linia.

TESTY: zob. „Co sprawdziłem SAM" (przeliczenia z surowych jsonl, git apply --check, diff allowlisty). Przebiegi live Chromium NIE były powtarzane przez Evaluatora (dane surowe w repo spójne z agregatami).
BLOKADY: brak
RUNDY: ocena r3 (Evaluator Claude, bez werdyktu końcowego)
NASTĘPNY KROK: Obrona -> Final Control; poprawić w raporcie operatora wiersz pasywny (zarzut 1) i sformułowanie werdyktu (zarzut 2).
DEPLOY-PUSH: NIE WYKONANO
