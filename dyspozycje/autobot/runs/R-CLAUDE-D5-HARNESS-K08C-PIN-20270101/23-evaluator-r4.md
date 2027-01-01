# 23-evaluator-r4 — R-CLAUDE-D5-HARNESS-K08C-PIN-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-PIN-20270101
GOAL: Poz. 205: harness run-k08c nie uruchamia się na dostępnych pinach (uwaga FC kodh): przywrócić go na pin web 07d2fbd72. Zakres rozstrzygnięty w dopisku rundy 4 (wariant B): zielone trzy harnessy (wiring, praca-pin, podzial-pin) na 07d2fbd72 i 9b019a7d8; owned-purchase zostaje na 9b019a7d8.
ZMIANY/COMMIT: oceniany commit f96e11e74d905c6aad40db5d7624944ec6a92c9a (gałąź claude-wip/d5-k8cp). Względem bazy 2e961d752e: pliki kodu tylko w src-tauri/frontend-v2/tools/dom-harness/ (pin-relocate.mjs nowy; run-k08c-wiring, -praca-pin, -podzial-pin, -owned-purchase-pin zmienione), plus katalog runu (00-dispatch, 10/14/18-operator). Kod był już w 900e2ec0cf; f96e11e dodaje tylko 3 linie dopisku do dispatchu. Zakres zgodny z allowlistą; src/, src-tauri/src, gra/, .github/ nietknięte. Diff check czysty.
TESTY:
- K1 (odtworzenie na bazie 2e961d752e, pin 07d2fbd72, mierzone przeze mnie): wiring rc=1 27/28 (zakres MIN/MAX w game/cities.ts); praca-pin rc=2 BLAD-HARNESU zakres buildPracaDetailCard 5040-5112; podzial-pin rc=2 zakres renderPodzialPracy 5212-5288; owned-purchase rc=2 zakres renderBuildingsOwned 9504-9575.
- Na f96e11e, pin 07d2fbd72: wiring rc=0 28/28; praca-pin rc=0 26/26; podzial-pin rc=0 20/20; owned-purchase rc=2 (zakres 9504-9575 nie pasuje; funkcja na pinie ma 9711-9783, zmiana długości o 1 linię, czerwony check zgodnie z projektem). Owned na 07d2fbd72 pozostaje czerwony, co mieści się w zakresie wariantu B.
- Na f96e11e, pin 9b019a7d8 (CI): wiring 28/28, praca 26/26, podzial 20/20, owned-purchase 61/61, wszystkie rc=0. Zgodne z CI (repin-ui3-9b019a7d, .github nietknięte).
- node --test tools/dom-harness/*.test.mjs: 101/101 zielone (brak testu dla pin-relocate.mjs).
- Mutanty na 07d2fbd72: mutate-k08c-podzial 10/10 ZABITA rc=0; mutate-k08c-wiring 13/14 ZABITA, BLAD-MUTANTA order-stored-dropped (wystąpień=0), rc=1; mutate-k08c-literals --batch praca na 9b019a7d8: wszystkie ZABITA.
- Kontrola negatywna pin-relocate (ręcznie): przesunięcie OK; zmiana długości -> okEnd=false; brak literału -> okStart=false; duplikat literału przy zapisanej linii -> okStart=true (patrz finding 3).
- Bramka języka: tools/i18n/check-new-code-en.mjs --base 2e961d752e --head f96e11e: 0 trafień, 87 linii w zakresie.
- git diff --check 2e961d752e..f96e11e: czysto (rc=0).
- Nie uruchamiano cargo ani Tauri (zgodnie z dispatchem, zmiany tylko w JS/harnessie).

BLOKADY: brak blokad technicznych. Jedna luka w K2 (finding 1), do naprawy w allowliście tools/**.

RUNDY: 4/10. Runda 4 nie ma własnego raportu operatora w branchu (brak 22-operator-r4.md, f96e11e zmienia wyłącznie dispatch). Ocena dotyczy stanu kodu z 900e2ec0cf, który spełnia zakres wariantu B.

NASTĘPNY KROK: Operator (runda 5) naprawia finding 1 i 2-5 w allowliście, ta sama gałąź i ID; następnie Evaluator i Final Control. Po naprawie wymagane: mutate-k08c-wiring 14/14 ZABITA na 07d2fbd72 i 9b019a7d8; node --test zielone.

DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (do naprawy)

1. tools/dom-harness/mutate-k08c-wiring.mjs:38 — mutant `order-stored-dropped` szuka literału `stored: ext.podzialPracy ?? ext.podziałPracy ?? null,`, którego nie ma w src/controller/k08cWiring.ts (aktualnie linia 115: `stored: readStoredPodzialPracy(city),`). Skutek: BLAD-MUTANTA (wystąpień=0), suita 13/14, rc=1. Problem jest sprzed tematu (ani mutant, ani src nie zmieniono w diffie), ale kryterium K2 „mutanty nadal czerwienieją” nie jest spełnione. Poprawka: przepiąć mutanta na `stored: readStoredPodzialPracy(city),` -> `stored: null,` i potwierdzić 14/14 ZABITA na 07d2fbd72 i 9b019a7d8.
2. tools/dom-harness/pin-relocate.mjs:28-31 — komentarz mówi, że literał ma wystąpić dokładnie raz, ale gdy literał stoi na zapisanej linii, funkcja akceptuje go bez sprawdzenia duplikatów (kontrola ręczna: duplikat -> okStart=true). Poprawka: sprawdzić unikalność przed skrótem albo poprawić komentarz.
3. tools/dom-harness/run-k08c-wiring.mjs:58-59 — `indexOf` zwraca pierwsze wystąpienie bez kontroli unikalności MIN/MAX. Poprawka: wymagać dokładnie jednego wystąpienia (nit).
4. tools/dom-harness/pin-relocate.mjs (cały plik) — brak testu jednostkowego; node --test nie pokrywa relocateRange/anchorLine. Poprawka: dodać pin-relocate.test.mjs z przypadkami: przesunięcie, bez przesunięcia, duplikat, zmiana długości, brak literału, kotwica wewnątrz/poza zakresem.
5. dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-PIN-20270101/ — brak raportu operatora rundy 4 (22-operator-r4.md) w oceniany commicie; licznik rund i zmiany rundy 4 nie są udokumentowane. Poprawka: operator rundy 5 dopisuje raport rundy 4 z pomiarami PRZED/PO.

Zaakceptowane odstępstwo (nie ustalenie): owned-purchase na 07d2fbd72 czerwony (rc=2) — zgodnie z rozstrzygnięciem wariantu B w 00-dispatch.md (owned zostaje na 9b019a7d8 do wiringu src/controller, przekazany D3).
