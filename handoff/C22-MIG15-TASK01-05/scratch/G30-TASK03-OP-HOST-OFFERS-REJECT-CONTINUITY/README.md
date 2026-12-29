# C22/MIG15/TASK03/G30/OP/HOST-OFFERS-REJECT-CONTINUITY/01

## Zakres

Sterownik scala bez ponowienia handoffu rezultat istniejącego prepare drivera z refusal driverem. Weryfikuje bajty obu wejściowych driverów względem zapisanych SHA, potem sprawdza poprzedni raport PASS: nadawcę, odbiorcę, run tag, typy i dwa różne ID. Na aktualnej otwartej stronie wymaga tego samego dokładnego URL oraz widocznego build stampu z kontekstu przygotowania. Po stronie odbiorcy jeszcze raz porównuje parę ID/tag, odczytuje stan pary przez zwykły toolbar, wraca do inboxu, odmawia jednego wskazanego wiersza i sprawdza, że tylko on zniknął. Drugi ID/kind/nadawca/tag muszą przetrwać; stan pary i build marker muszą pozostać bez zmian. Nie wykonuje żadnego przekazania tury.

Nie uruchamia `prepare.cjs` ani nie ponawia 7830/UNKNOWN. Odpowiedź dotyczy tylko przygotowanej pary; druga oferta pozostaje bez odpowiedzi. Negatywy helperów odrzucają podmianę jednego ID, duplikat, zniknięcie obu ofert i niezgodność recipient/build/page.

## Bramka ciągłości

Poprzedni `prepare.cjs` emituje ID, typy, sender/recipient i run tag, ale nie emituje URL strony ani build stampu. Dlatego wymagana jest contemporaneous `C22_PREP_CONTEXT_PATH` z oryginalnego przebiegu, zawierająca:

```json
{
  "buildId": "6d5853d1",
  "pageUrl": "<exact URL used by the prepare run>",
  "buildMarker": "<visible #civ-build-stamp text from that run>",
  "preparedAtUtc": "<UTC ending in Z>"
}
```

Nie wypełniaj tego pliku retrospektywnie na podstawie bieżącego URL. Jeśli taki ślad nie został zachowany przy przygotowaniu, capture zwróci BLOCK, a próba odmowy nie ruszy. Publiczny build stamp musi być już widoczny przez zwykły przycisk informacji; kod nie włącza go ani nie zapisuje preferencji UI.

## Host command

Nie uruchamiaj `prepare.cjs` ponownie. Użyj wcześniej zachowanego stdout JSON z jego PASS i zachowanego kontekstu tej samej strony/builda:

```powershell
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_BUILD_ID = '6d5853d1'
$env:C22_PREP_CONTEXT_PATH = '<contemporaneous preparation context JSON>'
node scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/capture-context.cjs '<saved prepare-output.json>' > scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity-receipt.json
$env:C22_REFUSE_KIND = 'zaproponuj_pakt'
node scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity.cjs scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity-receipt.json
```

Można ustawić `C22_REFUSE_KIND=zaproponuj_audiencje`, aby odrzucić drugą ofertę. Obie drogi używają wyłącznie row-local `.ihd-reject`. Strona musi pozostać już otwarta w Chrome hosta. Sterownik blokuje się przy braku wcześniejszego kontekstu, zmianie URL/build stampu, złym fotelu lub niezgodności ID/tag.

## Piny

- `prepare.cjs` pinuje SHA z wcześniejszego `HOST-TWO-OFFERS-PREPARATION`.
- `session-driver.cjs` pinuje SHA z wcześniejszego `HOST-REJECT-SESSION-DRIVER`.
- Source kotwice hot-seat: F1020 `0168941e3d084207402bd8fc4c21457764b3f703`.
- Przypięty build hosta: `6d5853d1`; równość aktualnego i wcześniejszego widocznego stampu jest sprawdzana, ale stamp jest interpretowany jako build fingerprint, nie jako dowód tożsamości zapisu gry.

Testy lokalne helperów: `node --test scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity.test.cjs`; składnia: `node --check` dla `capture-context.cjs`, `continuity.cjs` i `continuity-lib.cjs`. To nie jest runtime produktu.
