# C22 MIG15 — przekazanie TASK01–05

**Stan: WIP, nie wydanie. P8 HOLD, workflow STOP. Brak P11, wdrożenia do Roboczej i scalenia.** Baza gałęzi i referencji plików: commit `0168941e3d084207402bd8fc4c21457764b3f703`. Osobne zamrożone drzewo wskazywane w części historycznych dowodów: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; nie jest drzewem commitu bazowego. Nie nakładaj wszystkich historycznych patchy razem: są wśród nich alternatywy, nieudane próby i dowody unieważnione przez późniejsze wyniki.

| Temat | Stan przekazania / następny wymagany dowód |
|---|---|
| TASK01 #43 | Powiązanie właściwej akcji z ofertą. EVAL 14092–95 wykazał akceptowanie podstawionego ID; autor niedostępny (14122). Potrzebny autentyczny wpis i dowód powiązania stron, tury i działania. |
| TASK02 #43 | Salda, cesja, handel i odczyt. Mechanizm handlu potwierdzony offline (14117), ale preflight publicznego UI zablokowany (14147). Potrzebna sytuacja dwóch graczy z potwierdzonym kontaktem i test bilansu przed/po akceptacji oraz odczycie. |
| TASK03 #43 | Odmowa, wygaśnięcie i powrót wojny. Build i wejście do dyplomacji działają, skrzynka była pusta. BLOCK 14075: brak autentycznej oferty rozejmu do scenariusza odmowy; nie ma dowodu IndexedDB ani powrotu wojny w żywej grze. |
| TASK04 #39A | Offline plan 3+9 i 3+39 zweryfikowany; wcześniejsze próby hosta zakończone przed zakupem. Po prawidłowym starcie pole Łucznika pozostało wyłączone w obu wariantach. W jednomejskim stanie bazowym gra podała limit Manpower (14207); nie przypisuj tej samej przyczyny wariantom 12/42 bez dowodu. Potrzebny zatwierdzony zapis testowy z własnym miastem i zapasem poniżej limitu. |
| TASK05 #39A | Kolejka, produkcja, wódz po odczycie. EVAL 14110: hook widzi zamiar marszu, nie rzeczywiste dołączenie jednostki. Potrzebny dowód stabilnego ID kolejki, dostawy do stosu właściwego wodza i zachowania po zapisie/odczycie. |

## Jak czytać pakiet

- `ledger-events.jsonl` — eksport zdarzeń wyłącznie dla pięciu kluczy tematów, do seq **14242** włącznie; nie jest wykonywalną bazą kolejkowania ani pełnym SQLite. Zachowano historię i statusy, a lokalne ścieżki w polach eksportu ujednolicono. Najpierw sprawdź status, potem piny i dowody: sam plik `RESULT` nie oznacza odebranego wyniku ani PASS.
- `scratch/` — zachowane dostępne źródła, patche, testy, raporty i wyniki hosta w strukturze względnej. Pliki źródłowe/testowe zachowują oryginalne bajty i mogą zawierać odwołania do ścieżek z poprzedniej maszyny.
- `manifest.json`: `files` identyfikuje fizyczne pliki (rozmiar i SHA-256); `base_refs` zapisuje kopie identyczne bajtowo z obiektem w przypiętej bazie (`base_path`, blob, SHA-256), żeby nie dublować repozytorium. Odtwarzaj je z bazy przez `git show <pinned-commit>:<base_path>` w trybie binarnym. `excluded` wskazuje pliki pominięte przez filtr. Nie publikowano profili przeglądarek, dużych buildów, osadzonych pakietów audio ani pełnych transkryptów. Buildy odtwórz z przypiętego drzewa i konkretnego patcha, dopiero potem porównaj SHA-256 z dowodem.
- Seq **14240–14242**: w ostatniej fali TASK01, TASK02 i TASK04 miały START, ale usc zostały przerwane przy wyjściu łącznika. Pozostałości są WIP/UNKNOWN; nie ponawiaj tych kluczy. TASK03 i TASK05 nie wysłano w tej fali z powodu pokrycia zakresem.
- Nie podnoś HOLD na podstawie pakietu. Następny właściciel kwalifikuje nowe, rozłączne kroki, prowadzi niezależne EVAL/FC, testuje hosta pod `flock`, a dopiero po przejściu bramek integruje i wdraża.
