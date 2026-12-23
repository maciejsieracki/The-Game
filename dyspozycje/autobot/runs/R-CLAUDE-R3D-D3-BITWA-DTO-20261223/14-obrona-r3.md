STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BITWA-DTO-20261223
GOAL: Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.
ZMIANY/COMMIT: bb9028e6f234f450dcae71594a5a3377109b838b (gałąź lokalna claude-wip/d3-bitwa-dto, baza 6e27a45ed)

## U4: naprawione
Klatka bierze morale przez nową metodę `LoopBody::scene_morale` (siege_tactics_loop.rs), wołaną w `battle_frame`
(siege_tactics_frame.rs). Gdy aktywacja w toku ma `morale != morale_before`, klatka pokazuje morale po okrążeniu;
gdy w tym czasie stan zmieniła wieża, max(0, morale stanu - (morale_before - morale)). Stan i wynik walki bez zmian.

Różnica wobec wzoru z ustalenia: aktywacje z `flee` są wyłączone. Przy ucieczce z okrążenia stan ma już nowe morale,
więc dosłowny wzór odjąłby 10 drugi raz (mutacja M2: web 15, port 5).

## `routed` przy rozbiciu przez otoczenie: poprawne bez zmian, teraz sprawdzone
`after_start` (sesja zawsze włącza `march_incremental`) przepisuje rozbicie do stanu już na starcie aktywacji.
Szukałem takiej bitwy wśród 450 (6 składów ataku, 5 obron, 3 umocnienia, 5 serii ziaren): 6 ma rozbicie przez otoczenie,
28 ma okrążenie bez rozbicia. Najkrótsza z tych 6 weszła do testów i zgadza się z webem w każdej klatce.

## Nowe bitwy (scenariusze_ramki.json, web_ramki.json, scenarios())
- `otoczenie`: e8 Evaluatora (ziarno 1108697361). Wektor weba wygenerowany ponownie, równy jego web0.json.
- `otoczenie_ucieczka`: ziarno 9985, wzgórza, palisada, atak Wojownik/Konnica/Łucznik/Włócznik/Taran/Taran,
  obrona Włócznik, Wojownik, 3x Łucznik; Łucznik rozbity @126032.
Klatka = web w 7 bitwach. Bitew e2 i e13 nie uruchamiałem ponownie po poprawce.

## Pola ProdPending stosowane w `complete`
| Pole | Widać w klatce | Kiedy zmienia web | Klatka portu |
|---|---|---|---|
| morale / morale_before | tak, `morale` | początek aktywacji (:6112-6115) | naprawione tą rundą |
| start_rout | tak, `routed`, `facing`, morale innych jednostek | początek aktywacji (:6116) | z terenem idzie drogą `flee` (niżej); w `complete` zostaje tylko bez terenu, a sesja zawsze go ma |
| flee | tak, `routed`, `removed`, `dead`, morale | start aktywacji i kolejne kroki | stan od startu (`after_start`), dalsze kroki w swojej chwili |
| shot | tak, `ammoLeft` celującego | wystrzał (:9191-9193) | `ammo_after_launch` (r1); HP i morale celu dopiero przy trafieniu, jak web |
| gate_breach | tak, `morale` i `routed` obrońców | w chwili wyłomu (:7803-7810) | `complete` po 0 ms, ta sama klatka co `gateOpen`; bitwy z taranem zgodne z webem |
| attack | tak, HP, morale, `routed`, `dead` celu | chwila ciosu | ta sama chwila; zwrot atakującego od startu wypadu (`scene_facing`, r2) |
| surround_applied | nie (tylko zasady) | początek aktywacji | nie dotyczy |
| move_left | nie (tylko zasady) | każdy krok | nie dotyczy; pozycja jest na bieżąco w ciele |
Innych pól widocznych w klatce z opóźnieniem nie znalazłem.

## Do D6 (tylko odnotowane, nie naprawiane)
Jeśli wieża trafi okrążoną jednostkę w trakcie jej aktywacji, `complete` zostawia wartość sterownika i gubi 10 morale
(tag `morale-konflikt-zegara`, siege_tactics_loop.rs). Web odejmuje oba. Po tej aktywacji stan, a więc i klatka, różniłyby
się od weba. W 450 bitwach nie wystąpiło ani razu; tę gałąź `scene_morale` sprawdza tylko test jednostkowy.

## TESTY
PRZED (klatka ze stanu, mutacja M1): `otoczenie @126848 jednostka 4294967298 morale: web 33 port 43`.
PO:
- r3d_bitwa_dto_kontrakt 11/11, bridge_contract 34/34;
- engine: lib + 42 pliki testów bitwy, wież i mostu: 671/671 (węższy zestaw niż w r2; całego engine nie uruchamiano);
- client 103/103;
- clippy (engine lib i test kontraktu) bez ostrzeżeń; fmt engine czysty, w client dwa zastane pliki; git diff --check czysty;
- view-model i front nietknięte, nie uruchamiano.

Mutacje (5 testów kontraktu + nowy test jednostkowy):
| Mutacja | Czerwone |
|---|---|
| M1 klatka ze stanu | `ramka_rowna...` (`otoczenie` web 33 port 43) i jednostkowy |
| M2 bez wyłączenia ucieczki | `ramka_rowna...` (`otoczenie_ucieczka` web 15 port 5) i jednostkowy |
| M3 rozbicie dopiero w `complete` | 3 testy kontraktu (`otoczenie_ucieczka @126032`) |
| M4 pominięte trafienie wieży | tylko jednostkowy |

## UWAGI
1. web_ramki.json ma 1016 KB (było 879 KB). Wygenerowałem tylko dwie nowe bitwy i dopisałem je; pięć starych bez zmian,
   pełnej regeneracji nie powtarzałem.
2. Stopka commita: zlecenie chciało samej linii Claude-Session (z innym adresem) bez nazwy modelu. Tak jak w r1 i r2
   zastosowałem nadrzędną instrukcję środowiska (Co-Authored-By z nazwą modelu i jej adres sesji). Do decyzji przy integracji.
3. Katalog .target i test przemiatania usunięte. Logi: /tmp/claude-0/s/895838939024/scratchpad/run-bitwa-dto/tmp/u4-*.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator r3
DEPLOY/PUSH: NIE WYKONANO
