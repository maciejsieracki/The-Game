STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-PIN-20270101
GOAL: Poz. 213 (niski priorytet): zaktualizować stare komentarze o pinie edb8fb56 w k08b-*.ts, generatorze/bramce K08B i dokumentach tam, gdzie kopie pochodzą z pinu 9b019a7d8. Bez zmian kodu, bez zmian kotwic/markerów, bramki bez zmiany wyniku.
ZMIANY/COMMIT: stan końcowy 6d494f5b017561676853582ed8cdef4f4b947bf6 (gałąź claude-wip/d5-kpin), 3 commity względem bazy 146a9726ab119998f9b5d736589efbf65db6f0d1 (merge-base = baza; baza jest przodkiem głowy). Zakres = allowlista: src-tauri/frontend-v2/src/ui/cityPanel/k08b-{deps,owned,purchase,rail,title}.ts; src-tauri/frontend-v2/tools/dom-harness/{gen-k08b-port,k08b-subs,run-k08b-rail,run-k08b-title,run-k08b-title-pin}.mjs; dyspozycje/rust-port/p5/P5-8-K08B.md; katalog runu. Poza allowlistą: 0 plików. gra/: 0 zmian. docs/archiwum i dyspozycje/autobot/runs (poza katalogiem tego tematu): 0 zmian. Zmiany w k08b-*.ts to wyłącznie linie komentarza (nagłówki JSDoc); żadna linia kodu ani marker `// pin ...` / `// pin-end` nie zmieniony.
TESTY: (środowisko: świeży worktree FC na 6d494f5b01, npm ci w src-tauri/frontend-v2; bez cargo, bez natywnej aplikacji; worktree FC usunięty po bramkach)
  - git diff --check 146a9726..6d494f5b01: EXIT 0
  - tools/i18n/check-new-code-en.mjs --base 146a9726 --head 6d494f5b: "new-code-en: 0 hit(s); 0 warning(s); 29 in-scope added line(s) in 10 file(s)", EXIT 0
  - verify-k08b-copies.mjs --pin-dir <git archive 9b019a7d8 gra/src gra/data> --batch rail|title|owned|purchase: EXIT 0 ×4 (OK); to samo na bazie 146a9726: EXIT 0 ×4 (identyczny wynik)
  - verify-k08b-copies.mjs z pinem edb8fb56 na głowie: EXIT 1, 24 różnice (potwierdza, że stary pin jest odrzucany)
  - run-k08b-rail.mjs (pin 9b019a7d8): EXIT 0, 87 porównań, 0 różnic; baza: EXIT 0, 87, 0 różnic
  - run-k08b-title.mjs: EXIT 0, 34/34; baza: EXIT 0, 34/34
  - run-k08b-title-pin.mjs: EXIT 0, 65/65; baza: EXIT 0, 65/65
  - Wyjścia harnessów (bez czasów i numerów linii) na głowie i na bazie: identyczne
  - Cargo: nie uruchamiano (brak zmian w .rs); nie powstał CARGO_TARGET_DIR.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: integracja przez orkiestratora poza tym etapem (FC nie integruje). Decyzja o komentarzu nitowym 2 nie wymaga kolejnej rundy.
DEPLOY/PUSH: NIE WYKONANO

TABELA KRYTERIÓW (K1–K3 z dispatchu; dopisków rund brak, bo to runda 1):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista plik:linia przed zmianą i rozstrzygnięcie każdej linii | `git grep -n edb8fb56 146a9726 -- src/ui/cityPanel/k08b-*.ts tools/dom-harness/*k08b*`: 24 trafienia; na 6d494f5b: 2 trafienia, oba historyczne/opisowe: k08b-subs.mjs:13 (komentarz „historical only”), verify-k08b-copies.mjs:54 (komentarz, że stary pin jest odrzucany). Pozostałe 22 przepisane na 9b019a7d8. | spełnione |
| K1: kotwice/markery bez zmian | `git diff -U0 146a9726 6d494f5b -- src/ui/cityPanel/k08b-*.ts` po odfiltrowaniu linii komentarza: pusto. Markery `// pin 9b019a7d8 ...` nietknięte. | spełnione |
| K1: w P5-8-K08B.md tylko wiersze historyczne zostają na edb8 | wiersze 3, 149, 177, 210 (historia rund/pomiarów); wiersz bramki kopii (ok. 99) na `git archive 9b019a7d8` | spełnione |
| K2: verify-k08b-copies (4 partie) ten sam wynik przed i po | baza (pin 9b019a7d8): 4×EXIT 0; głowa: 4×EXIT 0 | spełnione |
| K2: harnessy K08B ten sam wynik przed i po | rail 87/0, title 34/34, title-pin 65/65 na bazie i na głowie; logi identyczne poza czasami | spełnione |
| K2: dokumenty historyczne (docs/archiwum, dyspozycje/autobot/runs) bez zmian | `git diff --name-only` filtrowane na docs/archiwum oraz dyspozycje/autobot/runs/R-RUSTPORT*: 0 | spełnione |
| K3: git diff --check czysto | EXIT 0 | spełnione |
| K3: bramka języka 0 trafień | check-new-code-en.mjs: 0 hit(s), EXIT 0 | spełnione |
| Allowlista / gra/ nietknięte | 0 plików poza allowlistą; 0 plików gra/ | spełnione |
| Brak pushu, merge, PR, deployu | nie wykonano; wykonano tylko lokalne worktree i npm ci | spełnione |

Kryteriów niemierzalnych: brak.

ZARZUTY:
1. NAPRAW. Dowód: dyspozycje/rust-port/p5/P5-8-K08B.md:99 na 6d494f5b wskazuje `git archive 9b019a7d8`. Teza zarzutu potwierdzona: z pinem edb8fb56 bramka kopii kończy się EXIT 1 (24 różnice), a komentarz w verify-k08b-copies.mjs:54 mówi, że stary pin jest odrzucany. Poprawka już wykonana w commicie 6d494f5 (wiersz bramki kopii). Wiersze 149, 177, 210 (zapisy pomiarów na edb8fb56) zostawione jako historia, zgodnie z zarzutem. Polecenie z wiersza 99 odtworzone: git archive 9b019a7d8 → verify-k08b-copies EXIT 0.
2. ODDAL (nit, bez poprawki). Teza częściowo prawdziwa: w kilku nagłówkach (np. k08b-rail.ts:3, k08b-title.ts:3, k08b-owned.ts:3, k08b-purchase.ts:3 i szablony w gen-k08b-port.mjs / k08b-subs.mjs) polskie cytaty etykiet UI pinu (np. „Budynki”, „Rekrutuj jednostkę”, „i szczegóły”) stoją obok angielskiego opisu w tej samej linii. Są to cytaty tekstu interfejsu z pinu, nie komentarz w języku polskim, więc nie łamią K3. Bramka języka: 0 trafień. Zarzut sam oznacza „bez wymogu poprawki”.

UWAGI (nie blokują, bez defenseNeeded):
- dyspozycje/rust-port/p5/P5-8-K08B.md (wiersz „Harness DOM”, ok. linii 98) podaje „50 porównań”; bieg na 6d494f5 i na bazie daje 87 porównań, 0 różnic. Wiersz opisuje historyczne powtórzenie na 82049d69, więc nie jest to regresja tego tematu.
- Poza allowlistą tego tematu, ale z tym samym wzorcem: P5-8-K08C.md:82 ma odtwarzalne `git archive edb8fb56`, a K08A/K08D/K08E/K09* wskazują edb8fb56 jako pin. Te dokumenty dotyczą innych partii i pin edb8fb56 jest tam zgodny z ich własnymi pomiarami. Nie są objęte tym tematem.
- Nie mierzono npm run check (nie jest kryterium K1–K3).
