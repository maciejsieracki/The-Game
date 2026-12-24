STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BITWA-DTO-20261223
GOAL: Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.
ZMIANY/COMMIT: 6e27a45ed55e6ce086d6c5012527aa52a9e709bd (gałąź lokalna claude-wip/d3-bitwa-dto, baza 980f13bf7)

## U1: naprawione, szerzej niż w ustaleniu
Klatka bierze teraz osobny zwrot sceny (`ProdBody::scene_facing` = `dir` ostatniej akcji `facing` jednostki), a nie stan ciała.
Łuki trafień i decyzje walki czytają stan ciała jak dotąd.

Sama poprawka wzorem `ammo_after_launch` (zwrot z wypadu w locie) nie wystarczyła. Sprawdziłem ją na 288 bitwach: 10 nadal
było czerwonych. Druga przyczyna: atakujący rozbija się od trafienia wieży w trakcie własnego wypadu, web zostawia go
zwróconego ku własnej krawędzi, a `strike` w chwili ciosu przywraca zwrot ku celowi. Różnica trwa wtedy także PO ciosie,
więc zdanie Evaluatora, że każda różnica leży w [t0, hitAt), nie obejmuje tego przypadku.

Z tego samego powodu w strumieniu brakowało akcji `facing`: `_updateFacing` porównywał nowy zwrot ze stanem ciała zamiast ze
zwrotem sceny. Teraz porównuje ze zwrotem sceny, więc zmienił się też strumień akcji (tylko `facing`, drut bez zmian).
Wcześniejsze zdanie "BattlePlayback bierze zwrot z akcji, więc obraz się nie psuje" nie było więc w pełni prawdziwe.

Nowe bitwy w scenariusze_ramki.json, web_ramki.json i `scenarios()`:
- `wypad`: bitwa z ustalenia (ziarno 158);
- `rozbicie`: ziarno 3157, równina, palisada, atak 5x Wojownik + Taran, obrona Włócznik, Wojownik, 3x Łucznik.

## Sprostowanie raportu r1
"Klatka = scena weba w każdej klatce" było prawdą tylko dla 3 wybranych bitew. Dziś jest sprawdzone dla 5 bitew. Dla innych
składów nie ma bezpośredniego porównania z webem klatka po klatce.

## U2: droga `pending` jest dziś nieosiągalna, zapisane w kodzie i pilnowane testem
- Powód: przyszłe `t0` powstaje tylko w marszu atomowym ciała, a sesja zawsze włącza `march_incremental`
  (siege_battle_session.rs:1065). Każda gałąź atomowa jest za tą flagą.
- Pomiar: 288 bitew krokami i po skipie w trakcie, zero akcji z `t0` za zegarem.
- Strażnik: `direct` w r3d_bitwa_dto_kontrakt.rs sprawdza każdą porcję akcji. Po wyłączeniu `march_incremental` czerwienieje
  z komunikatem "droga `pending` osiągalna: dopisz test".
- Komentarze przy `payload` i w nagłówku modułu poprawione. Trzy mutacje Evaluatora nadal przeżywają: przy pustej kolejce nie
  zmieniają zachowania. Kolejki nie usuwałem.

## U3: do D6, tylko odnotowane
Stan ciała, z którego liczone są łuki trafień, nadal różni się od weba: w 160 ms wypadu oraz po ciosie jednostki rozbitej
w trakcie wypadu (bitwa `rozbicie`, jednostka 4, @195856: web 3, stan ciała 1). Czy zmienia to wynik jakiejś walki, nie sprawdzałem.

## TESTY
PRZED (baza + nowa bitwa `wypad`): `strumien` i `pomin` czerwone (`zwrot 4294967297 @179056`, 3 i 1); przemiatanie: 29 z 288 bitew czerwonych.
PO:
- r3d_bitwa_dto_kontrakt 11/11;
- engine: lib + 117 plików testów bitwy, oblężenia i mostu (w tym bridge_contract): 1260/1260. Całego zestawu engine nie uruchamiano;
- client: 103/103;
- przemiatanie 288 bitew (6 składów ataku, 4 obrony, 4 umocnienia, 3 ziarna), klatka zgodna z akcjami: 0 czerwonych.
  Test tymczasowy, usunięty. Dla zwrotu ta zgodność wynika teraz z konstrukcji; niezależnym sprawdzianem zwrotu jest web w 5 bitwach;
- wektory weba wygenerowane ponownie: web.json i trzy stare bitwy w web_ramki.json bez zmian;
- clippy: jedno zastane ostrzeżenie MSRV (bridge.rs:34); fmt engine i git diff --check czyste;
- view-model i front nietknięte, nie uruchamiano.

Mutacje (czerwone testy z 5 testów kontraktu):
| Mutacja | Czerwone |
|---|---|
| klatka ze stanu ciała | 3 (`wypad @179056 facing: web 3 port 1`) |
| akcja `facing` według stanu ciała | 1 (`rozbicie @203824 facing: web 1 port 3`) |
| `strike` nadpisuje zwrot sceny | 3 (`rozbicie @195856 facing: web 3 port 1`) |
| marsz atomowy w sesji | 4 |

## UWAGI
1. web_ramki.json ma teraz 879 KB. Pełna regeneracja trwała ok. 22 min przy obciążonej maszynie.
2. Stopka commita: zlecenie chciało samej linii Claude-Session bez nazwy modelu. Tak jak w r1 zastosowałem nadrzędną instrukcję
   środowiska (Co-Authored-By z nazwą modelu i jej adres sesji). Do ewentualnej zmiany przy integracji.
3. Katalog .target usunięty. Logi: /tmp/claude-0/s/895838939024/scratchpad/run-bitwa-dto/tmp.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
