### Q113 · R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 · Kto uderza pierwszy, gdy atakujący dopiero podchodzi do wroga?

**Pytanie:** W bitwie na planszy atakujący, który w pierwszej turze podchodzi do wroga, staje obok niego i nie zadaje ciosu. Pierwszy cios zadaje broniący się. Czy zostawić tak, jak jest, czy to zmieniać, i jeśli zostawić, to co zrobić najpierw?

**Sytuacja w grze.**
- Wojownik atakuje wojownika na równinie, odległość 4–5 pól. W pierwszej turze atakujący podchodzi i staje przy wrogu, bez ciosu. Cios pada dopiero w turze przeciwnika, więc pierwszy bije obrońca.
- W próbach z pewnymi trafieniami (12 prób: 6 układów losowania, każdy w obu ustawieniach stron) obrońca zadał pierwszy cios 12 razy na 12 i wygrał 12 razy na 12. Pewne trafienia dają zawsze ten sam przebieg, więc to w praktyce jeden potwierdzony scenariusz, nie rozrzut.
- Gdy w kontroli atakujący bił od razu po dojściu, to on zadawał pierwszy cios i wygrywał 12 razy na 12. W tym układzie sam pierwszy cios rozstrzyga walkę.
- Przy zwykłym losowaniu trafień obrońca wygrał 8 z 12 walk (około 2 na 3).
- W kodzie to zatrzymanie jest opisane jako celowe: cios ma paść w następnej turze. W Twoich ustaleniach nie ma jednak żadnej reguły o tym, kto bije pierwszy przy pierwszym zetknięciu, więc nie masz tego potwierdzone.
- Po pierwszym starciu w bitwie atakujący uderza już od razu po dojściu. Pierwsze zetknięcie działa więc inaczej niż reszta bitwy.
- Reguła obejmuje Ciebie jako atakującego i przeciwnika sterowanego przez komputer. Jest symetryczna.
- Automatyczne rozstrzyganie z mapy (przycisk Auto) tego nie robi. Identyczne oddziały bez umocnień dają tam remis, a przewaga obrońcy pochodzi wyłącznie z umocnień i jest zamierzona.

**Czego nie zmierzono:**
- oddziały 3 na 3 i mieszane (wojownicy z łucznikami);
- teren bez żadnych modyfikatorów (poza równiną);
- losowanie trafień po zmianie reguły;
- wpływ moralu i pościgu po pierwszym ciosie.

Wszystko powyżej dotyczy jednego wojownika przeciw jednemu wojownikowi na równinie.

**Cel:** Ustalić, czy atakujący ma w bitwie wbudowaną wadę, i zdecydować o tym na twardych danych, a nie na jednej parze wojowników.

**Dlaczego teraz:** Reguła działa przy każdym ataku z planszy, Twoim i przeciwnika. Dopóki nie wiadomo, czy jest zamierzona, każda dalsza praca nad balansem bitew stoi na niepewnym gruncie.

---

**A (Rekomendowane): Na razie nic nie zmieniać w grze, najpierw sprawdzić większe oddziały.**
Wykonujemy dodatkowe próby tej samej reguły na oddziałach 3 na 3 i mieszanych, na terenie bez modyfikatorów i przy losowaniu trafień. Po wynikach wracasz z pytaniem już o konkretne liczby.
- *Co zobaczy gracz:* nic się nie zmienia, ani w przebiegu, ani w wynikach bitew.
- *Za:*
  1. Zerowe ryzyko dla balansu, bo gra się nie zmienia.
  2. Decyzja zapada tam, gdzie dziś brakuje danych, czyli na prawdziwych składach, a nie na jednym wojowniku.
  3. Nie wyklucza wariantu B ani C na później.
- *Przeciw:*
  1. Decyzja jest odłożona.
  2. Do tego czasu atakujący nadal traci pierwszą turę, a gracz o tym nie wie.
- *Konsekwencja implementacyjna:* brak zmian w grze. Powstają tylko nowe zestawy prób poza grą. Dotyka to wyłącznie narzędzi pomiarowych, nie kodu gry. Nakład: osobny temat pomiarowy. Czasu nie szacujemy, bo nie był mierzony.
- *Konsekwencja testowa:* żadne bramki ani wyniki bitew się nie zmieniają. Przybywa nowych danych pomiarowych, na których oprzesz kolejną decyzję.

**B: Zostawić regułę tak, jak jest, i pokazać ją graczowi.**
W grze pojawia się krótka podpowiedź, że w pierwszej turze zbliżenia atakujący nie zadaje ciosu, a przeciwnik odpowiada pierwszy. Reguła i wyniki bitew pozostają bez zmian.
- *Co zobaczy gracz:* wynik walk jest ten sam, ale gracz wie z góry, czego się spodziewać, więc nie czuje się oszukany.
- *Za:*
  1. Zerowe ryzyko dla balansu.
  2. Najmniej pracy z trzech wariantów, bo zmienia się tylko tekst w interfejsie.
  3. Gracz przestaje być zaskoczony.
- *Przeciw:*
  1. Przyjmuje to jako obowiązującą regułę, choć nie sprawdzono jej na większych oddziałach i nie jest potwierdzona.
  2. Gdy okaże się błędem, tekst trzeba wycofać.
  3. Nie usuwa przewagi obrońcy, tylko ją opisuje.
- *Konsekwencja implementacyjna:* niewielka zmiana w interfejsie bitwy, bez ruszania liczenia walk. Nowy tekst wymaga sprawdzenia w przeglądarce.
- *Konsekwencja testowa:* wyniki bitew i bramki logiki bez zmian. Dochodzi tylko sprawdzenie, że tekst jest widoczny i poprawny.

**C: Atakujący uderza od razu po dojściu, już w pierwszej turze.**
Pierwsze zetknięcie działa tak samo jak reszta bitwy: kto podchodzi do wroga, ten od razu zadaje cios.
- *Co zobaczy gracz:* natarcie w pierwszej turze od razu kończy się ciosem. W kontrolnej próbie przewaga całkowicie przechodzi na atakującego (12 wygranych na 12).
- *Za:*
  1. Reguła jest jednolita w całej bitwie.
  2. Atakujący nie traci pierwszej tury, a odpada najbardziej widoczna wada natarcia.
- *Przeciw:*
  1. W próbie kontrolnej przewaga nie znika, tylko odwraca się na stronę atakującego, więc ryzyko dla balansu jest największe z trzech wariantów.
  2. Dotyczy to też przeciwnika z komputera, a skutek na oddziałach 3 na 3 i na mieszanych NIE ZMIERZONO.
  3. Może osłabić sens obrony i umocnień, choć w automatycznym rozstrzyganiu z mapy ich przewaga jest zamierzona.
- *Konsekwencja implementacyjna:* mała zmiana w jednym miejscu reguły ruchu w scenie bitwy, ale w jej samym sercu. Do tego pomiar skutków na większych oddziałach, czyli ta sama praca co w wariancie A, tylko po zmianie.
- *Konsekwencja testowa:* zmienią się wyniki bitew i bramki bitwy. Trzeba odtworzyć punkty odniesienia dla bitew i sprawdzić nowy balans.

---

**Rekomendacja: A.**
- Jedyne, co zmierzono, to jeden wojownik przeciw jednemu na równinie. Prawdziwe bitwy to oddziały 3 na 3 i mieszane, a tam skutek nie jest znany.
- Wariant A nie psuje balansu i nie kosztuje zmian w grze.
- Reguła jest celowa w kodzie, ale nigdy Twoja, więc lepiej poznać jej skutek, zanim ją utrwalisz (B) albo odwrócisz (C).
- To pomiar potrzebny do decyzji o grze, czyli druga w kolejności praca wg Twojego priorytetu.
- Wariant B można dołożyć później tanio, a C wybrać już po wynikach.

Odpowiedz jedną literą dla Q113, np. „Q113: A”.

*Szczegóły:*
- Raporty: `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/` (`10-operator-claude.md`, `30-obrona-claude.md` jest wiążąca, `50-final-control-claude.md`, `pomiary/trace-1v1-r2.md`).
- Poprzedni temat: `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/30-obrona-claude.md`.
- Kod: `gra/src/battle/battleScene.ts` l.8765–8769 (zatrzymanie przy dojściu), l.9328 i l.9336–9339 (cios po pierwszym starciu).