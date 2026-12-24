STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223
GOAL: podświetlenie heksów pod budowę ulepszenia w GetRenderFrame wskazuje dokładnie te heksy, które wskazałby web dla tej samej mapy ze złożami i rzekami.

Etap: Evaluator, runda 1. Data: 2026-12-23. Oceniany commit: 5b00246570aba1b7ad911fd9757861651ebdcbf8. Pin web: 07d2fbd72.

## Wynik

Zmiana działa: podświetlenie bierze złoża i rzeki ze stanu i zgadza się z uruchomionym webem. Obronie zostaje jedna mała poprawka opisu (ustalenie 1). Rozbieżność reguły stadniny jest prawdziwa, ale leży poza tym tematem (uwaga A).

## Ustalenia do naprawy

1. `rust-port/engine/src/domain/render_frame.rs`, RENDER_FRAME_STATE_DEFAULTS, wpis „overlays.buildHighlight zrodla spoza stanu” (ok. 343-349). Usunięto z niego „zloza i rzeki brak”, a nowy tekst mówi tylko, że złoża pochodzą z `map.features`. Nie mówi, że stan nadal nie ma złóż zapisanych w nakładce (`Nakladka.Zloze*`) ani płytkiego morza i gór. Poprzedni wpis obejmował brak złóż w nakładce, więc rejestr stracił prawdziwą informację. Na mapie standard42 web na pełnym terenie daje 118 glinianek, a na terenie sesji 72; dla warzelni soli 72 i 10. Kryterium 6 wymaga opisu stanu po zmianie.
   Oczekiwana poprawka: dopisać w `produced`/`reason`, że nakładki złóż są zawsze puste (tylko `Brak`/`Las`), a teren to 4 rodzaje, z odesłaniem do D3-29 lub D4. Bez zmiany kodu wykonywalnego.

## Kryteria końca

| Nr | Ocena | Dowód własny |
|---|---|---|
| 1 | PRAWDA | Tabela porównana z `improvement-build.ts` na pinie i z `improvement_build.rs`. Kwalifikator czyta surowe `hex.zloze` (:985, :1069); reguł z krawędzią rzeki i epoką złoża w pliku nie ma |
| 2 | PRAWDA | Dane idą z `map.features`; reguły użyte istniejące, indeks cech wspólny ze `snapshot_map_of` |
| 3 | PRAWDA z wyjątkiem | 22 typy, 9 przypadków, 2 mapy: równe także kolejnością. Wyjątek: stadnina, epoka żelaza, co najmniej 50 koni (uwaga A) |
| 4 | PRAWDA | `podswietlenie_przez_most`: zapis, LoadGame, GetRenderFrame |
| 5 | PRAWDA | Obie wymagane mutacje powtórzone, każda czerwieni test funkcji i test mostu |
| 6 | CZĘŚCIOWO | Ustalenie 1. Wycinka i granty tras nazwane jak były |
| 7 | PRAWDA | Zmierzone przed i po tym samym testem |
| 8 | PRAWDA | Diff nie dotyka reguł, plonów, ruchu ani komend; braki opisane jako kandydaci |

## ZMIANY/COMMIT

Przeczytałem cały diff kodu, test i generator. Poza `render_frame.rs`, nowym testem z katalogiem wektorów i raportem Operatora nic się nie zmieniło, więc allowlista jest zachowana. Drobne wyjście poza jej literę: poprawione nieaktualne zdanie w RENDER_FRAME_GAPS (`workerFields`). Operator to zgłosił, a dispatch wskazał tę linię w kontekście, więc przyjmuję. Stopki commitów nie zawierają nazwy modelu. Evaluator nie zmieniał kodu i nie commitował.

## TESTY

Własny świeży worktree na ocenianym commicie, wszystkie bramki dispatchu:

| Bramka | Wynik |
|---|---|
| r3d_podswietlenie_budowy | 10 zielonych, 1 pominięty (pomiar) |
| --lib | 241 |
| p4_364_render_frame | 48 |
| p4_364_dto_bridge | 5 |
| bridge_contract | 34 |
| p4_1q6_2_build_highlight | 5 |
| view_overlays_build | 9 |
| improvements | 13 |
| p6_m16 rules / tables / qualifier / divergence / gallery / doc | 15 / 5 / 4 / 1 / 2 / 1 |
| p6_23_improvements | 10 |
| p6_repin_autoimpr_terrain | 8 |
| p6_8a_pending_improvements | 7 |
| session_map_features | 11 |
| clippy (`--lib` i nowy test, `-D warnings`), format, `git diff --check` | czysto |

0 czerwonych; liczby zgodne z raportem Operatora. Pierwsze uruchomienie zbiorcze przerwał mój limit czasu w trakcie p4_364_render_frame; brakujące zestawy dokończyłem osobno.

Generator wektorów uruchomiłem sam, z własną instalacją esbuild. Plik wyszedł identyczny co do bajtu z `web.json`. Generator czyta web tylko przez `git show` i wykonuje jego funkcje. Własnym kodem są atrapy, rzutowanie terenu i warianty map.

Mutacje:

| Mutacja | Wynik |
|---|---|
| bez złoża | 2 czerwone, pierwszy błąd: kopalnia miedzi, port 0 heksów |
| bez rzek (heksy i ścieżki) | 2 czerwone, pierwszy błąd: irygacja, port 0 heksów |

Mutacji M3-M5 z raportu Operatora nie powtarzałem.

Koszt `build_render_frame` przy 168x120, mediana / min:

| Tryb | PRZED | PO |
|---|---|---|
| bez trybu budowy | 39,5 / 38,2 ms | 26,6 / 25,9 ms |
| irygacja | 291,2 / 216,5 ms | 218,4 / 212,8 ms |
| kopalnia miedzi | 317,9 / 313,1 ms | 215,3 / 210,5 ms |

Pomiar PRZED wypadł przy obciążonej maszynie: tryb bez budowy też był wolniejszy. Nie jest to dowód przyspieszenia. Wzrostu kosztu nie widać.

`git merge-tree` ze świeżym `civ3-claude-20261220` i z `claude-d3-zloza-era-dto-fc`: bez konfliktów. Testów na scalonym drzewie nie uruchamiałem.

## Uwagi poza zakresem naprawy

A. **Stadnina poza złożem konia (odpowiedź na pytanie Operatora).** Rozbieżność potwierdzona: web wymaga `hasBuiltOwnStudNeighbor` (:922, :1148-1149), port nie ma tego warunku w `is_livestock_unlocked_for_placement_hex` (:834) ani w `Qualifier::qualifies`. To reguła, nie odczyt danych, a kwalifikatora używa też automat ulepszeń (`auto_improvements/single_pass.rs:133`). Kryterium 8 i allowlista wykluczają więc naprawę tutaj. Wyjątek w teście może zostać: jest wąski i zaczerwieni się, gdy luka zniknie. Luka jest już zapisana w ZADANIA-DZIALOW.md na świeżym wip (D6 poz. 41, ULEPSZENIA-FORT-STADNINA, z tą samą linią weba :1149). Warto tam dopisać dwie rzeczy z tego tematu: wyjątek `known_rule_gap` w nowym teście i test do zmiany. Razem z regułą trzeba zmienić test `obrona_r2_ev10_stadnina_z_magazynu_koni`.

B. **Pełny teren weba.** Równość z webem dotyczy mapy z terenem uproszczonym do 4 rodzajów. Różnice na pełnym terenie z raportu Operatora potwierdziłem własnym uruchomieniem generatora. To kandydat D4 i D3-29.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1, sam opis), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
