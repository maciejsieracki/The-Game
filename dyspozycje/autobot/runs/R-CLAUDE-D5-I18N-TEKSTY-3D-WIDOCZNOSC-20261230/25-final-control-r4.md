# 25 — FINAL CONTROL, runda 4

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: każdy wpis NIEROZSTRZYGNIĘTY z SPIS.md ma werdykt WIDOCZNY / NIEWIDOCZNY / NIE DA SIĘ USTALIĆ z dowodem; widoczne w CZESC-D1, -D2, -D3, -D4, -D6.
ZMIANY/COMMIT: stan 4907209cd231d5076866dc0e3440cad37d6a4be8 (gałąź claude-wip/d5-widocznosc). Baza d0c741083a0cb4ffd7f662121c3cddd9062d40dd, merge-base OK. Zakres: 17 plików, wszystkie w katalogu runu R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230 (allowlista zachowana). `git diff --check` d0c741083a..4907209cd2: czysto. FC nie zmienił kodu i nie commitował; worktree tymczasowy usunięty; raport zapisany w katalogu runu w głównym checkoucie (untracked).
TESTY: pomiary K1–K5 i dopisków r2/r3 w tabeli poniżej. Skrypty (w scratchpad FC, nie w repo): `relinia.py` (okno −6..+5, treść dekodowana z `\u{..}` po obu stronach, `\|` w treści do porównania ręcznie), `tally2.py` (klucze (tabela, #) wobec SPIS.md), `diffcells.py` (klasyfikacja zmian między commitami), `graf-osiagalnosci-r2.py` uruchomiony BEZ `--zapisz` (wynik zgodny z rundą 2: 839 ND / 140 NIEW przed nałożeniem 74 wierszy R3).

## Tabela pomiarów

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 — metoda powtarzalna (skrypt albo opis) | `python3 -I graf-osiagalnosci-r2.py --repo <wt>` (bez `--zapisz`): „nierozstrzygnięte 979; ND 839, NIEW 140”, zgodnie z 22-operator-r4 (839/140/74). Po nałożeniu 74 wierszy WERDYKTY-R3 wynik 765/214. | spełnione (metoda) |
| K1 — grupowanie po polach DTO i funkcjach (dopisek r2 krok 3) | Krok 3(a)–(c) wykonany tylko dla części 1 (5 plików, 29 sinków); `grep -rlE 'textContent\|innerHTML\|innerText\|title=\|fillText' --include=*.ts src-tauri/frontend-v2/src` → 145 plików (295 plików .ts ogółem), 1039 linii. Przypisanie pól DTO dla 765 ND: brak. | niespełnione (DO DECYZJI CZŁOWIEKA, zarzut 3) |
| K2 — WIDOCZNY ma łańcuch do ekranu EN i tłumaczenia | WIDOCZNE = 0 wierszy we wszystkich CZESC-D* (`grep -c '^| [0-9]' ` sekcji WIDOCZNE: 0). Kryterium spełnione tylko trywialnie; nie ma żadnego wpisu widocznego z dowodem. | nie da się zmierzyć jako sukces (0 wpisów); brak wyniku WIDOCZNY |
| K2 — NIEWIDOCZNY wskazuje, gdzie łańcuch się kończy | Skrypt: w kolumnie „łańcuch / koniec łańcucha” 214/214 NIEW zawiera marker końca (`nieosiągalne`, `poza` i pokrewne; regex luźny). | spełnione (z zastrzeżeniem regexu) |
| K2 / reguła przeciw samooszukiwaniu — ND z konkretnym powodem per grupa (dopisek r2, końcowy akapit) | 765/765 ND ma ten sam powód: „pole DTO i wyświetlenie nieprześledzone” (`grep -c nieprześledzone`). Łańcuch do funkcji jest konkretny, powód końcowy — wspólny. | niespełnione (powód jednakowy; uwaga w NASTĘPNY KROK) |
| K3 — CZESC-<dział>.md: tylko widoczne i ND, z sekcjami | Sekcje `## WIDOCZNE (liczba: 0)` obecne w D1, D2, D3, D4, D6. `## NIE DA SIĘ USTALIĆ (liczba: N)`: D1 87, D2 0, D3 40, D4 29, D6 609. Wiersze CZESC: 87 / 0 / 40 / 29 / 609 = 765, każdy klucz (tabela, #) ma ND w WERDYKTY po nałożeniu R3 (0 rozbieżności). Kolumny „gra/” i „klucz” dotyczą widocznych — brak takich wierszy. | spełnione |
| K4 — suma = nierozstrzygnięte z SPIS.md, reszta bez zmian | `tally2.py`: SPIS.md NIEROZSTRZYGNIĘTE = 979 (A 124, B 855); klucze (tabela, #) WERDYKTY-R2: 979, zero nadmiaru i braku; po R3 (74 wiersze, zero kluczy spoza R2): ND 765 + NIEW 214 = 979, WIDOCZNY 0. SPIS.md poza allowlistą, nie zmieniony w tym commicie. | spełnione |
| K5 — tylko katalog runu; `git diff --check` czysto | `git diff --stat d0c741083a 4907209cd2`: 17 plików, wszystkie w katalogu runu. `git diff --check d0c741083a 4907209cd2`: exit 0. | spełnione |
| dopisek r2 — zapis postępu po grupach | Commity rund 1–4 w gałęzi, każdy z plikami runu. | spełnione |
| dopisek r2 — krok 1 (ujścia) i krok 2 (graf osiągalności) | `graf-osiagalnosci-r2.py` obecny, uruchamialny, zwraca wyniki zgodne z raportem. | spełnione |
| dopisek r2 — krok 3 (pole DTO i tekst na ekranie) | Patrz wiersz K1 — grupowanie po polach DTO: tylko część 1. | niespełnione |
| dopisek r3 — krok 3(a) (sinki DOM we frontendzie) | Tylko część 1 (5 plików, 29 sinków) — patrz wiersz K1. | niespełnione (dopuszczone PASS-WITH-NOTES z liczbami) |
| dopisek r3 — krok 3(b) i (c) (przypisanie wpisów do pól, WIDOCZNY/NIEW) | Brak przypisań nowych wpisów z 765; WIDOCZNE = 0. | niespełnione (dopuszczone PASS-WITH-NOTES z liczbami) |
| dopisek r3 — PASS-WITH-NOTES z liczbami, nie BLOCK | Liczby podane: ND 765, NIEW 214, WIDOCZNE 0, zgodne z CZESC. | spełnione |

Kryteria niemierzalne w całości: „grupuj po polach DTO i funkcjach” (wymaga decyzji właściciela o metodzie, zarzut 3); „konkretny powód per grupa” (ocena jakości, nie tylko liczba — wynik w tabeli jako niespełnione).

## Rozstrzygnięcia zarzutów

### Zarzut 1 — plik:linia w WERDYKTY-R2 / CZESC-D* — NAPRAW

Weryfikacja (`relinia.py`, po dekodowaniu `\u{..}` w treści i w pliku źródłowym):
- WERDYKTY-R2: 957 / 979 wierszy zgodnych, 2 niezgodne (wiersze 675 i 627; 627 to fałszywy alarm: `\|` w tabeli, treść jest w masks.rs:275).
- WERDYKTY-R3: 72 / 74 zgodne, 0 niezgodnych (2 bez cudzysłowu w treści, patrz niżej).
- CZESC-D1: 87 / 87. CZESC-D3: 38 / 40 (2 bez cudzysłowu). CZESC-D4: 28 / 29 (1 = fałszywy alarm masks.rs:275). CZESC-D6: 599 / 609 (1 = wiersz 371, playable.rs:3976).

Ustalenia:
1. **Wiersz 658** (WERDYKTY-R2.md:675 oraz CZESC-D6.md:371): cytowane `engine/src/domain/playable.rs:3976` z treścią `ulepszenie niedostepne na tym terenie`. Dokładny tekst jest w `playable.rs:3997` (`"ulepszenie niedostepne na tym terenie".to_owned()`). Linia 3976 zawiera inny literał: `"To ulepszenie niedostepne dla twojej cywilizacji"`. Błąd został w commicie 4907209 (w e07bc3c było też :3976). Obrona r4 twierdzi „po poprawce 0”; to jest nieprawda o jeden wiersz w dwóch plikach. Najbardziej prawdopodobna przyczyna: 20-znakowy prefiks treści (`ulepszenie niedostep`) trafia w linię 3976. Werdykt NIE DA SIĘ USTALIĆ nie zmienia się; zmienia się tylko cytowana linia.
2. **Wiersze 372 i 373** (WERDYKTY-R2.md:439–440, CZESC-D3.md:23–24; SPIS.md:724–725): treść `declare_war: wiring stanu dyplomacji poza zakresem tematu CRED-HAK-WYPOWIEDZENIE-IMPL-Q1` nie występuje w kodzie (`git grep 'declare_war: wiring' 4907209cd2 -- rust-port` → 0 trafień), a `bridge.rs:2145` i `:2426` to inne kody (`FoundFirstCity`, `SetCityProductionPaused`). Obrona oznaczyła je adnotacją UWAGA r4 i zostawiła werdykt. Poprawka wymaga zmiany SPIS.md (poza allowlistą tego runu). Status: DO DECYZJI CZŁOWIEKA.
3. Wiersze 675, 658 i 627 — liczba zgodnych wierszy w obronie (1814) nie jest odtwarzalna moim skryptem; moje wyniki są podane wyżej. Ponad 20 wierszy R2 i 9 w D6 bez rozpoznanego cudzysłowu w moim skrypcie nie zostało sprawdzonych tym skryptem (kontrola pobieżna: w tekście komórek nie znalazłem wierszy bez backticków poza tymi, które zawierają `|`).

Nierozstrzygnięte w tym rozstrzygnięciu: wiersz 658 — NAPRAW (zmiana :3976 → :3997 w WERDYKTY-R2.md:675 i CZESC-D6.md:371).

### Zarzut 2 — brak sekcji WIDOCZNE w CZESC-D* — NAPRAW

Naprawione. Sekcja `## WIDOCZNE (liczba: 0)` jest w D1, D2, D3, D4, D6 (grep); liczby ND są zgodne z tabelą wierszy (87/0/40/29/609). Uwaga: pliki nie mają wierszy widocznych, więc sekcja jest pusta z uzasadnieniem.

### Zarzut 3 — krok 3(a)–(c) niewykonany; WIDOCZNE = 0 — DO DECYZJI CZŁOWIEKA

Zweryfikowane liczby:
- `.ts` w `src-tauri/frontend-v2/src`: 295.
- Pliki z `textContent|innerHTML|innerText|title=|fillText`: 145 (nie 134 z zarzutu; defensywa też podaje 145 i ma rację co do 134).
- Pliki z `textContent|innerHTML|title=`: 145. Liczby 167 z 22-operator-r4 nie odtworzyłem; obrona słusznie oznacza ją jako niepotwierdzoną.
- Wynik: 765 ND i 214 NIEW, WIDOCZNE 0. Metoda (pola DTO czy pliki frontendu) wymaga decyzji właściciela. Dopisek r3 dopuszcza PASS-WITH-NOTES z liczbami, więc to nie blokuje samego wytworu.

### Zarzut 4 — nagłówek WERDYKTY-R3.md (6 komórek) — NAPRAW

Naprawione. Nagłówek ma 7 komórek (`| # | tabela | plik:linia | treść PL | werdykt | łańcuch / koniec łańcucha | dział |`), separator 7 kolumn, wszystkie 74 wiersze mają 7 pól.

## Werdykt

STATUS: FAIL. Powód: fałszywa teza obrony r4 („po poprawce 0 do poprawy” w zarzucie 1): wiersz 658 ma nadal błędne plik:linia w dwóch plikach. Wada jest mała i nie zmienia werdyktów ani liczb K4, ale teza została podana jako zamknięta.

Nie blokują tego FAIL (do decyzji): wiersze 372/373 (zarzut 1, pkt 2) oraz metoda kroku 3 (zarzut 3).

## Ustalenia do naprawy (defenseNeeded=true)

1. WERDYKTY-R2.md linia 675 i CZESC-D6.md linia 371 (wiersz 658): zmienić `engine/src/domain/playable.rs:3976` na `engine/src/domain/playable.rs:3997`. Treść `ulepszenie niedostepne na tym terenie` jest w linii 3997. Po zmianie ponowić kontrolę ±5 linii z dekodowaniem `\u{..}` po obu stronach. Oczekiwany wynik: 0 niezgodnych w R2 i D6 (poza fałszywymi alarmami z `\|`).
2. Wiersze 372/373 (WERDYKTY-R2.md 439–440, CZESC-D3.md 23–24) — DO DECYZJI CZŁOWIEKA: poprawić wpis SPIS.md 372–373 (treść i plik:linia) albo usunąć wpisy, jeśli literał nie istnieje. Poza allowlistą tego runu.
3. Zarzut 3: właściciel rozstrzyga metodę kroku 3 (pola DTO czy pliki frontendu). Do tego czasu liczby 765/214/0 zostają jako PASS-WITH-NOTES z liczbami.

## Rozstrzygnięcia per zarzut (podsumowanie)

- Zarzut 1: NAPRAW (wiersz 658 w dwóch plikach); 372/373 DO DECYZJI CZŁOWIEKA.
- Zarzut 2: NAPRAW (zrobione, zweryfikowane).
- Zarzut 3: DO DECYZJI CZŁOWIEKA.
- Zarzut 4: NAPRAW (zrobione, zweryfikowane).

RUNDY: 4/10
NASTĘPNY KROK: runda 5 operatora — poprawka wiersza 658 (linie 675 w WERDYKTY-R2 i 371 w CZESC-D6, :3976 → :3997) z ponowną kontrolą ±5; decyzja właściciela o wierszach 372/373 i metodzie kroku 3; ND z jednakowym powodem („pole DTO i wyświetlenie nieprześledzone”) — rozważyć konkretny powód per grupa.
DEPLOY/PUSH: NIE WYKONANO
