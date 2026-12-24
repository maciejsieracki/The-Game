# Rozstrzygnięcie kryterium 7 i zlecenie rundy 2/5

- Podstawa: stała zasada orkiestratora „parytet z webem rozstrzyga pytania jak w webie”. To nie jest nowa decyzja właściciela. Błąd był w dispatchu: kryterium 7 zakładało filtr `isMe`, którego web dla `warEventLog` nie ma (main.ts:18843-18935, 13975-13980 na pinie 07d2fbd72).
- Kryterium 7 brzmi odtąd: każdy aktywny fotel dostaje tę samą listę co w webie (bez filtru właściciela), pokrywa to test przez most, a brak właściciela we wpisie jest nazwany w `gaps`. Źródła, które web filtruje przez `isMe`, pozostają lukami i muszą być tak opisane.
- Tagowanie właściciela wpisów (odejście od weba) zgłoszone orkiestratorowi jako kandydat D6, poza tym tematem.
- Runda 2 zaczyna się od Evaluatora: ocenia obronę r1 (7ef8d88ed) i całość względem 915d29ee5.
- Stopka commitów: `Co-Authored-By: Claude <noreply@anthropic.com>`, bez nazwy modelu. Rozstrzygnięte; nie zgłaszać ponownie.
- Zakaz `pkill`/`killall` po wzorcu nazwy: w r1 Operator użył `pkill -f cargo`, co mogło objąć inne tematy. Zatrzymywać wyłącznie własne procesy po PID.
