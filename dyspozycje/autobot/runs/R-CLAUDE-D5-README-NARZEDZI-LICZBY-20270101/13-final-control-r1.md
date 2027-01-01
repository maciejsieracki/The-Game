STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101
GOAL: Poz. 229: tools/README.md ma nieaktualne liczby i opis bramek; poprawić i dodać test pilnujący zgodności z mapą bramek.
ZMIANY/COMMIT: Stan zweryfikowany: 5c1d999426 (claude-wip/d5-rdme), baza merge-base = e07baf905c (potwierdzone). Zakres względem bazy: tools/README.md (+7/-6), tools/README-tabela.test.mjs (nowy, +144), katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Poza allowlistą (tools/**, katalog runu): brak. gra/: brak zmian. Kod tools/ poza nowym plikiem testowym: bez zmian. FC nie commitował i nie zmieniał kodu.
TESTY: szczegóły w tabeli K1-K3 poniżej.
BLOKADY: brak blokad technicznych. Uwaga nieblokująca: patrz ustalenia, pkt 1.
RUNDY: 1/10
NASTĘPNY KROK: Integracja orkiestratora po decyzji o przyjęciu uwagi nieblokującej (patrz ustalenia, pkt 1); bez zmian kodu nie trzeba nowej rundy.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

Zarzut 1 (brak śladu dowodowego K1): NAPRAW.
- `git show --stat 118ea4398a`: commit zmienia tylko tools/README.md i tools/README-tabela.test.mjs, bez katalogu runu. Zarzut jest trafny w tej części.
- `git show --stat fd0fffdcd6`: commit dodaje `dyspozycje/autobot/runs/R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101/10-operator-r1.md` (+45). Ślad dowodowy jest w gałęzi.
- Niezależny pomiar K1 na bazie e07baf905c (README z bazy, mapa i workflowy z 5c1d999426; test z 5c1d999426): cztery rozbieżności zgodne z odpowiedzią:
  - tools/README.md:47 `bridge-contract.yml`: rozbieżności 0, mapa 2.
  - tools/README.md:51 `frontend-v2.yml`: brak `frontend-v2-harnesy-repin` w liście bramek; rozbieżności 38, mapa 50.
  - tools/README.md:62-63 i :68 (baza): czasy 45 s / 62,6 s, liczba 932 testów, 27 plików, 88 testów. Usunięte w 5c1d999426, zgodnie z K2.
- Uwaga z odpowiedzi o numerach linii potwierdzona: w bazie bridge-contract jest w linii 47, frontend-v2 w linii 51.
- Kod tools/ nie został zmieniony w stosunku do zakresu, który odpowiedź deklaruje.

Zarzut 1 nie wymaga dalszej rundy.

## Tabela kryteriów końca (K1-K3, pomiar na 5c1d999426)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: lista niezgodności README vs mapa vs workflowy (plik:linia) przed zmianą | `node --test tools/README-tabela.test.mjs` na README z e07baf905c: 2 problemy w tabeli (bridge-contract.yml 0 vs 2, frontend-v2.yml gates bez frontend-v2-harnesy-repin i 38 vs 50), plik:linia: README:47 i README:51 w bazie. Dowód w katalogu runu: fd0fffdcd6 (10-operator-r1.md). | spełnione |
| K2a: README zgodne z mapą i workflowami | `node --test tools/README-tabela.test.mjs` na 5c1d999426: tests 7, pass 7, fail 0. | spełnione |
| K2b: test czerwienieje przy rozjeździe, kontrola negatywna | Testy negatywne w pliku (nowa bramka w mapie bez wpisu, zmiana liczby rozbieżności, usunięte "tylko CI", usunięty wiersz, plik workflow bez wpisu w mapie): wszystkie 5 zielone, czyli wykrywają rozjazd. Dodatkowo FC zmutował kopię README (bridge-contract 2 -> 3) w kopii poza repo: test główny i kontrola z usuniętym wierszem czerwienieją (fail 2), po przywróceniu pliku fail 0. | spełnione |
| K2c: bez kruchych liczb niemożliwych do sprawdzenia testem | Usunięto: 45 s, 62,6 s, 932 testy, 27 plików, 88 testów (grep po README: brak liczb czasowych i licznikowych poza ogólnym "0 testów albo jeden test" w opisie bramki). Pozostała liczba "Rust 1.88" w wierszu msrv.yml nie jest sprawdzana testem; patrz ustalenia, pkt 1. | spełnione z uwagą |
| K3a: WSZYSTKIE tools/*.test.mjs zielone osobno | 27 plików tools/*.test.mjs oraz tools/i18n/check-new-code-en.test.mjs (razem 29 plików, każdy osobno `node --test`): wszystkie rc=0, fail 0. Liczby testów: 7, 12, 89, 9, 18, 21, 9, 8, 27, 11, 24, 11, 19, 27, 22, 24, 52, 25, 229, 32, 8, 53, 7, 28, 3, 31, 9, 9, 135. Suma 1008 testów, zero skip. | spełnione |
| K3b: git diff --check czysto | `git diff --check e07baf905c` (na 5c1d999426): rc=0, bez wyjścia. | spełnione |
| K3c: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --mode error --base 0000...0 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*' --push --check-merged-side`: "0 hit(s); 144 in-scope added line(s)", rc=0. Powtórzone dla zakresu e07baf905c: 0 hit(s), rc=0. Plik testowy bez znaków spoza ASCII. | spełnione |
| Zakres: allowlista tools/**, katalog runu; brak zmian w gra/ | `git diff --stat e07baf905c HEAD -- gra/`: puste. Lista plików: patrz ZMIANY/COMMIT. | spełnione |
| Zakaz npm build/dev w gra/, brak push/merge/PR | Nie uruchamiano; brak push, merge i PR; brak uruchomienia natywnej aplikacji Tauri; Cargo nie był potrzebny. | spełnione |

Kryteria niezmierzalne: brak.

## Ustalenia

1. (nieblokujące, NOTE) tools/README.md wiersz `msrv.yml` zawiera liczbę "Rust 1.88", której test nie sprawdza. Liczba jest zgodna z .github/workflows/msrv.yml:1 i :45, więc nie jest to błąd faktyczny, ale K2 wymaga usuwania liczb niesprawdzalnych testem. Do decyzji orkiestratora: przyjąć jako uwagę albo usunąć w kolejnej rundzie. Nie blokuje integracji.
2. Brak innych ustaleń.

## Werdykt per zarzut

- Zarzut 1: NAPRAW (fd0fffdcd6 dodaje ślad K1; treść zarzutu przyjęta).

## Werdykt końcowy

PASS-WITH-NOTES. defenseNeeded=false: uwaga z pkt 1 nie wymaga poprawki przed integracją. Kryteria K1, K2, K3 spełnione na 5c1d999426. Wykonano tylko odczyt repo, pomiary i jedną mutację w kopii poza repo. Worktree tymczasowy usunięto; worktree wt-rdme (Operator) nie był dotykany. Nie commitowano, nie pushowano, nie tworzono PR.
