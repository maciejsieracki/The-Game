STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DLUGIE-SKRYPT-20261231
GOAL: Poz. 150: jeden skrypt w tools/ uruchamiajacy dlugie bramki (client, bridge, frontend) z czasami, z opisem uzycia; najpierw sprawdzic tools/bramki-przed-push.mjs (--pelne) i nie dublowac go.
ZMIANY/COMMIT: cded603bd31ad6664dfb2df115bbd535da3f27f1 (gałąź claude-wip/d5-bramki-dlugie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bramki-dlugie; baza 29c525b6ce, dispatch 9cc40ad0cb).
  Allowlista: tools/** i katalog runu. Zmienione pliki:
  - tools/bramki-dlugie.mjs (nowy): runner dlugich bramek (szybka: false) z mapy tools/bramki-przed-push.map.json. Uzywa runGate z tools/bramki-przed-push.mjs, wiec bramek nie dubluje. Opcje: --lista, --tylko <prefiksy>, --bramka <nazwa>, --cel-cargo <dir>, --pomoc/-h. Drukuje czas real/user/sys kazdej bramki i czas calego biegu. Kody wyjscia: 0 zielone, 1 czerwona, 2 nie sprawdzono / nic nie wybrano / blad uzycia.
  - tools/bramki-dlugie.test.mjs (nowy): 11 testow node:test.
  - tools/bramki-przed-push.map.json: nowa bramka bramki-dlugie-testy (szybka) i regula dla tools/bramki-dlugie*. Bez tego nowa bramka bylaby "bez powiazania" i test mapy by ja odrzucil.
  Raport 10-operator-r1.md zapisany w katalogu runu, niezacommitowany (zgodnie z allowlista; mozna dołączyc przy integracji).
  Nie zmieniano gra/. Bez push, merge, PR i deployu. Nie usunieto worktree tematu.
  Uwaga do dispatchu: wyszukiwanie "przed zmiana" wykazalo, ze tools/bramki-przed-push.mjs --pelne juz uruchamia dlugie bramki z mapy (pelna lista, bez czasow w tabeli i bez filtra grup). Nowy runner nie zastepuje go, tylko daje samodzielne uruchomienie dlugich bramek z filtrem i czasami, bez szybkich.
TESTY:
  Pomiar PRZED (baza 29c525b6ce, obciazenie 1 min ok. 6,8 na 4 rdzeniach, wiec czasy sa szumne):
  - node tools/bramki-przed-push.mjs --plan --pelne: real 0,24 s
  - node --test tools/bramki-przed-push.test.mjs: 66/66 zielonych, real 2,27 s (user 1,37 s, sys 0,36 s)
  Zmiany:
  - node --test tools/bramki-dlugie.test.mjs: 11/11 zielonych. Obejmuje wybor bramek (prefiksy, nazwy, szybkie pomijane), parsowanie opcji, lista, kod wyjscia (0/1/2), zielona atrapa z czasem w wyjsciu, mutacja czerwieni (atrapa z process.exit(1) daje CZERWONA i kod 1), brak narzedzia = NIE SPRAWDZONO (kod 2), --pomoc i bledy uzycia (kod 2), realna mapa ma grupy client, bridge, frontend i --lista konczy sie kodem 0.
  - Mutacja sprawdzajaca test: w kopii runnera zamieniono exitCode=1 na 0 w summarizeRun. Testy: 2 niezaliczone (wynik jako dowod, ze test lapie utrate czerwieni). Plik przywrocony z kopii i zweryfikowany cmp; 11/11.
  PO (ten sam komputer, obciazenie podobne):
  - node --test tools/bramki-przed-push.test.mjs tools/bramki-dlugie.test.mjs: 77/77 zielonych, real 1,96 s
  - node tools/bramki-przed-push.mjs --plan --pelne: real 0,18 s (bez zmian w zachowaniu; plan zawiera teraz bramki-dlugie-testy jako szybka)
  - node tools/bramki-dlugie.mjs --lista --tylko client,bridge,frontend: 4 bramki (frontend-v2-testy-node, bridge-contract-cjs, client-testy, client-clippy), kod 0
  - node tools/bramki-dlugie.mjs --bramka nie-ma: "nieznana bramka", kod 2
  - node tools/bramki-dlugie.mjs -h: opis uzycia, kod 0
  - git diff --check (cala baza): czysty
  - tools/i18n/check-new-code-en.mjs --mode error --base <merge-base>: 0 trafien, 0 blokad (8 ostrzezen w trybie informacyjnym, nie blokuja)
  Nie uruchomiono zadnej dlugiej bramki na zywo (client-testy ok. 11 min, frontend-v2-testy-node ok. 128 s, bridge-contract-cjs ok. 20 min). Sciezka wykonania (runGate, czasy, kody) pokryta atrapami, nie prawdziwymi bramkami. Cargo nie uruchamiano, wiec CARGO_TARGET_DIR nie powstal; nic do usuniecia. node_modules frontendu nie byl potrzebny i nie instalowano.
BLOKADY: brak. Pelny przebieg dlugich bramek na zywo zostaje dla CI albo osobnego biegu (np. --tylko client,bridge,frontend na pelnym srodowisku).
RUNDY: 1/10
NASTEPNY KROK: Evaluator (haiku/medium) weryfikuje commit cded603bd3 i testy; potem Final Control. Integracja i deploy wymagaja osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
