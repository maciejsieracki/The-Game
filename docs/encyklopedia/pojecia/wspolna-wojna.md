# Wspólna wojna (dyplomacja)

## Metadane

| Pole | Wartość |
|------|---------|
| id | `wspolna-wojna` |
| tytuł | Wspólna wojna |
| kategoria | Dyplomacja |
| poradnik_ref | Część XII §74 |
| json_ref | `diplomacy.json` (params: `wspolnaWojna*`), `diplomacy-shared-war-proposal.ts` |
| stan | Stan na 2026-12-09 (weryfikacja w kodzie) |

---

## Wiki‑S

**Wspólna wojna** to propozycja, by druga cywilizacja dołączyła do wojny, którą już prowadzisz z trzecią. Gdy dołączy, między wami rośnie **Zaufanie o 90** (jeden raz na wojnę), a na czas tej wojny sojusz nie wymaga wysokiej Relacji.

---

## Wiki‑M

### Jak to działa

- Cywilizacja A prowadzi wojnę z X. Proponuje cywilizacji B wspólną wojnę przeciw X (zwykłe wypowiedzenie wojny przez B nie daje żadnej premii).
- Komputer przyjmuje taką propozycję prawie zawsze. Odmawia tylko przy twardych przeszkodach: B jest w wojnie z A, B ma z X pokój, rozejm lub pakt o nieagresji, B już walczy z X, albo nie pozwalają na to ogólne limity wojen (wojny zwykłe od tury 40; w Epoce Kamienia najwyżej jedna wojna naraz).
- Po przyjęciu B wypowiada wojnę X bez kary Wiarygodności, a sojusznicy B zostają wciągnięci do wojny jak przy każdym wypowiedzeniu.
- Para A i B dostaje jednorazowo **+90 Zaufania** (maksimum 100). Kolejnej premii nie będzie, dopóki ta wojna się nie skończy i nie zacznie nowa.

### Sojusz od razu

Sojusz wymaga zwykle Zaufania od 90 i Relacji od 130. Na czas wspólnej wojny **wymóg Relacji jest zniesiony** — wystarcza Zaufanie 90, które daje premia. Po zakończeniu wojny wracają zwykłe progi. W panelu dyplomacji widać wiersz „Wspólna wojna”.

### Sojusznicy pełni wchodzą do wojny automatycznie

Gdy sojusz jest **pełny**, sojusznik wypowiada wojnę temu, kto wypowiedział wojnę jego sojusznikowi — bez względu na swoją siłę i liczbę trwających wojen. Obowiązują dalej twarde limity: w Epoce Kamienia cywilizacja, która już walczy, nie dołącza do kolejnej wojny (najwyżej jedna naraz), a zwykłe wojny wymagają tury 40. Sojusz **obronny** zachowuje dawne zasady: komputer może odmówić pomocy, gdy jego armia jest słabsza albo gdy ma już inną wojnę.

### Plusy i minusy

**Dla gracza**
- Plus: szybka droga do sojuszu z cywilizacją, która walczy z twoim wrogiem.
- Minus: dołączasz do wojny — tracisz pokój z wrogiem tej cywilizacji i narażasz się na jego sojuszników.

**Dla AI**
- Komputery proponują sobie wspólne wojny nawzajem; widzisz o tym komunikat, jeśli znasz wszystkie trzy strony.

### Wspólny wróg w trwającej wojnie

Gdy twoja cywilizacja (albo komputer) i inna cywilizacja **walczą z tym samym wrogiem** od kilku tur, ich wymogi sojuszu łagodnieją: z każdą turą wspólnej wojny progi Zaufania i Relacji obniżają się, aż do określonego sufitu. Ulga działa też dla pary gracz–komputer i dla dwóch komputerów. Progi nigdy nie spadają do zera — wrogowie, którzy się nie znoszą, nie zostaną sojusznikami wyłącznie dlatego, że mają wspólnego wroga. Ulga znika, gdy wspólna wojna się kończy (pokój lub rozejm z tym wrogiem przez jedną ze stron).

Wartości ulgi są w pliku parametrów gry (diplomacy-shared-enemy-relief-params.json).
