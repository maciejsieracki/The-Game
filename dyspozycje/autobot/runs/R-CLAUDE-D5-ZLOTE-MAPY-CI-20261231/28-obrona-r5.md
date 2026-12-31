# 28 — Obrona r5 — R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Zmiany wyłącznie w katalogu runu: nowy plik 28-obrona-r5.md. Kod, testy, rust-port/, Cargo.toml i gra/ bez zmian (git diff --quiet HEAD -- rust-port/engine/Cargo.toml: zgodne; git diff --stat HEAD -- rust-port gra: puste). Pomiary nie były wykonywane w tej rundzie, bo zarzut 1 dopuszcza zamknięcie ścieżki zamiast powtórzenia pomiaru (patrz odpowiedź 1). Commit: patrz pole commit w odpowiedzi strukturalnej.
TESTY: Brak uruchomionych testów i bramek: runda nie zmienia kodu ani testów. Stan wejściowy sprawdzony: profil w rust-port/engine/Cargo.toml:24-28 jest w HEAD (`[profile.dev] opt-level = 1`, `[profile.dev.package."*"] opt-level = 2`). Dane do odpowiedzi 1 odczytane z plików runu (10-operator-r1.md, 14-operator-r2.md, 16-obrona-r2.md, 18-operator-r3.md, 26-operator-r5.md), bez ponownego pomiaru.
BLOKADY: 1. Ścieżka profilu testowego (jedyna dźwignia w allowliście) pozostaje niezmierzona z rozrzutem. Zamknięta świadomie, patrz odpowiedź 1; zmiana profilu wymagałaby osobnej rundy z pomiarem PRZED/PO po kilka przebiegów i pełnymi bramkami K3. 2. Brak decyzji właściciela w sprawie zmiany profilu (nie jest wymagana do zamknięcia tematu). DECISION_REQUIRED nie zgłaszam.
RUNDY: 5/10 (limit 10 rund wg R-PROC-AUTOBOT §Eskalacja, zob. odpowiedź 2; runda 5 na Haiku, rundy 6–10 na Sonnet 5.6 medium)
NASTĘPNY KROK: Evaluator r5 ponownie na 26-operator-r5.md i 28-obrona-r5.md; potem Final Control r5.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (27-evaluator-r5.md)

1. [nit] PRZYJMUJĘ — zamknięcie ścieżki profilu zapisane świadomie (wariant dozwolony przez zarzut: zapisać świadome zamknięcie przy nieznanym rozrzucie), bez powtarzania pomiaru w tej rundzie.
   Dowody (wszystkie z plików runu, odczytane w tej rundzie):
   - Zmierzony kandydat: `[profile.test.package.civ-engine] opt-level = 3`, pomiar w 16-obrona-r2.md:19-23: suite_slow 168x120 −7,2 % user, suite_g06 −6,2 %, suite_g01 −7,3 %, suite_g05 −7,2 %, razem 15 przypadków map −7,1 % user (189,38 → 169,48 s wall, zob. tabela, wiersz „razem”).
   - Ten sam pomiar pokazuje, że pojedynczy przebieg nie rozstrzyga kilku procent: wariant V2 (civ-engine opt-level = 2, który nie powinien być wolniejszy od bazy) wyszedł gorszy od bazy o ok. 24-28 % user (16-obrona-r2.md, sekcja wniosków i adnotacja rundy 4; ustalenia w 18-operator-r3.md, BLOKADY 1). Rozrzut przebiegów jest więc rzędu kilkunastu procent, większego niż zysk −7 %.
   - Górna granica zysku jest mała: suma wall testów złotych w 26-operator-r5.md (K1) to 773,9 s; −7 % to ok. 55 s na pełnym przebiegu, a skrócenie dotyczy wyłącznie profilu dev/test (bez zmiany zachowania silnika).
   - Koszt rzetelnego pomiaru: jedna pełna suma to 773,9 s (ok. 13 min) wall, mierzona na 4 wspólnych rdzeniach z innymi tematami (26-operator-r5.md, K1). Trzy przebiegi PRZED i trzy PO całej listy to ok. 1,3 h plus rebuild binarek, a 12-obrona-r1.md (linia 10) podaje ok. 4 min na przebieg samych binarek suite_slow/g06/g01. To poza zakresem tej rundy i nieblokujące wg zarzutu.
   Świadome zamknięcie: ścieżka „zmiana profilu testowego” NIE jest przyjęta jako sposób skrócenia. Powód: zysk −7 % jest w granicach zaobserwowanego rozrzutu pojedynczych przebiegów (V2 vs baza, −24-28 % przy teoretycznie neutralnej zmianie), a nie została wykazana powtarzalność. Gdyby właściciel chciał tę ścieżkę otworzyć, wymaga osobnej rundy z pomiarem PRZED/PO po co najmniej 3 przebiegach na test i pełnymi bramkami K3. Pozostałe warianty profilu (codegen-units, lto, opt-level dla zależności) nadal nie są zmierzone; to jest znane ograniczenie, zapisane w 26-operator-r5.md K2 pkt 4.

2. [nit] ODRZUCAM — format „5/10” nie jest błędem i nie wymaga poprawki.
   Dowód:
   - Aktualny limit rund to 10, nie 5: docs/decyzje/R-PROC-AUTOBOT.md:269 („twardy limit **10 rund Operator→Evaluator** (właściciel 2026-12-30; wcześniej 5)”), a eskalacja na Sonnet od rundy 6 jest tam samo (R-PROC-AUTOBOT.md:269 i :50). Dispatch 00-dispatch.md (nagłówek MODEL + EFFORT i sekcja PROCEDURA NAPRAWCZA: „Po 10 rundach LIMIT”) jest zgodny z tą regułą.
   - Wiersz w CLAUDE.md:87 („RUNDY: <nr tej rundy>/<5; …”) jest nieaktualnym tekstem szablonu sprzed zmiany limitu na 10. Nie zmieniam go tutaj, bo CLAUDE.md jest poza allowlistą tematu.
   - Format „RUNDY: 5/10” w 26-operator-r5.md jest więc zgodny z obowiązującą regułą i z dispatchem. Zapis „5/10” w 28-obrona-r5.md stosuje tę samą konwencję.
   Nie dotyczy to ustaleń merytorycznych: zarzut sam stwierdza, że nie ma ustaleń wymagających poprawki przed Final Control.
