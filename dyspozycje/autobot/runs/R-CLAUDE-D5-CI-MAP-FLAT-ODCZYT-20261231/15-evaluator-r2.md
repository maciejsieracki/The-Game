STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231
GOAL: Ustalić, od którego commita scena map_flat przekracza próg w CI „Web vs Rust screenshot comparison” i dlaczego; raport dla D1.
ZMIANY/COMMIT: Ocena commita 2518b8b8f09d55397e5840a463b6700c155817b6 (claude-wip/d5-map-flat). Diff względem bazy 45642ad8c9: 5 plików, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, WNIOSEK.md). Sam commit R2 (względem 126f8187f8) dodaje wyłącznie 14-operator-r2.md (33 linie). Zero zmian w kodzie, progach, gra/ i workflow. Evaluator nie commitował; jedyny zapis to ten plik. Nieśledzony 11-evaluator-r1.md w worktree nie jest częścią commita.
TESTY:
- K4: `git diff --check 45642ad8c9 2518b8b8f0` → rc=0, bez wyjścia. Zakres plików = allowlista. PASS.
- K1 (weryfikacja Evaluatora, świeży worktree `eval-MAP-FLAT-ODCZYT-20261231-r2` na 2518b8b8f0, usunięty na końcu):
  - `gh run list --workflow rust-renderer.yml --limit 200`: 154 success, 35 failure, 8 cancelled, 3 queued (w chwili pomiaru).
  - Logi `gh run view <id> --log` (repo maciejsieracki/The-Game) dla 6 kluczowych przebiegów: 52791791103 (e1ca975238, success, 122 sceny wykonane, brak map_flat: 0 trafień); 52797676411 (76a9f610dd, failure, 132 sceny, `ROI zloze_sol@16,7#1 [367,185 20x22] SSIM=0.8906 → FAIL`, high `SSIM=0.9508 → PASS`); 52810260896 (fa4c965b59), 52812797354 (b8fcac2afb), 52863553585 (62a2ddbdfd), 52876307122 (641d0eda3d): ta sama linia FAIL 0.8906, high PASS 0.9508. Zgodne z tabelą K1 w 10-operator-r1.md.
  - Wszystkie 23 przebiegi `failure` będące potomkami 2fd3147c23 (`git merge-base --is-ancestor`) zweryfikowane logami: w każdym `zloze_sol@16,7#1 ... SSIM=0.8906 → FAIL`. Potomkowie 2fd w 200 przebiegach: 25 (23 failure, 2 queued), zgodnie z 14-operator-r2.md pkt 4. Zielonego potomka 2fd brak.
  - Pierwszy czerwony z map_flat (zweryfikowany logiem): 52797676411 (2026-12-30 17:01:06Z, 76a9f610dd). Ostatni zielony na linii wip: 52791791103 (e1ca975238, 16:28:17Z; najnowszy success na wip w 200 przebiegach). PASS.
  - Uwaga: pierwszy czerwony i ostatni zielony dotyczą CI-testowanych commitów; pozostałe commity zakresu nie mają przebiegu (patrz K2).
- K2 (zakres i wskazanie commita):
  - Ancestry zweryfikowane: e1ca975238 nie jest przodkiem 2fd3147c23; 2fd3147c23, 76a9f610dd, e1ca975238 są przodkami fa4c965b59; 2fd jest przodkiem 6910d8b446 i 7305ff1d43.
  - Zakres e1ca975238..76a9f610dd: 11 commitów (7 nie-merge), 13 plików; scena-powiązane: 6 plików renderera (+765/−35) i workflow (+7/−3).
  - 2fd3147c23 (weryfikacja `git show --stat` i `git show 2b52f8e7e5:` ): dodaje map_flat/map_flattened/map_hills/map_mountains (+401 w catalog.rs), 2b52f8e7e5 nie zawiera map_flat. Medium: `WEB_COMPARE_SCENES: all` w 2b52 i 2fd (linia 200), więc 2fd nie zmienia listy medium, tylko wprowadza scenę do zbioru `all`. Potwierdzone.
  - Przebieg CI na 2fd3147c23 nie występuje w 200 przebiegach. Pięć pośrednich commitów zakresu (bac198b6bf, a9a02cdab5, df08a153c3, 8ba21a0e18, cbc194b783) też bez przebiegu. 76a9f610dd jest pierwszym czerwonym CI-testowanym commitem z tą sceną.
  - `git diff --stat cbc194b783 76a9f610dd -- rust-port` jest pusty: potwierdzone.
  - Brak lokalnego odtworzenia (tools/web_compare). W R2 (14-operator-r2.md) brak powodu niewykonania; R1 podawała budżet i dysk wspólny. Wskazanego commita z dowodem nie ma.
  - Wip e1ca975238..fa4c965b59: 29 commitów (23 nie-merge, 6 merge), 92b272394a (merge, rodzice fc3ddfba4d i 76a9f610dd) bez przebiegu CI (0 trafień w liście). Potwierdzone.
- K3 (stan wip i WNIOSEK):
  - `git ls-remote origin rust-port-wip/civ3-claude-20261220` = 7305ff1d43958e6db37b170a8ca1bd18bc63b31d. fa4c965b59 jest przodkiem 7305ff1d43; między nimi 245 commitów (potwierdzone `rev-list --count`). Potwierdzone.
  - Ostatni przebieg wip: 62a2ddbdfd (failure, 23:38Z); 6910d8b446 i 7305ff1d43 bez przebiegu w 200.
  - WNIOSEK.md: patrz ustalenia 1–2 (nieaktualny, brak aktualnego stanu wip).
- Ponadto zweryfikowano: `.github/workflows/rust-renderer.yml` na 2518b8b8f0 nie ma komentarza o 0.9149 pod numerem linii 278–280 (w 2fd jest na linii 280; na HEAD na linii 366). Odnośnik w raporcie dotyczy 2fd, więc jest poprawny jako odniesienie do 2fd.
BLOKADY: Brak lokalnego odtworzenia (K2) bez aktualnego powodu w tej rundzie. Mechanizm przyczynowy nieustalony. Commit przekraczający próg nie został wskazany (zakres 2fd..76a9f610dd bez CI na pośrednich commitach).
RUNDY: 2/10. Ta ocena: runda 2 (ocenia commit 2518b8b8f0). Poprzednia ocena Evaluatora: 11-evaluator-r1.md (FAIL, runda 1).
NASTĘPNY KROK: Operator poprawia w tym samym ID, bez zmian kodu (ustalenia 1–4 poniżej), potem Evaluator r3 i Final Control. Lokalne odtworzenie (WEB_COMPARE_SCENES=map_flat na 2b52f8e7e5 i 2fd3147c23) pozostaje jedyną drogą do dowodu przyczyny, jeśli D1 go wymaga.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [ważne, K3 / WNIOSEK.md, bullet 2] Liczba czerwonych przebiegów jest nieaktualna i sprzeczna z 14-operator-r2.md pkt 4: WNIOSEK.md mówi „Wszystkie 21 czerwone przebiegi z tą sceną mają ten commit w historii”. Aktualny pomiar: 23 failure będące potomkami 2fd3147c23 (wszystkie 23 z logiem `zloze_sol@16,7#1 SSIM=0.8906 → FAIL`). Oczekiwana poprawka: zaktualizować liczbę do 23 z podaniem, że to migawka z chwili pomiaru (lub podać przedział i datę), i powiązać z tabelą w 10-operator-r1.md albo 14-operator-r2.md.

2. [ważne, K3 / WNIOSEK.md] WNIOSEK.md nie zawiera stanu aktualnego wip, który K3 wymaga („stan na aktualnym wip”). Jedyna wzmianka to „Wip civ3: e1ca975238..fa4c965b59 zawiera integrację 92b272394a”. Oczekiwana poprawka: dopisać punkt: origin/rust-port-wip/civ3-claude-20261220 = 7305ff1d43 (fa4c965b59 przodkiem, 245 commitów później); ostatni przebieg wip 62a2ddbdfd (failure); ostatni zielony wip e1ca975238 (52791791103); 6910d8b446 i 7305ff1d43 bez przebiegu w 200 ostatnich.

3. [ważne, K2 / 14-operator-r2.md, BLOKADY i GOAL] Brak aktualnego powodu, dla którego nie wykonano lokalnego odtworzenia, i brak wskazanego commita z dowodem. R2 pisze „brak blokad technicznych” i „nie było częścią ustaleń 1–6”, co nie jest powodem z K2. Oczekiwana poprawka: jednoznacznie napisać „nie ustalono commita przekraczającego próg” z powodem (np. budżet i dysk wspólny, jak w 10-operator-r1.md BLOKADY pkt 1), albo wykonać odtworzenie na 2b52f8e7e5 i 2fd3147c23 (usuwając target po bramce).

4. [ważne, traceability / 14-operator-r2.md, GOAL i RUNDY] Raport twierdzi „ustalenia Final Control 1–6, opisane wyżej” oraz „naprawia wszystkie 6 pozycji”, ale w pliku nie ma ich opisu ani mapowania pozycja → miejsce naprawy. Commit R2 zmienia tylko 14-operator-r2.md, a pkt 6 raportu przyznaje, że 10-operator-r1.md, 12-obrona-r1.md i WNIOSEK.md nie były czytane w tej rundzie. Oczekiwana poprawka: dopisać listę 6 ustaleń z numerami i dla każdego wskazać, gdzie i jak naprawiono (plik:sekcja); jeśli naprawa dotyczy plików, których operator nie czytał, przeczytać je i zweryfikować przed deklaracją „naprawiono”.

5. [nit, 10-operator-r1.md, K2 opis zakresu] Liczby „7 plików związanych ze sceną (+765/−35)” dotyczą sześciu plików renderera. Z plikiem workflow (+7/−3) siedem plików daje +772/−38. Oczekiwana poprawka: rozdzielić: „6 plików renderera +765/−35; plus workflow +7/−3”.

6. [nit, do odnotowania] Liczba przebiegów w tabelach jest migawką (14-operator-r2.md pkt 4 to już uznaje). Stwierdzenia „nie ma zielonego potomka 2fd” i „23 czerwone” są zweryfikowane dla chwili 2026-12-31 (wszystkie 200 przebiegów pobrane tego dnia). Bez zmian kodu.

## Co jest zgodne z dispatchem

- K4: allowlista zachowana, `git diff --check` czyste, bez zmian w gra/, kodzie, progach i workflow.
- K1: tabela przebiegów i logi kluczowe zgodne; pierwszy czerwony (52797676411) i ostatni zielony na wip (52791791103) zweryfikowane logami.
- Reguła anty-samooszukiwania zachowana: mechanizm oznaczony jako NIEPOTWIERDZONY w WNIOSEK.md i 14-operator-r2.md.
- DEPLOY/PUSH: NIE WYKONANO; brak merge, PR, push.
- Worktree oceny (`eval-MAP-FLAT-ODCZYT-20261231-r2`) usunięty po weryfikacji; Cargo i build nie były uruchamiane.
