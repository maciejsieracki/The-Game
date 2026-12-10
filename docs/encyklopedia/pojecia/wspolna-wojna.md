# Wspólna wojna (dyplomacja)

## Metadane

| Pole | Wartość |
|------|---------|
| id | `wspolna-wojna` |
| tytuł | Wspólna wojna |
| kategoria | Dyplomacja |
| poradnik_ref | Część XII §74 |
| json_ref | `diplomacy.json` (params: `wspolnaWojna*`), `diplomacy-shared-war-proposal.ts` |
| stan | Stan na 2026-12-10 (weryfikacja w kodzie; towarzysze broni: `shared-war-memory.ts`) |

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

### Towarzysze broni: pamięć wspólnej wojny

Gdy wspólna wojna dobiegnie końca (pokój lub rozejm z wrogiem), para, która razem ją toczyła, **zachowuje pamięć**: dostaje do Zaufania premię, która **powoli zanika**. Premia wynosi na starcie **+20** i co około **120 tur** spada o połowę, najwyżej do 40 w sumie (wartości w `gra/data/shared-war-memory-params.json`). Pamięć zapisuje się tylko wtedy, gdy wspólna wojna trwała co najmniej **10 tur**; krótsza nie zostawia śladu. Pamięć dotyczy wojen między komputerami i pary gracz–komputer; wojny z barbarzyńcami i miastami-państwami jej nie tworzą.

Pamięć **nie zmienia progów sojuszu** i **nie obchodzi limitów wojen** ani sufitu wspólnych wojen. Działa wyłącznie przez Zaufanie, z zachowaniem granic 0–100. Stare zapisy gry bez tej pamięci wczytują się bez zmian.

### Kanały gracza: propozycja od komputera i twoja propozycja

- **Komputer proponuje tobie.** Gdy cywilizacja A prowadzi wojnę z X, a ty nie walczysz z X i możesz ją wypowiedzieć, A może zaproponować ci wspólną wojnę przeciw X. Propozycja pojawia się w oknie negocjacji z przyciskami **Przyjmij** i **Odrzuć**. Przyjęcie to wypowiedzenie wojny X bez kary Wiarygodności plus +90 Zaufania dla pary (ty–A). Odrzucenie nie zmienia relacji; komputer ponowi propozycję dopiero po kilku turach.
- **Ty proponujesz komputerowi.** W oknie dyplomacji cywilizacji A, która walczy z X (ty nie walczysz z X), jest przycisk **„Zaproponuj wspólną wojnę przeciw X”** (gdy takich X jest kilku — lista wyboru). Komputer zwykle przyjmuje. Jeśli odmówi, komunikat podaje powód: np. że sam walczy z tobą, że ma pokój z X, albo że obowiązuje limit wojen.
- **Podpowiedź przy wejściu w wojnę.** Gdy wypowiadasz wojnę X, a inny komputer Y, którego znasz, już z X walczy, gra pokaże: „Wspólny wróg: X. Tę samą wojnę prowadzi też: Y — wspólna wojna ułatwia sojusz.” Podpowiedź pojawia się raz dla każdej pary (ty–Y) i wojny z X; zapamiętuje się w zapisie gry.
- **Wiersz „Wspólny wróg”.** W rozbiciu relacji (panel dyplomacji, „Za co Cię lubią”) widać wiersz „Wspólny wróg (niższy próg sojuszu)” z aktualną ulgą progu Zaufania. To NIE jest część sumy Zaufania — pokazuje tylko, o ile niżej leży próg sojuszu w trwającej wspólnej wojnie. Wiersz znika, gdy wspólna wojna się kończy.
