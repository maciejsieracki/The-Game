# C22/MIG15/TASK04/G31/EVAL/DOM-MARKER-OBSERVER/01

**Werdykt: PASS_OFFLINE z uwagą o zakresie integracji.** Ocena dotyczy dokładnych bajtów `scratch/G31-TASK04-OP-DOM-MARKER-OBSERVER-01/`. Nie jest wynikiem produktu ani hosta.

## Odtworzone sprawdzenie

Uruchomiłem z katalogu repozytorium:

```text
node scratch/G31-TASK04-OP-DOM-MARKER-OBSERVER-01/test.cjs
```

Wynik: `PASS_OFFLINE`, 3 przypadki, 4 asercje. Ukryty duplikat jest ujęty w `querySelectorAll('[data-sp-open]')` i powoduje odmowę przed callbackiem; wybór Ateny/Sparty wskazuje marker właściwego miasta, a nieznane miasto powoduje odmowę. Samo odtworzenie nie mierzy pełnej przeglądarkowej semantyki DOM.

## Ocena kodu i zakresu

- `inventoryDataSpOpen` bierze pełną listę markerów z dokumentu, zapisuje ID, miasto i stan widoczności. Widoczność jest tylko diagnostyczna i nie wyklucza elementu z dopasowania, co prawidłowo powoduje odmowę przy widocznym plus ukrytym duplikacie.
- Powiązanie miasta najpierw korzysta z najbliższego `[data-city-name]`, potem szuka linii `Produkcja: <miasto>` na maksymalnie ośmiu poziomach rodziców. Dwie ścieżki są widoczne w fixture’ach: ścieżka jawna w przypadku duplikatu, fallback tekstowy w przypadku dwóch miast.
- `resolveUniqueCity` wymaga jawnego miasta i dokładnie jednego dopasowania, oraz nie dopuszcza pustego ID. `observeBeforeClick` wykonuje inwentaryzację i rozstrzygnięcie przed wywołaniem przekazanego callbacku. Test potwierdza zero wywołań callbacku przy niejednoznaczności.
- Zgodność z G30-host-ui-14 jest na poziomie wejścia/kontraktu: historyczny artefakt zawiera `data-sp-open="prod-empty-city0"`, tekst `Produkcja: Ateny`, otwarcie karty oraz kontrolę tytułu `ATENY`. Observer potrafi pobrać te dane z DOM i wymaga wyboru miasta. G30-host-ui-14 nie importował tego observera ani nie testował jego kodu; był to osobny runner z własną kontrolą unikalności. Zatem nie ma dowodu wykonanej integracji z host-ui-14, tylko zgodność strukturalna i offline.
- Ograniczenia zadania są zachowane: nie wykonano Chrome, LIVE ani replay; nie zmieniono produktu, nie użyto P8 i nie przypisano UNKNOWN do wyniku. Nie wyciągam wniosków o realnym DOM, wielu miastach w produkcie ani zachowaniu hosta.

## SHA-256 dokładnie ocenionych plików

| Plik | Bajty | SHA-256 |
|---|---:|---|
| `dom-marker-observer.cjs` | 2122 | `EC572280F0CABD892E1D1374D6683F8D85786A97D57FD51195547B67F90A14EB` |
| `test.cjs` | 2340 | `BC9E86AD296FC72177FCF2DABFEFE0E3894D102722A6FFC62D85B1B5CC7AEA31` |
| `README.md` | 1078 | `E69937C7E7F124C0E22F0B206A2BB59089F4AB24D567FE458D003D6FD5046536` |

Read-only punkty odniesienia:

| Plik | Bajty | SHA-256 |
|---|---:|---|
| `scratch/G30-host-ui-14.cjs` | 5886 | `847B133AD5A04F119D87FB431C46043C4900C6276AF51EEF4836AF9C0165AA09` |
| `scratch/G30-host-ui-14.json` | 16234 | `6449CEC747520860632A5451D6F55C13E7DF27F42825E5F3667C33F1FA6BA3C8` |

**Uwagi otwarte:** aby twierdzić, że host-ui-14 został zintegrowany z observerem, potrzebny byłby osobny autoryzowany test offline na fixture hosta; obecny wynik nie obejmuje takiej integracji. Nie blokuje to PASS_OFFLINE dla samodzielnego kontraktu observera.
