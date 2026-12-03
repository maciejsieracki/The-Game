# 30-obrona-claude — R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1
GOAL: komunikaty o pełnym stosie stolicy przy generale (Q48=A), bez zmiany reguł zakupu i narodzin.
ZMIANY-COMMIT: baza 8f3a22762 (kandydat Operatora, runda 1), poprawki obrony w commicie tej rundy. Allowlista: gra/src/main.ts (helper toastu + hook testowy removeAt), gra/src/ui/cityPanel.ts (widoczny powód blokady), gra/tools/iron-commander-stack-wait-live-test.cjs (rozszerzony test żywy), runs/.../30-obrona-claude.md. Reguły zakupu, narodzin, limitów i gra/data nietknięte.

## Odpowiedzi na zarzuty Evaluatora (6a48b46d2)

1. Brak pomiaru „po zwolnieniu miejsca generał się rodzi i komunikat znika” — PRZYJĘTE. Dodany hook testowy `__frozenTestDebug.removeAt(q,r,n)` (tylko ?civTest=1, usuwa n jednostek gracza z pola). Scenariusz (ii) mierzy teraz: stos 500 -> generał czeka 3 tury (zywi bez zmian, 1 w kolejce, komunikat w karcie) -> removeAt(1) -> 3 tury -> zywi +1, kolejka pusta, komunikat znika (null).
2. Brak live scenariusza limitu 3 generałów — PRZYJĘTE. Nowy scenariusz (iv): 3 zakupy przyjęte, 4. przycisk zablokowany z powodem „Limit generałów epoki osiągnięty (3/3)”, bez komunikatu o stosie.
3. Powód blokady tylko w tooltipie (title) — PRZYJĘTE. cityPanel.ts renderuje powód jako widoczny tekst pod kartą generała (`data-general-disabled-reason`). Tooltip (title) zostaje. Uwaga: widoczny tekst pojawia się dla każdego disabledReason, czyli także przy limicie generałów (zachowanie zgodne z zarzutem, bez zmiany reguł).
4. Próg 2 wolnych miejsc nie sprawdzony żywo — PRZYJĘTE. Scenariusz (v): stos 498 -> zakup przyjęty, brak toasta „Generał zamówiony”, brak komunikatu o czekaniu.
5. Duplikacja toastu w dwóch blokach onPurchaseGeneral — PRZYJĘTE (drobna higiena, w allowliście). Logika wyniesiona do `notifyGeneralPurchaseStackWarning(cityId, accepted)` w main.ts; oba bloki wołają helper.
6. Brak zrzutów ekranu — PRZYJĘTE. Test zapisuje zrzuty do SHOT_DIR (env; poza repo). Zrzuty wygenerowane w /tmp/obrona-q1-build/shots (5 plików: i-stos-500-przycisk-zablokowany.png, ii-stos-499-po-zakupie.png, ii-stos-pelny-general-czeka.png, ii-po-zwolnieniu-general-urodzony.png, iv-limit-generalow-zablokowany.png, plus v-stos-498-po-zakupie.png). OBEJRZANE (Read): ii-stos-pelny-general-czeka.png pokazuje w karcie „Wódz / Generał — rekrutacja w stolicy”, „Wódz: 0 / 3 · w kolejce 1”, widoczny tekst „Pole stolicy jest pełne (500 jednostek) — zakup generała możliwy…” oraz komunikat „Generał czeka na wolne miejsce w stolicy…”; przycisk „Rekrutuj” wyszarzony. Pozostałe zrzuty nie były jeszcze oglądane w tej rundzie.

## TESTY (surowe wyniki, ta runda)

- tsc --noEmit: EXIT 0 (po poprawce guardu `if (u && ...)` w hooku removeAt; pierwsza wersja dawała TS18048)
- vite build do /tmp/obrona-q1-build: EXIT 0
- iron-commander-stack-wait-live-test.cjs (Chromium, ?playtest=mapa&civTest=1, era 3, Praca 100, zasoby maks.): ALL PASS (22) — log /tmp/obrona-q1-live.log
  - (i) 4/4 PASS; (ii) 8/8 PASS (w tym: po zwolnieniu urodzony, zywi 0->1, kolejka 1->0, waitNote null); (iii) 3/3 PASS; (iv) 4/4 PASS (limit=3, accepted=3, reason „Limit generałów epoki osiągnięty (3/3)”); (v) 3/3 PASS
  - turnsWait [2,2,3], turnsBirth [4,4,5] — numery tur z hooka, nie zmierzono dalszej semantyki tur
- iron-commander-stack-wait-test.cjs (statyczny): ALL PASS, EXIT 0
- generals-limit-invariant-test.cjs: ALL PASS, EXIT 0
- Nie uruchamiałem ponownie pełnych bramek ogólnych (logic, tech-tree, research, unit-replace, combat, unit-power) w tej rundzie — NIE_ZMIERZONO w obronie; zmiany są w warstwie UI/komunikatów i nie dotykają logiki gry. Orkiestrator zdecyduje o ich powtórzeniu przy Final Control.
- Dowód mutacyjny w tej rundzie: NIE_ZMIERZONO (nie powtarzałem; poprzedni Evaluator zmierzył mutację na generalBirthWaitsForStack, FAIL 1/12).
- Poziom maksymalny: era 3, Praca 100, zasoby 1 000 000 (jak w harnessie). Trudny/Koszty x4 nie ustawiane — nie wpływają na tekst komunikatów.

## BLOKADY

Brak. Limit obrony: runda 1/5 obrony (jedna runda obrony).

## UWAGI-DLA-ORKIESTRATORA

- Znalezisko poza zakresem: duplikacja toastu usunięta tylko w obrębie tego tematu (helper w main.ts); nie ruszano innej logiki configureCityPanel.
- Widoczny tekst powodu pojawia się także przy limicie generałów (wcześniej tylko w tooltipie). To szersze niż dispatch, ale zgodne z zarzutem 3; do oceny przez FC.
- Pierwszy próbny run testu trwał ok. 10 min (Chromium headless, swiftshader); cały test w jednym przebiegu.

RUNDY: obrona 1/5 (poprzednia runda Operatora: 10-operator-claude.md)
NASTĘPNY KROK: Final Control (Sonnet) na commit obrony; ponowny pełny przebieg bramek ogólnych przy FC.
DEPLOY-PUSH: NIE WYKONANO
