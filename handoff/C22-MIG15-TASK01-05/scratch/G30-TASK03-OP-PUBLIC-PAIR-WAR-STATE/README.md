# C22/MIG15/TASK03/G30/OP/PUBLIC-PAIR-WAR-STATE/01

## Zakres

Probe odczytuje wyłącznie widoczny DOM publicznej audiencji dyplomatycznej: dwie nazwy z `.da-card.you .da-civname` i `.da-card.them .da-civname` oraz formalny status z `.da-banner .da-b-lbl`. Zwraca wyłącznie `WOJNA` albo `POKÓJ`. Wymaga dokładnej zgodności obu nazw przekazanych jako oczekiwana para. Zatrzymuje się, gdy audiencja, nazwy albo status są ukryte, puste, wielokrotne lub niejednoznaczne; status spoza dwóch wartości także daje BLOCK. Skrypt nie klika, nie wykonuje akcji w grze, nie odczytuje globali, storage, state API, sieci ani danych prywatnych.

Przypięty build: `The-Game` F1020, commit `0168941e3d084207402bd8fc4c21457764b3f703` (potwierdzony przez lokalne `git rev-parse HEAD`). Kotwice DOM odczytano w `gra/src/ui/diplomacyAudience.ts`: `formalBannerHtml`, `playerCardHtml`, `otherCardHtml` i markup `.civ-diplo-aud-box`. To potwierdza selektory źródłowo, nie potwierdza działania runtime.

## Komendy

Offline testy callbacku z atrapami DOM:

```powershell
node --test scratch/G30-TASK03-OP-PUBLIC-PAIR-WAR-STATE/probe.test.cjs
node --check scratch/G30-TASK03-OP-PUBLIC-PAIR-WAR-STATE/probe.cjs
```

Host wykonuje probe tylko wobec już otwartego Chrome/builda, po zwykłym otwarciu widoku właściwej pary. Nie uruchamia nowej przeglądarki ani gry. Przykład PowerShell na hoście (wartości nazw mają pochodzić z oczekiwanej pary):

```powershell
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_GAME_URL = '<optional exact game URL prefix>'
$env:C22_PAIR_PLAYER_NAME = 'Rzymianie'
$env:C22_PAIR_OTHER_NAME = 'Grecy'
node scratch/G30-TASK03-OP-PUBLIC-PAIR-WAR-STATE/probe.cjs
```

Jeżeli host nie udostępnia już otwartej strony, nazw nie da się ustalić jednoznacznie lub `Stan:` jest schowany, probe kończy się BLOCK bez klikania. Negatywy offline sprawdzają inną parę, ukryty status i dwie widoczne audiencje. To testy kodu/DOM fixture, nie runtime gry.

## Ograniczenia

Pair identity opiera się na widocznych nazwach cywilizacji, bo to jedyna para tożsamości dostępna w publicznym markupie sprawdzonego widoku. Gdy dwie cywilizacje mają takie same widoczne nazwy, sam DOM nie dowodzi identyfikatorów ownerów; wynik należy traktować jako niejednoznaczny i BLOCK, bez klikania. Probe nie rozstrzyga wygaśnięcia, odmowy, trwałości zapisu ani ukrytego stanu relacji. Runtime w tej sesji nie został uruchomiony.
