STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SONDY-20261231 (poz. 187, runda 1/10)
GOAL: Lokalna bramka frontend-v2-harnesy-kb ma odtwarzać sondy NODE_OPTIONS kroku CI „K-series harnesses B” (READ_PROBE, WEB_PINS_PROBE) i sprawdzać ich wynik, tak aby zielony bieg lokalny dowodził zachowania pod sondami.

ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sond, gałąź claude-wip/d5-sond (baza 26d5e6ef31, dispatch b76ebf927c). Allowlista: tools/** i src-tauri/frontend-v2/tools/** oraz katalog runu. Zmieniony jest jeden plik: tools/bramki-przed-push.map.json:
- gate frontend-v2-harnesy-kb: polecenie bash -c zachowuje te same 11 poleceń node w tej samej kolejności i z tymi samymi argumentami co krok CI (--pin-dir "$pin_dir", pin repin-ui3-9b019a7d przez git archive). Dodano: eksport CI_PATHS_PROBE_LOG i CI_WEB_PINS_PROBE_LOG (logi w mktemp, usuwane trap), NODE_OPTIONS=--import=<check-frontend-ci-paths.probe.mjs> --import=<check-web-pins-ci.probe.mjs>, a po harnessach (jak CI: każdy harness biegnie mimo błędu poprzedniego, błąd zapisany jako ::error::) dwa strażniki na logach: node tools/check-web-pins-ci.mjs --job frontend-v2 --log <pins> oraz node tools/check-frontend-ci-paths.mjs --dynamic <reads>. Przed strażnikami NODE_OPTIONS jest zdejmowany (jak w CI). Kod wyjścia: najpierw błąd harnessu, potem strażnik.
- opis bramki zaktualizowany (usunięto zdanie „sondy nie są odtwarzane lokalnie”).
- workflowy frontend-v2.yml, rozbieżności: powody dla straznika pinów, straznika --dynamic i 11 harnessów K-B zaktualizowane (teraz biegną lokalnie na logu bramki, nie na logu całego jobu). Wzorce bez zmian, więc testy K2 (pin, harness) dalej dopasowują tekst.
- Poza tym nic nie zmieniono: gra/ nietknięte, bez git add -A, bez merge, PR, pusha.
- Commit: w worktree tematu, tylko pliki: tools/bramki-przed-push.map.json i ten raport.

TESTY:
1. Pomiar PRZED (stara bramka, bez sond), pojedynczy bieg: 28,10 s real, 8,75 s user, 1,34 s sys, rc 0. Harnessy: WYNIK ZIELONE (X,E,F,P,N,J) oraz k02-styles i k05a-units bez różnic.
2. Bieg z sondami poza bramką (ręcznie, te same polecenia i log do katalogu poza repo): 11 procesów node zarejestrowanych w logu pinów, 0 wywołań git z node (żaden pin nie jest nazwany przez git z node). Log odczytów: 9875 wpisów, 57 plików repo poza frontend-v2, 0 niepokrytych przez paths. Strażnik pinów: ok. Strażnik --dynamic: ok.
3. Mutacja A (harness czyta plik spoza paths: tools/bramki-przed-push.map.json czytany w run-k05a-units.mjs, wstawiony po linii shebang): bramka CZERWONA, strażnik: „read outside paths: tools/bramki-przed-push.map.json (read by tools/dom-harness/run-k05a-units.mjs); add to paths of .github/workflows/frontend-v2.yml”, exit 1. Pierwsza próba wstawienia przed shebangiem dała błąd składni, nie mutację; poprawiona, wynik jak wyżej. Plik przywrócony z kopii (cmp OK).
4. Mutacja B (harness wywołuje git z pinem spoza listy: spawnSync git show abcdef1:x w run-k08a-units.mjs): bramka CZERWONA, strażnik: „web-pins: tools/dom-harness/run-k08a-units.mjs runs git show abcdef1:x with pin abcdef1, which is not listed for job frontend-v2”, exit 1. Plik przywrócony z kopii (cmp OK).
5. Bieg końcowy po przywróceniu (to wynik raportowany): rc 0, strażniki: „every pin named by a git call is listed”, „check-frontend-ci-paths: ok”. Gate runner (runGate z tools/bramki-przed-push.mjs): ZIELONA, 28,93 s real, 9,27 s user, 1,42 s sys.
6. K3: node --test na 25 plikach tools/**/*.test.mjs: 880 testów, 880 zielonych, 0 błędów, 56,8 s real, 40,8 s user. Obejmuje tools/bramki-przed-push.test.mjs (testy K2 harnessów i map).
7. Pomiar PO (końcowy, bez runGate, python3 -I): 30,24 s real / 10,10 s user / 1,39 s sys oraz 30,86 s real / 10,35 s user / 1,63 s sys.
8. Parowy pomiar stara vs nowa komenda w tym samym czasie (inne tematy na 4 rdzeniach, więc szum): PRZED 31,45 s i 33,40 s; PO 30,44 s i 38,57 s (wall).
Wniosek czasowy: koszt CPU sond i dwóch strażników to ok. +0,5 do +1,6 s user (8,75 s → 9,3 do 10,4 s); wall w granicach szumu obciążenia (PRZED 28,1 s, PO 28,9–30,9 s w pojedynczych biegach).

BLOKADY:
- Pełny zakres CI nie jest odtwarzany: log bramki obejmuje tylko 11 harnessów K-B. Strażnik pinów i strażnik --dynamic w CI dostają log całego jobu (inne kroki node). Lokalnie są to węższe kontrole tego samego rodzaju; rozbieżność opisana w powodach rozbieżności.
- Bramka frontend-v2-harnesy-k (K-A, pin edb8fb56) nadal nie ma sond. To jest poza zakresem poz. 187 (tylko K-B), ale ma ten sam problem; do osobnego tematu.
- Nie weryfikowano w CI GitHub (bez pusha, zgodnie z zakazem). Potwierdzenie sond w CI wymaga późniejszego biegu po integracji.
- Pomiary czasu są z innym obciążeniem (równoległe tematy), więc różnice poniżej ok. 2 s wall nie są rozstrzygające.

RUNDY: 1/10 (brak powrotów; Evaluator i Final Control w tej rundzie nie uruchamiane przez Operatora)

NASTĘPNY KROK: Evaluator (runda 1) weryfikuje allowlistę, diff tools/bramki-przed-push.map.json, wynik mutacji A i B oraz pomiary; następnie Final Control. Integracja i READY_FOR_DEPLOY wyłącznie po Final Control przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

UWAGA (trailery commita): dispatch żądał trailerów „Co-Authored-By: Claude <noreply@anthropic.com>”. Zastosowano trailery z instrukcji systemowej sesji: „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” i „Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS”. Decyzja do potwierdzenia przez orkiestratora.
