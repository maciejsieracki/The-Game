# Klawisze panelu miasta: Escape w bitwie i układy inne niż QWERTY (D2-65, D2-66)

Web: pin `07d2fbd72`. `cUF` = `gra/src/ui/cityUxFrame.ts`, `eOS` = `gra/src/ui/escapeOverlayStack.ts`, `bS` = `gra/src/battle/battleScene.ts`, `cam` = `gra/src/render/camera.ts`, `main` = `gra/src/main.ts`.
Port PRZED: `91ddc821fc`. Port PO: commit tego tematu.
Wartości web pochodzą z prawdziwych słuchaczy z pinu, wyciętych z plików i uruchomionych na jednej stronie jsdom (`testdata/gen-battle-city-keys.cjs`), w tym cały `eOS`, wpis panelu na stosie i cały słuchacz gry `main:43908-44040`.

## Co ustalono w web

| Pytanie | Odpowiedź | Źródło |
|---|---|---|
| Co zamyka Escape w bitwie, gdy pod nią otwarty jest panel | Wierzchnią nakładkę stosu, czyli panel. Słuchacz stoi na `document` w fazie capture i nie pyta o bitwę | `eOS:59-66`, `cUF:266-271` |
| Kolejność | Najpierw stos. `stopPropagation` sprawia, że klawisza nie dostają słuchacze `window`: bitwa i gra | `eOS:63-65`, `bS:3502-3513`, `main:43908` |
| Czy bitwa ma własny wpis na stosie | Nie. `battle/` nie woła `pushOverlay`; ustawienia, szczegóły bitwy i ekran końca nie słuchają Escape | `git grep` w `gra/src/battle` |
| Escape w bitwie bez panelu | Nic. Odznaczenie blokuje `isBattleSceneOpen`; bitwa reaguje tylko w trybie ręcznym (anuluje „atakuj-marszem”), którego port nie ma | `main:7138-7143`, `:6742`, `bS:17406-17414` |
| Drugi Escape w bitwie | Nic, jak wyżej | j.w. |
| Czy Escape zamykający panel odznacza jednostkę | Nie, to samo wciśnięcie nie dochodzi do słuchacza gry. Następne wciśnięcie na mapie odznacza | `eOS:64`, `main:43925` |

## Układy, na których klawisz panelu ma też inne zadanie

Źródło: xkeyboard-config 2.41, 588 układów skompilowanych `xkbcomp` (jeden, `fr(ergol)`, nie skompilował się). Układy Windows i macOS spoza tego zbioru: NIE ZMIERZONO; reguła w kodzie działa na `key` i `code`, nie na nazwach układów.

| Klawisz (znak na fizycznym klawiszu) | Drugie zadanie | Układy |
|---|---|---|
| `,` na W | bitwa w górę | 36, Dvorak i odmiany: us, us intl, us classic, us dvp, gb, de, pl, dk, no, is, ee, es, br, jp, cm, latam, ca(fr-dvorak), cz(dvorak-ucw), se(svdvorak), Capewell, pt i br(nativo), ru(phonetic_dvorak) |
| `w` na przecinku | mapa w górę | 29, Dvorak i odmiany, także se(dvorak) |
| `v` na kropce | tempo V | 28, Dvorak i odmiany; przez AltGr też us(dvorak-intl), se(us_dvorak) |
| `,` na V, `v` na przecinku | tempo V | us(dvorak-r) |
| `.` na V, `h` na kropce | tempo V, paski H | fr(bepo), fr(bepo_latin9), fr(bepo_afnor) |
| `h` na przecinku | paski H | us(colemak_dh_wide), us(colemak_dh_wide_iso), no(colemak_dh_wide), lv(modern) |
| `p` na kropce | pauza P | fr(dvorak) |
| `d` na przecinku | mapa w prawo | lt(ratise) |
| `.` na D (Shift) | bitwa w prawo | la, la(stea) |
| `S` na przecinku (Shift) | mapa w dół | fr(geo) |
| `,` na M | M (mgła, dev) | 36, AZERTY i pokrewne |
| `.` na M; `,` na F (Shift) | M; F (dev) | sy(syc), fr(afnor); la, la(stea) |
| `b`, `f`, `g` na przecinku lub kropce | B, F, G | m.in. tr(f), iq(ku_f), Nativo, BEPO, lt(std), us(dvorak-r), Capewell |
| `.` na N | koniec tury | fr(ergol_iso); przez AltGr lv(modern) |

## Klawisz × układ × fokus × panel × bitwa

„Miasto” = panel pokazuje poprzednie lub następne miasto, raz. „Zamyka” = panel znika raz, bitwa trwa, zaznaczenie bez zmian.

| Klawisz | Układ | Fokus | Panel | Bitwa | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|---|---|---|---|
| Escape | każdy | okno 3D | otwarty | jest | zamyka; `eOS:59-66` | nic | zamyka | ZROBIONE |
| Escape | każdy | main | otwarty | jest | zamyka; j.w. | zamyka | zamyka | ZROBIONE (bez zmian) |
| Escape | każdy | oba | otwarty | nie ma | zamyka; j.w. | zamyka | zamyka | ZROBIONE (bez zmian) |
| Escape | każdy | oba | zamknięty | jest | nic; `main:6742` | nic | nic | ZROBIONE (bez zmian) |
| Escape | każdy | oba | zamknięty | nie ma | odznacza jednostkę; `main:43925` | odznacza | odznacza | ZROBIONE (bez zmian) |
| Escape trzymany | każdy | oba | otwarty | jest | pierwsze wciśnięcie zamyka, powtórzenia nic | okno 3D: nic | jak web | ZROBIONE |
| ← → | każdy | oba | otwarty | dowolna | miasto; `cUF:134-144` | miasto | miasto | ZROBIONE (bez zmian) |
| ← → | każdy | oba | zamknięty | dowolna | kamera; `bS:10818`, `cam:280` | kamera | kamera | ZROBIONE (bez zmian) |
| `,` `.` | QWERTY | oba | otwarty | dowolna | miasto; `cUF:134`, `:140` | miasto | miasto | ZROBIONE (bez zmian) |
| `,` `.` | QWERTY | oba | zamknięty | dowolna | nic | nic | nic | ZROBIONE (bez zmian) |
| pary z kamerą, V, H, P (tabela wyżej) | Dvorak, BEPO, Colemak-DH i inne | okno 3D | otwarty | dowolna | miasto; kamera, tempo, paski i pauza stoją; `cUF:134-146` | nic (kamera i tempo stały) | miasto; reszta stoi | ZROBIONE |
| te same pary | j.w. | main | otwarty | dowolna | miasto; j.w. | miasto | miasto | ZROBIONE (bez zmian) |
| te same pary | j.w. | oba | zamknięty | jest | drugie zadanie, raz; `bS:10814-10830`, `:10869-10919` | drugie zadanie | drugie zadanie, kopia nic nie robi | ZROBIONE (bez zmian) |
| te same pary | j.w. | oba | zamknięty | nie ma | `w`, `d`, `S`: mapa, po `key`; `cam:278-281` | mapa | mapa, kopia nic nie robi | ZROBIONE (bez zmian) |
| pary z B, F, G, M | AZERTY, turecki F, BEPO i inne | oba | otwarty | dowolna | miasto; j.w. | miasto | miasto | ZROBIONE (bez zmian) |
| pary z B, F, G, M | j.w. | oba | zamknięty | dowolna | F, G, M: skróty dev; B: założenie miasta lub podpowiedź; `main:43944-44013` | nic | nic | RÓŻNICA: port nie ma tych klawiszy (D2-68, D2-85), temat jej nie wnosi |
| `n` na kropce, `.` na N | Ergo-L i podobne | oba | otwarty | dowolna | miasto, tura trwa; `cUF:140-145` | miasto | miasto | ZROBIONE (bez zmian) |
| `n` na kropce, `.` na N | j.w. | oba | zamknięty | nie ma | koniec tury, raz; `main:44027-44037` | koniec tury | koniec tury | ZROBIONE (bez zmian) |

## Pierwszeństwo innych okien

| Sytuacja | Web | Port po | Wynik |
|---|---|---|---|
| Ekran końca bitwy, fokus w main | ekran nie reaguje na Escape; otwarty pod nim panel zamknąłby się | ekran nie reaguje, panelu już nie ma (`main.ts:383`), jednostka zostaje zaznaczona | ZROBIONE dla ekranu; zamknięcie panelu przed ekranem to RÓŻNICA sprzed tematu |
| Ekran końca bitwy, fokus w oknie 3D | j.w. | panelu nie ma, więc strażnik zatrzymuje Escape | ZROBIONE (bez zmian) |
| Okno „miasto czy jednostka” | jest na stosie, zabiera Escape przed grą; `cityUnitPick.ts:261` | bez zmian; w bitwie okno jest zamknięte i jego klawisze nie dochodzą do main | ZROBIONE (bez zmian) |
| W bitwie bez panelu otwarta inna nakładka w main (np. lista armii), Escape z okna 3D | zamyka tę nakładkę; `eOS:59-66` | nic (jak przed) | RÓŻNICA: Rust wie tylko o panelu miasta. Przepuszczenie każdego Escape wymaga zmiany `siege_tests.rs:1223-1230`, spoza allowlisty. Z main działa. Ekran końca i tak zamyka listy |
