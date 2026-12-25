# 19-evaluator-r3 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
OCENIANY COMMIT: 516c1428a (claude-wip/d5-en-przeglad-2); baza 772bb221 (zgodna z dispatchem)
WORKTREE EWALUATORA: świeży detached worktree na 516c1428a, usunięty po pracy; w nim `npm ci` (frontend-v2) i cargo z prywatnym CARGO_TARGET_DIR, usunięte.

ZMIANY/COMMIT:
- Ewaluator nic nie zmienił w repo i nic nie commitował. Jedyny nowy plik to ten raport (untracked, w worktree tematu, poza commitem).
- Diff baza→516c1428a: 34 pliki. Allowlista sprawdzona na każdym pliku: locales/en/** (15 plików) OK; locales/pl/ui-empire.ftl (2 klucze, edpl-handel-handel i edpl-budynki-licznik, to P3) OK; visibleMapSvg.ts, empireDetailPanel.ts (P3) OK; testy i manifesty z oczekiwanymi tekstami (page.test.mjs, visibleMapSvg.test.mjs, plural-variants.test.mjs, i18n-plural*.test.mjs, i18n-web-divergence.json, i18n-nazwy-z-kodu.exceptions.json) OK; runs/ OK. Poza allowlistą: 0 plików. Brak zmian w Rust, workflow, gra/ i WERSJE.md.
- r2→r3: zmienione tylko 20-przeglad-r1.tsv i 18-operator-r3.md. Kod i locales bez zmian od f60dcd7dd.

TESTY (własny worktree, wynik ewaluatora):
- git diff --check (baza..516c1428a, bez runs/): RC 0.
- tools/i18n/check-new-code-en.mjs --mode error --base 772bb221: 0 trafień, RC 0.
- npm run typecheck: RC 0. typecheck:harness: RC 0. check: RC 0 (verify-port-completeness bez_wpisu=0). test:i18n: RC 0. harness:i18n: PASS. harness:i18n:mutate: czerwony zgodnie z oczekiwaniem (M32). harness:newgame: RC 0 (nieoczekiwane=0).
- node --test po wszystkich 80 plikach *.test.mjs w src/ i tools/: 735 testów, 734 pass, 0 fail.
- harness:repin-ui2c, ui3b, ui3c, ui3d (web: git archive 9b019a7d8 gra/src gra/data, --web-dir = katalog nadrzędny): wszystkie RC 0, różnic=0.
- cargo test --locked w rust-port/i18n: 6 passed, 0 failed. Uwaga: toolchain 1.100.1 nie jest zainstalowany; użyto stable (cargo 1.97.0).
- Pomiar P1 (tsv vs pliki): 5060 wierszy = 4698 kluczy locales/pl + 362 kluczy locales/en/data.ftl. Brak brakujących i zduplikowanych kluczy. Dla jednowierszowych wartości kolumny PL i EN zgadzają się z plikami (0 rozbieżności). Oceny: dobrze 4952, sztywne 35, zły termin 45, skrót PL w EN 10, błąd sensu 5, błąd odmiany 4, błąd terminu 2, DO DECYZJI 5, OTWARTE 2.
- Próbka anty-samooszukiwanie (reguła z dispatchu): 100 losowych kluczy ocenionych „dobrze” (random.seed 20261224, plik /tmp/claude-0/s/978716030049/scratchpad/eval-r3-work/sample100.tsv). Przeczytałem wszystkie 100 par PL–EN. Znalazłem 0 przeoczonych błędów sensu, urwanych zdań lub złych terminów (próg: więcej niż 5 = FAIL, nie przekroczono). Dwa zauważone problemy dotyczą spójności terminów, nie sensu (patrz ustalenia 1 i 2), ale wiersz 93 z próbki (k04d-zycie-koszt-wyzywienia) jest jednym z przypadków ustalenia 2.
- Pomiar P1 PL z weba: losowe 20 wierszy data.ftl: 15 z 15 prostych etykiet występuje dosłownie w webie (07d2fbd72). 5 wierszy data-matrix-param-* to etykiety składane z części w civ-matrix-semantic.ts; nie sprawdziłem ich składania osobno.
- P3: sprawdzone w kodzie. visibleMapSvg.ts nie ustawia aria-label; main.ts:552 ustawia go przez t('session-map-aria') i odświeża przy redraw. edpl-handel-handel i edpl-budynki-licznik mają selektory po liczbie (…Num), empireDetailPanel.ts przekazuje handelNum i countNum. Klucz edpl-budynki usunięty, bez odwołań w src/ i tools/.
- P4: porównanie zmiennych i znaczników dla zmienionych kluczy EN (baza→HEAD): jedyne różnice to zamierzone (dodany handelNum w edpl-handel-handel; klucz edpl-budynki zastąpiony przez edpl-budynki-licznik). Znaczniki bez zmian.
- P5: słowniczek jest w 16-obrona-r2 §3 (korekty w 18-operator-r3 §2). Dwa wpisy są błędne, patrz ustalenia 1 i 2.

BLOKADY: brak blokad technicznych. Brak zmian w kodzie wymaga poprawek tekstów (ustalenia 1–2), więc wynik to FAIL, a nie BLOCK.

USTALENIA (numerowane, plik:linia, oczekiwana poprawka):

1. [important] Ten sam datum („Koszt nauki” = koszt technologii w punktach) ma w EN dwie nazwy: „Science cost” i „Research cost”.
   - Dowód z kodu i weba: src-tauri/frontend-v2/src/ui/cityPanel/k05b-karty.ts:234 wyświetla `tx('k05b-karty-koszt-badania')` z wartością `t['Koszt nauki']`. Web gra/src/ui/cityPanel.ts:7623 robi to samo z etykietą 'Koszt badania'. Taki sam datum w k05a-fundament.ts:731 i :762 (`tdef['Koszt nauki']`).
   - EN: locales/en/ui-city2.ftl:101 `k05b-karty-koszt-badania = Research cost`; locales/en/ui-city2.ftl (k05a-fundament-koszt-badania) = „research cost”. Pozostałe klucze z tą samą wartością dają „Science cost”: locales/en/ui-cards.ftl (ttvw-koszt-nauki), locales/en/ui-cards2.ftl:116 (tar-koszt-nauki), locales/en/ui-cards.ftl (spr-koszt-nauki-activeowner-pn).
   - Wpis glosariusza 16-obrona-r2 §3 („Koszt badania → Research cost”) oparty jest na rozdzieleniu Badania/Nauka, a dla tego pola nie jest zgodny z kodem.
   - Oczekiwana poprawka: ujednolicić na „Science cost” (EN k05b-karty-koszt-badania i k05a-fundament-koszt-badania, z „science cost” małą literą w zdaniu), poprawić wpis glosariusza i wiersze tsv, a także sprawdzić game-speed („2× research cost”, data.ftl) i zdecydować, czy ta sama nazwa ma tam obowiązywać. Zaktualizować oczekiwane teksty w testach, jeśli któryś je zawiera.

2. [important] PL „Koszt wyżywienia” ma w EN dwie wersje: „Ration cost” i „Food cost at level”, a „Wyżywienie” idzie jako „Food supply”.
   - „Ration cost”: locales/en/ui-city.ftl:430 (k04c-wyzywienie-koszt-wyzywienia), ui-city.ftl (k04d-zycie-koszt-wyzywienia), locales/en/ui-city3.ftl (k08e-karty-a-koszt-wyzywienia) i ui-city3.ftl (k08e-magazyn-koszt-wyzywienia). Te cztery klucze mają identyczny tekst PL.
   - „Food cost at level”: locales/en/ui-city3.ftl (k08e-magazyn-koszt-wyzywienia-przy-poziomie, PL „Koszt wyżywienia przy poziomie”), w tym samym panelu co trzy klucze powyżej.
   - Glosariusz nie ma wpisu dla „Koszt wyżywienia”.
   - Oczekiwana poprawka: jedna nazwa na „Koszt wyżywienia” (np. „Food cost”) we wszystkich pięciu kluczach, z wpisem w glosariuszu. Pozostałe „Wyżywienie ludności → Feeding the population” jest odrębnym pojęciem i może zostać, jeśli zostanie wpisane w glosariusz.

3. [nit] Ewaluator znalazł inną liczbę niż raport 18-operator-r3 §1 (ustalenie 4): raport podaje „Age” w znaczeniu epoki = 4 (korekta z 16). To wynik tylko dla wielkiej litery „Age”, bo użyto `git grep -w Age` (rozróżnia wielkość liter). Bez rozróżniania (`-i`), z pominięciem nazw „Stone/Bronze/Iron Age”, w bazie 772bb221 jest 16 takich wystąpień (AGE, age, Age). W 516c1428a nie ma żadnego pozostałego (sprawdzone grep -iw). Wynik jest poprawny, ale liczba w raporcie i prośba o weryfikację FC powinny zostać poprawione na 16 (bez rozróżniania wielkości liter).

4. [nit] „SP” (zamiast „PN”) nie jest rozwinięte w EN ani w PL, bo nie istnieje definicja „Science points/Punkty Nauki” (grep po locales/en i locales/pl). Dotyczy wielu kluczy (ttvw-pn, edpl-pn-2, shhd-pn i inne). Dla gracza angielskiego to skrót bez wyjaśnienia. Rozważyć jednorazowe rozwinięcie w tooltipie (np. jak PW w dabe-exchange-tooltip) lub zapis „Science points (SP)” w pierwszym wystąpieniu w panelu.

5. [nit] Odmiana przez „(s)” zamiast istniejącego mechanizmu liczby: locales/en/newgame.ftl:35 `ng-epoch-civ-count = { $count } civ(s)`. Klucz dostaje liczbę w `$count`, więc istniejący selektor (`{ $count -> [one] civ *[other] civs }`) był dostępny i nie wymagał zmiany kodu. Dotyczy to też „{""} unit(s)” w locales/en/ui-notices.ftl:15 (cac-garrison-units), gdzie liczba jest poza kluczem; tam „(s)” i wyjątek w tools/i18n-nazwy-z-kodu.exceptions.json są uzasadnione strukturą wywołania, ale wpis w manifeście powinien to mówić. Oczekiwana poprawka: selektor dla ng-epoch-civ-count albo jawne uzasadnienie w raporcie.

6. [nit] Pusty selektor w EN: locales/en/ui-empire.ftl (edpl-handel-handel) ma dwie identyczne gałęzie „from trade”. Działa, ale nie wnosi odmiany. Można zostawić, jeśli P3 wymaga wzorca PL/EN, lecz warto to odnotować w manifeście.

7. [nit] Nazwa testu nie zgadza się z liczbą wierszy: tools/i18n-plural-odmiana.test.mjs, test „K3: zapis liczby bez zmian dla 56 kluczy”, a ROWS ma 57 (assert w K1 to potwierdza). Poprawić nazwę na 57.

8. [nit, pre_existing] Defekty PL poza zakresem P3, oznaczone w tsv jako „dobrze” lub OTWARTE:
   - locales/pl/newgame.ftl:213 `ng-sum-easy = Latwy` (brak ł; w bazie 772bb221 tak samo). Wiersz tsv ma ocenę „dobrze”, więc przegląd PL to przeoczył.
   - ng-city-limit-hint (locales/pl/newgame.ftl): PL zawiera angielski fragment „/ EN: base limit for founded cities …”. Wiersz OTWARTE. Zmiana EN, którą proponuje propozycja w tsv, jest już w locales/en/newgame.ftl, więc status OTWARTE w tsv jest nieaktualny. Do osobnego tematu PL.

ZAKRES NIEWYKONANY: nie uruchamiano harness:repin-ui2d/ui2e/ui2f/ui2a/ui2b/ui2g (nie są w bramkach dispatchu). Pełne bramki zamknięcia (CI po pushu) nie były częścią tej rundy (P7).

RUNDY: 3/5. Poprzedni werdykt: FAIL (Final Control r2, ustalenia 1–4). Ustalenia 1–4 wykonane w rundzie 3 wg Operatora. Ten werdykt: FAIL na podstawie ustaleń 1–2 (sprzeczne z celem: jedno pojęcie, jedna nazwa).

NASTĘPNY KROK: Operator r4 (to samo ID i gałąź) poprawia ustalenia 1–2 (plik:linia jak wyżej), aktualizuje glosariusz, wiersze tsv i testy; nity 3–8 opcjonalnie w tej samej paczce. Potem Obrona r4, Evaluator r4 z nową próbką 100 kluczy, Final Control r4.

DEPLOY/PUSH: NIE WYKONANO
