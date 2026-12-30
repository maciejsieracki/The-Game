> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 19-evaluator-r3 — R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: oceniany commit 844fdeb8ec91f92f74ed8e5ab180646c3f4cd65b (gałąź claude-wip/d5-kod-en-lokalnie), baza 0e5c01ce764775fc58ace92d04a7aae163a3a126. Diff względem bazy: 12 plików, +935/-41 (w tym katalog runu). Pliki kodu: tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, plus katalog runu: wszystko na allowliście. .github/workflows/code-language.yml nie było na pierwotnej allowliście; dopisek r3 dopuszcza go tylko dla komentarza. Zmiana r3 w tym pliku: 14 linii, wszystkie komentarze (0 linii kodu zmienionych). gra/: 0 zmian. git diff --check: czysto. Oceniający nie commitował i nie zmieniał kodu. Raportu operatora r3 w gałęzi nie ma (ostatni: 14-operator-r2.md), więc porównano z raportami r1/r2/Final Control r1 i z własnymi pomiarami.
TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs (świeży worktree --detach na 844fdeb8e): 259/259 pass, 0 fail, real 11,4 s, user 9,3 s.
- actionlint .github/workflows/code-language.yml: rc 0.
- node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce7: rc 0, 0 trafień, 25 ostrzeżeń (nie blokują).
- git diff --check 693f0fcd4..HEAD i 0e5c01ce7..HEAD: rc 0.
- Mutacje (kopia pliku, przywrócone i sprawdzone cmp):
  - M1 pominięcie drugiego przebiegu scalenia (if (true) w lintRange): 8 fail.
  - M2 nieustalona strona scalenia daje exit 0 zamiast 3: 2 fail.
  - M3 runner ignoruje kodNieSprawdzono (exit 3 jako czerwony): 2 fail.
- L1 ręcznie: repo bez refs/remotes/origin/main, --fallback-base origin/main: rc 3, komunikat "awaria kontroli, to nie wina kodu ... gotowe polecenie: git fetch --no-tags origin main:refs/remotes/origin/main". Nie CZERWONA. Testy "L1 real" i "fallback base missing" przechodzą.
- L2: testy trafienia (exit 1) i dopuszczenia bez powodu (exit 2, czerwony w runnerze) przechodzą.
- L3: oba kierunki scalenia pokryte testami (wip do gałęzi, gałąź do wip), linia już na wip nie zgłaszana, nieustalona strona = exit 3, flaga tylko lokalnie.
- L4: wyjście base (0e5c01ce7) i r3 identyczne (diff pusty) dla: zakresu PR, zerowej bazy z --push, zakresu 693f0fcd4..HEAD z --push i dla --json; z flagą --check-merged-side wynik dla zwykłego HEAD też identyczny. Czas: 0,13 s (base) i 0,13 s (r3), jedna próbka na małym zakresie.
- L5 (próbne scalenia na wip 91ddc821f, tymczasowy worktree --detach, scalenia --no-ff, bramka z flagami z mapy):
  - origin/codex/rust-w7-liquid-adapter-wip (1 własny commit): 0 trafień, 2 ostrzeżenia (słowo "miasto" w kodzie testu, nie blokuje), rc 0.
  - origin/codex/rust-v6-native-access-wip (1): 0 trafień, 0 ostrzeżeń, rc 0.
  - origin/codex/civ-rust-handoff-20261202 (1): 0 trafień, rc 0.
  - origin/claude/aiecon4-fc (-fc, 5 commitów): 0 trafień, rc 0.
  - origin/claude/hudproto-fc (-fc, 2 commity): 0 trafień, rc 0.
  - Przy każdym notatka "merge head ... the other side ... is checked against the wip side 91ddc821f". Ręcznie: brak trafień do sprawdzenia.
  - Gałęzie origin/claude/aireserve-fc, aireserve2-fc, 364-dto-bridge-r1-fc, 403a-fog-reveal-frame-q1-fc, 1i6-dlugi-q1-merge są już przodkami wip: "Already up to date", czyli nie są scaleniem. Uruchomienia na czubku wip dały 17985 trafień; to nie jest pomiar scalenia, patrz ustalenie 1.
- L6: testy na prawdziwych repo tymczasowych: B7 merge head (lokalnie rc 1 z trafieniem w linii gałęzi, CI-krok bez flagi rc 0), merge head z kandydatem za wip, dwa scalenia z rzędu bez crashu (exit 3), fallback bez origin/main (exit 3 z gotowym poleceniem). Mutacje M1-M3 łapane.
- L7: wszystkie bramki z punktu L7 zielone (testy 259/259, actionlint, check-new-code-en na bazie, git diff --check).

BLOKADY: brak blokad po stronie oceny. Zarzut 2 z r1 (F2, czerwień przy nieustalonej stronie scalenia w CI) rozstrzygnięty dopiskiem działu: exit 3 czerwony w CI, komentarz code-language.yml zaktualizowany. Ustalenie 1 nie blokuje PASS, ale wymaga decyzji Obrony.

ZARZUTY / USTALENIA:
1. [Obrona, defenseNeeded=true; pre-existing na bazie 0e5c01ce7] Lokalna bramka uruchomiona na gałęzi o nazwie kandydata wip daje 17985 trafień zamiast wyniku dla scalanych linii. Miejsce: tools/i18n/check-new-code-en.mjs:609 (chooseZeroBase pomija kandydata o nazwie własnej gałęzi) oraz :657 i :675-677 (candidateExclusions). Skutek: zerowa baza = origin/main, pierwszy przebieg liczy 1159 commitów wip od main. Reprodukcja: worktree --detach na origin/rust-port-wip/civ3-claude-20261220 (91ddc821f), scalenie origin/codex/rust-v6-native-access-wip, bramka z --own-branch rust-port-wip/civ3-claude-20261220 i z --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --push --check-merged-side: rc 1, 17985 trafień. Ten sam wynik na bazie 0e5c01ce7. Ten sam mechanizm daje ten wynik dla HEAD = kandydat wip bez scalenia (operator r2 zgłosił to jako poza zakresem). W CI typowy przebieg tego nie dotyczy (push na istniejącą gałąź podaje bazę SHA, nie zerową). Oczekiwana poprawka: nie pomijać w wyborze bazy zerowej kandydata o nazwie własnej gałęzi, gdy jego sha różni się od head (poprzedni tip własnej gałęzi jest prawidłową bazą); zachować pomijanie sha == head. Test regresji: lokalna gałąź o nazwie kandydata, scalenie gałęzi, oczekiwany 1 trafień z gałęzi scalanej, nie tysiące; mutacja cofająca poprawkę musi dać fail. Jeśli Obrona lub właściciel uznają to za poza zakresem, zapisać jako znane ograniczenie z notą w raporcie.
2. [Notatka, nie wada kodu] Tip origin/rust-port-wip/civ3-claude-20261220 zmienił się w trakcie oceny z 09a4dc671 (fetch na starcie) na 91ddc821f (wspólne refy repo; najpewniej inna sesja). Pomiary L5 wykonano na 91ddc821f.
3. [Notatka] Oceniający usunął własne tymczasowe worktree (eval-KOD-EN-LOKALNIE-20261224-r3 i l5-wip) i pliki pomocnicze w scratchpadzie. Worktree operatora i lokalna gałąź rust-port-wip/civ3-claude-20261220 (017eafde0) nietknięte.

RUNDY: 3/5
NASTĘPNY KROK: Obrona r3 rozstrzyga ustalenie 1 (naprawa z testem regresji albo zapis jako ograniczenie); potem Final Control. Integracja i deploy wyłącznie przez orkiestratora po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
