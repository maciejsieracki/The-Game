# Agregat: ruch PO CIOSIE na BAZIE f3239c6ea (AS_MANUAL=0)

Zrodlo: pomiary/afterstrike-base-m0.json (surowe), pomiary/afterstrike-base-m0.log (OK battle-after-strike-test, 9 bitew, zero timeoutow).
Scenariusze: bitwa_duza_pole (1125 kontynuacji), konnica (1445), rzym_grecja (3945); ziarna 1,2,3.
Suma z logu: atk 2791 kontynuacji (201 z ruchem, 437 krokow), def 3724 (176, 406) — zgodne z agregatem ponizej.

Kolumny: kontynuacje / z krokami / kroki / przerwane (abort).

| Strona | Typ (flagi sondy) | Kontynuacje | Z krokami | Kroki | Przerwane |
|---|---|---|---|---|---|
| atk | ranged=true, mounted=false | 1721 | 129 | 248 | 0 |
| atk | ranged=false, mounted=true | 550 | 64 | 173 | 7 |
| atk | ranged=false, mounted=false | 520 | 8 | 16 | 0 |
| def | ranged=true, mounted=false | 1018 | 10 | 12 | 0 |
| def | ranged=false, mounted=true | 370 | 68 | 202 | 4 |
| def | ranged=false, mounted=false | 2336 | 98 | 192 | 4 |

OGRANICZENIE (wazne): sonda rejestruje ruch PO WLASNYM CIOSIE (_continueAfterStrike).
NIE mierzy reakcji strzelca ZAATAKOWANEGO wrecz (kroki odskoku, strzal po ataku, walka wrecz).
Definicja flagi `ranged` w sondzie: NIE USTALONO (odczyt ru.ranged bez sprawdzenia przypisania).
