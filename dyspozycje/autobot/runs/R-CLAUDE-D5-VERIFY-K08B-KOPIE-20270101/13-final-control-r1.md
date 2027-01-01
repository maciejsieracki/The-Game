# 13-final-control-r1 — R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101
GOAL: Poz. 208: bramka verify-k08b-copies zielona na pinie 9b019a7d8 bez osłabiania, kontrola negatywna czerwieni, harnessy K08B i testy narzędzi zielone, git diff --check czysto, bramka języka 0 trafień.
ZMIANY/COMMIT: stan d74c9083ba (gałąź claude-wip/d5-k8bv), baza 135d908b04431ca15ee67f983f851058ea9f39e0. Zmienione pliki (6) mieszczą się w allowliście: tools/dom-harness/verify-k08b-copies.mjs, tools/dom-harness/k08b-subs.mjs, tools/dom-harness/gen-k08b-port.mjs, oraz katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Brak zmian w gra/, src/controller, Rust, src-tauri/frontend-v2/src/ui/cityPanel/. Zakres = allowlista.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak technicznych. Poza zakresem tematu: wpięcie bramki w CI (DO DECYZJI CZŁOWIEKA, patrz zarzut 3).
RUNDY: 1/10
NASTĘPNY KROK: Runda 2 Operatora: usunąć końcową spację w linii 22 pliku dyspozycje/autobot/runs/R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101/12-obrona-r1.md (git diff --check), po czym ponowny pomiar K3. Pozostałe punkty bez zmian kodu.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K3 z dispatchu; brak dopisków rund poza dispatchem r1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 odtworzenie czerwieni na bazie 135d908b | Worktree bazy, `node tools/dom-harness/verify-k08b-copies.mjs --pin-dir <checkout edb8fb56> --batch rail/title/owned/purchase`: rail 24 różnice, title 15, owned 16, purchase 13 (rc=1). Z pinem 9b019a7d8: rail OK (rc=0). | spełnione |
| K1 ustalenie pinu z historii gita | `git log` bazy..head: a4de0115a4 „bramka kopii wierna pinowi bloku (9b019a7d8), nie edb8fb56”, e94b776ebd komentarze → K08B_PIN. Bloki w portach mają marker `// pin 9b019a7d8` (grep). Różnice na bazie wynikają z pinu checkoutu edb8fb56, nie z treści portu. | spełnione |
| K2 bramka zielona na 9b019a7d8 | Head, `verify-k08b-copies.mjs --pin-dir <checkout 9b019a7d8> --batch rail|title|owned|purchase`: rc=0 dla wszystkich czterech, „verify-k08b-copies: OK”. | spełnione |
| K2 bez osłabiania (marker tylko 9b) | Head, ten sam skrypt z pinem edb8fb56: rc=1 dla wszystkich czterech partii. Regex akceptuje hex 7–40, ale `PIN:` wymaga zgodności z BATCH.pin. | spełnione |
| K2 kontrola negatywna | Zmiana jednego znaku w bloku `renderOwnedBuildingsBar` w k08b-rail.ts (dopisek ` // MUT` w linii 2 bloku): rc=1, `FAIL TEXT: renderOwnedBuildingsBar różni się od pinu od linii 2`. Plik przywrócony, ponowny pomiar rc=0. | spełnione |
| K2 bez ręcznej edycji kodu wygenerowanego, bez zmiany portu | `git diff --name-only 135d908b..d74c9083ba`: brak plików w src/ui/cityPanel ani src/controller, Rust, gra/. Ponowna generacja gen-k08b-port.mjs daje różnice w 4 plikach, ale identyczne przyczynowo jak na bazie (i18n-overlay: generator nie wstawia `t()`, commitowane porty tak) — różnica nie jest nowa. | spełnione (z uwagą: regeneracja nie jest bajt-w-bajt, pre-existing) |
| K3 harnessy K08B zielone | run-k08b-rail.mjs --pin-dir 9b: 87 porównań, 0 różnic (rc=0). run-k08b-title.mjs: 34/34 (rc=0). run-k08b-title-pin.mjs: 65/65 (rc=0). | spełnione |
| K3 node --test narzędzi zielone | `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs`: tests 339, pass 334, fail 0, skipped 5 (rc=0). | spełnione |
| K3 git diff --check czysto | `git diff --check 135d908b..d74c9083ba`: rc=2, `12-obrona-r1.md:22: trailing whitespace.` (spacja na końcu linii). Kod tools/ czysty (rc=0 dla zakresu tools/). | NIESPEŁNIONE |
| K3 bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 135d908b… --head d74c9083ba`: „new-code-en: 0 hit(s); 0 warning(s); 15 in-scope added line(s) in 3 file(s)”, rc=0. | spełnione |

Kryteria niemierzalne: brak. Sprawdzone bez dostępu do katalogu raportów poza liniami zgłoszonymi przez git diff --check.

## Ocena zarzutów

1. tools/dom-harness/verify-k08b-copies.mjs:55 (komentarz „albo web 86d510c66”) — ODDAL. Teza nieaktualna na d74c9083ba: linia 54 brzmi „Marker pin = K08B_PIN (9b019a7d8) … Older pins (edb8fb56, 86d510c66) are rejected”, linia 55 „Marker pin must equal the batch pin (K08B_PIN)”. Zmiana wykonana w e94b776ebd.
2. tools/dom-harness/verify-k08b-copies.mjs:4 (nagłówek „markerem `// pin edb8fb56`”) — ODDAL. Teza nieaktualna: nagłówek (linia 5, nie 4) podaje `// pin 9b019a7d8 … (K08B_PIN)`. Uwaga niezależna od zarzutu: ta linia jest po angielsku w pliku polskim; bramka języka tego nie blokuje.
3. Bramka nie podpięta do .github/workflows/frontend-v2.yml — DO DECYZJI CZŁOWIEKA. Teza prawdziwa: `grep -rn verify-k08b .github` daje 0 trafień na bazie i na head; verify-k08b-copies nie jest też w skrypcie `check` w package.json. Wpięcie wymaga zmiany poza allowlistą (.github, package.json). Nie jest defektem tej zmiany ani kryterium K1–K3.
4. Nagłówki dokumentacyjne (k08b-subs.mjs, gen-k08b-port.mjs, k08b-rail/title/owned/purchase.ts) — ODDAL w tym temacie. Teza prawdziwa: nagłówki k08b-*.ts nadal piszą „pin `edb8fb56`” i instrukcję „Edycja ręczna bloku `// pin edb8fb56 …`”, podczas gdy markery są 9b019a7d8, a bramka odrzuca edb8fb56. k08b-subs.mjs ma notę K08B_PIN („Prose above may still name edb8fb56 (historical)”). Komentarze w src/ui/cityPanel są poza allowlistą (tam dozwolona wyłącznie regeneracja). Nadaje się na osobny temat dokumentacyjny.

## Ustalenia do naprawy (defenseNeeded=true)

1. dyspozycje/autobot/runs/R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101/12-obrona-r1.md:22 — końcowa spacja (`git diff --check`: trailing whitespace). Poprawka: usunąć spację na końcu linii 22. Bez zmiany treści. Kryterium K3 wymaga czystego `git diff --check`.

Werdykt: FAIL wyłącznie z powodu K3 (git diff --check). Kod bramki, porty, harnessy, testy narzędzi i bramka języka są zielone i spełniają K1/K2. Zarzuty 1 i 2 są nieaktualne. Zarzut 3 do decyzji człowieka. Zarzut 4 do osobnego tematu.

Sprzątanie: worktree r1 i bazowy usunięte (git worktree remove --force), katalog pinów tymczasowych usunięty. Nie utworzono .target cargo (brak bramek cargo w tej rundzie). Brak push, merge, PR, zmian w gra/.
