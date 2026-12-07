# FAKTY 4 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · premia wzrostu przy Łatwym i Normalnym (nieopisana w kreatorze)

**Status gotowości: GOTOWE DO TURNIEJU**

## Co się dzieje dziś
- Poziom trudności daje graczowi (tylko właścicielowi-człowiekowi, nie AI) premię do wzrostu ludności: Łatwy +2, Normalny +1, Trudny 0. Wartości z pliku danych `gra/data/population-growth-civ-bonuses.json` (klucz `difficultyBonus`), sprawdzone w kodzie.
- Przeciwnicy AI tej premii nie mają.
- W opisie poziomu trudności w kreatorze nie ma wzmianki o premii wzrostu. Opis mówi o kosztach budynków i badań.
- Koszt jednostek nie zależy od poziomu trudności (wg wpisu rejestru, decyzja właściciela z 2026-11-19).
- Osobne ustawienie „Wzrost ludności” (wolny / normalny / wysoki) jest w kreatorze i nie jest tym samym co poziom trudności. Ta sprawa nie jest przedmiotem tego pytania.

## Czego NIE zmierzono
- Wpływ premii na wynik całej partii (np. na 60 tur): NIE ZMIERZONO.
- Czy progi wzrostu związane z poziomem trudności działają także w pełnej partii: NIE USTALONO (raport audytu to opisuje, bez przebiegu).
- Różnica między graczem a AI przy tym samym poziomie w pełnej grze: NIE ZMIERZONO.

## Warianty (skutek dla gracza)
- A. Premia zostaje i jest opisana w kreatorze przy każdym poziomie. Skutek: gracz wie, że Łatwy szybciej rośnie, i świadomie wybiera.
- B. Premia zostaje bez opisu (stan dzisiejszy). Skutek: gracz odkrywa różnicę dopiero w grze.
- C. Premia zostaje usunięta, wzrost równy dla każdego poziomu. Skutek: poziomy różnią się tylko kosztami budynków i badań, a Łatwy nie pomaga w rozwoju ludności.

## Co obejmuje decyzja
Czy premia wzrostu ma być częścią poziomu trudności i czy ma być widoczna w kreatorze.

## Pomiar, którego brakuje
Pełne partie na trzech poziomach trudności do 60 tur, z liczbą ludności w tych samych turach.

Źródła: `gra/data/population-growth-civ-bonuses.json` (difficultyBonus, odczyt w tym temacie); runs/R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1 (raport r5, commit c50096ee5); rejestr: wpis o tempie wzrostu i opisie trudności.
