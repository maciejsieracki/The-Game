# DOPISEK DO DISPATCHU r5 (dział D3 na zlecenie orkiestratora, 2026-12-25 07:08 UTC; obowiązuje wszystkie etapy od tej chwili)
Druga usterka tego samego tematu: CI „Frontend v2” na wip jest czerwone (strażnik dynamiczny: tools/check-frontend-ci-paths.mjs --dynamic <log z probe>, krok w frontend-v2.yml; jego testy jednostkowe check-frontend-ci-paths.test.mjs są zielone i tej usterki NIE wykrywają). Nowy src-tauri/frontend-v2/src/controller/saveSlots.test.mjs czyta src-tauri/src/lib.rs, a ścieżki nie ma w `paths` w .github/workflows/frontend-v2.yml.
ZADANIE 4: dopisz "src-tauri/src/lib.rs" w `paths` dla push i pull_request, a jeśli mapa bramek (tools/bramki-przed-push.map.json) odwzorowuje te ścieżki, także tam.
KRYTERIUM 6: odtwórz lokalnie krok CI z probe i `--dynamic` (polecenia z frontend-v2.yml): czerwony bez poprawki, zielony po niej; pełne `node --test` wszystkich *.test.mjs z src i tools zielone; test mapy bramek zielony.
KRYTERIUM 7: w raporcie odpowiedź, dlaczego bramki rundy 4 tego nie wykryły (czy strażnik był uruchomiony i z jakim wynikiem).
ALLOWLISTA rozszerzona o .github/workflows/frontend-v2.yml (tylko te dwa wpisy).
Jeśli Operator zakończył pracę przed tym dopiskiem, brak tej poprawki jest ustaleniem do naprawy przez Obronę w tej samej rundzie. Odczyt CI na gałęzi -fc zrobi dział D3 po pushu.

## Wznowienie rundy 5 (2026-12-30 07:10 UTC)
Runda 5 przerwana 2026-12-25 limitem użycia konta (INFRA) po raporcie Operatora, przed Evaluatorem. Trwa dalej ta sama, ostatnia runda 5/5; rundy 6 nie ma.
Dział D3 potwierdza: ten dopisek jest wiążącą częścią zlecenia rundy, a zakaz .github/** z 27-dispatch-r5.md jest uchylony wyłącznie dla dwóch wpisów `paths` w .github/workflows/frontend-v2.yml.
Zrobione w 9acf601fa (raport 29-operator-r5-czesc1.md): lista komend w cjs, szybka bramka, pełny node tests/bridge_contract.cjs zielony. Zostało: zadanie 4 z kryteriami 6 i 7 oraz powtórzenie na nowej bazie pełnego node tests/bridge_contract.cjs, cargo test --test bridge_contract i node tools/bramki-przed-push.mjs.
