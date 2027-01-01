STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101
GOAL: Poz. 171: naprawić czerwone harnessy k05b-dto i k05b-units (pozostałość D5-144), pin web 07d2fbd72, bez osłabiania asercji.
ZMIANY/COMMIT: ocenione 9086e6ae19775c71dce96da6a0f7f76668c86ec0 (claude-wip/d5-k05b). Diff względem bazy d868fea602: 4 pliki, 85+/8-. Kod: src-tauri/frontend-v2/tools/dom-harness/run-k05b-dto.mjs (atrapa UI_PARAMS) i run-k05b-units.mjs (extractCityConst po nazwie). Pozostałe: raporty runu (00-dispatch.md, 10-operator-r1.md). Zakres mieści się w allowliście. Brak zmian w src/ui, src/controller, Rust, gra/. Ten raport nie jest commitowany.
TESTY (świeży worktree --detach 9086e6ae, npm ci w src-tauri/frontend-v2):
  1. run-k05b-dto.mjs: EXIT 0, "DTO K05A: sprawdzeń 16, błędów 0". K1/K2 dla DTO spełnione.
  2. mutate-k05b-dto.mjs: mutantów 8, zabitych 8, przeżytych 0, EXIT 0. Kontrole negatywne żywe.
  3. run-k05b-units.mjs --pin-dir <07d2fbd72 git archive>: EXIT 1. porównań 384, różnic 167, trywialnych (THROW) 148, OK 217. Czerwone.
  4. run-k05b-units.mjs --pin-dir <9b019a7d8 git archive>: EXIT 1. porównań 384, różnic 12, trywialnych 0. Czerwone.
  5. mutate-k05b-units.mjs --pin-dir <07d2fbd72>: mutantów 93, zabitych 92, przeżytych 0, błędów 1. Jeden błąd harnessu, do wyjaśnienia (prawdopodobnie skutek czerwonej bazy).
  6. git diff --check d868fea602..9086e6ae: czysto.
  7. node --test tools/dom-harness-ci-exceptions.test.mjs tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
  8. tools/i18n/check-new-code-en.mjs --mode error: 0 trafień (3 ostrzeżenia, nie blokują).
  Weryfikacja raportu operatora: liczby 07d2 (384/167/148) i 9b (384/12/0) zgodne. Potwierdzono, że humanizeId i filterDeadEffectText nie są w PIN_UNITS harnessu.
BLOKADY:
  1. k05b-units nadal czerwony przy pinie 07d2fbd72 (K3 niespełnione). Brak pozytywnego dowodu K2 dla units.
  2. Nierozstrzygnięte 167 różnic port vs pin (K2). Operator nie przeanalizował ich i nie naprawił portu w src/ui/** (dozwolone allowlistą, gdy port odbiega od weba).
  3. Brak bramki node --test dla harnessów po zmianach units (poza 22 testami CI, które przeszły).
RUNDY: 1/10 (ocena rundy 1; werdykt FAIL; decyzja wymagana: brak, wykonalne w allowliście)
NASTĘPNY KROK: runda 2 Operatora (ta sama gałąź, to samo ID): naprawić ustalenia 1-4 poniżej; po zielonym units ponownie bramki z punktu TESTY. Po PASS Operatora ponowna ocena Evaluatora.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (plik:linia, oczekiwana poprawka):
1. tools/dom-harness/run-k05b-units.mjs:79 (PIN_UNITS) i :152 (extractTop): brak wczytania zależności pinu humanizeId (gra/src/game/text-names.ts:62) i filterDeadEffectText (gra/src/ui/entityCards/techDeadEffects.ts:54). Skutek przy 07d2fbd72: 148 wektorów THROW "humanizeId is not defined" / "filterDeadEffectText is not defined". Poprawka: dodać extractTop dla obu funkcji z właściwych plików pinu (lub poprawić listę tak, by probe był kompletny), cel: trywialnych = 0.
2. tools/dom-harness/run-k05b-units.mjs (probe port vs pin): 167 różnic przy 07d2fbd72 (np. renderPodzialHandlu v0..v3, renderEkonomiaStrip v0/v1/v3, buildingRequirementChips:wall/port). Poprawka: rozebrać per scena, porównać pin z portem (src/ui/cityPanel/k05b-*.ts, allowlista src/ui/** tylko przy odstępstwie od weba), naprawić port tam, gdzie odbiega; asercji nie zmieniać. Jeśli naprawa wymaga plików poza allowlistą: BLOCK z listą plików.
3. tools/dom-harness/run-k05b-units.mjs:44-47 i komentarze (linie ~142, ~103): pin odniesienia niejednoznaczny. Nagłówek mówi edb8fb56, komentarz mówi 9b019a7d8, dispatch K2 wskazuje 07d2fbd72. Poprawka: ujednolicić pin odniesienia z dispatchem (07d2fbd72) albo wpisać zatwierdzone odstępstwo z uzasadnieniem, bez zmiany treści asercji.
4. tools/dom-harness/mutate-k05b-units.mjs (uruchomienie przy 07d2fbd72): błędów 1. Poprawka: ustalić, czy błąd to harnes, czy czerwona baza; po naprawie ustaleń 1-2 mutanty muszą dać błędów 0 i przeżytych 0.
5. Nie rozstrzygnięte w tym przebiegu: brak analizy 12 różnic przy 9b019a7d8 (operator oznaczył "nieanalizowane"). Poprawka: rozpisać je w raporcie Operatora, jeśli pin odniesienia zostaje 9b.
Nota (nie blokuje): stub UI_PARAMS w run-k05b-dto.mjs:48-55 jest ręcznie wpisanym katalogiem, nie wczytanym z pinu. Werdykt DTO oparty na 16 sprawdzeniach i 8/8 zabitych mutantach, więc osłabienia asercji nie stwierdzono.
