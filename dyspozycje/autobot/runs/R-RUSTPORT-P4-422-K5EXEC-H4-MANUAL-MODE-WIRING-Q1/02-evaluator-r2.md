# #422 / #417B · Evaluator r2/5

**Temat** — R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1. **Cel** — ręczny szturm przez skonfigurowane UI Tauri, most i produkcyjną sesję do SiegeLoop, z bezpiecznym marszem i kolejką. Dodatek r2 176ca0b5873dac0a477474a01078c98b8be0d364. Zdalny zapis Operatora c6665da29dff247033b82af24337c5d7fc047338. Zdalny kod f0666e69f098b5ef2312864fab95c79f9b9b391f odpowiada lokalnemu ab83fd268047f38087cf71b8c70548c129632f7b (drzewo 809d8e5d3ea2009eb4e2d0cbab43a2f90b0e7cc7, engine 85ef9e6f8637531a351a0e05bfc77dbe349b2fe8, frontend c5ae05b9ae7c910f1b65cb8bafa63bc4d0083f9b). Pin WEB 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Odczyt refs potwierdził W7 w parity-v2 na 98136c80b643fb256f6fa012386961586722b147. Ten commit jest przodkiem kandydata przez scalający af9d15928d71385359da65357d29028ea84cbaf2.

## Lista zarzutów według §3c

1. **INFRA, Węzeł 2, §16a.3 i §16a.8** — bramka działającego okna pozostaje otwarta. Skonfigurowane src-tauri/tauri.conf.json:7 ładuje testowane frontend. Rzeczywiste src-tauri/src/lib.rs:29–47,53 rejestruje engine_command i przekazuje go do silnika. Powtórzone socket(AF_UNIX, SOCK_STREAM) zwróciło EPERM, EXIT 1, SHA-256 d25bb38efc779186038450dadf9a5cdd57624fd5fe965cab5d57fecf89f48ac7. Odczyt hostowego pkg-config dla GTK 3 i WebKitGTK 4.1 również zakończył się EXIT 1. Sonda rzeczywistego DOM i silnika przesyła komendy przed granicą natywnego okna. Wymagany jest odczyt wykonania tej ścieżki z natywnego procesu Tauri na kwalifikowanym runnerze GUI.
5. **GAME, Węzeł 2, §16a.4 — aktywny wpis oblężenia bez wojny daje fałszywie dostępną akcję.** W src-tauri/frontend/main.js:787–799 odczyt tożsamości kotwicy zwraca prawdę przed sprawdzeniem wojny. Silnik stosuje sprawdzenie wojny także dla tej kotwicy po rozstrzygnięciu aktywnego oblężenia w rust-port/engine/src/domain/siege_battle_apply.rs:992–1035. W niezależnej sondzie pozostawiłem prawidłowy citySiege i usunąłem tylko relację wojny 1_101 z zapisu. Rzeczywiste LoadGame przyjęło zapis. Po kliknięciu poprawnej kotwicy 7002 (ruch 0) przycisk był aktywny, a prawdziwy most zwrócił not_at_war dla miasta 900 bez otwarcia bitwy. Ślad SHA-256 4d156590f0c74afbfc098e688b56222a24d747d1b4c2ec8aa2c896a8a5c6c31b. Dokończenie polega na sprawdzeniu warunku wojny dla obu wejść i zachowaniu przy tym prawidłowej kotwicy z ruchem 0. Z4 dla obu prawidłowych ścieżek i dla niewłaściwej kotwicy z prawidłowym oblężeniem jest już zielone.
6. **GAME, brak dowodu, Węzeł 1, §16a.3, §16a.4 i §16a.6 — utracone pokrycie odmowy z powodu zajętości.** Kryterium (2) pierwotnego dispatchu wymaga odmowy celu zajętego lub niedostępnego w bezpiecznym marszu, a dodatek r2 zachowuje tę bramkę. W p6_k5loop_wiring_b.rs:1030–1058 zmieniono dotychczasowe AttackMove do strzelca dla jednostki odciętej pozycjami innych oddziałów w Move na własne pole. Nowa asercja prawidłowo mierzy rozkaz zakończony bez ruchu, lecz nie uruchamia szukania ani odmowy bezpiecznego podejścia. Po zmianie rozstawienia potrzebne jest odtworzenie warunku w aktualnej scenie. Z klatki startowej i siatki trzeba potwierdzić, że legalne pierwsze kroki są faktycznie zajęte albo nieprzechodnie po deploy. Wykonawca ma wydać AttackMove w stronę żywego strzelca na koronie muru. Ten sam rzeczywisty EngineBridge ma zwrócić niezmienioną pozycję, brak Move, zakończenie składanej kolejki i odświeżenie. Pełnego pomiaru mostu dla zastąpionego scenariusza r2 nie ma. Rozjazd pokrycia jest odrębny od oceny obecnych warunków ruchu w siege_tactics_loop.rs:7896–7912,8918–8947. Fixtury samego ciała i pełny udany marsz istnieją. Zarzut dotyczy obecnego pokrycia ścieżki produkcyjnej.

## Wyniki w zakresie Z2, Z3 i Z4

- **Z2** — domyślny deploy uruchamia się po place_units_on_field tylko na ścieżce z dowódcą. siege_battle_deploy.rs:32–49 wykorzystuje istniejące klasyfikatory jednostek. Moduł ustala pasma, pozycje i zajętość w kolejności pinu. siege_battle_session.rs:869–893,1009–1044 przenosi wynik do żywego ProdBody przed początkiem szturmu. Kod unika dublowania części rozstawienia niezwiązanej z domyślnymi grupami. W p6_k5loop_wiring_a_pin.rs:2739–2798 porównywane są pozycje, kolejność obydwu stron, grupy steady/autoPlay, offsety, rangi i zajętość. Wzorzec mieszany zachowuje trzy grupy po stronie gracza i pusty stan grup w AUTO bez dowódcy. Wzorzec solo ma puste grupy. Porównanie całej bitwy obejmuje oba tryby marszu. W scenariuszu grupowym a3 rusza z (14,78) na (15,78), (15,77), (15,76), (15,75) przy 0, 320, 640 i 960 ms, done 1200 ms, refresh=1. Zgadza się zwycięstwo atakujących w rundzie 48, wyłom, 63 rzuty i stan końcowy. Regenerowałem oba wzorce z pinu i cmp potwierdził zgodność bajtów. SHA-256 wersji grupowej 1217b50e8d226ffe3a815f5fbee29c24f62301e921b39dbdfeb215983b249238, wersji solo 9173e0b79dbf4ceffcad3c11a2351934c85e9acd466071bb1d3daa110a84bcc2. Strażnik tekstu i importów pinu 3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d.
- **Z3** — przygotowany zapis z kanonicznym generałem należy do bieżącego zakresu akceptacji. Pozytywne odtworzenie DOM → LoadGame → wybór jednostki → StartSiegeStorm wykorzystuje żywy stan z zapisu. Oceniana runda zachowuje granicę standardowego startu z PlayableGame::new, które ma domyślne PlayableStores i puste oblegane (playable.rs:1208–1269). Produkcja obcego świata i zdobywanie flagi generała w zwykłej sesji pozostają długiem opisanym w dodatku. Wymagana w dodatku ścieżka wczytania i rzeczywista blokada generała są pokryte.
- **Z4** — powtórzona sonda bieżącego frontendu i biblioteki kandydata potwierdza ukrycie akcji dla 7001 przy aktywnej kotwicy 7002, autorytatywne not_siege_anchor po wymuszonej komendzie oraz udany start z zaznaczoną 7002 o ruchu 0. W scenariuszu bez aktywnego oblężenia silnik pomija puste pole oblegane, a 7001 z ruchem 1 może otworzyć sąsiadujący szturm. Faktyczne zdarzenie formularza przyjmuje attack_move, kolejka i timer uruchamiają cztery wymienione wyżej akcje w realnym silniku, zakończone odświeżeniem. Pojedyncza zamiana JS na wersję r1 daje EXIT 1 na asercji offered leading non-anchor. Te wyniki odtwarzają kryteria dodatku dotyczące kotwic. Zarzut 5 dotyczy osobnego przypadku z akceptowanym przez loader, nieaktualnym wpisem oblężenia.

## Niezależne bramki

Gotowe czyste binarki kandydata uruchomiłem szeregowo bez Cargo. SHA-256 evaluator-rerun.log c6fef9334efc2a3262b2077a4d3ce554010d8d24dc22b899f2e255066c32e7c2.

~~~text
domyslne_rozstawienie_szturmu_zgodne_z_pinem
  test result: ok. 1 passed; 0 failed; 0 ignored; 20 filtered out
reczna_kolejka_i_wynik_pelnego_szturmu_zgodne_z_pinem
  test result: ok. 1 passed; 0 failed; 0 ignored; 20 filtered out
bridge_contract
  test result: ok. 10 passed; 0 failed; 0 ignored
p4_save_load_bridge
  test result: ok. 31 passed; 0 failed; 0 ignored
p6_k5loop_wiring_b
  test result: ok. 16 passed; 0 failed; 0 ignored
~~~

W p6_k5loop_wiring_b:1108–1131 wznowienie bez cache odtwarza wszystkie pozycje i czas klatki po tej samej kolejce. W pełnym logu Operatora SHA-256 947f556eb3d54c31fe1b2baeb6244b73d488a819c1cefba53604e37273105fde niezależnie zliczyłem 563 zestawy, 4441 zaliczonych, 0 błędów, 1 dotychczasowy ignored oraz marker candidate-all-targets exit=0. Odczyt fmt i Clippy ma oczekiwane SHA-256. Zapis prób mutacyjnych Rust to dwa wykonane czerwone testy na kompletnej migawce bez grup (2893a558a784b3b1bffb7149013f9ad2c0758ab1b1ab02450c0be4be050338f7) i wartości (10,78) wobec (14,78) (4ed8eb89f71e342a3b17043d7c9e8a1a3677013a5113b86ad4527c3e71c8954f). Odniosłem je do zielonej powtórki na czystym drzewie. Nie przeprowadzałem nowej mutacji Rust we wspólnym worktree.

| Sonda | Wynik | SHA-256 niezależnego pomiaru |
| --- | --- | --- |
| DOM aktywny | EXIT 0, 7002 z ruchem 0, 7001 odrzucona | 8b0e70b8896bb4987f81804abf3dd69e6d656c55239fc77d55741d48cee47f95 |
| DOM sąsiadujący i marsz | EXIT 0, cztery akcje, refresh 1 | da01dceeee40a66a1b7828a543082a0e8ac1100b8ad0aa9c69eba70ed04c394f |
| DOM podmiana JS r1 | EXIT 1, offered leading non-anchor | 555ceababc0954c69c669aaf1f952a8ef63a9e7d3217caf75fac1dcbd17f1323 |
| DOM nieaktualne oblężenie | Aktywna akcja, not_at_war z rzeczywistego mostu | 4d156590f0c74afbfc098e688b56222a24d747d1b4c2ec8aa2c896a8a5c6c31b |
| Regeneracja dwu wektorów | Obydwa cmp EXIT 0 | 4a7d3d659440e6a617034eb665c97c6449311f46af8f7dba45f0cc78b40134cc |

Ślady DOM używają bridge uruchomionego przez stdio. Kliknięcie i serializacja są rzeczywiste, a transport pomija proces natywnego okna. 

## Kontrola §16a

1. Zmiany w engine, testach, zadeklarowanym rzeczywistym frontendzie i raportach odpowiadają allowliście. Osobne zmiany W7 mają potwierdzone pochodzenie z aktualnego parity. Moduł domyślnego rozstawienia ma 212 linii.
2. Odczyt aktualnego main wskazał a063997827f7bed2082529a408fa369f571c8442. Diff dla gra/ i workflow wydań jest pusty. Ocena bez deploy, push i zmian repo.
3. Bramka skompilowanych binarek, aktualny log silnika oraz niezależne sondy opisane wyżej. Z1 i Z6 pozostają w liście.
4. Save/Load, AUTO, kontrola strony gracza i właściwe kotwice zmierzone. Z5 obejmuje inny stan zapisu. Z6 wskazuje usunięte pokrycie przypadku brzegowego.
5. Zmiany i artefakty zawierają dane fixture i identyfikatory testowe.
6. Podmiana odmowy zajętości na ruch do własnego pola rozliczona w Z6. Git diff --check i node --check EXIT 0.
7. #422 jest jedynym ocenianym tematem 3D. Ocena nie uruchamiała Cargo.
8. Sonda produkcyjnego DOM i dwie grupy mutacji istnieją. Potwierdzony zakres tych dowodów kończy się przed natywnym oknem.
9. Cel Operatora odpowiada dispatchowi, a wynik Operatora jawnie wskazuje BLOCK INFRA.
10. Każdy zarzut jest przypisany do jednego węzła. W Węźle 1 potrzebne jest odzyskanie pomiaru odmowy. W Węźle 2 pozostają oddzielne korekta dostępności i kwalifikacja okna.

**Następny etap** — Obrona na zarzuty 1, 5 i 6. Wynik Z2 i zadane warianty Z4 są niezależnie potwierdzone. Nie zmieniano kandydata.
