STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223
GOAL: Istnieje skrypt w tools/, ktory bezpiecznie usuwa przestarzale binarki testowe z podanego katalogu target i nigdy nie rusza binarek w uzyciu ani najnowszych.
RUNDY: 1/5

ZMIANY/COMMIT:
- Allowlista (nowe pliki): tools/clean-test-binaries.sh (bash, skrypt), tools/clean-test-binaries.test.sh (testy i tryb --mutations), dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-DYSK-20261223/10-operator-r1.md (ten raport).
- Commit na galezi claude-wip/d5-harness-dysk w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-dysk. Pelny SHA podany w polu commit wyniku (raport jest zapisany przed commitem, wiec nie zawiera wlasnego SHA).
- Poza allowlista nic nie zmieniono: gra/, .github/, rust-port/, src-tauri/ nietkniete. Bez push, merge, PR, deployu, uruchomienia natywnej aplikacji Tauri. Bez npm ci (tematu nie dotyczy frontend).
- Baza: f212debbe08d1492058f1038894b4a5455af9e79 (przodek HEAD ce3dc74d6, worktree czysty przed zmianami).

PRZED (pomiar):
- Brak mechanizmu czyszczenia w tools/ (potwierdzone: w tools/ nie bylo skryptu).
- Sztuczny target Cargo z dwoma buildami testow crate k6crate (rozne hasze: domyslne features i --features alt): katalog debug/deps zawiera 2 binarki (po 1068248 B), 2 pliki .d binarek (po 240 B) oraz 2 pliki .d buildu bibliotecznego (po 370 B). Razem 2137716 B (du -cb).

PO (pomiar):
- Podglad: 2 kandydaci (stara binarka k6crate-bae35bdcd89104cf + jej .d), zostaje najnowsza k6crate-0844b506fe2f6ce9.
- --delete: usunieto 2 pliki, odzyskano 1068488 B (binarka 1068248 B + .d 240 B). Suma deps po: 1069228 B; roznica 2137716 - 1069228 = 1068488 B zgadza sie z raportem skryptu.
- Ponowny podglad: 0 kandydatow.
- cargo test (domyslne features): stara binarka odtworzona przez cargo, wynik: "test result: ok. 1 passed; 0 failed", brak "never executed", rc 0.
- cargo test --features alt: ok, 1 passed. Po obu buildach kolejny cargo test: ok.
- Czas (te same warunki, maszyna wspoldzielona z innymi tematami; czas real / user): build A 0.255 s / 0.106 s; build B 0.207 s / 0.077 s; skrypt w trybie podgladu na tym targecie 0.458 s / 0.147 s.

TESTY:
- bash -n tools/clean-test-binaries.sh oraz tools/clean-test-binaries.test.sh: OK.
- shellcheck (zainstalowany w tej maszynie przez apt; narzedzie, bez zmiany repo): 0 uwag. Jedno wylaczenie SC2016 z komentarzem dla wzorcow sed (pojedyncze cudzyslowy sa celowe).
- tools/clean-test-binaries.test.sh: 50 ok, 0 FAIL (2.9 s real, 1.4 s user). Testy uruchamiaja prawdziwy skrypt na mktemp -d (katalog z spacja w nazwie), prawdziwy proces trzymajacy binarke (/proc/*/exe) i prawdziwa blokade flock na .cargo-lock. Nie kopiuja logiki skryptu.
- tools/clean-test-binaries.test.sh --mutations: 9 z 9 zabitych. Mutacje (kazda na kopii w katalogu tymczasowym, oryginal nietkniety): pominiecie filtra binarek w uzyciu; sortowanie odwrotne (usuwa najnowsze); brak walidacji katalogu target; usuwanie bez --delete; find -L (podazanie za dowiazaniami); ignorowanie progu wieku; ignorowanie blokady .cargo-lock; brak usuwania pliku .d; keep o jeden za malo.
- Spot-check, ze mutacje gina z wlasciwego powodu: filtr w uzyciu -> FAIL "stara held-cccc w uzyciu zostaje" i "usunieto: 6 plikow"; find -L -> FAIL "katalog deps pod dowiazaniem poza targetem nietkniety"; brak bramki --delete -> FAIL "podglad: drzewo plikow bez zmian".
- Po testach: brak pozostalych procesow testowych (pgrep: none); katalog .target usuniety po bramkach (dysk wspolny: 46G wolne).
- git diff --check: wynik w sekcji po commicie (sprawdzony przed commitem na staged plikach).

Mapowanie kryteriow K1-K7:
- K1: skrypt bez dependencji poza coreutils/findutils/util-linux (flock). Katalog target wymagany jawnie (bez domyslnej wartosci, test: brak argumentu -> kod 1). Bez CACHEDIR.TAG lub .rustc_info.json -> kod 1, nic nie usuniete (testy: katalog bez markerow, tylko .rustc_info.json, nieistniejacy katalog).
- K2: domyslnie podglad (lista i rozmiar), usuwanie tylko z --delete. Dla kazdej nazwy crate w danym deps zostaje --keep najnowszych (domyslnie 1; --keep 2 przetestowane). Usuwany jest towarzyszacy <binarka>.d. Rlib, rmeta, so, fingerprinty i build/ nietkniete (skrypt czyta tylko katalogi deps i wykonywalne pliki <nazwa>-<16 hex>).
- K3: pliki w uzyciu (/proc/*/exe) pomijane (test z prawdziwym procesem); pliki mlodsze niz prog (--min-age-minutes, domyslnie 1440) pomijane; zajety .cargo-lock -> kod 2, komunikat "KOMPILACJA W TOKU", nic nie usuniete (test z prawdziwym flock).
- K4: find -P nie podaza za dowiazaniami; test: dowiazanie pliku i dowiazanie katalogu deps poza targetem nie powoduja usuniecia celu. Nazwy ze spacjami: test i K6 (katalog i nazwa binarki ze spacja).
- K5: test z 50 przypadkami; podglad nic nie usuwa; usuwa tylko stare; zostawia uzywane, mlode i blokowane; odrzuca zly katalog, dowiazanie i spacje. Mutacje: 9 (wymagane >= 3).
- K6: dowod na prawdziwym crate (patrz sekcje PRZED/PO). Dwa kolejne buildy z roznym haszem -> skrypt usuwa stara binarke -> cargo test dziala bez "never executed". Odzyskane bajty: 1068488 B.
- K7: --help z przykladami uzycia; bash -n i shellcheck bez bledow.

BLOKADY / OGRANICZENIA (jawnie):
1. Blokada .cargo-lock zweryfikowana zajeciem flock przez proces testowy, nie przez zywy build cargo w toku. Zalozenie, ze cargo trzyma wylaczna blokade na .cargo-lock w katalogu profilu (lub nizej, do glebokosci 3), nie zostalo potwierdzone na zywym buildzie. Do potwierdzenia przez Evaluatora.
2. Okno wyscigu: kontrola /proc/*/exe i usuniecie to dwie operacje, wiec proces startujacy binarke w tej samej chwili jest teoretycznie mozliwy. Ponowna kontrola blokad i procesow tuz przed usunieciem ogranicza okno, ale go nie zamyka.
3. K6: buildy trwaly sekundy, wiec wiek starej binarki (2 dni) ustawiono recznie przez touch, zeby przekroczyc prog 24 h. Mechanizm progu zweryfikowany na tym ustawieniu, nie na naturalnie starym pliku.
4. Uzywanie binarki sprawdzane tylko przez /proc/*/exe. Proces dzialajacy na kopii lub hardlinku pod inna nazwa nie jest wykrywany.
5. Nazwy plikow zawierajace znak nowej linii nie sa obslugiwane (grupowanie liniowe). Spacje sa obslugiwane.
6. Atrybucja commita: zlecenie prosilo o trailer "Co-Authored-By: Claude <noreply@anthropic.com>", a obowiazujaca w tej sesji regula atrybucji wymaga "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>". Uzyto wersji z reguly sesji; druga linia Claude-Session jest zgodna w obu.
7. Informacyjnie (CLAUDE.md §0c): grep "STATUS: *OTWARTE" na dyspozycje/PYTANIA-OTWARTE.md zwraca 72 trafienia. Ten temat nie rejestruje nowych pytan i nie zmienia ich statusu, wiec nie rozstrzyga zadnego z nich.

NASTEPNY KROK: Evaluator (niezalezny przeglad w wlasnym worktree): ponowne uruchomienie tools/clean-test-binaries.test.sh oraz --mutations, potwierdzenie zalozenia o .cargo-lock na zywym buildzie cargo, przeglad allowlisty i git diff --check. Potem Final Control. Integracja wyłącznie przez orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO
