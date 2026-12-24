# Odczyt kontrolny historii gałęzi (2026-12-24)

Cel: sprawdzić, czy próba 337 przebiegów w `STAN-CI.md` (odczyt 2026-12-24T05:43:08Z) obejmuje całą historię gałęzi, i podać liczby z chwili tego odczytu. Tylko odczyt (`gh api -X GET`), bez rerunów i bez zapisu.

Repo `maciejsieracki/The-Game`, gałąź `rust-port-wip/civ3-claude-20261220`.

## Komendy i surowe pola

Odczyt 1 (czas T1 = 2026-12-24T06:36:23Z, koniec T2 = 06:36:30Z):

- `gh api -X GET repos/…/actions/runs -f branch=rust-port-wip/civ3-claude-20261220 -f per_page=1 --jq '.total_count'` → `347`
- to samo z `-f 'created=<2026-12-20T09:40:49Z'` → `total_count` = `0`
- to samo z `-f 'created=>=2026-12-17'` → `total_count` = `347`
- `gh api --paginate -X GET repos/…/actions/runs -f branch=… -f per_page=100` (4 strony), pole `conclusion` (dla przebiegu w toku `status`), liczenie:
  - success 178
  - failure 114 (w tej gałęzi nie ma conclusion `timed_out`)
  - cancelled 54
  - in_progress 1
  - razem 347
- najstarszy `created_at` = `2026-12-20T09:40:49Z`, najnowszy = `2026-12-24T06:12:13Z`

## Wnioski dla STAN-CI.md

- Zapytanie `created=<2026-12-20T09:40:49Z` zwraca 0. Przebiegi nie pojawiają się wstecz, więc w odczycie 05:43:08Z też było 0 starszych przebiegów.
- Próba 05:43:08Z (337 przebiegów, najstarszy 2026-12-20T09:40:49Z, plik `ci-raport-wynik-337.md`, wiersz „Próba”) obejmuje więc całą historię gałęzi.
- Liczba 337 w odczycie 05:43:08Z to wielkość próby z `--runs 337`, a nie zapisany `total_count` z tamtej chwili. Ten `total_count` nie został zapisany.
- Gałąź nadal rośnie: w tym odczycie 347 przebiegów, 114 czerwonych (dla porównania odczyt 05:43:08Z: 112 czerwonych wśród zakończonych, 1 w toku).
- Okno 7 dni (od 2026-12-17) jest pokryte w całości, bo gałąź ma historię od 2026-12-20.
