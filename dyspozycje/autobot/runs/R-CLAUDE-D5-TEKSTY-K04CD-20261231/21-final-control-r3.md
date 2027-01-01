STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: harnessy run-k04c-units i run-k04d-units zielone; różnice tekstu portu względem weba poprawione W PORCIE, 1:1 jak web przy pinie 07d2fbd72; odstępstwa z rejestru zachowane (REJESTR-RUST.md:4233, poz. 4 = D5-41 -> D5-44).
ZMIANY/COMMIT: ocena stanu e414728946626f107c8394145921aa26c9bb8264 (gałąź claude-wip/d5-k04cd), bez zmian kodu i bez commita. Zakres: 392 pliki względem bazy 606850b355 (w tym 45 plików .rs/gpu3d/render z merge hkbm-fc, patrz zarzut 4). Własne zmiany tematu po merge 2fa49e36d7: 6 plików, wszystkie w allowliście (14-/15-/16-/18-/20- pliki runu, tools/dom-harness/k-odstepstwa.mjs). gra/: 0 zmienionych plików. Worktree do oceny: /tmp/claude-0/s/978716030049/scratchpad/fc-D5-TEKSTY-K04CD-20261231-r3 (detached, usuwany na końcu).
TESTY: patrz tabela K1-K4 niżej. Dodatkowo: tsc --noEmit EXIT 0; tsc -p tools/dom-harness/tsconfig.json EXIT 0; npm run test:i18n EXIT 0; node --test: k-odstepstwa (12/12), i18n-nazwy-z-kodu (3/3), i18n-plural (11/11), i18n-plural-call (9/9), i18n-plural-odmiana (5/5), check-dom-harness-ci (22/22), bramki-przed-push (73/73), bramki-dlugie (11/11); check-dom-harness-ci EXIT 0 (61 plików z CI); actionlint frontend-v2.yml EXIT 0; git diff --check bez wyników; merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów (EXIT 0). Cargo nie uruchamiano (poza zakresem tej oceny; patrz zarzut 4).
BLOKADY:
- K1 niespełnione (szczegóły w tabeli i w ustaleniu 1 poniżej): dowody w harnessach i w komentarzach kodu wskazują pin edb8fb56, nie 07d2fbd72, a co najmniej trzy oczekiwania harnessu K04D rozchodzą się z webem przy 07d2fbd72.
- Wpisy i18n-web-divergence.json dla 21 kluczy k04c/k04d nie są przywrócone do stanu bazowego (wymóg dopisku r2, pkt 2).
- Przed READY_FOR_DEPLOY: brak bramki cargo na scalonym SHA dla 45 plików .rs z merge hkbm-fc.
- Zarzut 3, 69 wpisów spoza kluczy k04c/k04d: decyzja właściciela/FC (nieblokująca dla K1-K4).
RUNDY: 3/10 (ta ocena). Limit 10 nieosiągnięty.
NASTĘPNY KROK: Operator r4 (ten sam TEMAT) usuwa ustalenia 1-2 poniżej i wykonuje ponowną ocenę K1-K4 na nowym SHA; następnie Evaluator i Final Control. Przed integracją do READY_FOR_DEPLOY: bramka cargo na scalonym SHA (ustalenie 4).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty (brak odpowiedzi w zleceniu; każdy zarzut liczy się jak PRZYJMUJĘ, §3c pkt 2)

Zarzut 1 (liczby allowlisty i bazy w 16-obrona-r2 pkt 4 i 18-operator-r3 TESTY): NAPRAW, nieblokujące.
Pomiar na repo: baza 606850b355 -> 4c80747fd6 = 391 plików; baza -> e414728946 (HEAD) = 392 plików. Pliki katalogu runu TEKSTY-K04CD w diffie względem bazy: 9 na 4c80747fd6, 10 na HEAD (dochodzi 20-obrona-r3.md). Liczby „baza 390” i „15 plików (8 w katalogu runu)” nie dają się odtworzyć żadnym z pomiarów, jakie wykonałem (zakres allowlisty względem bazy = 51 plików na HEAD). Poprawka: podać metodę pomiaru i aktualne wartości albo zaznaczyć, do którego commita liczby się odnoszą.

Zarzut 2 (k-odstepstwa.mjs:4 podaje pin 9b019a7d8): ODDAL.
Na HEAD linia 4 pliku tools/dom-harness/k-odstepstwa.mjs brzmi „pin 07d2fbd72”. Pin 9b019a7d8 występuje wyłącznie w bramce CI K08 w tools/bramki-przed-push.map.json (inna rodzina harnessów). Poprawka już została wykonana w e414728946.

Zarzut 3 (i18n-web-divergence.json: 90 wpisów spoza kluczy k04c/k04d z przeredagowanym reason z merge hkbm-fc): CZĘŚCIOWO PRZYJĘTY, rozdzielone.
Pomiar: względem bazy 606850b355 zmienionych jest 90 wpisów (pola reason), w tym 3 nowe klucze k08d-wealth-*. Zarzut jest błędny w części „spoza kluczy k04c/k04d”: 21 z 90 zmienionych wpisów to klucze k04c-* lub k04d-*. Plik jest identyczny z wersją z 781a92dcba (przed merge) dla wszystkich kluczy poza tymi dołożonymi przez merge, i identyczny z wersją hkbm-fc 41ff601ac5, więc zmiana pochodzi z merge, a nie z r1.
- 21 kluczy k04c/k04d: NAPRAW. Dopisek r2 (punkt 2) wymagał przywrócenia wpisów i18n-web-divergence.json dla tych kluczy do stanu sprzed r1; w bazie 606850b355 (= stan 781a92dcba dla tego pliku) reason jest inny. Należy przywrócić reason z bazy dla 21 kluczy.
- 69 pozostałych wpisów: DO DECYZJI CZŁOWIEKA (właściciel/FC, czy przywrócić brzmienie sprzed merge). Nieblokujące dla K1-K4.

Zarzut 4 (45 plików .rs/Cargo z merge hkbm-fc bez bramki cargo na scalonym SHA): NAPRAW przed integracją, nie wada tej rundy.
Pomiar: diff 2fa49e36d7^1..2fa49e36d7^2 zawiera dokładnie 45 plików .rs (src-tauri/src/gpu3d/*.rs, src-tauri/src/lib.rs, src-tauri/src/render_payload.rs, rust-port/engine/**, rust-port/renderer/**). Nie ma plików Cargo.toml/Cargo.lock. Zakres merge jest objęty zgodą r2 („pliki z merge”). Przed READY_FOR_DEPLOY wymagana bramka cargo na scalonym SHA.

## Ustalenia Final Control (własna weryfikacja, niezależna od zarzutów)

1. K1 — evidence pinned to the wrong pin, and three expectations contradict the web at 07d2fbd72 (NAPRAW, defenseNeeded).
   a) Nagłówki, komentarze i odwołania „pin :NNNN” w run-k04c-units.mjs (87 odwołań) i run-k04d-units.mjs (91 odwołań) oraz w plikach src/ui/cityPanel/k04c-*.ts i k04d-*.ts wskazują edb8fb56, nie 07d2fbd72 (dispatch K1 wymaga plik:linia przy 07d2fbd72). Przykład: run-k04c-units.mjs:222 (kult:zasieg, „pin :3890”); w 07d2fbd72 ten sam tekst „pierścieni” jest w cityPanel.ts:4072, nie w linii 3890 (3890 to linia edb8fb56).
   b) Rozbieżność treści (web wygrywa wg K1):
      - run-k04d-units.mjs:234 oczekuje wiersza 'Udział handlu' = '30% handlu netto → nauka' (pin :5927). W 07d2fbd72 ten wiersz brzmi 'Udział podatku' = '% podatku netto → nauka' (cityPanel.ts:6126). Ciąg „Udział handlu” nie występuje w 07d2fbd72 (0 trafień). Port ma go w locales/pl/ui-city.ftl:618 (k04d-gospodarka-udzial-handlu).
      - run-k04d-units.mjs:271 oczekuje '→ z handlu (szac.)' = '~+6'. W 07d2fbd72: '→ z podatku (szac.)' (cityPanel.ts:6127). Ciąg „z handlu (szac.)” nie występuje w 07d2fbd72.
      - run-k04d-units.mjs:217 oczekuje 'Podział Podatku' (pin :5876). W 07d2fbd72 tworzone jest 'Podział ${daninaLblGen}' (cityPanel.ts:6076) oraz literał 'Podział podatku' (cityPanel.ts:4953). Wielkość liter wymaga potwierdzenia (daninaLabelGenitive), ale wektor nie zgadza się z pinem 07d2fbd72 literalnie.
   Wniosek: reguła dispatchu („gdy web przy tym pinie mówi co innego niż oczekiwanie harnessu, wygrywa web: popraw oczekiwanie i pokaż dowód”) nie została zastosowana. Oczekiwania są wzięte z edb8fb56, a nie z 07d2fbd72. Naprawa: przepisać odwołania na linie 07d2fbd72 (lub zadeklarować jawnie rozstrzygnięcie pinu), zmienić port i oczekiwania na brzmienie 07d2fbd72 dla wierszy nauki/podatku, oraz zaktualizować odpowiednie klucze w locales/ i w tabeli odstępstw, jeśli część różnic jest zarejestrowana.
   Uwaga: nie wykluczam, że część rozbieżności jest zarejestrowana w REJESTR-RUST.md; w i18n-web-divergence.json ani w k-odstepstwa.mjs nie znalazłem wpisów dla tych trzech ciągów.

2. Wpisy i18n-web-divergence.json dla 21 kluczy k04c/k04d — patrz zarzut 3 (NAPRAW, przywrócić reason z bazy).

3. Stan testów harnessów: 85/85 (k04c) i 81/81 (k04d) zielone przy 0 błędnych wektorach; oczekiwania nie zostały zweryfikowane względem 07d2fbd72 (patrz ustalenie 1).

## Tabela kryteriów końca (K1-K4; dispatch + dopisek r2)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: każda różnica ma dowód z weba przy 07d2fbd72 (plik:linia); web wygrywa przy rozbieżności | Porównanie 127 asercji z run-k04c/k04d z cityPanel.ts@07d2fbd72: etykiety w 07d2fbd72 znalezione dla 123/127; 4 nie (w tym 'Udział handlu', '→ z handlu (szac.)' — brak w 07d; 'Podział Podatku' — wielkość liter). Odwołania „pin :NNNN” wskazują edb8fb56 (87 + 91). | NIESPEŁNIONE |
| K2a: wpisy run-k04c/d usunięte z tools/dom-harness-ci-exceptions.json | grep -c "run-k04c-units\|run-k04d-units" tools/dom-harness-ci-exceptions.json -> 0 | spełnione |
| K2b: oba harnessy EXIT 0 | node tools/dom-harness/run-k04c-units.mjs -> EXIT 0 (wektory=85 zielone=85 bledne=0); run-k04d-units.mjs -> EXIT 0 (wektory=81 zielone=81 bledne=0) | spełnione |
| K2c: harnessy wpięte w CI (jeśli strażnik tak działa) | .github/workflows/frontend-v2.yml:280-281 (run-logged.sh dom-k04c-units / dom-k04d-units); tools/bramki-przed-push.map.json:720-721; check-dom-harness-ci.mjs EXIT 0 (ok, 61 plików z CI); check-dom-harness-ci.test.mjs 22/22 | spełnione |
| K3a: strażniki i18n (klucze pl/en, locale) zielone | npm run test:i18n EXIT 0; i18n-nazwy-z-kodu 3/3; i18n-plural 11/11; i18n-plural-call 9/9; i18n-plural-odmiana 5/5 | spełnione |
| K3b: typecheck zielony | npx tsc --noEmit EXIT 0; tsc -p tools/dom-harness/tsconfig.json EXIT 0 | spełnione |
| K3c: inne harnessy k04* nie gorsze niż na bazie | NIE ZMIERZONO: run-k04-units, run-k04-units-b2, run-k04b-units wymagają --pin-dir (archiwum gra/ z 07d2fbd72) oraz porównania z worktree bazy 606850b355; pomiar pominięty z powodu zakresu tej rundy. Pliki tych harnessów nie są zmienione w diffie tematu względem 2fa49e36d7 (zmienione tylko k04c/d i k-odstepstwa.mjs). | NIE ZMIERZONO (powód: czas i zakres) |
| K4: mutate-k04c-units i mutate-k04d-units czerwienią się po mutacji | node tools/dom-harness/mutate-k04c-units.mjs -> mutacje=37 wykryte=37 niewykryte=0 (EXIT 0); mutate-k04d-units.mjs -> mutacje=24 wykryte=24 niewykryte=0 (EXIT 0). Po mutacjach src/ui/cityPanel identyczne z kopią sprzed (diff -r). git status czysty. | spełnione |

Kryteria niemierzalne (wymienione osobno): K3c (inne harnessy k04* względem bazy), patrz tabela. Pełne tools/**/*.test.mjs nie uruchomiono w całości, uruchomiono podzbiór opisany w TESTY.

## Werdykt

FAIL. Powód: K1 nie jest spełnione (dowody i oczekiwania harnessów oparte na edb8fb56 zamiast 07d2fbd72; trzy wiersze K04D rozchodzą się z webem przy 07d2fbd72 bez zarejestrowanego odstępstwa), a 21 wpisów i18n-web-divergence.json dla kluczy k04c/k04d nie zostało przywróconych zgodnie z dopiskiem r2. Pozostałe kryteria (K2, K3a/b, K4) są spełnione na commicie e414728946.

defenseNeeded: true — ustalenia do naprawy w kolejnej rundzie (Operator r4, ten sam TEMAT): 1) przepiąć odwołania K1 na 07d2fbd72 i zmienić port/oczekiwania dla wierszy 'Udział handlu', '→ z handlu (szac.)', 'Podział Podatku' zgodnie z webem 07d2fbd72 (lub zarejestrować odstępstwo); 2) przywrócić reason z bazy 606850b355 dla 21 kluczy k04c/k04d w i18n-web-divergence.json; 3) przed integracją do READY_FOR_DEPLOY: bramka cargo na scalonym SHA dla 45 plików .rs z merge hkbm-fc. Nieblokujące, do decyzji: 69 wpisów i18n-web-divergence.json spoza K04 (właściciel/FC).
