# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224
GOAL: Okno map3d rysuje szlaki handlowe, zasięg kultury i religii, okolicę miasta z plonami i pola robotników z tych samych danych i w tej samej kolejności co web.

**Najważniejsze: gracz tych nakładek jeszcze nie zobaczy.** Silnik nie wysyła dziś danych żadnej z pięciu. Okno umie je narysować; dowodem są lista partii okna i klatka offscreen z tej listy, złożone z DTO uzupełnionego w teście. Braki i właściciele: sekcja „Czego brakuje”.

## STAN PRZED

Baza df53fe5a (dispatch na 7f1d495c). Wiersze webu z pinu 07d2fbd72.

| nakładka | warunek w webie (main.ts) | sesja dziś (engine `render_frame.rs`) | MapScene | okno przed |
|---|---|---|---|---|
| szlaki | przełącznik :15381, panel zamknięty :15382, trasa `polaczony` i gracza :15387-15391 | :1109, zawsze pusta lista | grupa jest | nic |
| kultura | przełącznik (start: wyłączony, :15335), panel zamknięty :15629 | :1106, `None` | grupa jest | nic |
| religia | jak kultura (:15336, :15637-15646) | :1107, `None` | grupa jest | nic |
| okolica z plonami | panel własnego miasta otwarty :6645-6651 | :1121, `None` | grupa i plony są | nic |
| pola robotników | przełącznik i panel zamknięty :15434 | :1123, pusta lista | ikony są, mgła policzona | nic |

| nakładka | geometria | materiał i krycie | renderOrder | test głębi |
|---|---|---|---|---|
| szlaki | `THREE.Line`, 29 punktów, łuk Béziera | linia 1 px, 0,85, złoty / błękitny | 7 | tak |
| kultura / religia | plamy heksów i linie obrysu | 0,24 / 0,22, obrys 0,85 | 3 i 5 | tak |
| okolica | plamy zasięgu, centrum i pól obsadzonych, obrys | 0,12 / 0,28 / 0,46 | 3 i 5 | tak |
| plony | sprite na heks | krycie 1 | 20 | nie |
| robotnicy | sprite na heks | 0,9 razy jasność mgły | 18 | nie |

- Zoom: web dodaje te grupy do sceny sam, `applyZoomLodDecor` ich nie rusza, więc są na każdym poziomie. W oknie jest tak samo.
- Mgła działa tylko na ikony robotników: heks nieznany = brak ikony, odkryty = przyciemniona.
- Otwarty panel miasta gasi szlaki, zasięgi i robotników, a włącza okolicę. Te bramki były już w `view/overlays.rs`.
- Druga luka, poza oknem: `gpu/territory.rs` pomijał `THREE.Line`, więc szlaki nie narysowałyby się nawet po podpięciu grupy.

## ZMIANY/COMMIT

Commit `8e1f10ec31dbf85f4e73a5d9ee24a7ef65759fa8`, gałąź claude-wip/d1-okno-nakladki, 12 plików, wszystkie z allowlisty. `runtime.rs` bez zmian.

- `renderer/src/gpu/map_overlays.rs` (nowy): `map_overlay_batches` i `map_overlay_sprites`, jedna zamiana pięciu nakładek, oraz `MapOverlayCache` dla okna.
- `renderer/src/gpu/territory.rs`: `THREE.Line` jako odcinki między kolejnymi punktami.
- `renderer/src/view/overlays.rs`: grupy budowane ponownie tylko po zmianie ich danych, przełączników lub mgły ich heksów. Pamięć siedzi w `TerritoryBorderCache`, który klient już trzyma, więc client bez zmian.
- `src-tauri/src/gpu3d/scene.rs`: partie nakładek na liście obiektów za granicami i poza zakresem jednostek; ikony i plony w `label_batches`. Do tego testy.
- web_compare: scena `trade_routes`, a sceny `culture_religion_range`, `city_okolica` i `worker_fields` idą przez nową wspólną zamianę. README, `run.sh`, lista high CI (44 sceny).

## TESTY

| bramka | wynik |
|---|---|
| fmt --check (renderer, src-tauri) | rc 0 |
| clippy -D warnings: bez cech, gpu, src-tauri gpu3d | rc 0 (gpu: pierwszy przebieg rc 101, `type_complexity` w teście; poprawione, powtórka rc 0) |
| cargo test renderer bez cech | 840 zdanych, 0 błędów, 2 pominięte (`ignored`) |
| cargo test renderer gpu, szeregowo | 966 zdanych, 0 błędów, 3 pominięte (`ignored`), 0 linii SKIPPED |
| cargo test src-tauri gpu3d --lib | 205 zdanych, 0 błędów, 5 pominiętych (`ignored`) |
| run.sh all, medium i high | rc 0, 44 z 44 scen PASS w obu |
| check-reference.sh, actionlint, git diff --check | rc 0 |

Po pełnych przebiegach zmieniły się tylko: komentarz w `overlays.rs`, alias typu w `gpu_web_compare.rs`, test mgły w `scene.rs` (przed bramkami src-tauri) i formatowanie. Powtórzyłem wtedy fmt, clippy gpu, trzy pliki testów i cztery sceny nakładek w medium: klatki identyczne z pełnym przebiegiem. Pełnego high nie powtarzałem.

### Kryteria

1. **Wspólny eksport: spełnione.** Okno i sceny nakładek wołają te same funkcje. Sceny `labels_*` wołają bezpośrednio `worker_icon_sprites` i `yield_label_sprites`, czyli te same funkcje, z których składa się wspólna zamiana.
2. **Lista okna i kolejność: spełnione na DTO.** Testy `window_draws_each_map_overlay_of_the_frame` i `window_map_overlays_keep_the_web_draw_order` idą przez `SessionScene`. Kolejność: obiekty kryjące, plamy i granice, szlaki, obrys i plakietka miasta, robotnicy, plony.
3. **Odświeżanie: spełnione.** Ta sama klatka, zoom i ruch kamery = 0 przebudów; zmiana szlaku lub mgły = przebudowa tylko tej grupy. Pomiar niżej.
4. **Scena `trade_routes`: spełnione**, z jedną luką ROI opisaną niżej.
5. **Klatki sprzed zmiany: spełnione.** 43 z 43 `rust.png` i 43 z 43 `web.png` identyczne bajtowo, w medium i w high.
6. **Lista braków:** niżej.

### Scena trade_routes

Szlak lądowy (9,10 do 13,10) i morski (5,7 do 8,11) nad granicą terytorium. Po 7 ROI wzdłuż każdego łuku. `checkDrawOrder`: 13 nakładających się par, 0 w złej kolejności, 0 obiektów webu bez odpowiednika.

| przebieg | medium | high |
|---|---|---|
| pełny: MAE / SSIM klatki, najgorsze ROI | 0,23 / 0,9906, 0,9363, PASS | 0,66 / 0,9878, 0,9467, PASS |
| bez szlaku lądowego | FAIL, 7 z 7 ROI | FAIL, 7 z 7 ROI |
| bez szlaku morskiego | FAIL, 6 z 7 ROI | FAIL, 6 z 7 ROI |

Luka: ROI `route_morze#1` (błękitna linia na śniegu i brzegu) bez szlaku ma SSIM 0,9276 / 0,9279, więc samo braku nie wykrywa. Pozostałe 6 wykrywa. Progi bez zmian.

Negatywy trzech starszych scen nakładek dalej kończą się FAIL: 7, 15 i 1 ROI w medium; 7, 14 i 1 w high.

### Mutacje

15 mutacji na testach okna: 14 czerwonych od razu, jedna przeszła na zielono (widoczność heksu poza kluczem pamięci). Dopisałem do testu przejście „widoczny, odkryty, nieznany” i ta mutacja też jest czerwona. Czerwienieje m.in. odpięcie każdej nakładki z osobna, odpięcie plonów, brak wywołania w oknie i dawne pomijanie `THREE.Line`.

### Klatka okna z listy (640x400, llvmpipe)

Piksele zmienione po wyjęciu nakładki z listy: kultura 10095, religia 27098, szlaki 338, robotnicy 252, okolica 29326, plony 1857. Obrazy: `/tmp/claude-0/s/218333677448/scratchpad/nakl-okno/`.

### Czas listy, mapa 168x120, release, mediana z 21 (ms)

Zestaw sztuczny: 600 heksów kultury, 600 religii, 40 szlaków, 400 robotników; osobno otwarty panel miasta.

| przypadek | ta sama klatka przed / po | lista obiektów przed / po | etykiety na klatkę przed / po |
|---|---|---|---|
| bez nakładek (dzisiejsza sesja) | 14,2 / 15,2 | 17,6 / 21,2 | 0,07 / 0,07 |
| nakładki świata | 17,1 / 16,0 | 21,8 / 19,7 | 0,07 / 1,83 |
| panel miasta | 28,7 / 15,5 | 18,4 / 19,2 | 0,08 / 0,37 |

- Maszyna była obciążona innymi tematami. Różnice listy obiektów (od -2 do +4 ms) idą w obie strony, więc uznaję je za szum; dokładnego kosztu listy ten pomiar nie rozstrzyga.
- Pewny jest zysk przy otwartym panelu (plony nie są malowane od nowa przy każdym najechaniu) oraz koszt 1,8 ms na klatkę przy 400 ikonach (kopiowanie ich tekstur).
- Kosztu tych ikon po stronie GPU nie mierzyłem.

## Czego brakuje, żeby gracz to zobaczył

Nic z tego nie zmieniałem. Przypisanie do działów to moja propozycja według zakresów z ZADANIA-DZIALOW.md.

| brak | gdzie | dział |
|---|---|---|
| Stan nie ma tras handlowych | `render_frame.rs:356-359`, `:1109` | D6 (stan), potem D3 (DTO) |
| Pola robotników: `PlayableCity` nie niesie danych ekonomii; funkcja widoku `overlays_view.rs:678` czeka na dane | `render_frame.rs:285-292`, `:1123`, `playable.rs:705` | D6 (#310 EKONOMIA-STAN), potem D3 |
| Okolica i plony: producent zwraca `None`; funkcja `overlays_view.rs:710` istnieje, niepodpięta | `render_frame.rs:1121` | D3 |
| Zasięg kultury i religii: `None`; funkcje w engine `territory.rs:493`, `:523` niepodpięte | `render_frame.rs:1106-1107` | D3 |
| `RenderUiParams` nie ma przełączników ani otwartego miasta | `render_frame.rs:132` | D3 |
| Okno nie przekazuje stanu UI do klienta: `set_map_ui` nie jest wołane w src-tauri, więc `is_city_panel_open` zostaje `false`. O panelu wie tylko kamera (`camera.rs:387`). Bez tego okolica się nie pokaże nawet z danymi | `client/src/lib.rs:581` | D2 |
| Przyciski szlaków, granic, robotników, kultury i religii mają haki, których nic nie podpina | `frontend-v2/src/ui/minimapHud.ts:65-77`, `:97` | D2 |

Znalezisko obok tematu: warstwa heksów pod kopalnię (`OverlayLayers.mine_eligible`) też nie trafia na listę okna. Pasuje do poz. 32 (SCENA-BUILD-HIGHLIGHT).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
