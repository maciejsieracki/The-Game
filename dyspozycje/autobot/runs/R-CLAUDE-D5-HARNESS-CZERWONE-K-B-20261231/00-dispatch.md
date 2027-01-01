# 00-dispatch — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 741eb94f04
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hkb, gałąź claude-wip/d5-hkb

## GOAL
Poz. 145: to samo co 144 dla run-k06a..k09b i run-tile-yield (czerwone na liście wyjątków dom-harness). Wzór z poz. 144 (gałąź claude-d5-hka-fc): pin z kroku K-series (9b019a7d8) tam, gdzie port jest już repinowany; różnic zachowania/tekstu portu wobec web nie ukrywać.

## KRYTERIA
K1: lista z przyczyną (plik:linia). K2: naprawione wpięte w CI i bez wyjątku, mutacja czerwieni. K3: npm run check, tools tests, actionlint, git diff --check. Bez npm run build/dev w gra/.

## ALLOWLISTA
src-tauri/frontend-v2/{tools/**,package.json}, .github/workflows/frontend-v2.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek D5 (po r1), runda 2
Decyzja orkiestratora (zasada 13): różnice tekstu/zachowania portu wobec web poprawiać 1:1 jak w webie przy pinie (07d2fbd72 / pin harnessu 9b019a7d8), bez pytania. Allowlista rozszerzona o src-tauri/frontend-v2/src/ui/cityPanel/** i locales/** (teksty PL 1:1 jak web; klucze EN dopisać). Napraw k06b, k07b, k08c-praca, k08d-handel, k08d-wealth, k08e, k09a; dopisz mutacje dla k06a-wiring i k08c-owned oraz domknij k07a. Oczekiwań harnessów nie zmieniać. Czego nie da się bez zmiany silnika/mostu: opisać.

## Dopisek r3 (rozstrzygnięcie techniczne D5, po DECISION_REQUIRED z r2)
Zatwierdzone wcześniej odstępstwa i18n portu od weba (nazwy z kodu, odmiana liczebników, numer B2-Q12, rejestr odstępstw i ich testy) ZOSTAJĄ. Zasada „1:1 jak web” dotyczy różnic, które nie są zarejestrowanym odstępstwem.
- Commit a9437b6658 cofnąć w części łamiącej te polityki (nowy commit, bez przepisywania historii); poprawki portu niełamiące polityk zostają.
- Harnessy porównują z pinem po zastosowaniu jawnej tabeli odstępstw (wzór: tools/dom-harness/k08d-subs.mjs). Każdy wpis tabeli wskazuje istniejące odstępstwo (rejestr/test, plik:linia). Bez wpisów „bo się różni”; nie wolno maskować różnic spoza rejestru.
- K: tools/*.test.mjs 0 fail, wszystkie wpięte harnessy K-series EXIT 0, mutacja tekstu objętego tabelą i spoza tabeli czerwieni.
- Niedomknięte mutacje k08c-literals: domknąć albo nazwać każdy przeżywający mutant z powodem.

## Dopisek r5 (rozstrzygnięcie techniczne D5, po DECISION_REQUIRED z r4)
To kontrakt testu, nie decyzja produktowa: tabela odstępstw może obejmować szablony Fluent ze zmiennymi i odmianą.
- Źródłem jest istniejący rejestr tools/i18n-web-divergence.json (klucz, value, webValue, selectors). Harness buduje z niego oczekiwanie: renderuje webValue i value tym samym zestawem zmiennych (lub dopasowuje wzorzec, w którym tylko pola { $x } są wolne i muszą być równe po obu stronach). Żadnych ręcznych regexów łapiących dowolny tekst, żadnych wpisów spoza rejestru.
- Różnica niewynikająca z rejestru nadal czerwieni. Jeśli to prawdziwa różnica portu od weba (przy pinie), popraw port 1:1.
- K: k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin EXIT 0 i wpięte w CI; mutacja liczby, zmiennej i tekstu poza rejestrem czerwieni; tools/*.test.mjs 0 fail.

## Dopisek r6 (rozstrzygnięcie D5, po DECISION_REQUIRED z r5)
Wariant (a): różnice w karcie wealth, które wynikają z decyzji właściciela z poz. 44 (wariant B: zapis z kodu zastąpiony zwykłymi słowami, np. „+=”, „−=”, „×=”, „cap”, „rownowaga(W)”), dostają wpisy w tools/i18n-web-divergence.json z tą decyzją w polu reason. Tekstów portu nie zmieniać, bramki KBLOK nie przepinać.
- Każda różnica klasyfikowana osobno (plik:linia port i pin). Różnicy, której poz. 44 ani inne zatwierdzone odstępstwo nie tłumaczy, nie wpisywać do rejestru: popraw port 1:1, a jeśli blokuje to bramka, nazwij ją.
- K: run-k08d-wealth-pin EXIT 0 i wpięty w CI; tools/*.test.mjs 0 fail; mutacja spoza rejestru czerwieni.

## Dopisek r9 (rozstrzygnięcie D5 spraw z r7/r8; dla Final Control)
1. „Procent równowagi”: to zastosowanie decyzji właściciela D5-41 → D5-44 wariant B (REJESTR-RUST.md:4233: nazwy z kodu → zwykłe słowa). Tekst wszedł na wip w D5-44 po FC i nie jest zmieniany w tym temacie. Nie wymaga nowej decyzji.
2. 19 przeżyć k08c-owned z nazwanym powodem spełnia kryterium „domknąć albo nazwać”; domykanie wektorami to osobna pozycja 189.
3. Punkty 4 i 5 z r8 są nieblokujące i zaakceptowane (mutacje poza CI to poz. 112 HARNESS-MUTACJE-CI).
