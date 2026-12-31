# R-WEB-GRAFIKA-BRAZ-20261230-G4 — Final Control, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G4
GOAL: modele rydwanów egipskiego, sumeryjskiego, mykeńskiego i Shang w jakości co najmniej 5–6/10 w stylu klockowym (F1041) oraz naprawa orientacji rydwanów i jednostek konnych w bitwie.
ZMIANY/COMMIT: stan 4c0d7dc9b7c52eb0fa6f918c5c5ee71bf2378516 (claude-wip/braz-G4). Merge-base z origin/main = e420cfe82 (to jest HEAD origin/main), `git merge-tree` bez konfliktów. Final Control nie zmieniał kodu i nie commitował.
BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: integracja przez orkiestratora, potem ocena wyglądu przez właściciela (dispatch: „ocenę robi właściciel”).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów i odpowiedzi do rozstrzygnięcia, więc nie ma orzeczeń per numer. Kryteria zmierzyłem sam na świeżym worktree `fc-GRAFIKA-BRAZ-20261230-G4-r2` (usunięty po pracy). Dispatch ma jedną wersję (008d769a5), bez dopisków rund; kryteria „jak w G1” wziąłem z dispatchu G1 (3d8a1cb4a).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Szczegółowy opis każdej jednostki | `opisy-jednostek.md`: 4 jednostki (sylwetka, koła, skrzynia, zaprzęg, załoga, kolor gracza). Liczby szprych w kodzie zgodne z opisem: 6 / koła pełne / 4 / 18 | spełnione (kolejność „przed kodem” — patrz „Niezmierzone”) |
| Jakość co najmniej 5–6/10, styl Roblox | własny render PRZED i PO (Chromium, widok skośny): cztery wyraźnie różne sylwetki klockowe, przed były niemal identyczne bryły | spełnione w mojej ocenie wzrokowej; ocena końcowa należy do właściciela |
| Własny wygląd każdej kultury, pozostałe bez zmian | własne porównanie trójkątów w przestrzeni świata, 75 jednostek + kategorie + aliasy EN, baza vs stan: w widoku mapy różnią się tylko 4 rydwany (i ich 4 aliasy EN) | spełnione |
| Zrzut przed/po każdej jednostki (przeglądarka, w katalogu runu) | `zrzuty/rydwan-{egipski,sumeryjski,mykenski,shang}-przed-po.png` są w commicie | spełnione |
| Kolor gracza działa | budowa w 2 kolorach: liczba trójkątów zależnych od koloru 1782 / 1852 / 2276 / 1672 (egipski / sumeryjski / mykeński / Shang); render czerwony i niebieski pokazuje derki, płachty, proporzec | spełnione |
| Draw calle i trójkąty przed/po, bez rażącego wzrostu | własny pomiar (meshe / trójkąty): egipski 101/1376 → 4/25002; sumeryjski 88/1304 → 4/33488; mykeński 97/1384 → 4/26672; Shang 97/1384 → 4/31760. Inne nowe jednostki Kamienia i Brązu: 24–39 tys. (rydwan konny 26958, Kapadokijski 29932, woły 30042) | spełnione: draw calle mocno w dół, trójkąty 18–26 razy więcej niż stare bryły, ale w paśmie zaakceptowanego stylu |
| tsc zielony | `npx tsc --noEmit` w `gra/` → exit 0 | spełnione |
| Istniejące testy modeli zielone | 41 plików z `gra/tools` dotykających modeli: 26 rc=0; 13 czerwonych lub SKIP identycznie na bazie e420cfe82 (te same linie FAIL); `memory-static-geometry-pool` po podaniu `--gra` 18 OK / 0 FAIL; `hotseat-etap6e-render-noop` niezmierzony | spełnione w zakresie tematu (brak nowych czerwonych); bezwzględnie nie wszystkie zielone |
| Błąd: rydwan mykeński w bitwie tyłem do wroga | własny render 13 jednostek Typ=Mount w widoku `bitwa` (góra i bok): wszystkie łbami ku +Z. Zrzuty runu `bitwa-przed-obie` / `bitwa-po-obie`: przed tyłem, po przodem po obu stronach. `braz-rydwany-orientacja-test.cjs` 95 pass / 0 fail | spełnione |
| Zrzut z bitwy po obu stronach | `zrzuty/bitwa-po-atk.png`, `bitwa-po-def.png`, `bitwa-po-obie.png` | spełnione |
| Sprawdzone pozostałe rydwany i konne | jw.; korzeń obrócony o π miały w bazie: Jeździec chiński, rydwany egipski, sumeryjski, mykeński, Shang, celtycki i generyki `rydwan` / `konnica`; ustawienie 3/4 w bitwie: Konnica, dwie asyryjskie, Jeździec z oszczepami. Po zmianie żaden korzeń nie ma obrotu (`units.ts:1147`, `units.ts:1118`, `battleScene.ts:4666,4836,5573,18549`) | spełnione |
| Zakres = allowlista | `git diff --name-status e420cfe82`: `gra/src/render`, `gra/src/battle/battleScene.ts` (tylko 4 argumenty `'bitwa'`), `gra/tools`, katalog runu; `git diff --check` dla `gra` czysty | spełnione (interpretacja w uwadze 3) |
| Bez deployu, merge i obcych artefaktów | origin/main = e420cfe82, commit tematu nie jest na żadnej gałęzi zdalnej; w diffie brak artefaktów buildu i `WERSJE.md` | spełnione |

## Niezmierzone

- Kolejność „opis przed kodem”: opis i kod weszły w jednym commicie (722cb1fb3), Git tego nie rozstrzyga.
- Zakaz `npm run build/dev` i `git add -A`: nie da się sprawdzić po fakcie; diff nie zawiera śladów naruszenia.
- `hotseat-etap6e-render-noop-test.cjs`: przy obciążonej maszynie jedna próba padła z zamkniętą stroną, po ponad 15 min ubiłem własny proces (rc=137). Nie jest to test modeli.
- `ambush-deploy-identity-test.cjs`: SKIP bez `AMBUSH_BASE_GRA`, także na bazie.
- Wydajność na sprzętowym GPU.

## Uwagi (nie wymagają poprawki przed integracją)

1. `gra/tools/zelazo-celtowie-miecznik-rydwan-real-render-test.cjs:774`: pomocniczy próg `dKapM` obniżono z `PROG_PARA` (0.558) do 0.30. Zmierzyłem dKapM = 0.844, więc stary próg też by przeszedł; obniżenie było zbędne. Można przywrócić przy okazji. Pozostałe zmiany H18–H21 wynikają z tego, że mykeński i Shang dostały własne modele.
2. Zmiany w `memory-static-{material,model}-pool-pixel-test.cjs` są uzasadnione: stare wersje uruchomione na stanie 4c0d7dc9b padają na kontroli czułości (diff = 0), główne asercje pozostały.
3. `braz-konnica-opus5.ts` i dwa pliki `zelazo-*` to modele spoza czwórki. Zmiany to tylko znaczniki orientacji (`yaw34`, `pivot34`), potrzebne do punktu „sprawdź pozostałe konne”; uznaję je za objęte rozszerzeniem allowlisty o kod orientacji.
4. Informacja dla właściciela o wydajności, z artefaktu runu `pomiary/crowd.json` (nie mierzyłem ponownie): 200 żetonów rydwanów, dystans 9: draw calle 1826 → 522, trójkąty 171 tys. → 3,8 mln, mediana klatki w programowym SwiftShader 115 → 675 ms.

## Werdykt

PASS-WITH-NOTES. defenseNeeded = false.
