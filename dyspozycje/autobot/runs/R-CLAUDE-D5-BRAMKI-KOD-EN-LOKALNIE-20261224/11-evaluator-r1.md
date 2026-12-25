# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie (L1), błąd autora nadal czerwony (L2), scalenie HEAD sprawdza własne linie drugiej strony względem wip bez zgłaszania linii już obecnych na wip (L3), zwykły przypadek bez zmiany wyniku i czasu oraz CI bez zmiany zachowania (L4), 0 fałszywych czerwieni (L5), testy i mutacje (L6), bramki L7.
ZMIANY/COMMIT: ocenione d7e6a2523030922521beaa283a54e20e7209852c (gałąź claude-wip/d5-kod-en-lokalnie), baza 0e5c01ce764775fc58ace92d04a7aae163a3a126. Diff: 6 plików, 392 wstawień, 23 usunięć. Pięć plików to allowlista (tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs). Szósty to 00-dispatch.md w katalogu runu. Zakres zgodny z allowlistą. Nie zmieniono gra/, .github/, WERSJE.md ani kod-en-dopuszczenia.tsv. Worktree ewaluatora (świeży, detached d7e6a25) usunięty.
TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 251/251 pass, 0 fail (L7).
- actionlint .github/workflows/*.yml: exit 0 (L7).
- git diff --check 0e5c01c..d7e6a25: exit 0 (L7).
- Samokontrola node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01c…: exit 0, 0 trafień, 19 ostrzeżeń (zgodnie z raportem operatora).
- L1 (klon single-branch claude-wip/d5-kod-en-lokalnie, bez refs/remotes/origin/main): checker exit 3 z komunikatem o braku --fallback-base origin/main i poleceniem fetch; bramka NIE SPRAWDZONO (nie CZERWONA), WYNIK NIEPELNY, exit 2 całego skryptu. Ograniczenie: w tej piaskownicy repo jest płytkie (warning: rejected refs/remotes/origin/main because shallow roots are not allowed to be updated), więc podpowiedziany fetch nie został wykonany do końca. Składnia polecenia zgodna z remote origin, ale zakończenia L1 nie udało się sprawdzić end-to-end.
- L2: commit z polskimi znakami w komentarzu (zażółć gęślą) w tools/scratch/b.mjs: checker exit 1, bramka CZERWONA exit 1. Wpis w kod-en-dopuszczenia.tsv bez powodu: checker exit 2 ("wpis bez powodu"), bramka CZERWONA. Zgodne z L2.
- L3 (scenariusze na sztucznym repo, /tmp/claude-0/s/978716030049/scratchpad/eval-r1/merge-scen):
  - S1: scalenie zrobione na wip, strona druga dodaje polską linię: hit tools/b.mjs:1, exit 1. Zgodne.
  - S2: ta sama polska linia już na wip, strona druga dodaje identyczną: 0 trafień, exit 0. Zgodne (reguła przeciw samooszukiwaniu).
  - S3b: scalenie zrobione na gałęzi, własna polska linia gałęzi: zgłoszona raz (tools/g.mjs:1); linia z wip nie zgłoszona. Zgodne.
  - S3a i S4: wadliwe, patrz finding 1. Wynik exit 3 z fałszywym powodem "obie strony leżą na gałęzi wip".
- L3 mutacja (kopia skryptu, strona wip liczona tylko względem tipu kandydata, bez fallbacku): S4 daje hit tools/f.mjs:1, exit 1. Przyczyna błędu jest więc w pickWipSide.
- L4: ten sam klon, wejście bez scalenia (commity A czysty, B z polskimi znakami). Stary i nowy skrypt: identyczne podsumowanie (1 hit, 0 ostrzeżeń, 3 linie in-scope, own commits 2, exit 1). Czas 5 par przeplatanych: stary 0.10–0.15 s real, nowy 0.11–0.15 s real. Bez zmiany w zwykłym przypadku. Natomiast dla scaleń, których strona wip nie została ustalona, kod wyjścia CI zmienia się z 0 na 3 (finding 2).
- L5 (próbne scalenia z tipu wip b433567d7 w tymczasowym worktree, konflikty rozwiązane na stronę wip): MENNICACLAY-wip/r1-fc, BATTLEREG-wip/r1-fc, RIVERTREE2-wip/s2-fc: exit 0, 0 trafień, 0 ostrzeżeń. Ograniczenie: rozwiązanie konfliktów na stronę wip daje 6824, 8757 i 8479 plików różniących się od wip (1,1–1,3 mln linii), więc to nie jest realistyczne scalenie; próbka jest słaba. claude/notif-fc: git merge odmówił (unrelated histories w tym płytkim repo), próba nieważna. Dodatkowo wspólny ref origin/rust-port-wip/civ3-claude-20261220 był w trakcie pomiarów przesuwany przez inne tematy (b433567 -> 6f4bf51 -> 037c0e9), co utrudnia powtarzalność.
- L6 mutacje (kopia pliku, przywrócenie kopią, cmp identyczne):
  - A: usunięty drugi przebieg scalenia (if (true) w lintRange): 3 testy padają (95, 99, 100). Zgodne.
  - B: NIE SPRAWDZONO traktowane jak CZERWONA: 2 testy padają (60, 62). Zgodne.

BLOKADY:
1. Finding 1 (important): w pickWipSide wynik "obie strony na wip" jest błędny i łamie L3 w zwykłym przypadku.
2. Finding 2 (important): zmiana zachowania CI wbrew L4 i błędne twierdzenie operatora.
Pozostałe ustalenia są nitami lub uwagami procesowymi.

RUNDY: 1/5. Wynik FAIL, procedura naprawcza z tym samym ID i gałęzią.

NASTĘPNY KROK: Operator r2 usuwa finding 1 i 2 oraz nity 3–5 (ta sama gałąź, allowlista bez rozszerzania poza wskazane pliki; decyzja o .github/workflows/code-language.yml wymaga zgody właściciela lub osobnego tematu). Potem Evaluator r2 mierzy L1–L7 od nowa na nowym commicie.

DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (kolejność: najpoważniejsze pierwsze)

1. [important] tools/i18n/check-new-code-en.mjs:690-703 i wywołanie :1224. Test "related" w pickWipSide dostaje refs zawierające także fallback origin/main. Fallback jest przodkiem prawie każdej gałęzi odgałęzionej od main, więc obie strony scalenia uznawane są za "leżące na wip". Scenariusz (S4): kandydat wip w refie wskazuje W1, a wip ma już W2, który jest stroną scalenia HEAD = merge(feature z origin/main, W2). Wynik: exit 3 z powodem "obie strony leżą na gałęzi wip" (nieprawda, strona feature nie leży na wip), a trafienie w linii strony feature nie jest zgłoszone. Poprawka: w teście related brać tylko tipy kandydatów (fallback tylko do dopasowania dokładnego), a komunikat ma opisywać faktyczny przypadek. Dodać test: kandydat w tyle za wip, scalenie z gałęzią od main, oczekiwany hit i exit 1. Potwierdzone mutacją.

2. [important] .github/workflows/code-language.yml:57-61 (linia 58: "exit 2, by design") oraz zachowanie CI. Scalenia, których strona wip nie została ustalona, dawniej kończyły się zielono (exit 0), a teraz exit 3, czyli czerwonym jobem. To zmiana zachowania CI, której L4 nie przewiduje, a uwaga 1 raportu operatora ("CI nie zmienia zachowania") jest nieprawdziwa dla tych scaleń. Komentarz w workflow jest nieaktualny. Plik jest poza allowlistą. Poprawka: właściciel decyduje, czy taka zmiana jest zamierzona (L3 wymaga nie-zielonego wyniku). Jeśli tak, trzeba opisać ją w raporcie, poprawić komentarz (exit 2 lub 3) przez rozszerzenie allowlisty albo osobny temat i nie twierdzić, że CI bez zmiany.

3. [plausible, nit] tools/i18n/check-new-code-en.mjs:493-507 (toLintError) i :1347 (exitCodeOfFailure). Każdy nieoczekiwany wyjątek JS (błąd samego skryptu, "nieoczekiwana awaria") staje się LintError i dostaje exit 3, czyli NIE SPRAWDZONO zamiast CZERWONA jak dotąd (exit 2). Poprawka: nieznane wyjątki zostawić na kodzie 2 (czerwone), a kod 3 zarezerwować dla znanych awarii środowiska, albo zapisać tę decyzję w raporcie.

4. [nit] tools/i18n/check-new-code-en.mjs:1343. Komentarz "Maps an error to the one line the CLI prints." stoi nad exitCodeOfFailure (:1347), a dotyczy describeFailure (:1351). Poprawka: przenieść komentarz.

5. [nit] tools/bramki-przed-push.mjs:492 i tools/i18n/check-new-code-en.mjs:536-537 oraz tools/bramki-przed-push.map.json (podpowiedz). W powodzie NIE SPRAWDZONO polecenie git fetch dla origin/main pojawia się dwa razy: raz jako "gotowe polecenie" z checkera, raz jako "co uruchomic" z mapy. Poprawka: zostawić jedno źródło.

## Uwagi procesowe (nie wady kodu)

- W commicie d7e6a25 katalog runu zawiera tylko 00-dispatch.md. 10-operator-r1.md jest nieśledzony w wt-kod-en-lokalnie. Porównanie z raportem operatora zrobiono więc z tym nieśledzonym plikiem.
- Trial L5 opisany przez operatora (608 konfliktów, rozwiązanie na stronę wip) nie jest odtwarzalny z commita i nie jest realistycznym scaleniem. Ponowny pomiar L5 po poprawkach powinien użyć realistycznego scalenia albo jawnie opisać ograniczenie.
- Stan wspólnego refa origin/rust-port-wip/civ3-claude-20261220 zmienia się między uruchomieniami (fast-forward i push z innych sesji). Pomiary na tym refie nie są w pełni powtarzalne.

## Poza zakresem (kandydat na osobny temat)

- Zero-base z HEAD równym tipowi kandydata wip: stary skrypt (zrobiony na tym samym kodzie, chooseZeroBase nie zmieniono w diffie) daje exit 1, 17986 trafień na liniach już obecnych na wip, w 125 s. Powód: kandydat na HEAD jest pomijany, więc bazą staje się origin/main. Zachowanie istnieje przed tym tematem i nie blokuje zakresu d7e6a25, ale warto je ująć w osobnym temacie.

## Pliki pomocnicze (poza repo, w scratchpadzie)

/tmp/claude-0/s/978716030049/scratchpad/eval-r1/ (klony l1, l2, scenariusze merge-scen i stale-scen, kopie skryptów old-check.mjs, mut-cand-only.mjs, mutA.bak, mutB.bak). Worktree ewaluatora i worktree próbnego scalenia usunięte, pruning wykonany.
