# SPIS — tekstów po polsku w rendererze, kliencie i silniku (D5 poz. 88)

TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
RUNDA: 1/10
BAZA: dbfaf6865a01321d0d68dd3917aaf23a618ec077

## Metoda (K2, powtarzalna)

Skrypt: `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/skan-teksty.py <katalog>`, uruchamiany z `rust-port/`: `python3 skan-teksty.py renderer/src` (analogicznie `client/src`, `engine/src`).

- pomija komentarze (`//`, `///`, `//!`), katalogi `tests`/`test`, oraz wszystko od `#[cfg(test)]` w pliku (testy wykluczone);
- łapie literały `"..."` zawierające polskie znaki diakrytyczne LUB słowa z listy (np. Sektor, Oblezenie, Wycofaj, Miasto, Ulepszenie, nazwy cywilizacji, ulepszeń); lista jest ograniczona — słowa polskie bez diakrytyki spoza listy NIE są łapane (ograniczenie metody);
- literały wielowierszowe i `concat!` nie są łapane (nie stwierdzono w tym zakresie, nie sprawdzono systematycznie).

Uwaga o „brak trafienia grep nie jest dowodem”: wynik poniżej jest listą kandydatów, nie dowodem braku tekstu.

## Liczby (K4)

- renderer: 43 trafień; client: 1; engine: 414; razem 458 linii literałów.
- renderer+client, jawnie oznaczone „widoczne”: 9; „nie tekst gry / niewidoczne”: 5; bez rozstrzygnięcia: 30.
- engine: 414 linii, widoczność NIEROZSTRZYGNIĘTA dla wszystkich (łańcuch do ekranu nie prześledzony w tym przebiegu).

## Tabela A — renderer i client (K1)

| # | plik:linia | treść | widoczność | droga / łańcuch | w locales/pl | dział |
|---|---|---|---|---|---|---|
| 1 | renderer/src/cities/overlay/stat_chip.rs:193 | `ĄĆĘŁŃÓŚŹŻ` | nie tekst gry | znak-zestaw wielkich liter (logika kapitalizacji), nie napis | nie | D1/D2/D6: do ustalenia |
| 2 | renderer/src/cities/overlay/stat_chip.rs:459 | `Brak surowc\u{f3}w w magazynie` | widoczne (warunkowo) | badge_layout -> wiersz plakietki miasta (resource_warning); dalszy łańcuch do canvasu nie prześledzony do końca | nie | do ustalenia |
| 3 | renderer/src/cities/overlay/stat_chip.rs:574 | `Miasto` | widoczne (warunkowo) | fallback nazwy miasta przy pustej nazwie (badge_layout) | tak | do ustalenia |
| 4 | renderer/src/units/overlay/upgrade_badges.rs:22 | `Ulepszenie I (brąz)` | widoczne | PATH_BADGE_LABEL[level-1] -> upgrade_badges.rs:60 | nie | do ustalenia |
| 5 | renderer/src/units/overlay/upgrade_badges.rs:23 | `Ulepszenie II (srebro)` | widoczne | PATH_BADGE_LABEL[level-1] -> upgrade_badges.rs:60 | nie | do ustalenia |
| 6 | renderer/src/units/overlay/upgrade_badges.rs:24 | `Ulepszenie III (złoto)` | widoczne | PATH_BADGE_LABEL[level-1] -> upgrade_badges.rs:60 | nie | do ustalenia |
| 7 | renderer/src/labels/style.rs:86 | `Kliknij hex` | widoczne | R4_TEXT_VALID -> labels/layout.rs:397 (etykieta hexa) | nie | do ustalenia |
| 8 | renderer/src/labels/style.rs:88 | `Niedozwolone` | widoczne | R4_TEXT_INVALID -> labels/layout.rs:399 (etykieta hexa) | nie | do ustalenia |
| 9 | renderer/src/labels/style.rs:90 | `Droga musi łączyć się z miastem lub już istniejącą drogą` | NIEWIDOCZNE obecnie | R4_REASON_DROGA: brak odwołań w rust-port poza definicją (grep); web pokazuje ten powód (main.ts:13075-13077) | nie | do ustalenia |
| 10 | renderer/src/models/cities/stone_civ.rs:20 | `Rzymianie` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 11 | renderer/src/models/cities/stone_civ.rs:21 | `Sumerowie` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 12 | renderer/src/models/cities/stone_civ.rs:22 | `Egipcjanie` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 13 | renderer/src/models/cities/stone_civ.rs:23 | `Inkowie` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 14 | renderer/src/models/cities/stone_civ.rs:24 | `Aztekowie` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 15 | renderer/src/models/cities/stone_civ.rs:25 | `Chińczycy` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 16 | renderer/src/models/cities/stone_civ.rs:26 | `Zulusi` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 17 | renderer/src/models/cities/stone_civ.rs:27 | `Celtowie` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 18 | renderer/src/models/improvements/registry.rs:164 | `Farma` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 19 | renderer/src/models/improvements/registry.rs:166 | `Owczarnia` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 20 | renderer/src/models/improvements/registry.rs:167 | `Zagroda lam` | nierozstrzygnięte | łańcuch nie prześledzony | nie | do ustalenia |
| 21 | renderer/src/models/improvements/registry.rs:168 | `Stadnina` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 22 | renderer/src/models/improvements/registry.rs:169 | `Kopalnia miedzi` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 23 | renderer/src/models/improvements/registry.rs:170 | `Kopalnia żelaza` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 24 | renderer/src/models/improvements/registry.rs:171 | `Kopalnia cyny` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 25 | renderer/src/models/improvements/registry.rs:172 | `Kamieniołom` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 26 | renderer/src/models/improvements/registry.rs:173 | `Kopalnia złota` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 27 | renderer/src/models/improvements/registry.rs:174 | `Obóz łowiecki` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 28 | renderer/src/models/improvements/registry.rs:175 | `Wycinka` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 29 | renderer/src/models/improvements/registry.rs:176 | `Tartak` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 30 | renderer/src/models/improvements/registry.rs:177 | `Łodzie rybackie` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 31 | renderer/src/models/improvements/registry.rs:178 | `Droga` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 32 | renderer/src/models/improvements/registry.rs:179 | `Droga brukowana` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 33 | renderer/src/models/improvements/registry.rs:180 | `Posterunek (Strażnica)` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 34 | renderer/src/models/improvements/registry.rs:181 | `Irygacja` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 35 | renderer/src/models/improvements/registry.rs:182 | `Glinianka` | nierozstrzygnięte | łańcuch nie prześledzony | tak | do ustalenia |
| 36 | renderer/src/battle/picking.rs:881 | `Poza strefą rozstawienia` | widoczne | FEEDBACK_OUT_OF_ZONE -> picking.rs:1001 | nie | do ustalenia |
| 37 | renderer/src/battle/picking.rs:883 | `Pole nieprzechodne` | widoczne | FEEDBACK_IMPASSABLE -> picking.rs:1003 | nie | do ustalenia |
| 38 | renderer/src/battle/siege_towers.rs:351 | `Wieza strzelnicza w wyłomie (rzad {wall_row}) zburzona.` | nierozstrzygnięte (log bitwy?) | destroy_tower_at_row: napis zdarzenia wieży; czy trafia do logu UI nie sprawdzono | nie | do ustalenia |
| 39 | renderer/src/battle/siege_towers.rs:422 | `Wieza ({})` | nierozstrzygnięte | tower_projectile_kind: fragment napisu w „Wieza ({})”; kontekst użycia nie sprawdzony | nie | do ustalenia |
| 40 | renderer/src/battle/siege_towers.rs:490 | `Wieza strzelnicza (rzad {}) strzela do {}.` | nierozstrzygnięte (log bitwy?) | fire_one_tower: napis strzału wieży; czy trafia do UI nie sprawdzono | nie | do ustalenia |
| 41 | renderer/src/core/map_style.rs:463 | `płytkie morze ({}) <= morze ({})` | prawdopodobnie niewidoczne (audyt) | terrain_height_audit -> violations (komunikat audytu wysokości) | nie | do ustalenia |
| 42 | renderer/src/core/map_style.rs:476 | `płaski ląd: rozrzut topY {} (wymagane 0)` | prawdopodobnie niewidoczne (audyt) | terrain_height_audit -> violations (komunikat audytu wysokości) | nie | do ustalenia |
| 43 | renderer/src/core/map_style.rs:490 | `{id}: wierzchołek <= tafla wybrzeża 3D ({})` | prawdopodobnie niewidoczne (audyt) | terrain_height_audit -> violations (komunikat audytu wysokości) | nie | do ustalenia |
| 44 | client/src/lib.rs:1311 | `Wycofaj się z bitwy` | nierozstrzygnięte (etykieta web-przycisku) | SIEGE_WITHDRAW_REASON -> client/src/lib.rs:1652 (reason w SiegeBattleEnd::Aborted); pokazanie w UI nie sprawdzone | nie | do ustalenia |

## Tabela B — engine (katalog; K1 niespełnione dla widoczności)

| # | plik:linia | treść | widoczność | łańcuch | w locales/pl | dział |
|---|---|---|---|---|---|---|
| 1 | engine/src/bridge.rs:1188 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 2 | engine/src/data/economy_society.rs:71 | `próg_wzrostu_wspolczynnik` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 3 | engine/src/data/economy_society.rs:431 | `zdrowie_kara_zagęszczenie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 4 | engine/src/data/economy_society.rs:433 | `zdrowie_prog_zagęszczenia` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 5 | engine/src/data/economy_society.rs:472 | `szczescie_prog_zagęszczenia` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 6 | engine/src/data/economy_society.rs:600 | `Główne bóstwo / idea` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 7 | engine/src/data/economy_society.rs:602 | `Wpływ na parametry (bonusy) [propozycja, edytowalne]` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 8 | engine/src/data/economy_society.rs:895 | `Źródło / budynek` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 9 | engine/src/data/terrain_map.rs:187 | `Żywność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 10 | engine/src/data/terrain_map.rs:195 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 11 | engine/src/data/terrain_map.rs:210 | `Żywność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 12 | engine/src/data/terrain_map.rs:218 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 13 | engine/src/data/units_combat.rs:57 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 14 | engine/src/data/units_combat.rs:67 | `Pieniądz (koszt)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 15 | engine/src/data/units_combat.rs:69 | `Ludność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 16 | engine/src/data/units_combat.rs:73 | `Surowiec (ilość)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 17 | engine/src/data/units_combat.rs:75 | `Utrzymanie (Pieniądz/turę)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 18 | engine/src/data/units_combat.rs:77 | `żywność/turę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 19 | engine/src/data/units_combat.rs:91 | `Próg dezercji (% health)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 20 | engine/src/data/units_combat.rs:97 | `Zasięg ataku (hex)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 21 | engine/src/data/units_combat.rs:99 | `Ilość pocisków` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 22 | engine/src/data/units_combat.rs:115 | `Kara obrony z tyłu (%)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 23 | engine/src/data/units_combat.rs:145 | `Zastąp specjalnie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 24 | engine/src/data/units_combat.rs:147 | `Dostępna w epokach` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 25 | engine/src/data/units_combat.rs:169 | `Utrzymanie surowiec (ilość)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 26 | engine/src/data/units_combat.rs:311 | `oblężenie` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 27 | engine/src/data/units_combat.rs:331 | `Koszt wejścia (ruch)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 28 | engine/src/data/units_combat.rs:335 | `Δ Zasięg (dystansowi)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 29 | engine/src/data/units_combat.rs:354 | `Typ atakujący` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 30 | engine/src/data/civilizations.rs:64 | `Jednostka specjalna` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 31 | engine/src/data/civilizations.rs:117 | `Wartość` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 32 | engine/src/data/civilizations.rs:742 | `Dostępne: Główni rywale` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 33 | engine/src/data/civilizations.rs:744 | `Dostępne: Poboczni` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 34 | engine/src/data/civilizations.rs:759 | `Wartość startowa` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 35 | engine/src/data/civilizations.rs:775 | `Zdarzenie / Działanie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 36 | engine/src/data/civilizations.rs:783 | `Typ (co turę / jednorazowo)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 37 | engine/src/data/civilizations.rs:834 | `Wartość` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 38 | engine/src/data/civilizations.rs:854 | `Próg` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 39 | engine/src/data/civilizations.rs:872 | `Stan / zdarzenie ciągłe` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 40 | engine/src/data/civilizations.rs:874 | `Δ Zaufanie/turę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 41 | engine/src/data/civilizations.rs:892 | `Mnożnik / parametr` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 42 | engine/src/data/civilizations.rs:894 | `Wartość` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 43 | engine/src/data/civilizations.rs:912 | `DANE WEJŚCIOWE (żółte = edytowalne)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 44 | engine/src/data/civilizations.rs:914 | `WYNIKI (zielone = formuły)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 45 | engine/src/data/civilizations.rs:982 | `zmiany_parametrów` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 46 | engine/src/data/buildings_tech.rs:231 | `dyplomacja_wpływ` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 47 | engine/src/data/buildings_tech.rs:401 | `Poziom` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 48 | engine/src/data/buildings_tech.rs:403 | `Dostęp do surowca.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 49 | engine/src/data/economy_society_part2.rs:67 | `Mały` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 50 | engine/src/data/economy_society_part2.rs:71 | `Duży` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 51 | engine/src/data/economy_society_part2.rs:368 | `dyplomacja_zdrowie_armii_pokój` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 52 | engine/src/domain/siege_wonder_wrappers.rs:133 | `[Cuda] Tura {}: {} @ {},{} przechodzi {}\u{2192}{} (zdobycie terytorium)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 53 | engine/src/domain/siege_wonder_wrappers.rs:136 | `Tura {} \u{00b7} {},{}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 54 | engine/src/domain/siege_wonder_wrappers.rs:140 | `Zdobyto cud: {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 55 | engine/src/domain/turn_economy_wire.rs:342 | `Złoto` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 56 | engine/src/domain/turn_economy_wire.rs:343 | `Złoto` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 57 | engine/src/domain/siege_battle_apply.rs:843 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 58 | engine/src/domain/siege_battle_apply.rs:1334 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 59 | engine/src/domain/siege_battle_apply.rs:1445 | `ramka z nadmiarową jednostką {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 60 | engine/src/domain/siege_battle_apply.rs:1458 | `wiersz wieży {r}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 61 | engine/src/domain/tile_yield_view.rs:167 | `Las (nakładka)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 62 | engine/src/domain/unit_power.rs:58 | `łucznik` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 63 | engine/src/domain/unit_replace_wiring.rs:23 | `Brak definicji nowego typu jednostki` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 64 | engine/src/domain/victory.rs:257 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 65 | engine/src/domain/victory.rs:258 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 66 | engine/src/domain/victory.rs:258 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 67 | engine/src/domain/victory.rs:259 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 68 | engine/src/domain/victory.rs:259 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 69 | engine/src/domain/victory.rs:259 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 70 | engine/src/domain/siege_sortie.rs:136 | `brak oblegającego` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 71 | engine/src/domain/siege_sortie.rs:139 | `oblegający nie jest wrogiem` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 72 | engine/src/domain/siege_sortie.rs:171 | `brak obrońców` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 73 | engine/src/domain/siege_sortie.rs:174 | `brak oblegających przy murach` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 74 | engine/src/domain/siege_sortie.rs:178 | `siła obleganych poniżej 80% oblegających -- zostaje w oblężeniu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 75 | engine/src/domain/siege_sortie.rs:198 | `żadna jednostka nie może się ruszyć -- zostaje` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 76 | engine/src/domain/siege_sortie.rs:221 | `wypad obleganej armii (siła obleganych >= 80% oblegających)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 77 | engine/src/domain/improvement_build.rs:1216 | `Poza mapą.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 78 | engine/src/domain/improvement_build.rs:1219 | `Droga stoi tylko na lądzie (nie na wodzie ani morzu).` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 79 | engine/src/domain/improvement_build.rs:1222 | `Droga może powstać tylko na twoim terytorium.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 80 | engine/src/domain/improvement_build.rs:1226 | `Tu już jest droga.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 81 | engine/src/domain/improvement_build.rs:1229 | `Droga musi łączyć się z miastem lub już istniejącą drogą.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 82 | engine/src/domain/improvement_build.rs:1798 | `Tylko w swoim terytorium — ten heks należy do innego państwa` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 83 | engine/src/domain/improvement_build.rs:1800 | `Poza terytorium — rozszerz okolicę miasta` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 84 | engine/src/domain/pathfinding.rs:2460 | `własna jednostka na trasie — brak wolnego heksu w zasięgu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 85 | engine/src/domain/siege_battle_adapter_body.rs:387 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 86 | engine/src/domain/turn_economy_tick.rs:137 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 87 | engine/src/domain/turn_economy_tick.rs:149 | `Utrzymanie surowiec (ilość)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 88 | engine/src/domain/ai_turn_research.rs:230 | `Brązownictwo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 89 | engine/src/domain/ai_turn_research.rs:239 | `Hutnictwo żelaza` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 90 | engine/src/domain/ai_turn_research.rs:248 | `Wojskowosc` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 91 | engine/src/domain/ai_turn_research.rs:248 | `Wojskowość` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 92 | engine/src/domain/diplomacy_nap_trust.rs:214 | `już zawarty` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 93 | engine/src/domain/diplomacy_nap_trust.rs:232 | `+{} za wspólną granicę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 94 | engine/src/domain/diplomacy_nap_trust.rs:237 | `+{} za flagę agresora` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 95 | engine/src/domain/unit_epoch.rs:24 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 96 | engine/src/domain/unit_epoch.rs:25 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 97 | engine/src/domain/unit_epoch.rs:26 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 98 | engine/src/domain/unit_epoch.rs:53 | `kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 99 | engine/src/domain/unit_epoch.rs:54 | `brąz` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 100 | engine/src/domain/unit_epoch.rs:55 | `żelazo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 101 | engine/src/domain/unit_epoch.rs:204 | `Wejście: {} · dostępne: {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 102 | engine/src/domain/unit_epoch.rs:224 | `Epoka brązu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 103 | engine/src/domain/unit_epoch.rs:225 | `Epoka żelaza` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 104 | engine/src/domain/ai_turn.rs:619 | `Tartak` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 105 | engine/src/domain/turn_economy_inputs_native.rs:290 | `Cegła` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 106 | engine/src/domain/turn_economy_inputs_native.rs:291 | `Cegła` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 107 | engine/src/domain/city_names.rs:333 | `{cid}: duplikaty we wspólnej liście miasta_cywilizacji` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 108 | engine/src/domain/siege_tactics_actions.rs:271 | `Wieza strzelnicza (rzad {row}) strzela do {target}.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 109 | engine/src/domain/siege_tactics_actions.rs:277 | `Wieza ({nazwa})` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 110 | engine/src/domain/trade.rs:1572 | `brak wspólnej granicy lądowej z {label}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 111 | engine/src/domain/trade.rs:1582 | `brak fizycznego połączenia lądowego z {label} i brak Portu do szlaku morskiego` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 112 | engine/src/domain/trade.rs:1586 | `brak fizycznego połączenia (lądowego ani morskiego) z {label} — różne kontynenty/wyspy` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 113 | engine/src/domain/economy_city_params.rs:48 | `próg_wzrostu_wspolczynnik` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 114 | engine/src/domain/turn_economy_health.rs:103 | `zdrowie_prog_zagęszczenia` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 115 | engine/src/domain/turn_economy_health.rs:112 | `zdrowie_kara_zagęszczenie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 116 | engine/src/domain/start_reveal.rs:36 | `poza oświetlonym obszarem startu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 117 | engine/src/domain/playable_movement.rs:398 | `Obce miasto — stój na sąsiednim heksie i kliknij miasto, aby atakować.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 118 | engine/src/domain/playable_movement.rs:401 | `Marsz przerwany: brak punktów ruchu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 119 | engine/src/domain/playable_movement.rs:405 | `Armia nie może mieć więcej niż {limit} jednostek (limit bitwy).` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 120 | engine/src/domain/playable_movement.rs:757 | `Jednostka {unit_id} dotarła do celu ataku (bitwa poza zakresem tego wycinka).` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 121 | engine/src/domain/playable_movement.rs:760 | `Jednostka {unit_id} ruszyła na {to}.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 122 | engine/src/domain/playable_movement.rs:900 | `Jednostka {unit_id}: marsz do {destination}.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 123 | engine/src/domain/order_effects_lane.rs:211 | `Podbój — wymuszone Prawo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 124 | engine/src/domain/city_capture_apply.rs:2206 | `Ludność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 125 | engine/src/domain/city_capture_apply.rs:2255 | `Złoto ze skarbca` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 126 | engine/src/domain/city_capture_apply.rs:2266 | ` — przejęto {} z {} (limit pojemności)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 127 | engine/src/domain/city_capture_apply.rs:2274 | `Żywność ze spichlerza` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 128 | engine/src/domain/city_capture_apply.rs:2305 | `Łup` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 129 | engine/src/domain/city_capture_apply.rs:2306 | `przepadł — barbarzyńcy nie dziedziczą zdobyczy` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 130 | engine/src/domain/city_capture_apply.rs:2311 | `Łup` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 131 | engine/src/domain/city_capture_apply.rs:2318 | `przepadła — barbarzyńcy nie dziedziczą zdobyczy` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 132 | engine/src/domain/city_capture_apply.rs:2327 | `{} — przejęta od wyeliminowanej cywilizacji` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 133 | engine/src/domain/city_capture_apply.rs:2337 | `przepadła — nie przechodzi na zdobywcę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 134 | engine/src/domain/city_capture_apply.rs:2354 | `Ludność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 135 | engine/src/domain/ai_turn_exec.rs:164 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 136 | engine/src/domain/ai_turn_exec.rs:165 | `Włócznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 137 | engine/src/domain/ai_turn_exec.rs:217 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 138 | engine/src/domain/economy_city_terrain.rs:24 | `Łąka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 139 | engine/src/domain/economy_city_terrain.rs:25 | `Równina` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 140 | engine/src/domain/economy_city_terrain.rs:26 | `Wzgórza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 141 | engine/src/domain/economy_city_terrain.rs:27 | `Góry` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 142 | engine/src/domain/economy_city_terrain.rs:28 | `Wybrzeże` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 143 | engine/src/domain/economy_city_terrain.rs:155 | `Żywność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 144 | engine/src/domain/economy_city_terrain.rs:159 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 145 | engine/src/domain/diplomacy_war_peace_profile.rs:55 | `dyplomacja_zdrowie_armii_pokój` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 146 | engine/src/domain/diplomacy_war_peace_profile.rs:644 | `za wcześnie na pokój — AI wymaga co najmniej {} tur wojny (obecnie {})` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 147 | engine/src/domain/diplomacy_war_peace_profile.rs:662 | `AI czuje się silniejsze — odrzuca pokój, dopóki nie straci miasta lub nie minie więcej tur wojny` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 148 | engine/src/domain/siege_capture_events.rs:174 | `Podbita \u{2014} kliknij po szczegóły` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 149 | engine/src/domain/siege_capture_events.rs:176 | `Wchłonięta dyplomatycznie \u{2014} kliknij po szczegóły` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 150 | engine/src/domain/siege_capture_events.rs:223 | `Zdobyto miasto: {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 151 | engine/src/domain/siege_capture_events.rs:229 | `Przejęte przez {} \u{2014} {one_line}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 152 | engine/src/domain/siege_capture_events.rs:234 | `Miasto zdobyte` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 153 | engine/src/domain/siege_capture_events.rs:235 | `Miasto utracone` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 154 | engine/src/domain/siege_capture_events.rs:238 | `{e} \u{2014} ostatnie miasto przejęte, cywilizacja wyeliminowana` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 155 | engine/src/domain/siege_capture_events.rs:240 | `Przejęte przez {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 156 | engine/src/domain/siege_capture_events.rs:298 | `Wypowiedzieliśmy wojnę: {enemy}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 157 | engine/src/domain/siege_capture_events.rs:300 | `{enemy} wypowiedziało wojnę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 158 | engine/src/domain/economy_yield.rs:547 | `Łąka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 159 | engine/src/domain/economy_yield.rs:548 | `Równina` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 160 | engine/src/domain/economy_yield.rs:549 | `Wzgórza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 161 | engine/src/domain/economy_yield.rs:550 | `Góry` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 162 | engine/src/domain/economy_yield.rs:551 | `Wybrzeże` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 163 | engine/src/domain/economy_yield.rs:594 | `Las (nakładka)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 164 | engine/src/domain/economy_yield.rs:833 | `Las (nakładka)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 165 | engine/src/domain/city_view.rs:565 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 166 | engine/src/domain/civ_names.rs:267 | `{id}: duplikaty we wspólnej liście nazwMiast` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 167 | engine/src/domain/siege_tactics_atk_b.rs:136 | `Wieza strzelnicza w wyłomie (rzad {row}) zburzona.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 168 | engine/src/domain/city_towers.rs:106 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 169 | engine/src/domain/city_towers.rs:106 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 170 | engine/src/domain/city_towers.rs:106 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 171 | engine/src/domain/city_towers.rs:140 | `Zasięg ataku (hex)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 172 | engine/src/domain/city_towers.rs:150 | `Dostępna w epokach` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 173 | engine/src/domain/city_towers.rs:171 | `Inkowie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 174 | engine/src/domain/player.rs:91 | `poza oświetlonym obszarem startu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 175 | engine/src/domain/player.rs:229 | `Długa` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 176 | engine/src/domain/siege_surrender.rs:380 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 177 | engine/src/domain/render_frame.rs:680 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 178 | engine/src/domain/siege_tactics_instant.rs:111 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 179 | engine/src/domain/diplomacy_war_weariness_tick.rs:406 | `pokój z wyczerpania {a}-{b} (zmęczenie {lvl}, tury wojny {})` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 180 | engine/src/domain/diplomacy_war_weariness_tick.rs:526 | `pokój AI{loser}↔AI{winner} za cenę (stopień {new_stage}); {}/{} PW` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 181 | engine/src/domain/siege_battle_adapter_unit.rs:208 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 182 | engine/src/domain/siege_battle_adapter_unit.rs:359 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 183 | engine/src/domain/siege_battle_adapter_unit.rs:368 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 184 | engine/src/domain/siege_battle_adapter_unit.rs:387 | `Zasięg ataku (hex)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 185 | engine/src/domain/siege_battle_adapter_unit.rs:406 | `Ilość pocisków` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 186 | engine/src/domain/siege_battle_adapter_unit.rs:449 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 187 | engine/src/domain/siege_battle_adapter_unit.rs:500 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 188 | engine/src/domain/siege_battle_adapter_unit.rs:1000 | `Typ atakujący` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 189 | engine/src/domain/siege_tactics_loop.rs:8769 | `gałąź attack wołana tylko dla attack/attackMove` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 190 | engine/src/domain/diplomacy_locks.rs:221 | `już zawarty` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 191 | engine/src/domain/diplomacy_locks.rs:236 | `już zawarty` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 192 | engine/src/domain/diplomacy_locks.rs:251 | `handel niedostępny w wojnie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 193 | engine/src/domain/diplomacy_locks.rs:254 | `już zawarta` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 194 | engine/src/domain/diplomacy_locks.rs:260 | `zablokowana — partner nie zbadał technologii Wymiana` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 195 | engine/src/domain/diplomacy_locks.rs:263 | `brak możliwego połączenia handlowego (ląd lub porty)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 196 | engine/src/domain/diplomacy_locks.rs:266 | `szlaki handlowe, +1 Zaufanie/turę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 197 | engine/src/domain/diplomacy_locks.rs:270 | `handel niedostępny w wojnie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 198 | engine/src/domain/diplomacy_locks.rs:273 | `już zawarta` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 199 | engine/src/domain/diplomacy_locks.rs:276 | `koszyk towarów jednorazowo / co turę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 200 | engine/src/domain/diplomacy_locks.rs:297 | `zablokowana — brak znanych celów wojny` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 201 | engine/src/domain/diplomacy_locks.rs:304 | `oferta reparacji za pokój` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 202 | engine/src/domain/diplomacy_locks.rs:317 | `niedostępna — nie trwa wojna` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 203 | engine/src/domain/diplomacy_locks.rs:323 | `już w stanie wojny` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 204 | engine/src/domain/diplomacy_locks.rs:341 | `zablokowana — tylko miasta-państwa` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 205 | engine/src/domain/diplomacy_locks.rs:351 | `zablokowana — wasal musi trwać ≥ {} tur (pozostało {})` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 206 | engine/src/domain/diplomacy_locks.rs:358 | `jednorazowa opłata ¤ + zgoda wasala` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 207 | engine/src/domain/diplomacy_locks.rs:362 | `dar niedostępny w wojnie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 208 | engine/src/domain/general_quick_follow.rs:42 | `generała` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 209 | engine/src/domain/general_quick_follow.rs:52 | `Idź do najbliższego {genitive}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 210 | engine/src/domain/general_quick_follow.rs:138 | `Brak dostępnego {genitive} do dołączenia.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 211 | engine/src/domain/general_quick_follow.rs:146 | `Nie można wyznaczyć trasy do {genitive}.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 212 | engine/src/domain/general_quick_follow.rs:152 | `Rozkaz marszu do najbliższego {genitive} wydany — cel będzie śledził jego pozycję.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 213 | engine/src/domain/brake_power_army.rs:34 | `Oblężnicza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 214 | engine/src/domain/diplomacy.rs:1909 | `Obróbka drewna` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 215 | engine/src/domain/diplomacy.rs:1913 | `Łowiectwo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 216 | engine/src/domain/diplomacy.rs:1914 | `Łucznictwo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 217 | engine/src/domain/diplomacy.rs:1915 | `Oswojenie zwierząt` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 218 | engine/src/domain/diplomacy.rs:1919 | `Koło` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 219 | engine/src/domain/diplomacy.rs:1920 | `Brązownictwo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 220 | engine/src/domain/diplomacy.rs:1921 | `Żegluga` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 221 | engine/src/domain/diplomacy.rs:1924 | `Jeździectwo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 222 | engine/src/domain/diplomacy.rs:1925 | `Wojskowość` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 223 | engine/src/domain/diplomacy.rs:1932 | `Hutnictwo żelaza` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 224 | engine/src/domain/diplomacy.rs:1933 | `Inżynieria` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 225 | engine/src/domain/diplomacy.rs:1934 | `Oblężnictwo` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 226 | engine/src/domain/diplomacy.rs:1939 | `Obróbka żelaza` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 227 | engine/src/domain/diplomacy.rs:2354 | `Brak identyfikatora technologii` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 228 | engine/src/domain/diplomacy.rs:2383 | `Technologia już zbadana` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 229 | engine/src/domain/diplomacy.rs:2409 | `Brak wymaganych prerekwizytów/epoki: {id}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 230 | engine/src/domain/diplomacy.rs:2446 | `Brak klucza surowca` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 231 | engine/src/domain/diplomacy.rs:2468 | `Aktywny grant już istnieje` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 232 | engine/src/domain/diplomacy.rs:3061 | `Handel dostępem do surowców nieaktualny — wycofany po polityce terytorialnej (SUROW-TERYT)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 233 | engine/src/domain/diplomacy.rs:3286 | `Rozejm: dozwolone długości to 5, 10 lub 15 tur` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 234 | engine/src/domain/diplomacy.rs:3328 | `Rozejm — brak trwającej wojny` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 235 | engine/src/domain/diplomacy.rs:3330 | `Pokój — brak trwającej wojny` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 236 | engine/src/domain/diplomacy.rs:3342 | `Trwa wojna — ta akcja jest niedostępna` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 237 | engine/src/domain/diplomacy.rs:3345 | `W wojnie pieniądze tylko w ugodzie pokojowej` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 238 | engine/src/domain/diplomacy.rs:3378 | `Brakuje {} PW do uczciwej oferty pokoju @ Relacji` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 239 | engine/src/domain/diplomacy.rs:3382 | `Warunki pokoju spełnione` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 240 | engine/src/domain/diplomacy.rs:3395 | `Trybut niedostępny dla państwa-miasta` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 241 | engine/src/domain/diplomacy.rs:3414 | `Oferta nieuczciwa dla partnera — poniżej wartości PW @ Relacji` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 242 | engine/src/domain/diplomacy.rs:3425 | `Wiarygodność zbyt niska na pakt (wymagana ≥ {})` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 243 | engine/src/domain/diplomacy.rs:3448 | `Pakt nieagresji już obowiązuje` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 244 | engine/src/domain/diplomacy.rs:3462 | `Wiarygodność zbyt niska na sojusz` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 245 | engine/src/domain/diplomacy.rs:3474 | `Hegemon nie potrzebuje sojuszu — wola wobec słabszego to trybut lub wasalizacja` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 246 | engine/src/domain/diplomacy.rs:3494 | `Relacja ogólna zbyt niska na sojusz (≥ {})` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 247 | engine/src/domain/diplomacy.rs:3503 | `Za słaby proponent bez pełnej relacji — sojusz nierealny` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 248 | engine/src/domain/diplomacy.rs:3512 | `Brak gotowości do sojuszu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 249 | engine/src/domain/diplomacy.rs:3525 | `Sojusz tego typu już istnieje` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 250 | engine/src/domain/diplomacy.rs:3528 | `Sojusz obronny zawarty` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 251 | engine/src/domain/diplomacy.rs:3530 | `Sojusz wojskowy zawarty` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 252 | engine/src/domain/diplomacy.rs:3540 | `Minimalny trybut to {} ¤/turę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 253 | engine/src/domain/diplomacy.rs:3548 | `Żądanie trybutu wymaga Respekt > {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 254 | engine/src/domain/diplomacy.rs:3557 | `Żądanie trybutu przekracza limit (max {} ¤/turę)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 255 | engine/src/domain/diplomacy.rs:3568 | `Trybut/wasalizacja z tym państwem już obowiązuje` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 256 | engine/src/domain/diplomacy.rs:3580 | `Trybut {} ¤/turę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 257 | engine/src/domain/diplomacy.rs:3604 | `Jednorazowy trybut za pokój` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 258 | engine/src/domain/diplomacy.rs:3619 | `Oferta trybutu {} ¤/turę przyjęta` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 259 | engine/src/domain/diplomacy.rs:3640 | `Brak wartości w darze` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 260 | engine/src/domain/diplomacy.rs:3642 | `Dar przyjęty` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 261 | engine/src/domain/diplomacy.rs:3654 | `Brak wartości w ofercie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 262 | engine/src/domain/diplomacy.rs:3692 | `Brak surowca do cyklicznej wymiany` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 263 | engine/src/domain/diplomacy.rs:3703 | `Umowa handlowa (surowiec co turę) na {turns} tur` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 264 | engine/src/domain/diplomacy.rs:3719 | `Brak zbadanej technologii Wymiana po jednej ze stron` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 265 | engine/src/domain/diplomacy.rs:3739 | `Brakuje {} PW do uczciwej oferty traktatu handlowego — oferta nieuczciwa dla partnera` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 266 | engine/src/domain/diplomacy.rs:3753 | `Brak chęci do handlu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 267 | engine/src/domain/diplomacy.rs:3758 | `Oferta poniżej uczciwej wartości PW @ Relacji` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 268 | engine/src/domain/diplomacy.rs:3778 | `Brak surowca do cyklicznej wymiany` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 269 | engine/src/domain/diplomacy.rs:3784 | `Traktat handlowy (ze słodzikiem) zawarty` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 270 | engine/src/domain/diplomacy.rs:3797 | `Relacja lub Zaufanie zbyt niskie na wymianę tech` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 271 | engine/src/domain/diplomacy.rs:3805 | `Brak technologii w ofercie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 272 | engine/src/domain/diplomacy.rs:3809 | `Brak oferowanej technologii w zamian` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 273 | engine/src/domain/diplomacy.rs:3813 | `Nie można wymienić technologii na samą siebie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 274 | engine/src/domain/diplomacy.rs:3818 | `Cena poniżej minimum ({} ¤)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 275 | engine/src/domain/diplomacy.rs:3847 | `Wspólna walka z barbarzyńcami wymaga wariantu wojskowego` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 276 | engine/src/domain/diplomacy.rs:3863 | `Wspólna walka z barbarzyńcami i przemarsz — 3 tury` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 277 | engine/src/domain/diplomacy.rs:3880 | `Łapówka zbyt mała (min. {} ¤)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 278 | engine/src/domain/diplomacy.rs:3885 | `Brak wskazanego wroga` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 279 | engine/src/domain/diplomacy.rs:3891 | `Ultimatum wymaga wyraźnej przewagi militarnej` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 280 | engine/src/domain/diplomacy.rs:3894 | `Warunki ultimatum spełnione` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 281 | engine/src/domain/diplomacy.rs:3926 | `Wchłonięcie v1 tylko miasta-państwa` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 282 | engine/src/domain/diplomacy.rs:3942 | `Brak aktywnej wasalizacji z tym miastem-państwem` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 283 | engine/src/domain/diplomacy.rs:3952 | `Wasal musi trwać ≥ {} tur` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 284 | engine/src/domain/diplomacy.rs:3958 | `Wchłonięcie wymaga Respekt ≥ {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 285 | engine/src/domain/diplomacy.rs:3964 | `Wasal odmawia wchłonięcia — zbyt niska Relacja` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 286 | engine/src/domain/diplomacy.rs:3973 | `Wchłonięcie wymaga opłaty ≥ {} ¤` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 287 | engine/src/domain/diplomacy.rs:3977 | `Wchłonięcie zaakceptowane ({} ¤)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 288 | engine/src/domain/diplomacy.rs:4013 | `Pieniądz (koszt)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 289 | engine/src/domain/playable.rs:431 | `Rzymianie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 290 | engine/src/domain/playable.rs:441 | `Średnia` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 291 | engine/src/domain/playable.rs:443 | `Średnia` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 292 | engine/src/domain/playable.rs:445 | `Średnia` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 293 | engine/src/domain/playable.rs:964 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 294 | engine/src/domain/playable.rs:1610 | `Brak aktywnej sesji.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 295 | engine/src/domain/playable.rs:1797 | `Nie można założyć pierwszego miasta: {reason}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 296 | engine/src/domain/playable.rs:1800 | `Ulepszenie odrzucone: {reason}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 297 | engine/src/domain/playable.rs:1838 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 298 | engine/src/domain/playable.rs:2006 | `Sesja {} · {} · mapa {}. Wybierz jednostkę.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 299 | engine/src/domain/playable.rs:2089 | `Sesja {} · {} · mapa {}. Załóż pierwsze miasto.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 300 | engine/src/domain/playable.rs:2094 | `Sesja {} · {} · mapa {}. Wybierz jednostkę.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 301 | engine/src/domain/playable.rs:2250 | `Wybrano jednostkę {}. Kliknij sąsiedni heks.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 302 | engine/src/domain/playable.rs:2796 | `Jednostka {unit_id} zamieniona na {new_type_id}.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 303 | engine/src/domain/playable.rs:2868 | `[Oblezenie] Blad atrycji (miasto {}): {error}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 304 | engine/src/domain/playable.rs:2954 | `Tura {} rozpoczęta.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 305 | engine/src/domain/playable.rs:4064 | `Wojna z progu zaufania` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 306 | engine/src/domain/ai_turn_attack.rs:286 | `Wzgórza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 307 | engine/src/domain/ai_turn_attack.rs:289 | `Równina` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 308 | engine/src/domain/start_found.rs:55 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 309 | engine/src/domain/siege_capital_plunder.rs:522 | `{}: dawne zbuntowane miasto przejęte przez {}.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 310 | engine/src/domain/siege_capital_plunder.rs:597 | `{}: stolica {} przejęta przez {}. {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 311 | engine/src/domain/generals.rs:76 | `Rydwan (woły)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 312 | engine/src/domain/diplomacy_truce_end.rs:182 | `Rozejm wygasł — propozycja pokoju stałego (odmowa = wojna)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 313 | engine/src/domain/siege_battle_adapter.rs:179 | `Włócznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 314 | engine/src/domain/siege_battle_adapter.rs:179 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 315 | engine/src/domain/siege_battle_adapter.rs:181 | `Wojownik z mieczem i tarczą` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 316 | engine/src/domain/siege_battle_adapter.rs:456 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 317 | engine/src/domain/siege_battle_adapter.rs:494 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 318 | engine/src/domain/siege_battle_adapter.rs:580 | `Wieża oblężnicza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 319 | engine/src/domain/siege_battle_adapter.rs:758 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 320 | engine/src/domain/turn_economy.rs:1822 | `Za mało surowca w magazynie państwa` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 321 | engine/src/domain/turn_economy.rs:2057 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 322 | engine/src/domain/turn_economy.rs:2137 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 323 | engine/src/domain/turn_economy.rs:2141 | `żywność/turę` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 324 | engine/src/domain/ai_turn_core.rs:135 | `Produkcja surowców` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 325 | engine/src/domain/ai_turn_core.rs:136 | `Żywność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 326 | engine/src/domain/ai_turn_core.rs:137 | `Handel i pieniądz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 327 | engine/src/domain/ai_turn_core.rs:139 | `Wojsko i obrona` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 328 | engine/src/domain/ai_turn_core.rs:393 | `Łatwy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 329 | engine/src/domain/ai_turn_core.rs:823 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 330 | engine/src/domain/ai_turn_core.rs:850 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 331 | engine/src/domain/ai_turn_core.rs:852 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 332 | engine/src/domain/ai_turn_core.rs:856 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 333 | engine/src/domain/ai_turn_core.rs:878 | `Wojsko i obrona` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 334 | engine/src/domain/ai_turn_core.rs:940 | `Łucznik` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 335 | engine/src/domain/ai_turn_core.rs:1069 | `Wzgórza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 336 | engine/src/domain/ai_turn_core.rs:1070 | `Równina` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 337 | engine/src/domain/resource_access.rs:47 | `Złoto` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 338 | engine/src/domain/production_units.rs:152 | `Łańcuch: {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 339 | engine/src/domain/production_units.rs:153 | `Bonusy w silniku = suma poprzednich poziomów (zapisane w JSON tego budynku).` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 340 | engine/src/domain/production_units.rs:208 | `Obrona (jednostki broniące miasta) +{proc}% — zastąpione przez Mury kamienne` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 341 | engine/src/domain/production_units.rs:211 | `Obrona (jednostki broniące miasta) +{proc}% — zastępuje słabszą fortyfikację` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 342 | engine/src/domain/production_units.rs:214 | `Obrona (jednostki broniące miasta) +{proc}% dodatkowo (wymaga Murów w mieście)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 343 | engine/src/domain/production_units.rs:216 | `Obrona (jednostki broniące miasta) +{proc}%` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 344 | engine/src/domain/production_units.rs:243 | `Wojsko i obrona` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 345 | engine/src/domain/production_units.rs:244 | `Handel i pieniądz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 346 | engine/src/domain/production_units.rs:248 | `Produkcja surowców` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 347 | engine/src/domain/production_units.rs:249 | `Żywność` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 348 | engine/src/domain/production_units.rs:347 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 349 | engine/src/domain/production_units.rs:349 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 350 | engine/src/domain/production_units.rs:351 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 351 | engine/src/domain/production_units.rs:573 | `Wręcz` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 352 | engine/src/domain/production_units.rs:2074 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 353 | engine/src/domain/production_units.rs:2075 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 354 | engine/src/domain/production_units.rs:2092 | `Brak w magazynie państwa: {label}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 355 | engine/src/domain/production_units.rs:2186 | `Inkowie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 356 | engine/src/domain/production_units.rs:2191 | `Celtowie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 357 | engine/src/domain/production_units.rs:2195 | `Słowianie` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 358 | engine/src/domain/production_units.rs:3154 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 359 | engine/src/domain/production_units.rs:3154 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 360 | engine/src/domain/production_units.rs:3154 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 361 | engine/src/domain/playable_map_gen.rs:797 | `maleńki` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 362 | engine/src/domain/playable_map_gen.rs:801 | `mały` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 363 | engine/src/domain/playable_map_gen.rs:806 | `duż` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 364 | engine/src/domain/siege_tactics_inputs_unit.rs:235 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 365 | engine/src/domain/siege_tactics_inputs_unit.rs:412 | `Jednostka` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 366 | engine/src/domain/playable/first_city.rs:45 | `Poza mapą` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 367 | engine/src/domain/playable/first_city.rs:46 | `Nie można założyć miasta na morzu` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 368 | engine/src/domain/playable/first_city.rs:47 | `Nie można założyć miasta w górach` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 369 | engine/src/domain/playable/first_city.rs:48 | `Zbyt blisko innego miasta` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 370 | engine/src/domain/playable/first_city.rs:146 | `Miasto {city_name} założone!` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 371 | engine/src/domain/playable/first_city.rs:452 | `Miasto` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 372 | engine/src/domain/auto_improvements/auto_build_gate.rs:20 | `Włącz automatyzację budowy w Ustawieniach` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 373 | engine/src/domain/society_breakdown/order.rs:34 | `Ład` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 374 | engine/src/domain/society_breakdown/order.rs:35 | `Spokój` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 375 | engine/src/domain/society_breakdown/order.rs:36 | `Napięcie` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 376 | engine/src/domain/society_breakdown/order.rs:37 | `Niepokój` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 377 | engine/src/domain/society_breakdown/order.rs:352 | `KRYTYCZNE — grozi bunt w {city_name}! Ostatnia tura — obniż podatki lub wprowadź wojsko.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 378 | engine/src/domain/society_breakdown/order.rs:355 | `KRYTYCZNE — grozi bunt w {city_name}! Masz {} tury na reakcję (podatki/Wealth lub garnizon).` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 379 | engine/src/domain/society_breakdown/order.rs:363 | `KRYTYCZNE — ostatnia szansa w {city_name}! Grozi rebelia. Obniż podatki (Luksus) lub stacjonuj wojsko.` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 380 | engine/src/domain/society_breakdown/breakdown.rs:47 | `Budynki (szczęściodajne)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 381 | engine/src/domain/society_breakdown/breakdown.rs:91 | `Cuda świata` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 382 | engine/src/domain/society_breakdown/breakdown.rs:97 | `szczescie_prog_zagęszczenia` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 383 | engine/src/domain/society_breakdown/breakdown.rs:125 | `Niskie podatki (Zamożność {}%)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 384 | engine/src/domain/society_breakdown/breakdown.rs:131 | `Wysokie podatki (Zamożność {}%)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 385 | engine/src/domain/society_breakdown/breakdown.rs:141 | `Wojna` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 386 | engine/src/domain/society_breakdown/breakdown.rs:183 | `{nazwa} (udział własnej {}%)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 387 | engine/src/domain/society_breakdown/breakdown.rs:253 | `Dwór Zarządcy` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 388 | engine/src/domain/society_breakdown/breakdown.rs:267 | `Trybunał` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 389 | engine/src/domain/society_breakdown/breakdown.rs:269 | `Sąd` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 390 | engine/src/domain/society_breakdown/breakdown.rs:287 | `Pałac` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 391 | engine/src/domain/society_breakdown/breakdown.rs:288 | `Pałac II` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 392 | engine/src/domain/society_breakdown/breakdown.rs:289 | `Pałac III` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 393 | engine/src/domain/resource_access/capital_labels.rs:83 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 394 | engine/src/domain/resource_access/capital_labels.rs:86 | `Ruda żelaza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 395 | engine/src/domain/resource_access/capital_labels.rs:88 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 396 | engine/src/domain/resource_access/capital_labels.rs:90 | `Trzoda (krowa/świnia)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 397 | engine/src/domain/resource_access/capital_labels.rs:93 | `Koń` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 398 | engine/src/domain/resource_access/capital_labels.rs:94 | `Sól` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 399 | engine/src/domain/resource_access/capital_labels.rs:95 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 400 | engine/src/domain/resource_access/capital_labels.rs:96 | `Złoto` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 401 | engine/src/domain/resource_access/capital_labels.rs:118 | `Węgiel` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 402 | engine/src/domain/resource_access/capital_labels.rs:119 | `Sól` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 403 | engine/src/domain/resource_access/capital_labels.rs:121 | `Ruda żelaza` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 404 | engine/src/domain/resource_access/capital_labels.rs:123 | `Złoto` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 405 | engine/src/domain/resource_access/capital_labels.rs:135 | `Koń` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 406 | engine/src/domain/resource_access/capital_labels.rs:135 | `Sól` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 407 | engine/src/domain/resource_access/capital_labels.rs:135 | `Złoto` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 408 | engine/src/domain/resource_access/active_access.rs:53 | `Kamień` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 409 | engine/src/domain/resource_access/active_access.rs:54 | `Brąz` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 410 | engine/src/domain/resource_access/active_access.rs:55 | `Żelazo` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 411 | engine/src/domain/resource_access/active_access.rs:106 | `Koń` | nierozstrzygnięte | nie prześledzono | tak | do ustalenia |
| 412 | engine/src/domain/mapgen/deposits.rs:175 | `Brak reguły złoża: {}` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 413 | engine/src/domain/mapgen/rivers_d/checks.rs:161 | `tributary#{pi} end={},{} (brak wspólnej krawędzi z inną ścieżką)` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
| 414 | engine/src/domain/mapgen/rivers_d/checks.rs:200 | `hex {key}: {edges} krawędzi rzeki (junction={is_junction})` | nierozstrzygnięte | nie prześledzono | nie | do ustalenia |
