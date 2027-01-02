# 13 Final Control r1 — R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyć czas kroków Chromium w workflow frontend-v2 i zaproponować podział bez utraty testów. Tylko raport, bez zmiany workflow.
ZMIANY/COMMIT: Oceniany stan: 66df2bf8ad (gałąź claude-wip/d5-czch; 3 commity ponad baza f94577c20f, wszystkie w katalogu runu). Zakres poza allowlistą: pusty (`git diff --name-only f94577c20f 66df2bf8ad` bez katalogu runu). Ten raport to nowy plik nieśledzony w katalogu runu worktree wt-czch. Brak commita, brak zmian w gra/, brak push/PR/merge.

## Zarzuty (numer = numer zarzutu; odpowiedzi brak, więc każdy zarzut liczony jako PRZYJMUJĘ)

1. NAPRAW (wada była, w 66df2bf8ad już usunięta). Zdanie „w tym push i pull_request” nie występuje w 10-operator-r1.md. Obecny tekst (linia 9) jest zgodny z danymi: 482/482 przebiegów to push. API potwierdza, że w oknie 2026-12-20T15:17Z–2027-01-01T22:53Z nie ma przebiegu pull_request.
2. NAPRAW (usunięta). Zwrot „ze wszystkimi krokami zakończonymi success” zniknął. Tekst mówi o 60 ostatnich zielonych przebiegach (od 53212311461 do 52966225032) i podaje n przy krokach z n<60. Sprawdzone.
3. NAPRAW (usunięta). Obecny tekst (linia 31): ok. 73 % to dwa kroki repin; mediana sumy obu kroków per przebieg 296,5 s z 405 s = 73,2 %. Arytmetyka zgodna. Konwencja sumy (brak kroku = 0) jest nieopisana, patrz C.
4. NAPRAW (usunięta). Jest jawne „Wymóg CPU user z dispatchu: NIESPEŁNIONY” z powodem i drogą dostarczenia w osobnym temacie (BLOKADY, linia 73). Potwierdzone, że API jobs zwraca tylko started_at/completed_at.
5. NAPRAW (usunięta). 117 s to mediana sumy czterech kroków per przebieg (max 140 s), 119 s to suma median. Oba podane z wyjaśnieniem. Szacunki P1/P2 oznaczone jako orientacyjne. Sprawdzone.

## Tabela K1 (kryteria z dispatchu, pomiar na 66df2bf8ad)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a lista przebiegów (id, SHA, data, wynik) | 20-dane-przebiegi-frontend-v2.tsv: 482 wiersze z id, sha, data, wynik. `gh api repos/maciejsieracki/The-Game/actions/workflows/461483931/runs` (paginacja, created >= 2026-12-20T15:17:00Z): 483 przebiegi: 482 w oknie raportu (ID zgodne z TSV) i 1 po oknie (53221978386, 2027-01-02T00:19Z, in progress) | spełnione |
| K1b czasy kroków z gh api REST | `gh api repos/.../actions/runs/{id}/jobs` dla 60 ostatnich zielonych: 60/60 odpowiedzi. Odtworzono n, medianę i maksimum dla każdego kroku Chromium (tabela poniżej) | spełnione |
| K1c tylko odczyt, bez rerunów | Wszystkie wywołania to GET. Brak rerunów w tym temacie. W API jest przebieg 51383652786 z run_attempt=2 (2026-12-23, failure), sprzed tematu, poza zieloną próbką, bez wpływu na liczby (E) | spełnione |
| K1d anulowane/czerwone oznaczone | TSV: 13 cancelled, 81 failure w kolumnie wynik; API: success 388, failure 81, cancelled 13 | spełnione |
| K2a tabela mediana/maks na krok Chromium | Odtworzono (s, n, mediana/maks): Playwright 60, 22/213; tile-yield 51, 2/4; gpu3d 60, 30/31; mapa 168x120 60, 6/8; newgame 60, 81/102; repin ui2c/ui3b/ui3c/ui3d 58, 297,5/325; repin ui2a/ui2e/ui2g/ui3a/ui3e 6, 83/89 | spełnione |
| K2b propozycja podziału z czasem ściany i kosztem minut | Przeliczono: P1 A=46+374=420, B=46+22+117=185, C=46+22+298=366, wall 420 (-50 % względem 838), suma 971 (+133 s). Wariant z pinami: 440 / 1119. P2: A=286, B=319, C=366. Arytmetyka zgodna; szacunki orientacyjne (sumy median), patrz A | spełnione |
| K2c lista kroków w propozycji = lista dziś | `frontend-v2.yml` (commit 66df2bf8ad): 28 nazwanych kroków (`- name:`). Ręcznie sprawdzono, że każdy z 28 występuje w co najmniej jednym jobie P1 (A: 19, B: 11, C: 8 pozycji, z nakładkami na probe/kontrole). Twierdzenie o pustym „diff” nie jest odtwarzalne, patrz D | spełnione (pokrycie 28/28 potwierdzone przeze mnie) |
| K3a zmiany tylko w katalogu runu | `git diff --name-only f94577c20f 66df2bf8ad` poza katalogiem runu: pusto | spełnione |
| K3b git diff --check czysty | `git diff --check f94577c20f 66df2bf8ad`: czysto | spełnione |

Kryterium niemierzalne w tym temacie (wymienione osobno):
- Czas CPU (user) z polecenia dispatchu „podawaj też czas CPU (user)”. Nie da się zmierzyć bez rerunów, które są zakazane. Odpowiedź API jobs zawiera tylko started_at i completed_at. Operator oznaczył to jako NIESPEŁNIONE z podaniem powodu i drogi dostarczenia w osobnym temacie. Nie jest to pomiar wykonany w tym temacie.

Bramki procedury:
- `tools/i18n/check-new-code-en.mjs --base f94577c20f --head HEAD`: 0 trafień, rc=0.

## Ustalenia do naprawy (poza zarzutami; wymagają rundy 2 Obrony)

A. (ważne dla tabeli) Wiersz „Setup (checkout, setup-node, npm ci) | 3 | 46 | 64” w 10-operator-r1.md. Dla kroków o nazwach „Run actions/checkout”, „Run actions/setup-node” i „Instalacja zaleznosci frontendu” w 60 zielonych przebiegach (suma per przebieg) wychodzi mediana 43 s i maksimum 61 s. Wartości 46/64 odtwarzają się tylko po dołączeniu „Set up job” i kroków Post (45,5 / 64). Poprawka: podać 43/61, albo zdefiniować grupę jawnie i podać odpowiadającą wartość. Przeliczyć szacunki A/B/C (A ≈ 417 zamiast 420, B i C o ok. 3 s mniej). Orientacyjnie.
B. (nit) „Cały job ... maks 1133”. Span (min start do max koniec wszystkich kroków) dla 60 zielonych: mediana 837,5 (zgodne z 838), maksimum 1134 s (przebieg 52990176130). Poprawka: 1134 albo jawna definicja spanu.
C. (nit) Konwencja sum nie jest opisana. Dla „Chromium gra” (117/140), repin (296,5) i „Suma kroków Chromium” (405/458) brakujący krok liczony jest jako 0 (tile-yield n=51, repin ui2a-grupa n=6). Tylko tak wartości się odtwarzają. Poprawka: jedno zdanie w opisie tabeli.
D. (nit) Zdanie w sekcji „Propozycja podziału”: „sprawdzono poleceniem ... diff po posortowaniu: brak różnic”. Nazwy w propozycji są skrócone (np. „Instalacja zależności” vs „Instalacja zaleznosci frontendu”), więc dosłowny diff nie byłby pusty, a wyjścia polecenia nie ma w raporcie. Poprawka: opisać sprawdzenie pokrycia (28/28) albo pokazać mapowanie nazw.
E. (nit) Źródło danych: dopisać, że w oknie jest przebieg 51383652786 z run_attempt=2 (rerun sprzed tematu, failure, poza próbką zielonych, bez wpływu na liczby) oraz że przebieg 53221978386 (2027-01-02T00:19Z) leży poza oknem.

Wszystkie liczby tabeli poza A–C odtworzono bez różnic. Nie czytałem katalogu raportów poza wytworem tego tematu.

## Werdykt

PASS-WITH-NOTES. Pięć zarzutów jest już usuniętych w 66df2bf8ad i sprawdzonych. Pozostaje jedna nieścisła wartość w tabeli (A) i cztery drobne uwagi (B–E). Nie wymagają zmiany zakresu; wymagają poprawki opisu przed integracją, więc defenseNeeded=true.

Decyzje dla człowieka (poza tym tematem, nie blokują PASS): wybór wariantu P1 lub P2; osobny temat na pomiar CPU user (po zgodzie właściciela, bez rerunów w tym temacie); zmiany w frontend-v2.yml, web-pins.tsv i skryptach kontroli ścieżek są poza zakresem tego tematu.

RUNDY: 1/10
NASTĘPNY KROK: Obrona r2 poprawia A (obowiązkowo), B–E (opcjonalnie, jako nity); potem ponowna kontrola Final Control na nowym SHA.
DEPLOY/PUSH: NIE WYKONANO
