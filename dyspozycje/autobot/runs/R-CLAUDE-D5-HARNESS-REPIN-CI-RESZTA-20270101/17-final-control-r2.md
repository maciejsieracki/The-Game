STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101
GOAL: Poz. 127: wpiąć w CI harnessy repin ui2a/2e/2g/3a/3e, które są zielone na przypiętym pinie; czerwone ui2b/2d/2e-cycles zostawić jako wyjątki z powodem; strażniki, actionlint, diff --check i bramka języka na zielono.
ZMIANY/COMMIT: Brak zmian w repo (FC nie commituje). Weryfikacja na 133ab97fca, merge-base z bazą 95d9b53029 = baza. Zakres zgodny z allowlistą: .github/workflows/frontend-v2.yml; tools/bramki-przed-push.map.json; src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json; src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2a|ui2e|ui2g|ui3a|ui3e.mjs; katalog runu. gra/ nietknięte. git diff --check: czysto.
ZARZUTY:
  1. DO DECYZJI CZŁOWIEKA (patrz niżej). Brak odpowiedzi Obrony, więc zarzut liczony jako PRZYJMUJĘ.
TESTY:
  K1 (kryteria końca, tabela):
  | kryterium | pomiar (polecenie i wynik) | wynik |
  |---|---|---|
  | K1a: ui2a, ui2e, ui2g (pin newgame-86d510c, 86d510c667) i ui3a, ui3e (pin repin-ui3-9b019a7d, 9b019a7d89) mają stan i powód | Lokalnie, git archive pinu do katalogu tymczasowego, `node tools/dom-harness/<h>.mjs --web-dir <pin> --playwright /opt/node-tools/node_modules/playwright` BEZ --pix-report-only (bramka PNG włączona): EXIT 0 dla wszystkich pięciu; 0 różnic DOM/VEC/ERR/COVER; PNG=równy w każdej scenie. Wyjątki: ui2a nie ma --png-dir (porównanie PNG w pamięci, EXIT 0). | spełnione |
  | K1b: ui2b, ui2d, ui2e-cycles są czerwone, powód w pliku wyjątków | Na pinie 86d510c (katalog jawny, nie ls -dt): ui2b EXIT 1, różnic=703; ui2d EXIT 1, różnic=326; ui2e-cycles EXIT 1, różnic=396. Liczby zgodne z dom-harness-ci-exceptions.json. | spełnione |
  | K2a: zielone dodane do kroku CI | frontend-v2.yml: osobny krok „Harnesy repin (ui2a, ui2e, ui2g na 86d510c; ui3a, ui3e na 9b019a7d; Chromium)”, wywołania harnessów w liniach ~480-489, piny przez web-pins.sh (newgame-86d510c, repin-ui3-9b019a7d). Wpisy w web-pins.tsv zgodne z SHA 86d510c667268880414d693532ca012c9310589e i 9b019a7d89090c7491a4c2ad75278a7a60d42a90. | spełnione (z zastrzeżeniem zarzutu 1 dla PNG) |
  | K2b: dodane do lokalnej bramki | tools/bramki-przed-push.map.json: pozycja frontend-v2-harnesy-repin, wpisana do listy „lokalne”; JSON poprawny; testy mapy 122/122 (bramki-przed-push, test-sh-uruchomione, web-compare-lokalnie). Bramki nie uruchamiano całej. | spełnione (testy mapy; pełnego biegu bramki nie mierzono) |
  | K2c: przestarzałe wyjątki usunięte | dom-harness-ci-exceptions.json: usunięto 5 wpisów zielonych (ui2a, ui2e, ui2g, ui3a, ui3e); zostawiono 3 czerwone z pomiarem i powodem (ui2b, ui2d, ui2e-cycles). JSON poprawny. | spełnione |
  | K3a: strażniki i node --test zielone | bash .github/scripts/web-pins.test.sh: rc 0. node --test tools/check-web-pins-ci.test.mjs: 9/9. src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs: 11/11. check-dom-harness-ci.mjs: ok (72 harnessów z CI, 12 poza CI z wpisem). check-dom-harness-ci.test, dom-harness-run-helpers.test, verify-repin-r4-exclusions.test, verify-repin-ui3-copies.test: 108/108. dom-harness pix-gate (10 testów): 10/10. | spełnione |
  | K3b: actionlint 0 | actionlint .github/workflows/frontend-v2.yml: exit 0 | spełnione |
  | K3c: git diff --check czysto | git diff --check 95d9b53029...133ab97fca: exit 0; drzewo robocze po teście czyste | spełnione |
  | K3d: bramka języka 0 trafień | node tools/i18n/check-new-code-en.mjs --base 95d9b53029 --head HEAD: „0 hit(s); 0 warning(s); 111 in-scope added line(s) in 6 file(s)”, rc 0 | spełnione |
  | K3e: czas dodanych kroków (real i user) | Pomiar lokalny, sekwencyjnie, gated, na współdzielonym 4-rdzeniowym boxie: ui2a 1,15 s real / 0,79 s user; ui2e 27,7 s / 3,1 s; ui2g 24,4 s / 2,3 s; ui3a 79,4 s / 9,9 s; ui3e 22,1 s / 1,5 s. Suma ok. 155 s real, ok. 17,6 s user. | spełnione lokalnie; czasu w CI nie da się zmierzyć (patrz niżej) |
  Kryteria niemierzalne w tej sesji:
  - Czas w CI nowego kroku (real i user na ubuntu-latest): brak dostępu do logów CI i do raportów runu (katalogu raportów nie czytam). Komentarz w workflow podaje czasy dla wcześniejszego kroku (ui2c/3b/3c/3d), nie dla nowego. Timeout 12 min nie jest zweryfikowany na runnerze.
  - Wynik CI dla PNG ui3b (run 52827421726, 10 par PNG różnych na runnerze): nie mogę zweryfikować, cytuję z komentarzy w kodzie.
  Uwaga do własnego pomiaru: pierwszy przebieg ui2d dał 23 różnice, bo wskazałem zły katalog pinu. Powtórzone na jawnym katalogu 86d510c: 326. Wynik końcowy to pomiar powtórzony.
BLOKADY: Zarzut 1 wymaga decyzji właściciela przed integracją (nie da się go zamknąć kodem w tej rundzie). Nie ma zapisu w dispatchu, że właściciel zatwierdził report-only dla PNG.
RUNDY: 2/10
NASTĘPNY KROK: Właściciel decyduje o zarzucie 1 (patrz niżej). Integracja dopiero po zapisaniu decyzji w raporcie tematu.
DEPLOY/PUSH: NIE WYKONANO

ZARZUT 1 — DO DECYZJI CZŁOWIEKA
Teza zarzutu: PRAWDZIWA co do faktu lokalnego. Pięć harnessów (ui2a, ui2e, ui2g, ui3a, ui3e) przechodzi lokalnie z włączoną bramką PNG na przypiętych pinach (K1a). Wpięcie w CI z --pix-report-only (.github/workflows/frontend-v2.yml, krok „Harnesy repin (ui2a, ui2e, ui2g...)”, wywołania ok. linii 480-489; map frontend-v2-harnesy-repin) wyłącza bramkę PNG w tych pięciu. Przyczyna PNG na runnerze nie jest ustalona (pix-gate.mjs, nagłówek; komentarz w workflow). Komentarz w workflow mówi wprost, że ponowne bramkowanie PNG to decyzja właściciela.
Dlaczego DO DECYZJI CZŁOWIEKA, a nie NAPRAW: (a) dispatch K2 wymaga wpinać harnessy „zielone na przypiętym pinie” i zakazuje czerwonych bez naprawy oraz osłabiania asercji; report-only zmniejsza zakres asercji w pięciu harnessach bez zapisanej zgody właściciela; (b) zmiana progu bramki to według dispatchu sprawa dla człowieka; (c) przywrócenie bramki PNG może zaczerwienić CI (dowód z ui3b, cytowany z komentarzy, nieweryfikowalny przeze mnie), więc nie jest to poprawka czysto kodowa.
Wymagane przed integracją: właściciel potwierdza w raporcie tematu, że PNG w pięciu harnessach jest report-only do czasu ustalenia przyczyny; albo każe przywrócić bramkę PNG i akceptuje ryzyko czerwonego kroku CI, albo każe naprawić przyczynę na runnerze.

OCENA OGÓLNA: Zakres, piny, strażniki, actionlint, diff --check, bramka języka i wyjątki są zgodne z dispatchem. Jedyna otwarta sprawa to decyzja właściciela o report-only PNG.
