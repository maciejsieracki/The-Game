# Evaluator, runda 3

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej te same dane; bramki zielone także po scaleniu ze świeżym wip.
ZMIANY/COMMIT: ocena 1053feb2566e3c8e5031abb1872ce354b5492f98. Evaluator nie zmienia kodu i nie commituje.

## Wniosek

Ustalenie Final Control r2 jest naprawione, nowych wad nie znalazłem. Clippy `-D warnings` jest zielone po scaleniu z wip, także w wersji 1.100.1, której Operator nie uruchamiał (bieżące stable, czyli to, co instaluje CI). Największa odpowiedź ma 445 924 B, zapas 54 076 B.

## USTALENIA

Brak.

## Zakres

- Runda 3 zmienia w kodzie dwie linie `src-tauri/src/render_payload.rs` (454 i 564) i dodaje dwa raporty. Nowy warunek jest równoważny poprzedniemu, treść błędów bez zmian.
- Przeczytałem też diff kodu z rund 1 i 2 (bez plików JSON wzorców). Wszystkie pliki są na allowliście; `gra/`, engine, view-model, `renderer/src` i gpu3d nietknięte.
- `git diff --check` czysty, stopki commitów zgodne z dispatchem.

## KRYTERIA Z CZĘŚCI PIERWSZEJ

| Nr | Wynik | Pomiar własny |
|---|---|---|
| 1 | PRAWDA | układ 3 w koderze i obu dekoderach; testy nieznanego formatu i złych indeksów zielone w Rust i we froncie. Usunięcie każdego z dwóch zmienionych sprawdzeń czerwieni test `unknown_format_and_bad_indices_are_named_errors` |
| 2 | PRAWDA | równość pełnych DTO w każdym stanie testów limitu; front dekoduje wspólny wzorzec |
| 3 | PRAWDA | Kontynenty i Wyspy na seedach 13732, 99, 7, 2026; Pangea i Ziemia na 13732; wszystkie w limicie |
| 4 | PRAWDA | późna gra: 60 tur z komend silnika, mgła wyłączona, 49, 62 lub 64 miasta; stan z ulepszeniami oznaczony SYNTHETIC |
| 5 | nie zaszło | żaden zmierzony stan nie przekracza limitu |
| 6 | PRAWDA | trzy mutacje niżej |
| 7 | bez nowego pomiaru PRZED | runda nie zmienia kodera; czasy przed i po są w `17-final-control-r2.md`. Teraz `--lib` na gałęzi tematu trwa 133,0 s na obciążonej maszynie |
| 8 | PRAWDA | pełne DTO i komendy mostu bez zmian |

Mutacje do kryterium 6 (cofnięte z kopii pliku):
- bez słownika: oba testy limitu czerwone (Kontynenty, stan syntetyczny: 1 095 562 B);
- bez indeksów heksów: oba testy limitu czerwone (rzeki na Kontynentach 97 970 B przy limicie 90 000 B);
- zgubione `zloze_ukryte` w dekoderze: 6 testów czerwonych, w tym „frame changed by encode/decode".

## KRYTERIA RUNDY 2, sprawdzone ponownie

| Nr | Wynik | Pomiar własny |
|---|---|---|
| 1 | PRAWDA | `harness:mapa-duza` rc=0, 82 682 B, dekoder równy pełnemu DTO. Stanu PRZED i mutacji dekodera frontu nie powtarzałem, pliki bez zmian od r2 |
| 2 | PRAWDA | tabela bramek niżej |
| 3 | PRAWDA | `relief: "low"` w `dense_wizard()`, limity i asercje bez zmian |
| 4 | PRAWDA | wyszukanie na drzewie z wip 0e993ac25: `main.ts`, `foundFirstCity.ts` i `saveLoad.ts` czytają odpowiedź przez `decodeRenderSession`; nie znalazłem odbiorcy układu 2 |
| 5 | PRAWDA | koder i drut bez zmian; w dekoderze Rust dwie linie wymuszone przez clippy |
| 6 | PRAWDA | scalenie bez konfliktów, testy renderera z gpu kompilują się na obu drzewach z wip |

## NAJWIĘKSZE ROZMIARY

Drzewo scalone z wip 0e993ac25, bajty całej odpowiedzi:

| Świat | Największy stan z komend silnika | Największy stan SYNTETYCZNY |
|---|---|---|
| Kontynenty | 272 669 (seed 99, gęsty kreator) | 445 924 (seed 99, gęsty kreator) |
| Wyspy | 240 282 (seed 99) | 411 313 (seed 13732, gęsty kreator) |
| Pangea | 199 205 (gęsty kreator) | 357 239 (gęsty kreator) |
| Ziemia | 127 263 (gęsty kreator) | 214 073 (gęsty kreator) |

Tabela obejmuje 13 testów z `payload_limit -- --ignored`. Dwa testy domyślne (seed 13732, Wyspy i Kontynenty) przeszły w `--lib`, ale ich rozmiarów nie wypisywałem.

## TESTY

Wip przesunął się w trakcie oceny, więc bramki najbardziej wrażliwe powtórzyłem na nowszym. „-" oznacza: nie uruchamiane.

| Bramka | Gałąź tematu | Wip 0e993ac25 | Wip 4e64394f6 |
|---|---|---|---|
| src-tauri clippy 1.97, bez cech i z gpu3d | rc=0, oba | rc=0, oba | - |
| src-tauri clippy 1.100.1, bez cech | rc=0 | rc=0 | rc=0 |
| src-tauri clippy 1.100.1, z gpu3d | - | rc=0 | rc=0 |
| src-tauri fmt | rc=0 | rc=0 | rc=0 |
| src-tauri `--lib` | 48 zielonych, 13 pominiętych | 57 zielonych, 13 pominiętych | 57 zielonych, 13 pominiętych |
| src-tauri `payload_limit -- --ignored` | - | 13/13 (700 s) | - |
| src-tauri `--features gpu3d --lib` | - | 256 zielonych, 19 pominiętych | - |
| renderer `--features gpu --no-run` | - | rc=0 | rc=0 |
| renderer `cargo test` bez gpu | - | 843 zielone, 2 pominięte | - |
| renderer `view_frame_objects` | - | 1 zielony, 1 pominięty | - |
| engine: r3d_sejw_stan_3d, bridge_contract, p4_364_render_frame | - | 189 zielonych | - |
| client `cargo test` | - | 329 zielonych | - |
| front `node --test` | 505 zielonych, 1 pominięty | 613 zielonych, 1 pominięty | 655 zielonych, 1 pominięty |
| `check`, `typecheck`, `harness:mapa-duza`, `harness:newgame` | rc=0 | rc=0 | rc=0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | rc=0 | rc=0 | - |

Żaden test bez mutacji nie był czerwony.

Nie uruchamiałem: testów renderera z gpu (tylko kompilacja), kroku instalacji Playwright (użyty zestaw z kontenera), natywnej aplikacji.

## Porównanie z raportem Operatora

Rozmiary 445 924 B i 272 669 B oraz wyniki clippy i fmt się zgadzają, tak samo 48 testów `--lib` na gałęzi tematu. Różnica 302 B względem komentarza w teście limitu (446 226 B) pochodzi z wip. Komentarz mówi o największej odpowiedzi zmierzonej w temacie, więc pozostaje prawdziwy.

Oba worktree kontroli, `.target`, osobny toolchain i pliki tymczasowe usunięte.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control. Jeśli wip przesunie się dalej niż 4e64394f6, przed integracją powtórzyć clippy src-tauri i kompilację testów renderera na scalonym drzewie.
DEPLOY/PUSH: NIE WYKONANO
