## Naruszenia

**PROJEKT 1**
- Wszystkie liczby, które sprawdziłem w FAKTY.md, się zgadzają: pokrycie, luka ujść, liczba rzek, czasy, 85–92, 91 wobec 77, 14–40, 46–58, 56–112, 100/70/50 wobec 140. Projekt nie twierdzi, że B albo C spełnia limit 7 pól ani że działa na mapie Ziemi.
- Wariant rekomendowany jest pierwszy, każdy wariant ma co najmniej 2 plusy i 2 minusy oraz obie konsekwencje, a nazwy własne są tylko w „Szczegóły”.
- Twierdzenia spoza FAKTY.md:
  - Wariant A: „testy jakości map na kontynentach będą zielone” nie ma pomiaru. Projekt pomija też, że test pokrycia na Ziemi zostaje czerwony (38 wobec 55, bo dołożone rzeki nic tam nie dają), oraz że test czasu na pangei jest czerwony (+82%).
  - Wariant A: „dodatkowe rzeki są krótkie, więc nie przesłaniają dużych” jest wnioskiem bez pomiaru. FAKTY.md mówi tylko, że są krótkie i bez dopływów.
  - Wariant A: brakuje informacji, że dołożonych rzek jest około 9–108 na mapę.
  - Wariant B (zostawić układ): „każda rzeka ma dopływy” to przesada. Małe rzeki dopływów nie mają, a proporcja 1:4:16 dotyczy drzewa jako całości.
  - Wariant C: „test czasu tworzenia zostanie przekroczony” nie wynika z FAKTY.md. Tam jest tylko „+10–50% względem układu bez dodatków”, a to wciąż może być szybciej niż dziś na kontynentach.
  - Wariant C: „test na Ziemi nadal będzie czerwony (nie zmierzono)” zaprzecza sam sobie.
  - Sytuacja: zdanie o luce 9–20 → 47–112 dotyczy kontynentów, ale jest podane ogólnie.
- Meta-uwaga w „Szczegóły”: „w pliku FAKTY.md warianty są oznaczone inaczej…”. To uwaga o procesie i plikach, która nie powinna trafić do pytania.

**PROJEKT 2**
- Fałszywa liczba: wariant A twierdzi, że na Ziemi pokrycie spada do 38 na 100, „dziś wyższe niż 97”. W FAKTY.md dziś na Ziemi jest 0,85 (85 na 100), a 97 i więcej dotyczy kontynentów.
- Wymyślone skutki dla gry: „rzeki nie wyznaczają granic ani szlaków” i „mapy wyglądają pusto”. FAKTY.md mówi, że wyglądu w grze nie zmierzono, a o granicach i szlakach nic nie ma.
- Rekomendowany wariant B stoi na drugim miejscu, a zasada wymaga pierwszego.
- Wariant C: „jedna duża na 70–100 pól” pomija wartość 50 z FAKTY.md (100/70/50).
- Rekomendacja błędnie pisze, że C „daje najmniejszą poprawę”. Wariant bez zmian daje zerową, więc C jest lepszy.
- Zdanie „A jest wybierany z tą samą wadą” jest niejasne.
- Konsekwencje testowe są niepełne: nie ma czerwonego testu luki 7 pól dla B ani testu czasu na pangei, a wariant C nie ma żadnych skutków poza „nie zmierzono”. Dla B wprowadzono tezę „trzeba napisać testy”, której FAKTY.md nie zawiera.
- Meta-uwagi: akapit „Uwaga do raportu… send_later” oraz „jak w FAKTY.md” w „Szczegóły”. Pierwsza narusza zakaz uwag o procesie i środowisku.
- „Co trzeci do co drugiego fragmentu” zaniża górną wartość, bo 64 na 100 to więcej niż połowa.
- Cel: „czy rzeki mają być w większości lądu, czy wystarczy układ drzewa” jest niejasny i wprowadza fałszywą alternatywę.

Zwycięzca: SYNTEZA (oparta na projekcie 1, z poprawkami wyżej)

## Pytanie finalne

## R-WEB-MAP-RIVER-TREE-DECISION-Q46: Jak mają wyglądać rzeki na mapach po nowym układzie?

**Sytuacja.** Wcześniej zdecydowałeś, że rzeki mają mieć układ drzewa: jedna duża rzeka z 4 średnimi dopływami i 16 małymi. Nowy układ jest gotowy tylko jako wersja robocza, w grze go jeszcze nie ma. Pomiar na 6 mapach testowych pokazał trzy skutki:
- Dużych rzek jest 2–9 na mapę zamiast dzisiejszych 23–120.
- Na kontynentach rzeka jest tylko na 35–64 na 100 obszarów mapy (dziś 97–100).
- Wzdłuż wybrzeża kontynentów największa przerwa między ujściami rośnie z 9–20 do 47–112 pól.
- Na 1–6 dużych masach lądu (małych wyspach) nie ma rzeki wcale, bo drzewo się tam nie mieści.

Wyglądu w żywej grze nie zmierzono.

**Cel.** Wybrać, jak ma wyglądać mapa rzek w grze po wdrożeniu nowego układu.

**Dlaczego teraz.** Nowy układ nie wejdzie do gry, dopóki nie zapadnie ta decyzja. Każdy wariant zmienia też czas tworzenia mapy przy starcie gry. Żaden wariant nie spełnia jednocześnie trzech warunków: rzeki co najmniej tak gęste jak dziś, przerwy między ujściami do 7 pól, tworzenie mapy najwyżej o 20% dłuższe niż dziś.

**Pytanie: którą drogę wybierasz, A, B czy C?**

**A (Rekomendowane): zostawić nowy układ i dołożyć krótkie rzeki do morza w pustych miejscach.**
- Co zobaczy gracz: obok dużych rzek z dopływami pojawi się około 9–108 krótkich rzek na mapę, bez dopływów, wpadających do morza z obszarów dziś pustych. Na kontynentach rzeka będzie na 85–92 na 100 obszarów (dziś 97–100). Na pangei na 91 na 100 (dziś 77). Przerwy wzdłuż wybrzeża spadną do 14–40 pól, ale na żadnej z 6 map nie zejdą do 7. Na mapie Ziemi dodatkowe rzeki nie zmieniają nic, bo wynik jest taki jak w B, a przyczyny nie zbadano.
- Za: mapy kontynentów i pangei wyglądają najbliżej dzisiejszych, a rzeki częściej docierają do morza.
- Za: duże rzeki zachowują układ drzewa, więc wcześniejsza decyzja nie jest podważona.
- Przeciw: dołożone rzeki są krótkie i bez dopływów, więc nie spełniają proporcji drzewa.
- Przeciw: tworzenie mapy pangei trwa o około 82% dłużej niż dziś. Dla kontynentów nie zmierzono.
- Przeciw: prototyp nie jest dostrojony. Wygląd w grze nie zmierzono.
- Konsekwencja implementacyjna: napisać drugi etap dokładania rzek po rzekach drzewa, dostroić jego gęstość, zbadać, dlaczego nie działa na Ziemi, i skrócić czas na pangei. Prototyp pierwszej wersji już istnieje. Nakładu pracy nie zmierzono.
- Konsekwencja testowa:
  - Test przerwy między ujściami zostaje czerwony (14–40 wobec 7), więc trzeba dalej stroić albo zmienić wymóg.
  - Test pokrycia mapy rzekami zostaje czerwony na Ziemi (38 wobec wymaganych 55).
  - Test czasu tworzenia mapy jest czerwony na pangei.
  - Test proporcji drzewa trzeba tak zmienić, by nie liczył dołożonych rzek.
  - Testy regresji dla dołożonych rzek nie zostały zmierzone i trzeba je napisać.

**B: zaakceptować nowy układ tak jak jest.**
- Co zobaczy gracz: mało dużych rzek (2–9 na mapę). Na kontynentach rzeka jest na 35–64 na 100 obszarów, więc duże połacie lądu zostają bez rzeki. Na wybrzeżu zdarzają się odcinki do 112 pól bez ujścia. Na pangei rzeka jest na 84 na 100 (dziś 77). Na Ziemi 38 na 100.
- Za: tworzenie map kontynentów i Ziemi jest o 75–85% szybsze niż dziś.
- Za: układ jest już zmierzony i nic nie trzeba dopisywać.
- Za: zgodne z wcześniejszą decyzją o rozgałęzionych rzekach.
- Przeciw: mapa wyraźnie pusta, sporo lądu bez rzeki.
- Przeciw: ujścia bardzo daleko od siebie.
- Przeciw: tworzenie mapy pangei trwa o 40–52% dłużej niż dziś, czyli powyżej celu +20%.
- Konsekwencja implementacyjna: wdrożyć obecny kod roboczy, bez nowego kodu.
- Konsekwencja testowa:
  - Stare testy jakości map (pokrycie, przerwy między ujściami, skala map) trzeba przepiąć na nowy wymóg.
  - Test pokrycia na Ziemi jest czerwony (38 wobec 55).
  - Test czasu jest czerwony na pangei.

**C: zwiększyć liczbę dużych rzek (jedna duża rzeka na 100, 70 albo 50 pól lądu zamiast 140).**
- Co zobaczy gracz: nieco więcej dużych rzek. Na kontynentach rzeka jest na 46–58 na 100 obszarów. Długie przerwy wzdłuż wybrzeża prawie się nie zmieniają (56–112 pól). Na pangei i na mapie 168×120 nie ma poprawy, bo ogranicza kształt lądu i odstęp między drzewami, a nie liczba rzek.
- Za: to jedna linia zmiany w kodzie.
- Za: lepsze pokrycie kontynentów niż w B, choć mniejsze niż w A.
- Przeciw: poprawa mała, wybrzeża nadal bez ujść na długich odcinkach.
- Przeciw: tworzenie map trwa o 10–50% dłużej niż w B. Względem dzisiejszej gry nie zmierzono.
- Przeciw: na poziomie gęstości rzek „wysoki” wariantu nie zmierzono.
- Konsekwencja implementacyjna: zmienić jedną wartość budżetu dużych rzek.
- Konsekwencja testowa: test przerwy między ujściami zostaje czerwony (56–112 wobec 7). Test pokrycia i test czasu dla tego wariantu nie zostały zmierzone. Testy regresji nie zmierzono.

**Rekomendacja: A.** To jedyny wariant, który przywraca rzeki w pustych miejscach kontynentów i pangei prawie do dzisiejszego poziomu (85–92 na 100 wobec 97–100) i skraca długie odcinki wybrzeża bez ujścia, zostawiając układ drzewa dla dużych rzek. Koszt: dłuższe tworzenie pangei (+82%), brak efektu na mapie Ziemi o niezbadanej przyczynie, prototyp do dostrojenia i przerwy między ujściami nadal ponad 7 pól. Nie zakładam, że po dostrojeniu będzie idealnie. B jest najtańszy i najszybszy, ale zostawia puste mapy. C daje najmniejszą poprawę przy rosnącym czasie tworzenia mapy.

Szczegóły: R-WEB-MAP-RIVER-TREE-DECISION-Q46. Źródła: `dyspozycje/analizy/RZEKI-DRZEWO-1-4-16-2026-11-28.md` i `dyspozycje/analizy/RZEKI-WARIANTY-B-C-2026-11-28.md` (gałąź RIVERTREE2-wip, commit 9ae5e7729). Decyzje: Q40=A i 37A. Pomiar na 6 mapach zestawu (84×60 kontynenty z 3 ziarnami, 84×60 pangea, 168×120 kontynenty, 168×120 Ziemia). Test pokrycia = siatka 5×5; limit przerwy między ujściami = 7 pól; limit czasu = +20%; test proporcji drzewa 49/0. Nie zmierzono: wygląd w przeglądarce, wariant C na gęstości „wysoki”, testy regresji dla A i C, przyczyna braku efektu na Ziemi, czas tworzenia dla A na kontynentach.