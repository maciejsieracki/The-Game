> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 15-evaluator-r2 — R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225
GOAL: Bramka języka kodu (`i18n-kod-en`) na tipie wip kończy się w kilka sekund i nie zgłasza linii, których uruchamiający nie dodał; na gałęzi z własnymi zmianami wykrywa to samo co dziś.
ZMIANY/COMMIT: ocenany commit 13021acf92c68a5b9c4cf3baa12c94f1cd867eae (claude-wip/d5-kod-en-wip). Diff względem wip 8d8cccf419: 7 plików = tools/bramki-przed-push.map.json (pole "powod"), tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, 4 pliki katalogu runu. Mieści się w allowlistę. gra/, workflow, progi i reguły językowe bez zmian. `git diff --check` czysty. Uwaga: zdalny tip wip przesunął się po dispatchu z 8d8cccf419 na 7f25c98a3c (commit 7f25c98a3c nie jest w dziale); pomiary wykonano na obu stanach, najważniej na 7f25c98a3c.
TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs`: 116/116 pass.
- `node --test tools/bramki-przed-push.test.mjs`: 65/65 pass.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 487/487 pass, rc 0.
- KOD-EN `--base 8e2d54576378891c1c77c1586ab45aee17df3bd4 --fallback-base origin/main` na 13021acf92: rc 0, 0 trafień, 1 ostrzeżenie nieblokujące (tools/i18n/check-new-code-en.test.mjs:1709).
- Bramka z mapy na tipie wip 7f25c98a3c, HEAD odłączony: rc 0, 0 trafień, real 0,41 s / user 0,36 s, nota „HEAD 7f25c98a3cf6 has no commits beyond … no own lines”.
- PRZED (skrypt z tipu wip, lokalna gałąź o nazwie wip na tipie): rc 1, 17981 trafień, real 2m49s. PO (13021acf92): rc 0, 0 trafień, real 0,39 s.

PORÓWNANIE PRZED/PO:
| Przypadek | PRZED | PO |
|---|---|---|
| Gałąź o nazwie wip na tipie 7f25, bramka z mapy | rc 1, 17981, 2m49s | rc 0, 0, 0,39 s |
| Świeża gałąź na tipie 7f25, bez commitów | rc 0, 0 (nota) | rc 0, 0 (nota) |
| Świeża gałąź na tipie 7f25 + 1 commit z „ąęłóśżźćń” | — | rc 1, 1 trafienie |
| Scalenie kod → tip wip, bramka z mapy | rc 0, 0 (3e286d) | rc 0, 0 |
| Scalenie z polskim znakiem po drugiej stronie | rc 1, 1 (3e286d) | rc 1, 1 |
| Scalenie bez pasującego refu wip | — | rc 3, NIE SPRAWDZONO z poleceniem git fetch |
| Push CI, zerowa baza, own = nowa nazwa, head = tip wip | rc 1, 17981 | rc 0, 0 (zmiana zamierzona, pkt 2) |
| Push CI, zerowa baza, own = nazwa wip, head = tip wip | rc 1, 17981 | rc 1, 17981 (bez zmian) |
| Push CI, baza = wip~3, head = tip, own = nowa nazwa | rc 0, 0, own commits 2 | rc 0, 0, own commits 0 (zmiana, pkt 1) |
| Push CI, baza = wip~3, head = tip, own = nazwa wip | rc 0, 0, own commits 2 | rc 0, 0, own commits 2 (bez zmian) |
| Push CI, baza 8d8 → kod, own = claude-wip/d5-kod-en-wip | rc 0, 0, own commits 6 | rc 0, 0, own commits 6 (bez zmian) |
| Push CI, zerowa baza → kod, own = claude-wip/d5-kod-en-wip | rc 0, 0, own commits 6 | rc 0, 0, own commits 6 (bez zmian) |
| Zwykły HEAD bez pasującego refu wip, bez scalenia | rc 1, 17981 (3e286d) | rc 1, 17981 (bez zmian, pkt 4) |

Wiersze z „(3e286d)” porównują z wersją przed rundą 1 działu; pozostałe z dzisiejszym skryptem tipu wip.

KRYTERIA:
- H1: pomiar PRZED/PO wykonany na aktualnym tipie. Operator r1 podał pełną tabelę na starszym tipie ce175a3b; zgodna.
- H2: przyczyna potwierdzona: w wersji tipu wip kandydat wip równy HEAD był pomijany (`if (sha === headSha || sha === fallbackSha)`, ok. linia 618); w 13021acf92 zastąpione przez isOwnCandidate (linie 591, 631, 682).
- H3: spełnione. Wynik 0,4 s, mówi wprost, że nie ma własnych linii i względem jakiego SHA.
- H4: spełnione dla scalenia (merge head bez refu wip = rc 3 NIE SPRAWDZONO). `--check-merged-side` nie traci wykrycia w scenariuszu z trafieniem po drugiej stronie scalenia.
- H5: CI-podobne zakresy identyczne, poza dwoma zmianami opisanymi w pkt 1 i 2.
- H6: częściowo. Trafienia czerwone przed i po dla nowej linii, commitu po dołączeniu wip i drugiej strony scalenia. Mutacja „rozwiązanie konfliktu” nie daje trafienia przed ani po (pkt 3).
- H7: testy node 487/487, KOD-EN rc 0, diff-check czysty. actionlint nie dotyczy (workflow nietknięty). Cargo i npm nie dotyczą.

USTALENIA:
1. [Obrona, H5, brak dowodu] tools/i18n/check-new-code-en.mjs:682 (candidateTips) i :694-695 (candidateExclusions): przy niezerowej bazie kandydat wip równy HEAD jest teraz wykluczany. Push z bazą wip~3, HEAD = tip wip, własną gałęzią o innej nazwie: dziś 2 commity liczone (0 trafień), po zmianie 0. Zmiana nie jest w tabeli H5 ani opisana w raporcie i `powod`. Poprawka: dopisać zakres do H5 (PRZED/PO) i opisać jako zamierzoną zmianę CI albo cofnąć dla tej gałęzi.
2. [Decyzja właściciela] tools/i18n/check-new-code-en.mjs:631: zerowa baza, nowa gałąź o innej nazwie na tipie wip: CI dziś 17981 trafień rc 1, po zmianie 0 rc 0. Zamierzone (H3), ale sprzeczne z dosłownym H5. Wymaga jawnej decyzji właściciela przed READY_FOR_DEPLOY.
3. [Decyzja właściciela, luka sprzed zmiany] Mutacja „polska litera w rozwiązaniu konfliktu”: Operator r2 podaje rc 0. Powtórka ewaluatora (obie strony od tipu wip, rozwiązanie z „ąęłóśżźćń”): rc 3 NIE SPRAWDZONO przed i po, bez trafienia. Dosłowne H6 nie jest spełnione przez żadną wersję; nie regresja. Poprawka: Obrona zapisuje dokładne polecenie i wynik; właściciel decyduje: znana luka albo osobny temat.
4. [Pre-existing, poza H4 scalenia] Zwykły HEAD bez pasującego refu wip nadal lintuje całą historię od origin/main: 17981 trafień rc 1, identycznie przed i po. Scalenie bez refu jest poprawnie rc 3. Poprawka: Obrona rozgranicza ten przypadek w raporcie albo zgłasza właścicielowi jako osobną lukę.
5. [Nit, nie blokuje] tools/i18n/check-new-code-en.test.mjs:1709: ostrzeżenie „sprawdz” w polskim literale asercji. Bez zmiany kodu.

BLOKADY:
- Brak blokad technicznych. Nie wykonano: natywnej aplikacji Tauri, pushu, PR, merge, zmian w gra/, poprawek kodu.
- Decyzje właściciela wymagane przed READY_FOR_DEPLOY: pkt 2 i pkt 3. Pkt 1 i 4 do uzupełnienia raportu przez Obronę.

RUNDY: 2/5 (ocena rundy 2 na 13021acf92).
NASTĘPNY KROK: Obrona r2 na tym samym ID i gałęzi: uzupełnić H5 o zakres z pkt 1 i opisać zmianę CI; zapisać dokładną mutację z pkt 3 i rozgraniczyć pkt 4. Następnie Final Control. Decyzje właściciela z pkt 2 i 3 przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
