# #422 / #417B · Final Control r2/5

```text
STATUS: FAIL
DOMAIN: GAME
TEMAT: R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1
RUNDY: 2/5
GOAL: Ręczna komenda ze skonfigurowanego UI Tauri przez most i produkcyjną sesję do SiegeLoop.
ZMIANY/COMMIT: brak zmian Final Control, oceniony zdalny kandydat 4ff3355b6787a6f1f894434ac1fb358d42ae98d4
TESTY: 60 testów celowanych, regeneracja dwóch wektorów pinu, DOM przed/po/mutacja, czerwony Z7
BLOKADY: Z7 dostępność aktywnego szturmu bez fortyfikacji, Z1 natywne okno Tauri INFRA
NASTĘPNY KROK: wąska korekta Z7 w tym samym ID, osobny dowód natywnego okna
```

Odczytane zdalne raporty `c6665da29dff247033b82af24337c5d7fc047338`, `f480ee22aecf7d656a35d10ba3bc889e89058a7d` i `4ff3355b6787a6f1f894434ac1fb358d42ae98d4` dotyczą dodatku `176ca0b5873dac0a477474a01078c98b8be0d364`. Lokalny odpowiednik po Obronie `16bbcba5f206fc7c6ddfe415c90c938698733ef6`, kod `6d951b7047a2117b94cff4859bae7c661fa69a28`. Kandydat po Obronie ma drzewo engine `f6b160c45314b8e612959ad2deff597e0529570c`, `engine/src` `261c59adc9c8f2ced28efcd2d1d8630032cf5c7a` i frontend `acee5bf3a596206ac639d8e175343f7860697a2d`. Zdalny tip `parity-v2` `98136c80b643fb256f6fa012386961586722b147` jest jego przodkiem. `main` w odczycie `a063997827f7bed2082529a408fa369f571c8442`. `git diff --check` dla kodu EXIT 0, zakres `gra/`, workflow wydań, `tauri.conf.json` i locka bez różnic. Pełny zdalny diff raportów ma jedną końcową spację w `02-evaluator-r2.md:44`. Final Control użył Node, gotowych binarek i odczytów Git.

| # | Przedmiot | Niezależny odczyt wytworu | Werdykt | Status |
| --- | --- | --- | --- | --- |
| 1 | Natywny proces Tauri i wykonanie komendy z działającego okna | `tauri.conf.json:7` wskazuje badany `frontend`, `src-tauri/src/lib.rs:29–47,53` przekazuje i rejestruje `engine_command`. Niezależny `socket(AF_UNIX, SOCK_STREAM)` odtworzył `errno=1 Operation not permitted`. Sondy faktycznego DOM wysyłają komendy przez stdio do produkcyjnego mostu. Pomiar kończy się przed granicą natywnego okna. | **NAPRAW** | Wyłącznie dowód infrastrukturalny na uprawnionym runnerze GUI. |
| 2 | Domyślne rozstawienie grup i pełny wielojednostkowy szturm | Wykonałem produkcyjne testy `domyslne_rozstawienie_szturmu_zgodne_z_pinem` i `reczna_kolejka_i_wynik_pelnego_szturmu_zgodne_z_pinem`. Oba EXIT 0. Ponownie wygenerowałem oba wzorce ze źródeł pinu `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Oba `cmp` EXIT 0. Pełny scenariusz a3 startuje na `(14,78)`, ma cztery ruchy do `(15,75)`, `done=1200`, wyłom, wygraną atakujących w rundzie 48 i 63 rzuty. Test obejmuje oba tryby marszu i wynik. Test rozstawienia porównuje rostery, pozycje, grupy i zajętość, także AUTO bez generała. | **ODDAL** | Zamknięty w zakresie dodatku r2. |
| 3 | Stan zwykłej sesji i kanoniczny generał | Dodatek jawnie mierzy wejście przez przygotowany poprawny zapis. Realne `LoadGame`, wybór jednostki i start uruchamiają kontrolki oraz sesję z dowódcą. `PlayableGame::new` nadal inicjalizuje pojedynczego gracza, stolicę i zwykłego wojownika. Producent świata rozgrywki i generała w zwykłej sesji pozostaje odrębnym długiem. `p4_save_load_bridge` 31/31. | **ODDAL** | Zielona ścieżka zatwierdzona w r2. Dług zwykłej sesji pozostaje otwarty poza dodatkiem. |
| 4 | Prawidłowa kotwica aktywnego oblężenia i legalne wejście przez sąsiedztwo | Przez DOM i most akcja dla 7001 jest ukryta przy właściwej kotwicy 7002. Wymuszony start 7001 daje `not_siege_anchor`. `7002` przy ruchu 0 rozpoczyna szturm przy prawidłowej wojnie i forcie. Sąsiedni `7001` z ruchem 1 bez `oblegane` otwiera szturm. Rzeczywisty formularz, kolejka i krok zwróciły cztery akcje, `done=1200`, `refresh=1`. | **ODDAL** | Zamknięte konkretne przypadki kotwicy i adiacencji. |
| 5 | Pozostały wpis `oblegane` po ustaniu wojny | Sonda pozostawiła `oblegane` i poprawną kotwicę, usuwając wyłącznie relację `1_101`. Stary JS oraz mutant omijający wspólny warunek wojny EXIT 1 na `offered stale siege`. Oceniony JS EXIT 0. Akcja ukryta, kliknięcie bez wysłania komendy, a wymuszona komenda rzeczywistego mostu nadal zwraca `not_at_war`. Dodatnie scenariusze z Z4 przeszły. | **ODDAL** | Naprawiony warunek wojny w obu ścieżkach. |
| 6 | Odmowa `AttackMove` przy rzeczywiście zajętych polach pierwszego kroku | Ponownie uruchomiłem zmienioną binarkę `p6_k5loop_wiring_b` 17/17 oraz odczyt produkcyjnej klatki z `find-blocked`. `7002` po zwykłym deploy stoi na `(14,77)` i ma cztery przechodnie, zajęte pola `(14,76)`, `(15,77)`, `(14,78)`, `(13,77)`. Celem `AttackMove` jest żywy strzelec na murze `(40,65)`. Po wykonaniu i następnym kroku pozycja identyczna, brak `Move`, `acted=true`, pusta kolejka, `busy=false`, jedno odświeżenie. Na tym samym celu `7001` z wolnym krokiem powoduje `Move`, `busy` i wykonywaną kolejkę. Dotychczasowy dodatni test mierzy też koniec i replay bez cache. | **ODDAL** | Przywrócone wymagane realne pokrycie odmowy i kontroli dodatniej. |
| 7 | Pozostały wpis `oblegane` po usunięciu fortyfikacji | W autentycznym zapisie usunąłem tylko `playable.state.stores.buildingsByCity[900]`. `LoadGame` przyjął zapis z wojną, aktywnym `oblegane` i kotwicą 7002 przy ruchu 0. Oceniony JS uaktywnia przycisk. Kliknięcie wysyła `StartSiegeStorm`, most zwraca `CityWithoutWall("900")` i bitwa się nie otwiera. Sonda EXIT 1 na `offered unwalled active siege`. | **NAPRAW** | Węzeł 2, GAME. Warunek fortyfikacji musi obejmować też ścieżkę istniejącej kotwicy. |

## Bramka i ślady

Zliczenie niezależne `422-r2/candidate-all-targets.log` potwierdza 563 zestawy, 4441 PASS, 0 FAIL, 1 dotychczasowy ignored i EXIT 0, SHA-256 `947f556eb3d54c31fe1b2baeb6244b73d488a819c1cefba53604e37273105fde`. Pełna bramka dotyczy `f0666e69f098b5ef2312864fab95c79f9b9b391f` (lokalny `ab83fd26`, engine `85ef9e6f8637531a351a0e05bfc77dbe349b2fe8`). Odczyt diffu do kandydata po Obronie wykazał wyłącznie wąską zmianę `src-tauri/frontend/main.js` i zmieniony test `p6_k5loop_wiring_b.rs`. Produkcyjne drzewo `engine/src` jest identyczne. Odczytane logi fmt i Clippy po Obronie mają EXIT 0. Ponowione binarki dały `bridge_contract` 10/10, `p4_save_load_bridge` 31/31, `p6_k5loop_wiring_b` 17/17 i po 1/1 w dwóch testach pinu. `node --check` EXIT 0. Pełna bramka `4441/0/1` pozostaje przypisana wcześniejszemu drzewu, a pomiary Obrony rozliczają zmieniony test i frontend.

| Odczyt w `422-r2-final-control/` | SHA-256 |
| --- | --- |
| `afunix.log` | `84ef4119cc3a265f948bfe49a44a714efdaeefe1553b0c0b329df106565887b2` |
| `solo-pin.json` | `9173e0b79dbf4ceffcad3c11a2351934c85e9acd466071bb1d3daa110a84bcc2` |
| `group-pin.json` | `1217b50e8d226ffe3a815f5fbee29c24f62301e921b39dbdfeb215983b249238` |
| `verification.log` z Z5 i dodatnimi scenariuszami | `921287be7c30f50dc93f0e583185eabe2eedb02ea8249de8dd8612362bf57a64` |
| `z6-live-occupancy.log` | `d3e24e6c20e87df7835ffbaaecb3faa5224bef129e8add2bcbf7a693e25bc7ab` |
| `active-unwalled.log` z kliknięciem i czerwonym Z7 | `9469c022b8d591f9b6cdb7d86132a8b5a11ebe0ef6138efed754ca78e162d2c0` |
| `wall-guard-unwalled.log` z zieloną próbą w scratch | `04c85a14cb05f863e03cc1a5f3f12841ad3ef67945e8eecac51cd1161b9008c7` |

## Następny kwalifikowany węzeł

`canOfferSiege` w skonfigurowanym `src-tauri/frontend/main.js:787–800` już współdzieli sprawdzenie obcego właściciela i wojny. Ścieżka `oblegane` zwraca wynik tożsamości kotwicy przed odczytem istniejącego predykatu fortyfikacji. W produkcji `siege_battle_apply.rs:983–1035,1048–1064` rozstrzyga obcego właściciela, kotwicę i wojnę, a następnie buduje wejście rosterów. `siege_battle_adapter_playable.rs:19,59–64` wylicza `ma_mur` z `stores.buildings_by_city` i tych samych czterech identyfikatorów co obecny JS (`mury`, `mury_kamienne`, `fort`, `palisada`). `siege_battle_adapter.rs:680–688` stosuje tę bramkę dla obu ścieżek przed złożeniem rosterów.

Do dodatku r3 pod tym samym ID kwalifikuje się przeniesienie istniejącego sprawdzenia fortyfikacji przed zwrot ścieżki kotwicy. Dotychczasowy wyjątek ruchu 0 pozostaje właściwy dla legalnej aktywnej kotwicy. Adiacencja bez aktywnego oblężenia nadal wymaga ruchu i sąsiedztwa. Jednostki i skład rosterów nadal ocenia autorytatywny most. Tymczasowa kopia JS w scratch z takim hoistem przeszła cztery sondy przez rzeczywisty most: bez muru, bez wojny, poprawna aktywna kotwica z ruchem 0 i poprawna adiacencja z pełnym marszem. Próba kwalifikuje poprawkę, a werdykt odnosi się do zdalnego drzewa rundy 2. Przejęcie bez sceny pozostaje odrębnym długiem.

Po zielonym Z7 przy samym Z1 techniczne parkowanie na zabezpieczonym SHA jest zasadne. `R-PROC-AUTOBOT.md` przed §3 wskazuje, że INFRA nie jest wadą pracy Operatora i nie poprawia się przez ponowny dispatch tego samego zlecenia. Oczekiwanie na kwalifikowany runner bez uruchamiania Operatora nie zużywa rundy. Stan techniczny to BLOCK/INFRA, z udokumentowanym warunkiem wznowienia. Uruchomienie okna z faktycznym `engine_command` i dowodem działania wymaga właściwego środowiska. W rundzie 2 Z7 jest realną podstawą wąskiego r3, a brak GUI nadal blokuje integrację.
