## Q113 · R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 · Kto zadaje pierwszy cios, gdy atakujący w pierwszej turze dojdzie do wroga?

**Projekt A. Oś: uczciwość i czytelność dla gracza.**

### Sytuacja w grze
Gracz atakuje wrogi oddział i w pierwszej turze bitwy podchodzi do niego. Jego jednostka dochodzi na pole obok wroga i zatrzymuje się bez ciosu. W tej samej turze wróg odpowiada i to on zadaje pierwszy cios. Reguła działa tak samo, gdy atakuje komputer, więc gracz jako obrońca też dostaje tę przewagę.

Po pierwszym zwarciu w bitwie jest inaczej. Jednostka, która dochodzi do wroga, uderza już w chwili dojścia. Pierwsze podejście jest więc jedynym, w którym dojście bez ciosu ma miejsce.

Co zmierzono (Wojownik przeciw Wojownikowi, równina, bez fortu, w próbach, w których każdy cios trafia, 12 prób na ustawienie, start 4 lub 5 pól od siebie):
- Obrońca zadaje pierwszy cios w 12 z 12 prób i wygrywa 12 z 12.
- Gdy atakujący uderza przy dojściu, pierwszy cios zadaje atakujący i wygrywa 12 z 12.
- Samo odwrócenie kolejności ruchu w turze daje ten sam skutek co uderzenie przy dojściu: atakujący wygrywa 12 z 12.
- Wcześniejszy pomiar z losowymi trafieniami: obrońca wygrywa 8 z 12 bitew.
- Przycisk Auto na mapie rozstrzyga taką samą bitwę (bez fortu, bez terenu) remisem. Ta sama walka daje więc inny wynik w Auto i w ręcznej bitwie.

Komentarz w kodzie opisuje to zatrzymanie jako zamierzone. Właściciel tej reguły nie potwierdził ani nie zmienił, bo w jego ustaleniach nie ma nic o tym, kto uderza pierwszy.

Nie sprawdzono, czy bitwa pokazuje graczowi jakikolwiek komunikat o tym zatrzymaniu. Nie zmierzono też, jak reguła działa w bitwach 3 na 3 i mieszanych, na innym terenie, z fortem, ani w trybie z losowymi trafieniami przy zmianie reguły.

### Cel
Gracz atakujący ma rozumieć, dlaczego jego pierwsze podejście nie boli wroga, i mieć pewność, że ta cena jest świadomą regułą gry, a nie ukrytą wadą.

### Dlaczego teraz
Pomiary są skończone i wskazują dokładnie jedną regułę jako źródło przewagi obrońcy w pierwszej turze. Dalsze pomiary (składy, teren, fort) mają sens dopiero po decyzji, która reguła jest wzorcem. Bez niej nie da się uczciwie powiedzieć graczowi, czy ta przewaga jest zamierzona.

### Pytanie
Co ma się stać, gdy atakujący w pierwszej turze bitwy dojdzie do wroga?

### Warianty

**A. Atakujący uderza od razu przy dojściu.**
Co zobaczy gracz: podejście kończy się ciosem, więc dojście do wroga zawsze boli. Dokładnie tak samo jest już po pierwszym zwarciu w bitwie. Wróg w pierwszej turze nie bije pierwszy, bo atakujący zadaje cios od razu.
- Za: (1) Gracz nie musi niczego zgadywać: doszedł, uderzył. (2) Znika jedyne miejsce w bitwie, w którym podejście bez ciosu karze atakującego.
- Przeciw: (1) W zmierzonym układzie przewaga nie znika, tylko przechodzi na atakującego: wygrywa on 12 z 12 prób, wcześniej wygrywał obrońca. Atakowanie stałoby się wyraźnie opłacalne w równej walce. (2) Dotyczy też komputera, więc jego ataki będą groźniejsze dla gracza bronionego. (3) Wpływ na bitwy 3 na 3, mieszane, z terenem i fortem NIE ZMIERZONO.
- Konsekwencja implementacyjna: zmiana jednej reguły zatrzymania w scenie bitwy. Mało kodu, ale skutek obejmuje wszystkie bitwy w scenie, gracza i komputera.
- Konsekwencja testowa: wyniki bitew w scenie się zmienią. Trzeba powtórzyć pomiary 3 na 3, mieszane, na innym terenie, z fortem i w trybie z losowymi trafieniami. Nie sprawdzono, czy istniejące testy zakładają obecną kolejność.

**B. Zostaje jak jest, ale gra czytelnie pokazuje, że pierwsze podejście kończy się bez ciosu. (Rekomendowane)**
Co zobaczy gracz: jednostka, która dojdzie do wroga i się zatrzyma, ma widoczne oznaczenie, że cios nastąpi dopiero w następnej turze. Wyniki bitew nie zmieniają się.
- Za: (1) Gracz rozumie, co się stało i dlaczego, więc może zaplanować pierwsze podejście, np. zaczekać poza zasięgiem wroga. (2) Nie rusza równowagi bitew, której w większości nie zmierzono. Zmianę reguły można podjąć później, już z pomiarami.
- Przeciw: (1) Wyjaśniona kara to nadal kara: atakujący w równej walce dalej przegrywa 12 z 12 w zmierzonym układzie. (2) Różnica między Auto (remis) a ręczną bitwą (przewaga obrońcy) zostaje i trzeba ją opisać graczowi osobno.
- Konsekwencja implementacyjna: dodać do sceny bitwy oznaczenie lub podpowiedź przy zatrzymanej jednostce. To tylko warstwa wyświetlania, bez zmian w liczeniu bitwy. Nakład mały lub średni, NIE SPRAWDZONO, jak wygląda interfejs sceny i czy jest w nim miejsce na taką informację.
- Konsekwencja testowa: wyniki bitew bez zmian, więc obecne bramki bitew się nie zmieniają. Konieczna kontrola wyglądu w przeglądarce.

**C. Zostaje jak jest i bez żadnych zmian dla gracza. Reguła zapisana jako zamierzona.**
Co zobaczy gracz: nic nowego. Pierwsze podejście dalej kończy się bez ciosu, a wróg bije pierwszy.
- Za: (1) Zero pracy i zero ryzyka dla balansu. (2) Zgodne z komentarzem w kodzie, który opisuje zatrzymanie jako celowe.
- Przeciw: (1) Gracz dalej nie wie, dlaczego jego pierwszy atak nie boli, a przewaga obrońcy wygląda jak ukryta wada. (2) Auto i ręczna bitwa dalej dają różne wyniki tej samej walki bez żadnego wyjaśnienia.
- Konsekwencja implementacyjna: brak zmian w grze. Tylko zapis ustalenia w dokumentach.
- Konsekwencja testowa: bez zmian w testach i pomiarach.

### Rekomendacja
**B (Rekomendowane).** Na osi czytelności problemem nie jest sama reguła, tylko to, że gracz nie widzi jej przyczyny. B rozwiązuje ten problem bez zmiany wyników bitew, a zmianę reguły (wariant A) można rozważyć później, gdy będą pomiary dla 3 na 3, mieszanych składów, terenu i fortu. A usuwa ukrytą karę, ale w jedynym zmierzonym układzie odwraca przewagę na korzyść atakującego, a skutku na resztę bitew nie znamy. C zostawia graczowi niewyjaśnioną przewagę wroga.

Szczegóły: `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/` (raporty 10-operator, 30-obrona, 50-final-control; `pomiary/trace-1v1-r2.md`, tabela 1); `R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/30-obrona-claude.md` (§2–§3: Auto = remis, scena losowa = 67%); kod: `gra/src/battle/battleScene.ts:8765–8769` (zatrzymanie), `:9328`, `:9336–9339` (uderzenie przy dojściu po pierwszym zwarciu). Wniosek o mechanizmie pochodzi z kodu i śladu w zmierzonym układzie (Wojownik przeciw Wojownikowi, równina, bez fortu, trafienia pewne). Niezmierzone: teren zerowy, tryb losowy z uderzeniem przy dojściu, składy 3 na 3 i mieszane, fort w scenie, to czy scena pokazuje graczowi komunikat o zatrzymaniu.