# C22/MIG15/TASK03/G30/OP/HOST-TWO-OFFERS-PREPARATION/01

## Zakres

Sterownik przez zwykły hot-seat UI składa dwa rozróżnialne, nieodpowiedziane wpisy do skrzynki partnera: pakt nieagresji i prośbę o audiencję. Każdy dostaje odrębny run tag w widocznej treści. Następnie klika normalne „Zakończ turę”, weryfikuje ekran przekazania A→B i klika zwykłe „Kliknij aby kontynuować”. Dopiero na aktywnym fotelu odbiorcy odczytuje publiczne `data-id`, typ, nadawcę i treść. Nie odrzuca, nie akceptuje ani nie kontruje.

Statyczny dowód braku zakazu pary: `main.ts` `proposeToHuman` dopisuje każdy dozwolony wpis do `interHumanDiplomacyInbox` i generuje ID z `from`, `to`, `cmd.type`, turą i długością kolejki; nie ma tam deduplikacji. `interHumanDiplomacyHud.ts` renderuje wpisy do odbiorcy jako `li.civ-ihd-item[data-id]`. Źródłowy commit: F1020 `0168941e3d084207402bd8fc4c21457764b3f703`. Statyczne kotwice nie dowodzą runtime, dlatego hostowy wynik pozostaje wymagany.

## Komenda hosta

Host otwiera już istniejący build 6d5853d1 w swoim Chrome, na aktywnym fotelu nadawcy, z dwoma fotelami hot-seat. Ustawia etykiety dokładnie jak w widocznym UI oraz unikalny run tag:

```powershell
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_EXPECTED_SENDER = '<visible active sender label>'
$env:C22_EXPECTED_RECIPIENT = '<visible other-seat recipient label>'
$env:C22_RUN_TAG = 'HOST-v53-<unique-suffix>'
node scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.cjs
```

Sterownik wymaga widocznego nagłówka adresata przed wysłaniem, weryfikuje etykiety ekranu przekazania, a po przekazaniu sprawdza dokładnie po jednym tagowanym wierszu każdego typu i dwa różne niepuste ID. Gdy para nie przetrwa do skrzynki odbiorcy lub ID się zamieni/zdubluje, wynik jest BLOCK/FAIL. Używa tylko już otwartego Chrome hosta; nie uruchamia przeglądarki/gry ani WSL.

Testy lokalne helperów: `node --test scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.test.cjs`; składnia: `node --check scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.cjs`. Nie są testem produktu.
