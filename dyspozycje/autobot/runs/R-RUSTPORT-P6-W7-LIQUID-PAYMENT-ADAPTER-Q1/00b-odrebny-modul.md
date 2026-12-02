# W7 adapter · wydzielenie kodu i testu

Uzupełnienie zakresu rundy 1/5 po `ea8d7a874c07516b9ca170cbf24cb48c1cba7b6e`. Kandydat lokalny `7376b259c716b739e9ed4428344e39772c10195d` i jego dowody zachowane. Publikacja całego pliku `diplomacy.rs` została zatrzymana. Nie ponawia się przesyłania tego pliku.

Przygotować odrębny, samodzielny moduł etapu, zarejestrowany jedną deklaracją w `domain/mod.rs` i z odrębnym małym testem. Zmienić zakres źródłowy na wyłącznie `rust-port/engine/src/domain/{mod,diplomacy_peace_payment_assets}.rs`, dedykowany nowy test i jego fixturę ze sparametryzowanym WEB oraz raporty. Istniejące pliki implementacji dyplomacji i istniejące testy mają pozostać byte-identical z bazą. Odczytać dostępne `ValueCatalog` jako źródło cen, korzystać z istniejącej normalizacji, wyceny i planera. Zamknięty porządek kluczy jest utrwalonym kontraktem wyjścia WEB. Baza, protokół Cargo, dowody red/mutacji i komplet bramek jak w `00-dispatch.md`.

Celem wydzielenia jest ograniczenie zakresu zmiany i zbędnej wysyłki starych źródeł. Dopuszczenie ewentualnego zapisu nowych plików do repozytorium pozostaje przedmiotem niezależnej kontroli narzędzia. Do odczytu slotu #424 bez Cargo.
