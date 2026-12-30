# 17 Final Control r2 — R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225
GOAL: Bramka języka kodu (i18n-kod-en) na tipie wip kończy się w kilka sekund i nie zgłasza linii, których uruchamiający nie dodał; na gałęzi z własnymi zmianami wykrywa to samo co dziś; zachowanie CI bez zmian (H5).
ZMIANY/COMMIT: Final Control nie zmienił kodu i nie commitował. Zweryfikowany stan: 91a3a234f9bfdb505743469ad9b899ec9d884b11 (claude-wip/d5-kod-en-wip). Zakres własny działu względem dołączonego wip 8d8cccf41 (`git diff --stat 8d8cccf419 HEAD`): 8 plików, wszystkie w allowliście: tools/i18n/check-new-code-en.mjs (75 linii), tools/i18n/check-new-code-en.test.mjs (121 linii), tools/bramki-przed-push.map.json (1 linia: tekst `powod`), 5 plików katalogu runu (00, 10, 12, 14, 16). `git diff --stat 8d8cccf419 HEAD -- gra/` puste. `git diff --stat 8d8cccf419 HEAD -- .github/` puste. Dział nie zawiera aktualnego tipu wip: `git rev-list --count HEAD..5e04474e88` = 23 (wip poza HEAD), `5e04474e88..HEAD` = 8. Pomiary wykonano na aktualnym tipie wip 5e04474e88 (ref origin/rust-port-wip/civ3-claude-20261220).
TESTY: patrz sekcja "Pomiary" i tabela K1 poniżej.
BLOKADY: brak blokad wykonawczych. Otwarte decyzje właściciela (zarzuty 2, 3, 4), patrz sekcja "Werdykty".
RUNDY: 2/5
NASTĘPNY KROK: decyzja właściciela w sprawie zarzutów 2, 3 i 4 przed READY_FOR_DEPLOY; przed integracją scalić aktualny tip wip 5e04474e88 (dział jest 23 commity za wip); po scaleniu powtórzyć H7 (KOD-EN i testy) na wyniku scalenia.
DEPLOY/PUSH: NIE WYKONANO

## Środowisko pomiaru

- Worktree weryfikacyjny: /tmp/claude-0/s/978716030049/scratchpad/fc-A-KOD-EN-NA-WIP-20261225-r2 (detached, 91a3a234f9), usunięty po pomiarach.
- Fixture: osobne repo git w /tmp/claude-0/s/978716030049/scratchpad/fc-r2/fx z alternates na magazyn obiektów /home/user/The-Game. Refy: refs/remotes/origin/main = 0eca8e68586312d3f60f8262f24dfb3e4e92df1b, refs/remotes/origin/rust-port-wip/civ3-claude-20261220 = 5e04474e88b64663c4c6efef297483f2d1821d10. Scenariusze to syntetyczne commity (commit-tree na drzewach z wip), bez checkoutu i bez pushu. Repo rzeczywiste nie zostało zmienione poza fetchem z dispatchu.
- PRZED: tools/i18n/check-new-code-en.mjs z 8e2d54576378891c1c77c1586ab45aee17df3bd4 (identyczny z wersją na tipie wip 5e04474e; sprawdzone `git diff --quiet`).
- PO: tools/i18n/check-new-code-en.mjs z 91a3a234f9 (identyczny z worktree; sprawdzone cmp).
- Uruchomienie: `node <skrypt> --json <flagi>` w fixture. Flagi lokalnej bramki = polecenie z tools/bramki-przed-push.map.json (zero base, --fallback-base origin/main, --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*', --push, --check-merged-side, bez --own-branch). Flagi CI = .github/workflows/code-language.yml (--mode error, --fallback-base origin/main, --base-candidate, --own-branch, --push).
- Czasy: real / user (s). Maszyna współdzielona z innymi tematami, więc czasy są orientacyjne; porównania para przed/po wykonywano w tych samych warunkach.
- Uwaga o liczbach: whole-history na tipie 5e04474e daje 14 833 trafień (rc 1), a nie 17 981 z poz. 71 i zarzutu 2 (inny tip i inny stan refów). Porównanie przed/po jest rozstrzygające, bezwzględna liczba zależy od stanu repo.

## Pomiary (lokalna bramka, polecenie z map)

| układ | PRZED (8e2d5457): baza, commity, trafienia, rc, real/user | PO (91a3a234): baza, commity, trafienia, rc, real/user |
|---|---|---|
| A. tip wip (lokalna gałąź o nazwie wip na 5e04474e) | origin/main, 1750, 14833, rc 1, 186,9 / 156,0 s | 5e04474e (wip, 0 commitów do HEAD), 0, 0, rc 0, 0,34 / 0,28 s |
| B. świeża gałąź z wip bez commitów | origin/main, 1750, 14833, rc 1, 190,3 / 156,6 s | 5e04474e, 0, 0, rc 0, 0,35 / 0,30 s |
| C. wip scalony lokalnie (merge działu na wip, niewypchnięty) | wip (remote), 1, 1 (tools/fc-pl1.mjs:1), rc 1, 0,48 / 0,35 s | wip, 1, 1 (to samo), rc 1, 0,47 / 0,36 s |
| D. dział z 1 własnym commitem (polska linia) | wip, 1, 1, rc 1, 0,41 / 0,33 s | wip, 1, 1, rc 1, 0,46 / 0,38 s |
| E. dział po dołączeniu wip (merge head) | wip, 1, 1, rc 1, 0,52 / 0,41 s | wip, 1, 1, rc 1, 0,47 / 0,37 s |
| M2. polska linia w commicie po dołączeniu wip | wip, 2, 2 (fc-pl1, fc-pl3), rc 1, 0,40 / 0,34 s | wip, 2, 2, rc 1, 0,47 / 0,37 s |
| M3-V1. konflikt, obie strony od tipu wip, rozwiązanie z polską literą | rc 3 (NIE SPRAWDZONO), 0 trafień | rc 3, 0 trafień |
| M3-V2. konflikt, jedna strona = tip wip, rozwiązanie z polską literą | rc 0, 0 trafień | rc 0, 0 trafień |
| M4. polska linia po drugiej stronie scalenia (strona spoza wip) | origin/main, 1, 1 (tools/fc-side.mjs:1), rc 1, 1,29 / 1,10 s | origin/main, 1, 1, rc 1, 1,15 / 0,96 s |
| H4c. czyste scalenie z aktualnym wip | rc 0, 0 trafień, 1,22 / 1,05 s | rc 0, 0 trafień, 1,19 / 1,01 s |

Wszystkie układy A–E, M2, M4 uruchamiane w tym samym stanie repo i skrypcie PO, więc przyspieszenie A/B jest pokazane razem z wykryciem D/M2/M4 (reguła przeciw samooszukiwaniu).

## Pomiary (scalenie wip bez refu lub z nieaktualnym refem, H4)

| układ | PRZED | PO |
|---|---|---|
| H4a. scalenie HEAD (merge), brak refu wip (ref usunięty) | rc 1, 14 833 trafień, 1 pozycja unchecked, cała historia od origin/main, 190,4 / 160,2 s | rc 3 (NIE SPRAWDZONO), own 0, 0 trafień, unchecked z poleceniem `git fetch --no-tags origin <gałąź wip>:refs/remotes/origin/<gałąź wip>`, 0,60 / 0,53 s |
| H4b. scalenie (Wn, D1), ref wip nieaktualny (stary tip, przodek Wn) | rc 3 (NIE SPRAWDZONO), 0 trafień | rc 3, 0 trafień (to samo) |

Z4 (zarzut 4, nie-scalenie): świeża gałąź HEAD na tipie wip, bez refu wip. PRZED: rc 1, 14 833 trafień, cała historia od origin/main, 174,6 / 146,1 s. PO: rc 1, 14 833 trafień, 188,8 / 160,0 s. Identyczne.

## Pomiary (CI, H5)

Polecenie CI: `node <skrypt> --mode error --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch <nazwa> [--push] --base <BASE>` (dla PR bez --push, z --head).

| zakres | PRZED | PO | zmiana |
|---|---|---|---|
| C1. push wip, base = wip~3, own = nazwa wip | rc 0, 3 commity, 0 tr., 0,11 s | rc 0, 3, 0, 0,12 s | brak |
| C2. push wip, base zerowy, own = nazwa wip | rc 1, 14 833 tr., 205,7 / 171,1 s | rc 1, 14 833, 200,4 / 167,3 s | brak |
| C3. nowa gałąź dzial-x na tipie wip, base zerowy (zarzut 2) | rc 1, 14 833 tr., baza origin/main, 201,7 / 169,5 s | rc 0, 0 commitów, 0 tr., 0,40 / 0,34 s | ZMIANA |
| C4. dzial-x na tipie wip, base = wip~3 (zarzut 1) | rc 0, 3 commity, 0 tr. | rc 0, 3, 0 tr. | brak |
| C5. dzial1 z 1 commitem, base = wip | rc 1, 1 tr. | rc 1, 1 tr. | brak |
| C6. PR: base = origin/main, head = wip | rc 1, 1750 commitów, 14 833 tr., 197,2 / 166,4 s | rc 1, 1750, 14 833, 182,3 / 153,8 s | brak |
| C7. nowa gałąź dzial1 z 1 commitem, base zerowy, wip nie na HEAD | rc 1, 1 tr. | rc 1, 1 tr. | brak |

Zakresy CI spełniające "co najmniej 6 prawdziwych zakresów" (w tym push na sam wip, C2): C1–C7 oraz lokalne A–E. Jedyna zmiana wyniku to C3 (patrz zarzut 2).

## Mutacje i testy

- Mutacja m1 (kopia skryptu PO, w warunku chooseZeroBase przywrócony zapis bazowy `sha === headSha`, linia 632): `node --test tools/i18n/check-new-code-en.test.mjs` daje 115 pass, 2 fail. Czerwone: "H3 fresh branch at the wip tip ..." (test 113) i "H3 local branch named like the wip branch ..." (test 114). Wyłączenie poprawki przywraca błąd z H1.
- H2 (przyczyna): PRZED tools/i18n/check-new-code-en.mjs:618 `if (sha === headSha || sha === fallbackSha) continue;` w chooseZeroBase. Kandydat wip na HEAD jest pomijany, baza zerowa spada na origin/main i liczy całą historię. Potwierdzone pomiarem (A, B, H-układy PRZED) i mutacją m1. Samo `currentBranchOf` (linia 1419 PRZED) tylko zapisuje ownBranch i nie wpływa na wynik w wersji bazowej.
- H7: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` na 91a3a234: 488 pass, 0 fail, 0 cancelled, 19,8 s real (16,8 s user).
- H7: `node tools/i18n/check-new-code-en.mjs --mode error --base 8e2d54576378891c1c77c1586ab45aee17df3bd4 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*'`: rc 0, 0 trafień, 1 ostrzeżenie (nit: tools/i18n/check-new-code-en.test.mjs:1728, "sprawdz"), 2366 linii w 25 plikach.
- H7: `git diff --check 8e2d5457 HEAD -- tools/ dyspozycje/.../R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225` i `git diff --check 8d8cccf419 HEAD`: rc 0.
- H7 actionlint: nie uruchomiono. Warunek "gdy zmieniony workflow" nie zachodzi (brak zmian w .github/ w zakresie działu).
- Test check-new-code-en.test.mjs na worktree: 117 pass, 0 fail.

## Tabela kryteriów końca (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| H1 pomiar PRZED: 5 układów z wybraną bazą, commitami, real/user, trafieniami | skrypt 8e2d5457, polecenie map, układy A–E (tabela "lokalna bramka"): A/B baza origin/main 1750 commitów 14 833 tr. 186,9/156,0 s i 190,3/156,6 s; C, D, E baza wip, 1 commit, 1 tr. 0,4–0,5 s | spełnione |
| H2 przyczyna plik:linia potwierdzona pomiarem | 8e2d5457 tools/i18n/check-new-code-en.mjs:618 (pominięcie kandydata na HEAD); potwierdzenie: pomiar A/B vs PO i mutacja m1 (2 testy H3 czerwone) | spełnione |
| H3 po zmianie: HEAD bez własnych commitów względem wip szybko (cel do 5 s), wynik mówi wprost o braku linii i SHA | A: 0,34 s, B: 0,35 s, C3-CI: 0,40 s; nota: "HEAD 5e04474e88b6 has no commits beyond refs/remotes/origin/rust-port-wip/civ3-claude-20261220 (5e04474e88b6): no own lines to check against that SHA; they were linted on that branch"; rc 0 | spełnione |
| H4 scalenie lokalne: --check-merged-side bez utraty wykrycia; brak lub nieaktualny ref = NIE SPRAWDZONO (3) z poleceniem, nigdy zielone i nigdy cała historia od main | C/E/M2/M4: wykrycie identyczne PRZED/PO (rc 1, trafienia 1, 1, 2, 1); H4a brak refu: PO rc 3 z poleceniem git fetch, own 0 (PRZED: rc 1 cała historia); H4b nieaktualny ref: rc 3 PRZED i PO | spełnione dla scaleń. Poza zakresem H4 (nie-scalenie bez refu, Z4) patrz zarzut 4 |
| H5 CI bez zmian; porównanie przed/po na co najmniej 6 prawdziwych zakresach, w tym push na sam wip | C1–C7 (7 zakresów), w tym C2 push wip; zmiana tylko w C3 (nowa gałąź z zerową bazą na tipie wip: rc 1 / 14 833 → rc 0 / 0) | niespełnione literalnie (C3); decyzja właściciela (zarzut 2) |
| H6 mutacje: polska litera na gałęzi działu, po dołączeniu wip, w rozwiązaniu konfliktu, po drugiej stronie; każda czerwieni jak dziś; wyłączenie poprawki przywraca błąd z H1 | działu D: rc 1 PRZED i PO; po dołączeniu M2: rc 1 PRZED i PO; druga strona M4: rc 1 PRZED i PO; konflikt M3-V1 rc 3 i M3-V2 rc 0, PRZED i PO (nie czerwone nigdzie); m1: 2 testy H3 czerwone | częściowo: 3 z 4 mutacji czerwone; konflikt niespełniony przed i po (luka istniejąca, zarzut 3) |
| H7 node --test tools/*.test.mjs tools/i18n/*.test.mjs; actionlint (gdy workflow); KOD-EN z --base 8e2d5457; git diff --check | 488/488 pass; actionlint nie uruchomiono (brak zmian workflow); KOD-EN rc 0, 0 trafień; diff --check rc 0 | spełnione (actionlint: nie dotyczy) |
| Dopisek: polecenie bramki z map (bez --own-branch) na tipie wip z HEAD na gałęzi o nazwie wip: szybko, bez calej historii, H3 | A PO: 0,34 s, rc 0, 0 tr., nota o SHA; A PRZED: 186,9 s, rc 1, 14 833 tr. | spełnione |
| Dopisek: zachowanie CI (H5) bez zmian | jak H5 wyżej | niespełnione literalnie (C3) |
| GOAL: kilka sekund, bez linii nie-dodanych, wykrycie na gałęzi z własnymi zmianami bez zmian | czas: 0,34–0,5 s; wykrycie D/M2/M4 identyczne PRZED/PO; zmiana CI tylko C3 | spełnione dla bramki lokalnej; odchylenie CI (C3) do decyzji właściciela |
| Reguła przeciw samooszukiwaniu: przyspieszenie razem z wykryciem w tym samym stanie | D, M2, M4 czerwone w stanie PO, ten sam fixture i skrypt co A/B | spełnione |
| Granice: gra/ bez zmian; workflow bez zmian; brak push/merge/PR; allowlista | git diff --stat 8d8cccf419 HEAD -- gra/ oraz -- .github/: puste; zakres działu = 8 plików w allowliście; brak pushu i PR | spełnione |
| Kryterium niemierzalne | brak; actionlint nie uruchomiono, bo warunek (zmiana workflow) nie zachodzi | nie dotyczy |

## Werdykty per zarzut

1. NAPRAW. Zarzut trafny w r1 (kandydat wip na HEAD wykluczany z liczenia przy niezerowej bazie). W r2 candidateTips/candidateExclusions są identyczne z wersją bazową (sha !== headSha, bez ownBranch). Pomiar: C1 i C4 (baza wip~3, HEAD = wip, own inna nazwa) PRZED = PO: rc 0, 3 commity, 0 trafień. Test H5 (non-zero base, push na wip) zielony w 488/488.

2. DO DECYZJI CZŁOWIEKA. Zarzut dotyczy intencji i jest zgodny z pomiarem: C3 (nowa gałąź o innej nazwie, zerowa baza, HEAD = tip wip): PRZED rc 1, 14 833 trafień (baza origin/main, 201,7 s); PO rc 0, 0 commitów, 0 trafień (0,40 s). Zmiana wynika z H3 (kandydat na HEAD jest bazą zerową, bo nie jest własną gałęzią). Dosłowny H5 ("bez zmian" dla nowej gałęzi z zerową bazą) jest przez to niespełniony. Ocena FC: po stronie merytorycznej zmiana usuwa fałszywe czerwienie (lint całej historii dla gałęzi bez własnych commitów), ale to zmiana zachowania CI. Właściciel musi zdecydować: zaakceptować i opisać w H5 jako zamierzoną zmianę CI dla jednego układu, albo cofnąć dla gałęzi CI. Do READY_FOR_DEPLOY, nie do integracji.

3. DO DECYZJI CZŁOWIEKA. Luka istnieje przed zmianą i po niej, nie jest regresją. M3-V1 (obie strony od tipu wip, polska litera w rozwiązaniu): rc 3, 0 trafień, PRZED i PO. M3-V2 (jedna strona = tip wip): rc 0, 0 trafień, PRZED i PO; nota "lines written by hand to resolve a conflict in the head merge are not checked". Dosłowne H6 nie jest spełnione przez żadną wersję skryptu. Właściciel: udokumentowana znana luka albo osobny temat. Reguły językowej nie zmieniano.

4. DO DECYZJI CZŁOWIEKA (osobna luka). Potwierdzone: Z4, świeża gałąź HEAD na tipie wip bez refu wip, bez scalenia: PRZED i PO rc 1, 14 833 trafień, cała historia od origin/main. Zakres H4 obejmuje scalenie lokalne (tam H4a daje NIE SPRAWDZONO, patrz tabela), a nie zwykły HEAD bez refu. Zmiana tego zachowania zmieniłaby wynik CI dla gałęzi bez refu wip, więc wymaga osobnej decyzji i pomiaru H5. Obrona zgłasza ją jako osobną lukę; FC to akceptuje jako ścieżkę decyzji właściciela.

5. ODDAL (nit, nie blokuje). Potwierdzone: tools/i18n/check-new-code-en.test.mjs:1728 zawiera "sprawdzono" w literale asercji odpowiadającym dosłownemu komunikatowi skryptu ("nie sprawdzono: nie ustalono strony wip scalenia"). Bramka KOD-EN: rc 0, 1 ostrzeżenie. Zmiana literału zmieniłaby komunikat lub asercję.

## Ustalenia do naprawy

Brak ustaleń wymagających poprawki kodu przez Obronę przed integracją. Decyzje właściciela wymienione w werdyktach 2, 3 i 4 oraz wpis w H5/H6 do zaktualizowania po decyzji.

## Uwagi

- Dział jest 23 commity za aktualnym tipem wip (5e04474e88). Integracja musi scalić bieżący wip; wynik scalenia wymaga powtórki H7 (KOD-EN z --base wip oraz testy), bo mapa bramek (tools/bramki-przed-push.map.json) różni się między HEAD i wip.
- Fixture i worktree weryfikacyjny usunięte po pomiarach. Logi pomiarów: /tmp/claude-0/s/978716030049/scratchpad/fc-r2/out/.
- Z katalogu runu odczytano wyłącznie 00-dispatch.md (zgodnie z zadaniem); raporty innych ról nie były czytane. Werdykty oparto na zarzutach, odpowiedziach, stanie repo i pomiarach.
