STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101
GOAL: Final Control rundy 2/10: weryfikacja zarzutów 1–3 do 14-operator-r2.md oraz ponowny pomiar kryteriów K1–K3 na stanie gałęzi claude-wip/d5-rwci.
ZMIANY/COMMIT: Brak zmian kodu i brak commitów. Stan zmierzony: claude-wip/d5-rwci = b77c4f8997a04d2e80c874342b2ae3a349bf9e1d. Hash z dispatchu (b77c4f899756ba1e0fd3e1da2e1a6eb30f5b0d86) NIE istnieje w repo (`git cat-file -t` → brak obiektu); wspólny jest tylko 10-znakowy prefiks b77c4f8997, dalej hashe się rozchodzą. Oceniono tip gałęzi. Merge-base z bazą 6cce108f0f086af5675d342e035b0498a04b9ec7 = 6cce108f0f. Zakres git diff 6cce108f0f..HEAD: 5 plików, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, 16-obrona-r2.md); src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json bez zmian (0 linii diff). Allowlista zachowana. Worktree FC (detached, tip gałęzi) usunięto po pomiarach.
TESTY: (tabela kryteriów poniżej; wszystkie polecenia z katalogu src-tauri/frontend-v2 worktree FC, po `npm ci` w tym worktree (rc=0). Pin 07d2fbd72 i edb8fb56 wyciągnięte przez `git archive <pin> gra`; web 86d510c66 przez `git archive 86d510c66 gra/src gra/data`.)

Tabela kryteriów końca (dispatch K1–K3) — pomiar na b77c4f8997:

| Kryterium | Pomiar (polecenie → wynik) | Wynik |
|---|---|---|
| K1: run-c4.mjs | `node tools/dom-harness/run-c4.mjs --pin-dir <edb8fb56>` → rc=1, różnic=22, jsdomErrors=75 (zgodne z wpisem json:2) | spełnione (wpis PRAWDZIWY) |
| K1: run-level1a.mjs | `--pin-dir <edb8fb56>` → rc=1, różnic=496, jsdomErrors=0 (zgodne z json:7) | spełnione (PRAWDZIWY) |
| K1: run-level2.mjs | `--pin-dir <edb8fb56>` → rc=1, różnic=485, jsdomErrors=354, consoleErrors=150, 1 min 25 s real (zgodne z json:8) | spełnione (PRAWDZIWY) |
| K1: run-k05b-dto.mjs | `node tools/dom-harness/run-k05b-dto.mjs` (skrypt nie przyjmuje pinu) → rc=0, "DTO K05A: sprawdzeń 16, błędów 0", 0,23 s; powodu "EXIT 2 / TypeError font_scale" nie odtworzono | spełnione jako pomiar: wpis PRZESTARZAŁY (json:5) |
| K1: run-k05b-units.mjs | `--pin-dir <07d2fbd72>` → rc=0, comparisons 384, differences 0; `--pin-dir <edb8fb56>` → rc=1, comparisons 384, differences 160. Cytat "pin cities.ts:552" (json:6) nie występuje; HANDEL_PCT_STEP: 07d2 cities.ts:554, edb8 cities.ts:578 | spełnione jako pomiar: powód json:6 NIEAKTUALNY, wynik czerwony na edb8 realny (160) |
| K1: run-k05b-copies (weryfikator, nie wpis) | `tools/dom-harness/verify-k05b-copies.mjs --pin-dir <edb8fb56>` → rc=1, "VERIFY K05B: FAIL (26)", m.in. "CONST HANDEL_PCT_STEP: pin cities.ts:554=undefined port=10"; na 07d2fbd72 → rc=0, "VERIFY K05B: OK" | spełnione (potwierdza zarzut 1) |
| K1: run-repin-ui2d.mjs | `--web-dir <86d510c66>` → rc=1, różnic=326, 39 s real (zgodne z json:11) | spełnione (PRAWDZIWY) |
| K1: run-repin-ui2b.mjs | `--web-dir <86d510c66>` → rc=1, różnic=703, 3 min 48 s real (zgodne z json:10) | spełnione jako pomiar FC (PRAWDZIWY); przekracza próg 2 min, patrz zarzut 2 |
| K1: run-newgame.mjs | NIEZMIERZONE przez FC: wpis drogi (operator: 3 min 53 s); dispatch zakazuje drogich harnessów | nie dotyczy pomiaru FC; wpis strukturalnie prawdziwy: K2 (checker) potwierdza, że CI uruchamia run-newgame-current.mjs |
| K1: run-repin-ui2e-cycles.mjs | NIEZMIERZONE przez FC: drogi (operator: 4 min 15 s) | nie dotyczy pomiaru FC; wynik operatora 396 różnic niezweryfikowany |
| K1: run-cycles.mjs | NIEZMIERZONE przez FC: drogi (operator: 3 min 01 s) | nie dotyczy pomiaru FC; wynik operatora 2735 różnic niezweryfikowany |
| K1: run-hud-empire.mjs | NIEZMIERZONE przez FC: drogi (operator: 2 min 10 s) | nie dotyczy pomiaru FC; wynik operatora 842 różnice niezweryfikowany |
| K2: check-dom-harness-ci | `node tools/check-dom-harness-ci.mjs` → rc=0, "ok; harness files reached from CI: 76; run-*.mjs outside CI with an entry: 11" | spełnione |
| K2: wpisy przestarzałe wymienione plik:linia | json:5 (run-k05b-dto.mjs) i json:6 (run-k05b-units.mjs) — wymienione w 14-operator-r2.md (wiersze 25–26 i 37–38); zgodne z pomiarem FC | spełnione |
| K3: diff --check | `git diff --check 6cce108f0f..b77c4f8997` → rc=0, bez wyjścia | spełnione |
| K3: bramka języka | `node tools/i18n/check-new-code-en.mjs --base 6cce108f0f086af5675d342e035b0498a04b9ec7` → rc=0, "0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s)" | spełnione |
| K3: allowlista (katalog runu) | `git diff --name-only 6cce108f0f..HEAD` → wyłącznie 5 plików w dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101/ | spełnione |

Kryteria niemierzalne przez FC z powodu dispatchu (drogie, 2+ min): run-cycles.mjs, run-hud-empire.mjs, run-newgame.mjs, run-repin-ui2e-cycles.mjs. Wyniki operatora dla nich są oznaczone jako niezweryfikowane.

Weryfikacja zarzutów (numer = numer zarzutu):
1. NAPRAW (zarzut trafny w części; poprawka wykonana). Potwierdzone: units na edb8fb56 daje rc=1 i 160 różnic, a nie rc=0; cytat "cities.ts:552" nie pojawia się w żadnym przebiegu; harness jest bramką pinu 07d2fbd72 i nie czyta pinu edb8 jako domyślnego; czerwona bramka dla edb8 to verify-k05b-copies.mjs (26 FAIL, CONST HANDEL_PCT_STEP). Liczba 160 jest odtworzona, więc zostaje. Wiersze 14-operator-r2.md (l.26) i odpowiednik w 10-operator-r1.md zawierają poprawne pomiary i korektę powodu json:6. Plik wyjątków nietknięty.
2. DO DECYZJI CZŁOWIEKA (orkiestrator). Odstępstwo od dispatchu ("drogich nie") jest jawnie opisane i oznaczone jako NIEZATWIERDZONE w sekcji "Odstępstwa od dispatchu" i w BLOKADACH. Nie zatwierdzam go i nie mogę zatwierdzić: wymaga akceptacji orkiestratora przed przyjęciem raportu. FC zweryfikował tylko run-repin-ui2b (703, zgodne z wpisem); pozostałe cztery drogie (run-cycles, run-hud-empire, run-newgame, run-repin-ui2e-cycles) pozostają niezweryfikowane.
3. NAPRAW (nit; poprawka wykonana). ZADANIA-DZIALOW.md:587 to poz. 224 (HARNESS-P5-CZERWONE), która wymienia run-level1a, level2, c4, cycles, hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles i wskazuje luki portu do spisania z właścicielem D3/D6. Wiersze 30–32 raportu wpisują D3/D6 z odwołaniem do poz. 224. run-newgame.mjs (wiersz 29) jest poza zakresem poz. 224, a raport podaje uzasadnienie braku właściciela i kieruje sprawę do decyzji orkiestratora.

Ustalenia dla orkiestratora (poza zakresem poprawek Obrony):
- Hash stanu końcowego w dispatchu (b77c4f899756…) nie istnieje w repo. Właściwy tip: b77c4f8997a04d2e80c874342b2ae3a349bf9e1d. Rekord dispatchu należy poprawić przed integracją.
- Wpisy json:5 (run-k05b-dto.mjs) i json:6 (run-k05b-units.mjs) wymagają zmiany lub usunięcia w osobnym temacie. Dispatch zabrania zmian w pliku w tym temacie, więc to nie jest blokada tego raportu.
- Nit: raport cytuje logi w katalogu scratchpad (/tmp/claude-0/.../rwci-logs/pred3/), które są nietrwałe. Przed integracją warto przenieść kluczowe wyniki do raportu lub podać ich sumy kontrolne.

RUNDY: 2/10
BLOKADY: Odstępstwo od dispatchu (cztery drogie harnessy niezmierzone przez FC, pięć uruchomionych przez operatora) wymaga akceptacji orkiestratora. Brak blokad technicznych. Nie uruchamiano natywnej aplikacji Tauri, cargo ani npm run build/dev w gra/.
NASTĘPNY KROK: Akceptacja lub odrzucenie odstępstwa przez orkiestratora; korekta hasha stanu końcowego w dispatchu; decyzja o wpisach json:5 i json:6 w osobnym temacie.
DEPLOY/PUSH: NIE WYKONANO
