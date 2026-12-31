# 24-obrona-r4 — R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230
GOAL: STAN-CI.md pokazuje aktualne czasy, czerwone przebiegi i koszt CI, z datą odczytu i numerami przebiegów.
ZMIANY/COMMIT: allowlista: `dyspozycje/autobot/workflow/STAN-CI.md`, `dyspozycje/autobot/runs/R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230/00-dispatch.md`, `.../24-obrona-r4.md`. Baza: de7cf7627c. Commit: patrz pole `commit` w odpowiedzi. Bez zmian w `gra/`, workflow i kodzie.
TESTY: `git diff --check` zielone (przed commitem). Odczyt GitHub tylko `gh api -X GET`. Nie uruchamiano cargo ani npm (bramki kodowe nie dotyczą zmian dokumentu).
BLOKADY: brak.
RUNDY: 4/10 (limit 10 wg dopisku działu; nagłówek 1/5 poprawiony, zarzut 5).
NASTĘPNY KROK: Evaluator r4 (ponowna weryfikacja Y1-Y4 i zarzutów 1-5).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Zarzut trafny. Weryfikacja `gh api -X GET` (workflow `tauri-windows.yml`, gałąź `rust-port-wip/civ3-claude-20261220`): `total_count` 1; jedyny przebieg to run nr 3, id 50624195667, created 2026-12-20T12:19:05Z, event `workflow_dispatch`, conclusion `success`. Poprawka: `STAN-CI.md:77` dopisano „tylko 1 zielony przebieg na gałęzi; wymagane 3 - niespełnione”.

2. PRZYJMUJĘ. Zarzut trafny. Porównanie przepisano na tę samą metrykę (szacunek per push z `tools/ci-raport.mjs`, mediana pełnego przebiegu na workflow, tylko `event = push`), `STAN-CI.md:338`. Przy okazji wykryto błąd jednostki w poprzedniej wersji dokumentu: stary odczyt `ci-raport-koszt-push-odczyt-2.json` ma `cost.perOs` linux 5669, windows 3207. `tools/ci-raport.mjs:315` liczy `min(sec) = sec / 60`, więc są to SEKUNDY: 5669 s = 94,48 min, 3207 s = 53,45 min. Suma `cost.byWorkflow` po systemach daje dokładnie 5669.0 i 3207.0 (sprawdzone skryptem). Nowy szacunek 2026-12-30T18:11:22Z: Linux 167,4 min, Windows 59,2 min (`STAN-CI.md:343`). Okna są rozłączne (luka 116 przebiegów), więc różnicy nie przypisano zmianom w CI. Liczb nowego szacunku nie przeliczano w tej rundzie; zarzut nie dotyczy ich poprawności.

3. PRZYJMUJĘ. Zarzut trafny. Nagłówek zmieniony na „## (d) Czas jobów w minutach …” (`STAN-CI.md:307`), pozycja „Koszt:” na „Czas jobów:” (`:312`), a pod tabelą dodano podpis: „czas jobów w minutach, nie minuty rozliczeniowe GitHub; bez mnożników runnera; anulowane pominięte; wartości z jedną cyfrą po przecinku” (`:314`).

4. PRZYJMUJĘ. Zarzut trafny. Usunięto podsekcję „### Anulowane przebiegi (60 zakończonych w próbie)” wraz z hipotezą o `cancel-in-progress` (dawne `STAN-CI.md:155-159`). Zostaje jedna zbiorcza pozycja o anulowanych (`:163`, wg decyzji działu: 84 przebiegi, bez przyczyny per ID). Usunięto zdanie o rozbieżności „266/10/61 vs 267/10/60” z punktu „Jak czytać” (`:25`), zastąpione krótką informacją, że tabele są migawką 18:11:22Z. Zakres w (c) ujednolicono do jednego zbioru: `:128` „10 czerwonych przebiegów z próby tabeli (a)”; w tabeli (c) są dokładnie 10 wierszy z tym zbiorem (51622272167, 51739765903, 51739766045, 51744067436, 51744067444, 51749781269, 51752410247, 52705425613, 52714011517, 52714011577), plus dwa wyraźnie oznaczone poza zbiorem (51614562233, 52810260896). Usunięto powtórzone zdania o tym samym zbiorze.

5. PRZYJMUJĘ. Zarzut trafny (nit). `00-dispatch.md:4` zmieniono z „RUNDA: 1/5” na „RUNDA: 4/10 (dopisek działu 2026-12-30: limit 10; wcześniejsze 1/5 było nieaktualne)”.

## Zakres zmian (git diff)

- `STAN-CI.md`: 8 linii dodanych, 20 usuniętych (w tym cała podsekcja z hipotezą); żadnych zmian w liczbach tabel (a), (c) i zbioru (d).
- `00-dispatch.md`: 1 linia.
- Bez zmian w `gra/`, workflow, kodzie, rejestrze.

## Uwagi

- Liczby tabel (a), (c) i (d) nie zostały przeliczone w tej rundzie; zmiany dotyczą opisu, jednostek i porównania.
- Commit: atrybucja wg aktualnej instrukcji systemowej (Co-Authored-By: Claude Haiku 5.5), a nie wg dopisku dispatchu.
