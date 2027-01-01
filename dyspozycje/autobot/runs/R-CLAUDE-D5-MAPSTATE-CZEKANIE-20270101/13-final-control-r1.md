STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101
GOAL: Poz. 237: main.mapState.test.mjs — stałe okna wait(40)/wait(20) zastąpić czekaniem na stan (kandydat flake'a z poz. 217). Kryteria K1–K3 z 00-dispatch.md.
ZMIANY/COMMIT: Zbadany stan 23973482385a0166761751f3f4d4e8a8c8d7be2e (gałąź claude-wip/d5-mpcz, HEAD 2397348238). Zakres względem bazy 7fc94368a045f4248f2bf3b917cae6b6de00a5b8: tylko src-tauri/frontend-v2/src/main.mapState.test.mjs (+ katalog runu). Zakres względem bazy operatora 5ff1184af5 różni się wyłącznie o 00-dispatch.md, więc zakres kodu jest identyczny. Commit kodu 30e43cbaa4. Nie commitowano, nie pushowano, nie zmieniano gra/ ani src/main.ts. Worktree FC usunięty.
TESTY: Pomiary na świeżym worktree w stanie 23973482385a; npm ci w src-tauri/frontend-v2 (worktree własny); wszystkie testy node --test bez CARGO.
BLOKADY: brak blokad formalnych. Mutacje wykonane na src-tauri/frontend-v2/src/controller/transport.ts (adapter, przez który main.ts wywołuje invoke), nie na main.ts; przywracane kopią (cmp z kopią przed zmianą), po każdej mutacji git diff pusty.
RUNDY: 1/10
NASTĘPNY KROK: Orkiestrator: integracja wg ścieżki; obowiązek odnotowania notatek poniżej (brak poprawki przed integracją).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (numer = numer zarzutu; brak odpowiedzi na zarzuty, więc liczą się jak PRZYJMUJĘ)

1. Brak ustaleń wymagających naprawy; notatki 1–4 nie blokują.
   Orzeczenie: ODDAL (zarzut jako całość zgodny z faktami; notatki poniżej zweryfikowane osobno).
   - NOTATKA 1 (baza 7fc94368a0 vs 5ff1184af5): potwierdzone. `git diff --stat 7fc94368a0..5ff1184af5` zmienia tylko 00-dispatch.md (23 linie). Zakres kodu identyczny.
   - NOTATKA 2 (trailer Co-Authored-By): potwierdzone. Commit 30e43cbaa4 i commity operatora/obrony kończą się Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session zgodnym z sesją z przypomnienia o atrybucji.
   - NOTATKA 3 (okno wykrywania spóźnionych wywołań ok. 40 ms, jak w starym oknie): nie udało się potwierdzić konkretnej granicy 40 ms. Mutant „co trzecie wywołanie silnika spóźnione o D ms” daje przy D = 20, 40, 100 ms tyle samo czerwonych w nowym i w bazowym teście (17, 17, 14 względem 17, 17, 14). Nie ma regresji względem bazy. Zarzut o braku regresji potwierdzony.
   - NOTATKA 4 (pojedyncza mutacja późnego wywołania nie czerwieni; wariant co trzecie = 7 czerwonych): częściowo potwierdzone. Pojedyncze późne wywołanie (60 ms) po N-tym wywołaniu silnika: nowy test czerwieni dla N=10 i N=30 (1 czerwony), nie czerwieni dla N=70; bazowy test: N=10 czerwony (1), N=30 i N=70 zielone. Nowy test jest więc co najmniej tak czuły jak bazowy. Liczba 7 nie została odtworzona (mój mutant daje 17 czerwonych), bo wariant mutacji jest inny. Tę lukę wskazuje już zarzut; nie jest to regresja.

## Kryteria końca K1–K3 (pomiary na 23973482385a0166761751f3f4d4e8a8c8d7be2e)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: czerwień odtworzona sztucznym opóźnieniem mocka (kopia testu bazowego) | kopia 7fc94368 z opóźnieniem odpowiedzi 60 ms (wrapper na core.invoke): `node --test` = 0 pass / 23 fail. Uwaga: w dispatchu podano 16 czerwonych przy 60 ms; mój wariant mocka daje 23, więc liczba się różni, ale czerwień jest odtworzona. | spełnione |
| K2a: to samo opóźnienie 60 ms nie czerwieni (nowy test) | kopia nowego testu z opóźnieniem 60 ms, odpowiedź przez `.then(wait 60)` przed zwolnieniem pending: 23 pass / 0 fail | spełnione |
| K2b: większe opóźnienie 200 ms nie czerwieni (nowy test) | jw. z 200 ms: 23 pass / 0 fail; bazowy z 200 ms: 0 pass / 23 fail | spełnione |
| K2c: asercje bez osłabienia | `grep -o 'assert\.[a-zA-Z]*'`: baza 88, nowy 89. Diff usuwa jedną linię z assert, ale przenosi ją do answerInvoke (`assert.equal(command, 'engine_command')`); nowa asercja `assert.equal(quiet, 4, 'settle…')`. Brak utraconej asercji. | spełnione |
| K2d: kontrola negatywna – brak wywołania silnika nadal czerwieni | mutant transport.ts: `render_session` zwraca null bez wywołania: nowy test 1 pass / 22 fail | spełnione |
| K2e: kontrola negatywna – nadmiarowe spóźnione wywołanie nadal czerwieni | mutant: każde wywołanie engine_command z dodatkowym wywołaniem po 200 ms: 2 pass / 21 fail; mutant co trzecie wywołanie +60 ms: 6 pass / 17 fail | spełnione |
| K2f: testy „nic nie zostało wywołane” czułe na pojedyncze spóźnione wywołanie | mutant pojedynczy, N-te wywołanie silnika + 60 ms: N=10 czerwony (1 fail), N=30 czerwony (1 fail), N=70 zielony; baza: N=10 czerwony, N=30 zielony, N=70 zielony | spełnione w sensie „nadal”, czułość nie jest pełna (patrz zarzut 4; nie regresja) |
| K2g: mutacja main.ts na kopii | zamiast main.ts zmutowano transport.ts (adapter wywołań używany przez main.ts); przywracano kopią; `git diff` po mutacjach pusty | spełnione z odchyleniem (mutacja w adapterze, nie w main.ts) |
| K3a: 20/20 powtórzeń zielonych | 20 kolejnych `node --test src/main.mapState.test.mjs` pod obciążeniem (4 procesy pętli CPU): 20 przebiegów, 0 czerwonych. Nie wykonano osobnej serii 20 bez obciążenia. | spełnione |
| K3b: git diff --check czysto | `git diff --check 7fc94368a0..HEAD`: exit 0, bez wyjścia | spełnione |
| K3c: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 7fc94368a0 --head HEAD`: „new-code-en: 0 hit(s); 0 warning(s); 69 in-scope added line(s) in 1 file(s) checked”, exit 0. Dodatkowo `git diff … | grep '^+' | grep -c` polskich znaków: 0 | spełnione |

Kryteria niemierzone osobno: czas CPU (user) dla porównań w tych samych warunkach (dispatch, zasada „podawaj też czas CPU”) nie został zmierzony; nie jest to kryterium K1–K3, więc nie blokuje.

## Ustalenia do naprawy
Brak. Nie ma defektu w zakresie tematu, który wymaga poprawki przed integracją.

## Uwagi (bez blokady integracji)
- Residualna luka: pojedyncze późne wywołanie silnika, które wypada poza oknem callsOf, nie czerwieni testu (N=70 w mojej próbie). Bazowy test ma tę samą lukę, nie jest regresją. Kandydat na osobny temat, nie na ten.
- Mutanty i mock: liczby czerwonych różnią się od podanych w dispatchu (16 przy 60 ms; 7 dla wariantu co trzecie), bo implementacja mocka i mutanta jest inna. Sens pomiarów (czerwień bazy, zieleń nowego testu, czułość na wywołania) został potwierdzony.
- Nie uruchamiano cargo ani natywnej aplikacji Tauri (zgodnie z dispatchem); CARGO_TARGET_DIR nie powstał.

## Werdykt
PASS-WITH-NOTES. defenseNeeded=false: uwagi nie wymagają poprawki przed integracją.
