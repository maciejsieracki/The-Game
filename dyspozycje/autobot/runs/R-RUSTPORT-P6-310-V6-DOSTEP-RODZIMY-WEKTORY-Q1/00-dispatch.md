# #310 V6 · Wektory dostępu do rodzimych surowców

TEMAT: R-RUSTPORT-P6-310-V6-DOSTEP-RODZIMY-WEKTORY-Q1
RUNDA: 1/5
DATA: 2026-12-02
DOMAIN: INFORMATIONAL
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT podstawowych ról: Operator, Evaluator, Final Control gpt-6-luna high.

## WYZWALACZ

Final Control syntezy `ab267a62eaaa5a090db46857646e790e984a9f53` potwierdził odrębny krok V6 po D1–D6. Dostępny Node wystarcza do wyznaczenia wektorów z WEB mimo przerwy Cargo W9 A. Zakres bez 3D.

## GOAL

Utrwalić odtwarzalne wektory referencyjne dostępności rodzimych surowców per właściciel dla późniejszej próby helpera Rust.

## BRAMKI

Na WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` uruchomić rzeczywiste funkcje z pinu (dopuszczalne wydobycie funkcji z produkcyjnych plików i wstrzyknięcie jawnych wejść) i utrwalić wynik dla `braz`, `zelazo`, `cegla`, `zloto`, `kon`. Wektory obejmują dodatnią i niezależną ujemną kontrolę każdego klucza, w tym złoże/stock/budynek, gdzie występuje w rzeczywistej regule, oraz własne/obce ulepszenie. Dla terytorium wykonać realną przypiętą regułę przy posiadłości miasta: próby na kopalni w dystansie 6 przy populacji 5.99 i 6, z konkurencyjnym węzłem, oraz czułość przez zmianę właściciela lub pominięcie filtra terytorium. Kontrole min/cap wynikają z przypiętych danych, a nie stałych dobranych do testu. Statycznie wskaż po obu stronach, czy kultura/epoka zasila ten helper. Zarejestruj wynik i jego dokładne wejścia deterministycznie, podaj SHA źródeł i logu, odtwarzalny skrypt, sprawdzenie oczekiwanego niezerowego wyjścia mutanta i instrukcję odtworzenia. Jeśli fragmentu WEB nie da się rzetelnie wykonać z dostępnych źródeł, podaj faktycznie zmierzoną podczęść oraz resztę jako BLOCK z dowodem. Narzędzia Node dostępne, brak obowiązku Cargo dla wektorów referencyjnych.

## ALLOWLISTA

Wyłącznie pliki tego runu: raporty, generator dowodu, JSON i mały log. Istniejące źródła repo, dane `gra/`, fixtury Rust oraz testy poza tym runem tylko do odczytu. Bez zmian produktu, `AdvanceTurn`, zapisu, ścieżek handlu, etykiet, Rust/Tauri CI i wydań.

## IZOLACJA

Dokumentacyjna baza `ab267a62eaaa5a090db46857646e790e984a9f53`, baza Rust `dc287e5411a1547a474e63bb9e00416fd304275d`, WEB z kryteriów. Każda rola pracuje w osobnym katalogu `run-310-v6-wektory-20261202`. Repo read-only. Mutacja tylko w pamięci/kopii źródeł. Rola oddaje raport i pliki, orkiestrator zapisuje je na `codex/rust-port-queue` po weryfikacji. Przed startem potwierdź ref i brak istniejącej roli tego ID.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Test samego promienia nie jest dowodem dostępności surowca. Ręczna implementacja reguł obcych dla mierzonego przypadku nie zastępuje produkcyjnego kodu WEB. Zależności poza ścieżką scenariusza mogą failować jawnie jako niedostępne. Wektory WEB nie dowodzą wyniku Rust ani adaptera zapisu #310 i podłączenia #304.

## PROCEDURA NAPRAWCZA I OBIEG

Operator → niezależny Evaluator → warunkowa Obrona → niezależny Final Control → odczyt dokumentacji na gałęzi kolejki. Numerowane braki i minimalna korekta na tym samym ID, max 5 rund. Test helpera Rust i adapter sesji to odrębne bramki po wektorach.
