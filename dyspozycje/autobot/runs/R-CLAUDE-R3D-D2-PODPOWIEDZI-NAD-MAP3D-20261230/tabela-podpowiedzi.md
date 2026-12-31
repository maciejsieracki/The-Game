# Komunikaty po kliknięciu mapy: web (pin 07d2fbd72) i port

Linie web: `gra/src/main.ts`, o ile nie podano innego pliku. „Przed” = baza `84bef02256`: okno 3D nie pokazuje żadnego komunikatu, odmowa trafia tylko do logu. Okno `main` ma już w bazie `#civ-hint-toast` (`frontend-v2/src/controller/hintToast.ts`, z D2-SZTURM-PRZYCISK); pokazuje komunikaty szturmu, panelu miasta i listy dyplomacji, żadnego z przypadków tej tabeli. `frontend-v2/src/battlePanels/mapHint.ts` to drugi egzemplarz, w oknie nad mapą.

Statusy: ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.

Wspólne dla wszystkich ZROBIONE: kontener `#civ-hint-toast` z tymi samymi stylami (`main.ts:2126-2140`; porównanie atrybutu `style` i pikseli), pozycja dół 24 px, środek; czas z weba; drugi komunikat kasuje timer pierwszego (`:17280-17283`, `:17316-17319`); bez myszy, klawiszy i fokusu.

## Gałęzie kończące się samym komunikatem

| # | Przypadek | Web: linia, tekst PL, czas | Port przed | Port po | Status |
|---|---|---|---|---|---|
| 1 | Klik poza mapą przed pierwszym miastem | `:32387` „Kliknij w heks lądu (podświetlony obszar startu)”, 2500 | nic | `click_order`, `Hint::found_off_map` | ZROBIONE |
| 2 | Pierwsze miasto: morze | `:16447` + `game/cities.ts:1289` „Nie można założyć: morze”, 2500 | nic (tylko log silnika) | w kręgu: odmowa silnika → tekst weba; poza kręgiem: teren z mapy generatora | ZROBIONE |
| 3 | Pierwsze miasto: góry | `cities.ts:1292` „Nie można założyć: gory”, 2500 | nic | jw. (stan sesji nie ma gór, mapa generatora ma) | ZROBIONE |
| 4 | Pierwsze miasto: ląd poza oświetlonym kręgiem | `game/first-player-city.ts:7` „Nie można założyć: poza oświetlonym obszarem startu”, 2500 | nic | `refusal_outside_start` | ZROBIONE |
| 5 | Pierwsze miasto: za blisko / poza mapą | `cities.ts:1283`, `:1307`, 2500 | nic | tłumaczone z odmowy silnika; przy zakładaniu pierwszego miasta nie ma jeszcze żadnego miasta, a klik poza mapą to wiersz 1 | RÓŻNICA (nieosiągalne w grze; sprawdzone tylko jednostkowo) |
| 6 | Marsz na pusty heks: brak trasy | `:31268` „Marsz przerwany: brak trasy do celu”, 3500 | nic | odmowa silnika `MarchNoRoute` | ZROBIONE |
| 7 | Marsz: obce miasto jako cel | `:31272-31275` „Obce miasto — stój na sąsiednim heksie i kliknij miasto, aby atakować.”, 3800 | nic | odmowa `MarchForeignCity`; z kliknięcia mapy gałąź nieosiągalna (klik na miasto idzie gałęzią miasta) | ZROBIONE (test jednostkowy) |
| 8 | Marsz: limit armii na celu | `:31280` + `game/army-stack-limit.ts:221` „Armia nie może mieć więcej niż 500 jednostek (limit bitwy).”, 3800 | nic | odmowa `MarchStackLimit` | ZROBIONE (test jednostkowy; bez testu pętli — wymaga 500 jednostek) |
| 9 | Jednostka oblega | `:31233-31236` „{miasto}: jednostka oblega — Odwrót lub Szturm (klik miasto).”, 4000 (bez nazwy: „Miasto: …”) | nic | `Selected::march` | ZROBIONE |
| 10 | Marsz przyjęty, ale bez ruchu (silnik zatrzymał) | `:31513` „Marsz przerwany: ” + „brak punktów ruchu” / „brak trasy do celu” / „obce miasto na trasie” / „własna jednostka na trasie — brak wolnego heksu w zasięgu”, 3500 | nic (plan zapisany) | status silnika po `MoveUnit` bez ruchu | ZROBIONE |
| 11 | Jw., trasę uciął limit armii | `:31521` „Marsz przerwany: Armia nie może mieć więcej niż 500 …”, 3800 | nic | jw. | ZROBIONE (test jednostkowy) |
| 12 | Cel marszu we mgle (miasto/własny stos) | `:31249` „Cel niewidoczny (mgła).”, 3500 | nic | `Selected::march` (dla miasta nadpisane wierszem 14) | ZROBIONE |
| 13 | Obce miasto niewidoczne (z zaznaczeniem i bez) | `:32543` „{miasto} — cel niewidoczny (mgła).”, 3500 | nic | `click_order` | ZROBIONE |
| 14 | Marsz do własnego miasta lub pod obce nieudany (każda odmowa `planMarchTo` i brak heksu obok) | `:32575`, `:32603` „{miasto} — brak trasy do miasta.”, 3500 | nic | `march_or` (tekst wywołującego zastępuje tekst `planMarchTo`, jak w webie) | ZROBIONE |
| 15 | Obca jednostka, brak ruchu (także obok) | `:32691` „Brak ruchu — zakończ turę lub wybierz inną jednostkę.”, 3500 | nic | `foreign_unit` | ZROBIONE |
| 16 | Obca jednostka daleko, we mgle (z wojną i bez) | `:32693` „Cel niewidoczny (mgła).”, 3500 | nic | `foreign_unit`; kolejność jak w webie (mgła przed wojną) | ZROBIONE |
| 17 | Obca jednostka, marsz z atakiem nieudany (brak trasy, oblężenie) | `:32697`, `:32701` „Brak trasy do wroga — cel zablokowany.”, 3500 | nic | `march_or` | ZROBIONE |
| 18 | Panel oblężenia otwarty, klik obok | `:32412` „Oblężenie — wybierz OBLEGAJ, Szturm lub Odwrót w panelu.”, 2800; `:31221` „… w panelu u dołu ekranu.”, 3500 | — | port nie ma panelu oblężenia (D2-75) | BRAK ŹRÓDŁA |
| 19 | Jednostka zaokrętowana atakuje sąsiada | `:33412` „Jednostka zaokrętowana nie może atakować — zejdź na ląd.”, 3800 | — | `PlayableUnit` nie ma `embarked`; poza tym za oknem przed bitwą (D2-74) | BRAK ŹRÓDŁA |

## Gałęzie nieosiągalne z kliknięcia w webie (nic do przeniesienia)

| Linia | Tekst | Dlaczego |
|---|---|---|
| `:32547`, `:32555`, `:32561` | „miasto wrogie. Ustaw …”, „jednostka cywilna …”, „kilka jednostek w zasięgu …” | handler wysyła do `dispatchMapEnemyCityClick` tylko `hint_city_not_visible` i akcje wojskowe (`:32588-32598`, `:32649-32663`); przy tych trzech maszeruje pod miasto albo otwiera okno obcego miasta |
| `:31216` | „Najpierw załóż pierwsze miasto …” | tryb zakładania kończy handler wcześniej (`:32445`) |
| `:31491` | „Marsz przerwany: brak punktów ruchu”, 3000 | `planMarchTo` woła odcinek tylko przy ruchu > 0 |
| `:31469-31470` (gałąź `stopReason === 'fog'`) | prefiks „Marsz wstrzymany: ” + detail („granica mgły — czeka na odkrycie”), 3500 | BRAK ŹRÓDŁA w porcie, status NIEOSIĄGALNY: port nie ustawia `fog_limited` (zawsze `None`, `pathfinding.rs` `apply_fog_to_path_plan` = tożsamość, C-RUCH-Q1=B), więc `execute_march` nie zwraca `Fog` i silnik nie tworzy statusu z tym prefiksem. `hint.rs` `of_march_stop` celowo go nie obsługuje (komentarz w kodzie). Gdyby silnik kiedyś ustawił `fog_limited`, trzeba dopisać klucz i test. |

## Komunikaty poza zakresem tematu

| Linia | Tekst | Stan portu |
|---|---|---|
| `:32468-32472`, `:16601-16603`, `:32503` | tryb budowy („Nie można tu zbudować …”, „Wymaga technologii”, „Poza terytorium …”, „Wybierz «Załóż miasto» …”) | okno 3D nie ma trybu budowy (D2-9) |
| `:6703`, `:6723` | tryb okolicy (przypisanie pola) | brak w porcie (D2-76) |
| `:16519` | „Miasto … założone!” | komunikat po przyjętym kliknięciu, nie po odrzuconym |
| `:31469-31470` (gałąź „przerwany”, bez fog) | „Marsz przerwany: …” po przyjętym ruchu, 3500 | obsłużone jako wiersz 10 (status po `MoveUnit` bez ruchu) |

## Różnice warstwy (nie tekstu)

| Web | Port | Powód |
|---|---|---|
| `z-index` 320, a 600 / 9950 / 10030 przy menu, panelu imperium i oknie przed bitwą (`:17314`) | tylko 320 | w oknie nad mapą 3D nie ma tych ekranów |
| w czasie tury AI komunikat idzie do panelu zdarzeń (`:17276-17279`) | brak odkładania | klik czeka w porcie na blokadę silnika, więc nie da komunikatu w trakcie tury |
| `innerHTML` | `textContent` | teksty kliknięć to czysty tekst; `innerHTML` obu stron jest identyczne w teście |
| komunikat widoczny zawsze | na Waylandzie nie ma okna nad mapą 3D (`panel_window.rs`, `supported`) | ograniczenie warstwy z D2-52A; NIE_ZMIERZONO natywnie |
