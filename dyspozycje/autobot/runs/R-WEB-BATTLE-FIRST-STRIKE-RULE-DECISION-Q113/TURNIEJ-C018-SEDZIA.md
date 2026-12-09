## 1. Ocena projektów (5 zdań)

Projekt A ma poprawną strukturę (sytuacja, cel, dlaczego teraz, trzy warianty ze skutkiem dla gracza, konsekwencje, rekomendacja), a dwa z jego wariantów naprawdę różnią się skutkiem dla gry (zmiana kolejności ciosów kontra zostawienie jej). Czytelnie rozdziela też to, co zmierzono, od tego, czego nie zmierzono, i uczciwie przyznaje, że nie sprawdzono, czy gra w ogóle pokazuje graczowi jakikolwiek komunikat o zatrzymaniu. Projekt B ma cenną uwagę o uczciwości liczb (12 z 12 to w praktyce jeden powtórzony scenariusz, nie rozrzut; potwierdza to ślad pomiaru, w którym sekwencja jest identyczna we wszystkich przebiegach), ale jego wariant A (pomiar większych oddziałów) jest wyborem sposobu pracy, a nie skutku dla gry, więc łamie zasadę, że warianty różnią się skutkiem. Projekt B łączy też dwie decyzje w jednym pytaniu („zostawić czy zmieniać" oraz „co zrobić najpierw"), zawiera niezmierzone twierdzenia („prawdziwe bitwy to 3 na 3", „może osłabić sens umocnień") i odwołuje się do wewnętrznego priorytetu prac w rekomendacji, co jest żargonem procesu. Wersja końcowa opiera się na szkielecie A, dodaje uczciwą uwagę z B o tym, że 12 z 12 to jeden scenariusz, usuwa „zatrzask", „fort" i inne słowa z mechaniki z tekstu pytania, a pomiar rozszerzony zostaje poza wariantami jako sprawa orkiestratora, nie właściciela.

---

## 2. WERSJA KOŃCOWA

## Q113 · R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 · Kto zadaje pierwszy cios, gdy atakujący w pierwszej turze dojdzie do wroga?

### Sytuacja w grze

Gracz atakuje wrogi oddział. W pierwszej turze bitwy jego jednostka podchodzi do wroga, staje na polu obok niego i zatrzymuje się bez ciosu. Wróg odpowiada w tej samej turze i to on zadaje pierwszy cios. Reguła działa tak samo, gdy atakuje komputer, więc gracz broniący się dostaje tę przewagę, a gracz atakujący ją traci.

Po pierwszym starciu w bitwie jest inaczej: jednostka, która dochodzi do wroga, uderza już w chwili dojścia. Pierwsze podejście jest więc jedynym miejscem, w którym dojście bez ciosu ma miejsce.

Co zmierzono (Wojownik przeciw Wojownikowi, równina, bez umocnień, w próbach, w których każdy cios trafia; start 4 lub 5 pól od siebie; 12 prób na ustawienie):
- Wróg zadaje pierwszy cios w 12 z 12 prób i wygrywa 12 z 12.
- Gdy atakujący uderza przy dojściu (próba kontrolna), pierwszy cios zadaje atakujący i wygrywa 12 z 12.
- Uczciwa uwaga: te 12 prób to 6 różnych losowań, każde w obu ustawieniach stron, ale przy pewnych trafieniach przebieg jest za każdym razem ten sam. To w praktyce jeden potwierdzony scenariusz powtórzony 12 razy, a nie rozrzut wyników.
- Wcześniejszy pomiar z losowymi trafieniami: wróg wygrywa 8 z 12 bitew (około 2 na 3) i zaczyna walkę 12 z 12 razy.
- Przycisk Auto na mapie rozstrzyga taką samą bitwę (bez umocnień) remisem. Ta sama walka daje więc inny wynik w Auto i w ręcznej bitwie. Przewaga obrońcy z umocnień jest zamierzona i tego pytania nie dotyczy.

Komentarz w kodzie opisuje to zatrzymanie jako celowe, ale w Twoich dotychczasowych ustaleniach nie ma żadnej reguły o tym, kto bije pierwszy przy pierwszym zetknięciu. Nie masz tego więc potwierdzone ani zmienione.

Czego nie zmierzono: bitew 3 na 3 i mieszanych (np. wojownicy z łucznikami), innego terenu niż równina, bitew z umocnieniami, losowych trafień po zmianie reguły. Nie sprawdzono też, czy bitwa pokazuje graczowi jakikolwiek komunikat o tym zatrzymaniu.

### Cel

Gracz atakujący ma rozumieć, dlaczego jego pierwsze podejście nie boli wroga, i mieć pewność, że ta cena jest świadomą regułą gry, a nie ukrytą wadą.

### Dlaczego teraz

Pomiary wskazują jedną regułę jako źródło przewagi obrońcy w pierwszej turze. Skoro ta reguła dotyczy każdego ataku, Twojego i komputera, jej status (zamierzona czy nie) trzeba ustalić, zanim będzie się dalej poprawiać równowagę bitew.

### Pytanie

Co ma się stać, gdy atakujący w pierwszej turze bitwy dojdzie do wroga?

### Warianty

**A. Atakujący uderza od razu przy dojściu.**
Co zobaczy gracz: podejście kończy się ciosem, więc dojście do wroga zawsze boli. Tak samo jest już po pierwszym starciu w bitwie. Wróg w pierwszej turze nie bije pierwszy.
- Za: (1) Gracz niczego nie musi zgadywać: doszedł, uderzył. (2) Znika jedyne miejsce w bitwie, w którym podejście bez ciosu karze atakującego.
- Przeciw: (1) W zmierzonym układzie przewaga nie znika, tylko przechodzi na atakującego: wygrywa on 12 z 12 prób, wcześniej wygrywał obrońca. Atakowanie stałoby się wyraźnie opłacalne w równej walce. (2) Dotyczy też komputera, więc jego ataki będą groźniejsze dla gracza broniącego się. (3) Skutek w bitwach 3 na 3, mieszanych, na innym terenie i z umocnieniami NIE ZMIERZONO.
- Konsekwencja implementacyjna: zmiana jednej reguły zatrzymania w scenie bitwy. Mało kodu, ale skutek obejmuje wszystkie bitwy w scenie, gracza i komputera. Nakładu czasowego NIE SZACOWANO.
- Konsekwencja testowa: wyniki bitew w scenie się zmienią. Trzeba powtórzyć pomiary dla bitew 3 na 3, mieszanych, na innym terenie, z umocnieniami i z losowymi trafieniami. NIE SPRAWDZONO, czy istniejące testy zakładają obecną kolejność.

**B. Zostaje jak jest, ale gra czytelnie pokazuje, że pierwsze podejście kończy się bez ciosu. (Rekomendowane)**
Co zobaczy gracz: jednostka, która doszła do wroga i się zatrzymała, ma widoczne oznaczenie lub podpowiedź, że cios nastąpi dopiero w następnej turze. Wyniki bitew nie zmieniają się.
- Za: (1) Gracz rozumie, co się stało i dlaczego, więc może zaplanować pierwsze podejście, np. zaczekać poza zasięgiem wroga. (2) Nie rusza równowagi bitew, której w większości nie zmierzono, a zmianę reguły (wariant A) można podjąć później, już na pomiarach.
- Przeciw: (1) Wyjaśniona kara to nadal kara: atakujący w równej walce dalej przegrywa w zmierzonym układzie. (2) Różnica między Auto (remis) a ręczną bitwą (przewaga obrońcy) zostaje i trzeba ją osobno opisać graczowi.
- Konsekwencja implementacyjna: dodać do sceny bitwy oznaczenie lub podpowiedź przy zatrzymanej jednostce. To wyłącznie warstwa wyświetlania, bez zmian w liczeniu bitwy. Nakład: mały lub średni, NIE SPRAWDZONO, jak wygląda interfejs sceny i czy jest w nim miejsce na taką informację.
- Konsekwencja testowa: wyniki bitew i obecne bramki bitew bez zmian. Konieczna kontrola wyglądu w przeglądarce (czy podpowiedź jest widoczna i poprawna).

**C. Zostaje jak jest, bez żadnych zmian dla gracza. Reguła zapisana jako zamierzona.**
Co zobaczy gracz: nic nowego. Pierwsze podejście dalej kończy się bez ciosu, a wróg bije pierwszy.
- Za: (1) Zero pracy i zero ryzyka dla równowagi. (2) Zgodne z komentarzem w kodzie, który opisuje zatrzymanie jako celowe.
- Przeciw: (1) Gracz dalej nie wie, dlaczego jego pierwszy atak nie boli, a przewaga obrońcy wygląda jak ukryta wada. (2) Auto i ręczna bitwa dalej dają różne wyniki tej samej walki bez żadnego wyjaśnienia.
- Konsekwencja implementacyjna: brak zmian w grze, tylko zapis ustalenia w dokumentach.
- Konsekwencja testowa: bez zmian w testach i pomiarach.

### Rekomendacja

**B (Rekomendowane).** Problemem dla gracza nie jest sama reguła, tylko to, że nie widzi jej przyczyny. B rozwiązuje to bez zmiany wyników bitew. Zmianę reguły (wariant A) można rozważyć później, gdy będą pomiary dla bitew 3 na 3, mieszanych składów, innego terenu i umocnień. Wariant A usuwa ukrytą karę, ale w jedynym zmierzonym układzie odwraca przewagę na korzyść atakującego, a skutku na resztę bitew nie znamy. Wariant C zostawia graczowi niewyjaśnioną przewagę wroga.

Odpowiedz jedną literą dla pełnego ID, np. „Q113: B".

Szczegóły: `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/` (raporty `10-operator-claude.md`, `30-obrona-claude.md` jako wiążąca korekta, `50-final-control-claude.md`; `pomiary/trace-1v1-r2.md`, tabele 1–3); `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/30-obrona-claude.md` (Auto = remis; losowe trafienia: obrońca 8 z 12). Kod: `gra/src/battle/battleScene.ts` l.8765–8769 (zatrzymanie przy dojściu), l.9328 i l.9336–9339 (cios przy dojściu po pierwszym starciu). Wniosek o mechanizmie pochodzi z kodu i śladu pomiaru, wyłącznie w zmierzonym układzie (Wojownik przeciw Wojownikowi, równina, bez umocnień, pewne trafienia).

---
UWAGI SĘDZIEGO:
PROJEKT A: brak istotnych naruszeń. Drobne: w sytuacji pojawiło się sformułowanie "samo odwrócenie kolejności ruchu w turze" (wewnętrzny mechanizm, usunięte z wersji końcowej) oraz słowo "fort" zamiast "umocnienia" (zmieniono). Nie wspomniał, że 12 z 12 to jeden powtórzony scenariusz (dodano z B, potwierdzone w pomiary/trace-1v1-r2.md: sekwencja identyczna dla wszystkich seedów i orientacji; 6 seedów x 2 orientacje). Pominął fakt, że w trybie losowym obrońca zaczyna walkę 12 z 12 (dodano; źródło: 10-operator §5, pomiar DEFADV).

PROJEKT B: (1) Wariant A ("na razie nic nie zmieniać, najpierw zmierzyć") to wybór sposobu pracy, nie skutku dla gry; skutek dla gracza jest identyczny jak w wariancie C. To decyzja inżynierska dla orkiestratora (pomiar potrzebny do decyzji o grze), nie dla właściciela. (2) Dwie decyzje w jednym pytaniu ("zostawić czy zmieniać" + "co zrobić najpierw"). (3) Niezmierzone twierdzenia podane jak fakty: "prawdziwe bitwy to oddziały 3 na 3 i mieszane", "dalsza praca nad balansem stoi na niepewnym gruncie", "może osłabić sens obrony i umocnień". (4) Żargon procesu w rekomendacji: "druga w kolejności praca wg Twojego priorytetu", "temat pomiarowy", "bramki", "punkty odniesienia", "narzędzia pomiarowe", "moral i pościg po pierwszym ciosie" bez wyjaśnienia (ten ostatni punkt jest w danych jako NIE ROZSTRZYGNIĘTY, ale nie dotyczy decyzji). (5) Wariant B zakłada, że komunikatu w grze nie ma, czego nie sprawdzono (A to uczciwie zaznacza, B nie). (6) Rekomendacja A przerzuca na właściciela decyzję o kolejności prac, choć wg zasad to rozstrzyga orkiestrator. Zalety B przeniesione do wersji końcowej: uwaga o jednym scenariuszu powtórzonym 12 razy.

DO ORKIESTRATORA: pomiar rozszerzony (3 na 3, mieszane, teren zerowy, losowe trafienia z kontrolą, umocnienia) jest tematem pomiarowym do uruchomienia niezależnie od odpowiedzi właściciela, bo wspiera późniejszą decyzję o wariancie A; nie wymaga pytania ABC. Nie zweryfikowano w kodzie, czy scena pokazuje komunikat o zatrzymaniu (wariant B zakłada, że nie; zaznaczono jako NIE SPRAWDZONO). Odczytano 30-obrona-claude.md i pomiary/trace-1v1-r2.md oraz fragmenty 10-operator; 50-final-control i raport DEFADV nie były czytane w całości, liczby 8 z 12 oraz remis w Auto pochodzą z cytatów w 10-operator i streszczenia zadania.