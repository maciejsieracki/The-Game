# 11-evaluator-r1 — R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101
GOAL: Poz. 229: tools/README.md ma nieaktualne liczby i opis bramek; poprawić i dodać test pilnujący zgodności z mapą bramek (K1–K3 z 00-dispatch.md).
ZMIANY/COMMIT: oceniany commit 118ea4398a (baza e07baf905c; dwa commity własne: 336e74620c dispatch, 118ea4398a poprawka). Diff względem bazy: `tools/README.md` (tabela: bridge-contract 0→2; frontend-v2 38→50 plus dodana bramka `frontend-v2-harnesy-repin`; usunięte liczby testów i czasy bramek 45 s / 62,6 s, 932 testy, 27 plików, 88 testów; dopisany wpis o nowym teście), `tools/README-tabela.test.mjs` (nowy, 144 linie, 7 testów), `dyspozycje/autobot/runs/R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101/00-dispatch.md` (katalog runu). Allowlista (tools/**, katalog runu) zachowana. Brak zmian w `gra/`. `git diff --check e07baf905c 118ea4398a`: czysto (rc=0). Ocena wykonana w świeżym worktree `eval-NARZEDZI-LICZBY-20270101-r1` na 118ea4398a, usuniętym po ocenie.
TESTY:
- Tabela README vs mapa vs `.github/workflows/` (14 plików .yml): każdy wiersz zgodny z `tools/bramki-przed-push.map.json` (gates jako zbiór, liczba rozbieżności, „tylko CI”); bridge-contract = 2/tak, frontend-v2 = 50/tak z 11 bramkami, pozostałe wiersze bez różnic. Brak wierszy nadmiarowych i brakujących.
- `node --test` osobno dla każdego z 29 plików `tools/*.test.mjs` i `tools/i18n/*.test.mjs`: 29/29 rc=0, 0 fail, łącznie 959 testów pass (w tym `README-tabela.test.mjs` 7/7, `bramki-przed-push.test.mjs` 89/89, `i18n/check-new-code-en.test.mjs` 135/135).
- Kontrola negatywna na realnych plikach (mutacja, uruchomienie, przywrócenie z kopii, `git status` czysty po przywróceniu):
  (a) w `tools/bramki-przed-push.map.json` dopisana bramka `nowa-bramka-testowa` do `msrv.yml` → test czerwony: „msrv.yml: gates in README [...] differ from map [...]”;
  (b) w mapie dopisana rozbieżność do `tauri-windows.yml` → test czerwony: „tauri-windows.yml: divergences in README 0, map 1”.
  Zgodnie z K2 test czerwienieje przy rozjeździe.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base e07baf905c --head 118ea4398a` → 0 trafień, 0 ostrzeżeń, 144 dodane linie w 1 pliku, own commits 2.
- Nie uruchamiano: `tools-testy-wszystkie` jako bramki CI w całości (ta sama zawartość sprawdzona pętlą per plik); liczniki pominiętych/todo testów i zgodność z indeksem git (tylko CI). Nie dotyczy Cargo ani Tauri — nie uruchamiano, CARGO_TARGET_DIR nie był potrzebny.
- Bez wpływu na wynik: brak `npm ci` i brak kompilacji Rust.
BLOKADY: brak w zakresie oceny. Luka dokumentacyjna opisana w ustaleniu 1 (nie blokuje zielonych bramek).
RUNDY: 1/10
NASTĘPNY KROK: Obrona: dopisać raport K1 (lista niezgodności README vs mapa vs workflows sprzed zmiany, plik:linia) do katalogu runu przed FC; bez zmiany kodu. Następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. K1 bez śladu dowodowego w gałęzi: katalog `dyspozycje/autobot/runs/R-CLAUDE-D5-README-NARZEDZI-LICZBY-20270101/` na 118ea4398a zawiera wyłącznie `00-dispatch.md`. Brak raportu Operatora z listą niezgodności README vs mapa vs `.github/workflows` sprzed zmiany (plik:linia, np. `tools/README.md:46` bridge-contract 0 vs mapa 2, `tools/README.md:52` frontend-v2 38 vs mapa 50 i brak `frontend-v2-harnesy-repin`), ani raportu z wynikami bramek. Oczekiwana poprawka: dodać raport Operatora z K1 i wynikami testów do tego katalogu (bez zmiany `tools/`). Zakres: kryterium K1 z dispatchu.

## Uwagi (nie wymagają poprawki)

- Test `tools/README-tabela.test.mjs` porównuje tabelę z mapą i listą plików workflow, ale nie sprawdza, czy same polecenia CI odpowiadają bramkom (to pilnuje `bramki-przed-push.test.mjs` i mapa). Zgodne z zakresem K2.
- Kontrola negatywna w samym pliku testu działa na mutacjach w pamięci; przeze mnie wykonana mutacja plików potwierdziła to samo zachowanie na realnym JSON.
- Usunięcie liczb testów i czasów z README jest zgodne z K2 („bez kruchych liczb”).
