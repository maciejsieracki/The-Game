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
- KOD-EN `--base 8e2d54576378891c1c77c1586ab45aee17df3bd4 --fallback-base origin/main` na 13021acf92: rc 0, 0 trafień, 1 ostrzeżenie nieblokujące (tools/i18n/check-new-code-en.test.mjs:1709, „sprawdz” w literale asercji).
- Bramka z mapy (`--mode error --base 000… --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --push --check-merged-side`) na tipie wip 7f25c98a3c, HEAD odłączony: rc 0, 0 trafień, real 0,41 s / user 0,36 s, nota „HEAD 7f25c98a3cf6 has no commits beyond … no own lines”.
- Pomiar PRZED (skrypt z tipu wip 7f25c98a3c, ta sama bramka) dla lokalnej gałęzi o nazwie wip na tipie: rc 1, 17981 trafień, real 2m49s. PO (13021acf92): rc 0, 0 trafień, real 0,39 s. Potwierdza H1/H2 (przyczyna: kandydat wip na HEAD był pomijany, fallback origin/main).

PORÓWNANIE PRZED/PO (zakresy w scratchpadzie, usunięte po pomiarach):
| Przypadek | PRZED | PO |
|---|---|---|
| Gałąź o nazwie wip na tipie 7f25, bramka z mapy (H1/H3) | rc 1, 17981, 2m49s | rc 0, 0, 0,39 s |
| Świeża gałąź na tipie 7f25, bez commitów (H3) | rc 0, 0 (nota) | rc 0, 0 (nota) |
| Świeża gałąź na tipie 7f25 + 1 commit z „ąęłóśżźćń” (kontrola H6) | — | rc 1, 1 trafienie |
| Scalenie kod → tip wip, bramka z mapy (H4 merge) | rc 0, 0 (3e286d) | rc 0, 0 |
| Scalenie z polskim znakiem po drugiej stronie (H6 „po drugiej stronie”) | rc 1, 1 (3e286d) | rc 1, 1 |
| Scalenie bez pasującego refu wip (H4) | — | rc 3, NIE SPRAWDZONO z poleceniem git fetch |
| Push CI, zerowa baza, own = nowa nazwa, head = tip wip | rc 1, 17981 | rc 0, 0 (zmiana zamierzona, pkt 2) |
| Push CI, zerowa baza, own = nazwa wip, head = tip wip | rc 1, 17981 | rc 1, 17981 (bez zmian) |
| Push CI, baza = wip~3, head = tip, own = nowa nazwa | rc 0, 0, own commits 2 | rc 0, 0, own commits 0 (zmiana, pkt 1) |
| Push CI, baza = wip~3, head = tip, own = nazwa wip | rc 0, 0, own commits 2 | rc 0, 0, own commits 2 (bez zmian) |
| Push CI, baza 8d8 → kod, own = claude-wip/d5-kod-en-wip | rc 0, 0, own commits 6 | rc 0, 0, own commits 6 (bez zmian) |
| Push CI, zerowa baza → kod, own = claude-wip/d5-kod-en-wip | rc 0, 0, own commits 6 | rc 0, 0, own commits 6 (bez zmian) |
| Zwykły HEAD bez pasującego refu wip, bez scalenia (poza H4) | rc 1, 17981 (3e286d) | rc 1, 17981 (bez zmian, pkt 4) |

Uwaga do wierszy „(3e286d)”: porównanie z wersją przed rundą 1 działu; wiersze z „tip” porównują z dzisiejszym skryptem tipu wip.

KRYTERIA:
- H1: pomiar PRZED/PO wykonany na aktualnym tipie (tabela wyżej). Operator r1 podał pełną tabelę (S1–S5, R1–R8) na starszym tipie ce175a3b; wyniki są zgodne z moimi.
- H2: przyczyna wskazana i potwierdzona — tools/i18n/check-new-code-en.mjs w wersji tipu wip, pomijanie kandydata równego HEAD (`if (sha === headSha || sha === fallbackSha)`, ok. linia 618 tej wersji); w 13021acf92 zastąpione przez isOwnCandidate (linie 591, 631, 682).
- H3: spełnione. Wynik szybki (0,4 s), mówi wprost, że nie ma własnych linii i względem jakiego SHA (nota „HEAD 7f25c98a3cf6 has no commits beyond …”).
- H4: spełnione dla scalenia (merge head bez refu wip = rc 3 NIE SPRAWDZONO, nie zielono, nie cała historia). `--check-merged-side` nie traci wykrycia w moich scenariuszach G2 (trafienie po drugiej stronie scalenia, przed i po).
- H5: CI-podobne zakresy: wiersze a, b, e, f powyżej identyczne. Dwie różnice zachowania CI, patrz pkt 1 i 2 w BLOKADY/ustaleniach.
- H6: częściowo. Trafienia dla: nowa linia na gałęzi działu (kontrola), commit po dołączeniu wip (G2), druga strona scalenia (G2) — czerwone przed i po. Mutacja „rozwiązanie konfliktu” nie daje trafienia przed ani po (patrz pkt 3).
- H7: testy node 487/487, KOD-EN rc 0, `git diff --check` czysty. actionlint nie dotyczy (workflow nie zmieniony). Cargo i npm nie dotyczą (brak zmian Rust/frontend); żadnego CARGO_TARGET_DIR nie utworzono.

USTALENIA (numerowane, plik:linia, oczekiwana poprawka):
1. [Obrona, H5 — brak dowodu] tools/i18n/check-new-code-en.mjs:682 (candidateTips) i :694-695 (candidateExclusions): przy NIEzerowej bazie kandydat wip równy HEAD jest teraz wykluczany z liczenia. Dla pusha z bazą wip~3 i HEAD = tip wip, a własną gałęzią o innej nazwie, dziś liczone są 2 commity (0 trafień), po zmianie 0 commitów. Zmiana zachowania CI nie jest w tabeli H5 i nie jest opisana w raporcie Operatora ani w `powod` w map.json (opisuje tylko zerową bazę). Oczekiwana poprawka: Obrona dopisuje ten zakres do H5 (PRZED/PO, rc/hits/own) i wprost opisuje w raporcie, że to zamierzone (zgodne z GOAL: nie zgłasza linii, których uruchamiający nie dodał, bo są już na wip i zostały tam sprawdzone), albo cofa zmianę dla tej gałęzi.
2. [Decyzja właściciela, nie poprawka Obrony — zgodnie z Ustaleniem 3 Operatora] tools/i18n/check-new-code-en.mjs:631: zerowa baza, nowa gałąź o innej nazwie na tipie wip: CI dziś 17981 trafień rc 1, po zmianie 0 rc 0. To zamierzona poprawka H3, ale sprzeczna z dosłownym H5 („zachowanie CI bez zmian”). Bez jawnej decyzji właściciela nie wolno wystawić READY_FOR_DEPLOY. Push własnej gałęzi wip z zerową bazą (own = nazwa wip, HEAD = tip) pozostaje 17981 przed i po — zgodnie z projektem (pushowane commity sprawdzane od main), do odnotowania w raporcie.
3. [Decyzja właściciela — luka sprzed zmiany] Mutacja „polska litera w rozwiązaniu konfliktu” (Operator r2: rc 0 z notą „lines written by hand to resolve a conflict … are not checked”). Moja powtórka: dwie strony od tipu wip, rozwiązanie z „ąęłóśżźćń” w scalaniu — rc 3 „nie sprawdzono: nie ustalono strony wip scalenia” przed i po, bez trafienia. Dosłowne H6 („każda czerwieni jak dziś”) nie jest spełnione przez żadną wersję; nie jest to regresja. Oczekiwana poprawka: Obrona zapisuje dokładne polecenie i wynik tej mutacji (rc 3, nie rc 0) i prosi właściciela o decyzję: zostawić jako znaną lukę (poza zakresem zmiany reguły) albo zamknąć osobnym tematem.
4. [Pre-existing, poza H4 scalenia — do zgłoszenia] Zwykły HEAD bez pasującego refu wip (bez scalenia, `--base-candidate` nie trafia) nadal lintuje całą historię od origin/main: 17981 trafień rc 1, identycznie przed i po (ścieżka zerowej bazy na fallback). H4 mówi „nigdy cała historia od main” w kontekście scalenia — tam jest poprawnie rc 3. Oczekiwana poprawka: Obrona jawnie rozgranicza ten przypadek w raporcie (poza H4) albo zgłasza go właścicielowi jako osobną lukę.
5. [Nit, nie blokuje] tools/i18n/check-new-code-en.test.mjs:1709: ostrzeżenie „sprawdz” w polskim literale asercji (komunikat skryptu). Nie wymaga zmiany kodu; pozostaje jako ostrzeżenie.

BLOKADY:
- Brak blokad technicznych. Nie wykonano: natywnej aplikacji Tauri, pushu, PR, merge, zmian w gra/, poprawek kodu.
- Decyzje właściciela wymagane przed READY_FOR_DEPLOY: pkt 2 (zmiana CI dla nowej gałęzi na tipie wip) i pkt 3 (luka H6 w konflikcie). Pkt 1 i 4 do decyzji lub uzupełnienia raportu przez Obronę.

RUNDY: 2/5 (ocena rundy 2 na 13021acf92).
NASTĘPNY KROK: Obrona r2 na tym samym ID i gałęzi: uzupełnić H5 o zakres z pkt 1 i opisać zmianę CI; zapisać dokładną mutację z pkt 3 i rozgraniczyć pkt 4 (poza H4). Następnie Final Control. Decyzje właściciela z pkt 2 i 3 przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
