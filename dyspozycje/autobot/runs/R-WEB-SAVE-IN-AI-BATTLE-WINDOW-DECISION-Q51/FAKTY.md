# FAKTY — R-WEB-SAVE-IN-AI-BATTLE-WINDOW-DECISION-Q51 (zapis gry w oknie przedbitewnym ataku komputera)

Źródła (jedyne): raporty R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 (runda 3: 10-operator-claude.md, 20-evaluator-claude.md, 50-final-control-claude.md) na gałęzi dispatchów; pomiar w żywej grze (Chromium), 3 ziarna map, wersja po FALI 953.

## Kiedy to występuje
Okno przedbitewne ataku komputera pojawia się tylko wtedy, gdy gracz ma włączony ręczny wybór bitew. Przy ustawieniu domyślnym (bitwy rozstrzygane automatycznie) takie okno w ogóle nie istnieje i problem nie występuje.

## Co zmierzono (3 z 3 ziaren; Evaluator powtórzył jedno ziarno)
- Gdy komputer atakuje gracza, pojawia się okno przedbitewne (wycofaj / auto / bitwa / zapisz). Przycisk „Zapisz” w tym oknie działa i zapis przechodzi.
- Po wczytaniu takiego zapisu przepada reszta tury komputera i nierozstrzygnięta bitwa: w grze kontrolnej bez zapisu komputer po oknie wykonuje jeszcze 3 ruchy i zyskuje +9 do skarbu; po wczytaniu 0 ruchów i brak zmiany skarbu. W następnej turze komputer atakuje ponownie i pojawia się drugie okno przedbitewne. Stan gry po 6 turach różni się od kontrolnego.
- Przyczyna w kodzie: stan wznowienia tury komputera nie trafia do zapisu; blokada zapisu w trakcie bitwy nie obejmuje okna ataku komputera; przy wczytaniu flagi są zerowane.
- Zwykły zapis i wczytanie (poza oknem ataku) dają zgodne tury: 42 z 42 (zapis w turze 5 i 10, 6 tur po wczytaniu, 3 ziarna).

## Czego nie zmierzono
- Zdrowie jednostek, zawartość stanu wznowienia, zapis przez Menu (nie przez przycisk w oknie), atak na jednostkę w polu i atak barbarzyńców, odbiór przez gracza.

## Trzy możliwe kierunki (różnią się SKUTKIEM dla gracza)
**A — zablokować zapis w oknie ataku komputera:** przycisk „Zapisz” w oknie znika (albo jest wyszarzony z wyjaśnieniem), a zapis z Menu jest niemożliwy do czasu rozstrzygnięcia bitwy; zapis działa znów po bitwie.
**B — zapisywać stan wznowienia i odtwarzać okno po wczytaniu:** zapis w oknie ataku jest dozwolony; po wczytaniu gracz widzi to samo okno przedbitewne i tura komputera dokańcza się normalnie.
**C — zostawić jak jest:** zapis w oknie przechodzi, po wczytaniu przepada reszta tury komputera (bez zmian i bez ostrzeżenia).
