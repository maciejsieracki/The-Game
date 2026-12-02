# #310 D5 · epoka i technologie właściciela jako wejścia ekonomii

Runda 1/5, rozpoznanie bez Cargo. Baza `dc287e5411a1547a474e63bb9e00416fd304275d`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. D1, D2, D3 i D6 mają wynik końcowy rozpoznania. Brak aktywnego zdalnego D5 w odczycie refs. #424 zachowuje jedyny aktywny slot 3D. W7 i REPIN mają osobne przebiegi. D5 nie zgłasza Cargo.

**Cel.** Dla Etapu 0 #310 rozdzielić epokę startu, bieżącą epokę właściciela i zbiór jego technologii. Ustalić rzeczywiste produkcyjne ścieżki dla człowieka i AI, zapis i odczyt tych faktów w przypiętej wersji oraz konsumenta ekonomicznego. Sprawdzić istniejące `owner_era_facts` i rzeczywistych konsumentów Rust. Zakres nie zmienia typów zapisu ani #304.

**Kryterium i dowody.** Odtworzyć w Node z przypiętych źródeł rzeczywisty getter start/bieżąca epoka i technologii oraz co najmniej jednego konsumenta ekonomii dla dwóch właścicieli, gdy epoka startowa jest taka sama, a bieżące epoki lub technologie różne. Użyć kontrolowanych wejść, uruchomić faktyczny parser/wycinek restore jeżeli możliwy i nazwać granicę. Mutacja zastępująca bieżącą epokę epoką startu lub wspólną technologią musi zmienić wynik. Osobno ująć kiedy fallback startu jest rzeczywiście prawidłowy. W repo Rust odczytać istniejący mechanizm i brak lub obecność producenta danych #304, bez oznaczania źródła jako przetestowanego Cargo. Zachować ślady i SHA. Operator → Evaluator → warunkowa Obrona → niezależny Final Control.

**Allowlista.** Tymczasowe pliki poza checkoutem, zdalnie tylko `dyspozycje/autobot/runs/R-RUSTPORT-P6-310-OWNER-ERA-TECH-ROZP-Q1/` na kolejce Rust. Bez Cargo, zmian źródeł, locków, workflow CI, `main`, `gra/` i wydań WEB.
