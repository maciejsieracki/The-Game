# 00-dispatch — R-CLAUDE-I18N-ROZPOZNANIE-20261221 (rozpoznanie tylko do odczytu, SONNET)

KONTEKST: ECHO E właściciela (dyspozycje/rust-port/REJESTR-RUST.md na claude/rust-sivvrn, 2026-12-21): kod po angielsku ETAPAMI
(nowy kod EN, stary moduł po module bajt w bajt), tłumaczenia Fluent .ftl (locales/<lang>/), PL = teksty z weba, EN = szkic + akceptacja,
wybór języka na starcie i w ustawieniach (domyślnie język systemu, fallback EN, zapis w ustawieniach).
GOAL: inwentarz i plan wykonawczy:
1) Polski w kodzie: per crate/katalog (rust-port/engine, view-model, renderer, src-tauri, frontend-v2) — liczba identyfikatorów PL (fn/struct/enum/pola/zmienne),
   komentarzy PL, literałów tekstowych widocznych dla gracza; top 30 plików. Rozróżnij: identyfikatory vs teksty UI vs klucze danych (JSON, serde rename).
2) Ryzyka zmiany nazw: serde (sejw, kontrakt mostu, wektory testowe, złote hashe), kontrakt TS↔Rust, pliki danych z kluczami PL.
3) Teksty dla gracza: gdzie powstają (silnik vs front), szacunek liczby kluczy Fluent, kategorie (UI, nazwy z danych, komunikaty błędów, liczebniki).
4) Infrastruktura: wybór crate'ów (fluent / fluent-bundle, wersje dostępne w crates.io), @fluent/bundle dla TS, ładowanie w Tauri (zasoby), testy brakujących kluczy.
5) Plan tematów A/B w kolejności (z zależnościami i kolizjami z trwającymi tematami mapgen/AI), wraz z regułą „nowy kod EN” i lintem CI.
Wynik: raport w runDir + projekt dokumentu planu (treść do wklejenia w dyspozycje/rust-port/PLAN-I18N.md przez orkiestratora).
Bez zmian w repo, bez pushu, PR, merge, deploy.
