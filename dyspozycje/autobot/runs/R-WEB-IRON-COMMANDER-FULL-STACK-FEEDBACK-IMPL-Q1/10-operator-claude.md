# 10-operator-claude — R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (prezentacja: przycisk „Rekrutuj” generała, karta generała, toast; reguły zakupu i narodzin bez zmian)
TEMAT: R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 (decyzja Q48=A)
GOAL: gdy pole stolicy jest pełne, gracz wie dlaczego zakup nie jest możliwy albo dlaczego opłacony generał czeka; reguły zakupu i narodzin nietknięte.
ZMIANY/COMMIT: baza 269a985da (origin/main, FALA 954). Kod: gra/src/game/generals.ts (5 czystych funkcji komunikatów/decyzji), gra/src/main.ts (oferta generała w stolicy: disabledReason + stackWaitNote; toast po zakupie w obu konfiguracjach configureCityPanel), gra/src/ui/cityPanel.ts (wyświetlenie stackWaitNote pod kartą generała). Testy: gra/tools/iron-commander-stack-wait-test.cjs (czysta logika + straznik źródła), gra/tools/iron-commander-stack-wait-live-test.cjs (Chromium). Brak zmian w gra/data, regułach zakupu, narodzin, limitach. Commit: patrz sekcja DEPLOY/PUSH (SHA w polu sha zwrotki).

## Zmiany
- Przycisk „Rekrutuj” generała: gdy pole stolicy ma 0 wolnych miejsc (500 jednostek), przycisk jest wyszarzony, a tooltip podaje przyczynę: „Pole stolicy jest pełne (500 jednostek) — zakup generała możliwy, gdy zwolni się miejsce w stosie”. Zakup przy pełnym stosie był już odrzucany przed opłatą (hexHasRoomFor w purchaseRecruitmentUnit); zmiana tylko pokazuje to graczowi.
- Opłacony generał w kolejce stolicy, gdy pole stolicy jest pełne: stały komunikat pod kartą generała („Generał czeka na wolne miejsce w stolicy — pole jest pełne (500 jednostek). Narodziny wstrzymane do zwolnienia miejsca.”). Znika, gdy generał się urodzi (kolejka pusta albo wolne miejsce).
- Zakup generała, po którym pole stolicy ma co najwyżej 1 wolne miejsce: jednorazowy toast „Generał zamówiony. Jeśli stos w stolicy się zapełni, generał będzie czekał na wolne miejsce.”
- Narodziny generała (zachowanie gry): bez zmian. Wstrzymanie przy pełnym stosie (R-WEB-ARMY-STACK-LIMIT-Q1) i limit 3 generałów nietknięte.

## Decyzja wariantu (z kodu)
Wybrany wariant A z Q48 (pokaż przyczynę i czekaj). Przycisk wyszarzony przy pełnym stosie PRZED zakupem (zgodnie z istniejącą odmową), aktywny z ostrzeżeniem przy 1 wolnym miejscu po zakupie. Nie wybrano B (zmiana reguły zakupu) ani C (zmiana reguły narodzin), bo są poza zakresem allowlisty.

## TESTY
- npx tsc --noEmit (gra/): EXIT 0 (po ostatniej edycji).
- logic-test: 213 PASS / 0 FAIL (EXIT 0).
- tech-tree-test: 20 pass, 0 fail.
- research-test: 33/33.
- combat-test: 6/6.
- unit-power-test: 6 pass / 0 fail; unit-power-sort-test: 13 pass / 0 fail.
- unit-replace-archer-slinger-test: 51 OK / 0 FAIL (pozostałe unit-replace: EXIT 0).
- generals-limit-invariant-test: ALL PASS (EXIT 0).
- iron-commander-stack-wait-test (nowy, czysty + straznik źródła): ALL PASS (15/15).
  Mutacja: usunięcie powodu przycisku (`: freeSlots <= 0 ? generalStackFullReason(...)`) -> B2 FAIL, FAILUES 1; przywrócenie -> ALL PASS.
- iron-commander-stack-wait-live-test (nowy, Chromium headless, bundle vite z tego worktree, era 3, Praca 100, zasoby maks.): ALL PASS (12/12):
  (i) stos 500 przed zakupem: zakup odrzucony, kolejka 0 -> PASS; przycisk wyszarzony z powodem -> PASS; brak errorów strony -> PASS.
  (ii) stos 499: zakup przyjęty (kolejka 0 -> 1) -> PASS; toast „Generał zamówiony…” po zakupie -> PASS; po dopełnieniu stosu do 500 i 3 próbach końca tury (odczyty numeru tury 2,2,3 — jedna próba nie przesunęła tury; przyczyna blokady nie zbadana, NIE_ZMIERZONO) generał nie rodzi się (żywi 0 -> 0, kolejka 1) -> PASS; stały komunikat w karcie -> PASS; brak errorów -> PASS.
  (iii) stos 30: zakup przyjęty, brak toasta o czekaniu -> PASS; generał rodzi się (żywi 0 -> 1) -> PASS; brak stałego komunikatu -> PASS; brak errorów -> PASS.
- generals-purchase-runtime-test, ai-general-war-campaign-live-test: TimeoutError / brak bundla w tym środowisku — NIE_ZMIERZONO (testy live z własnym vite-configiem, nie uruchomione do końca).
- army-panel-general-label-multiselect-test: błąd esbuild „No loader configured for .svg?raw” w src/ui/icons/brandAssets.ts (plik nietknięty tym tematem) — środowiskowe/przedistniejące, NIE_ZMIERZONO na bazie.
- general-quick-follow-action-test: 1 asercja źródłowa FAIL („production HUD handler delegates…”); łańcuch sprawdzanych ciągów w main.ts jest identyczny w bazie i po zmianie (liczba trafień 4 = 4), więc ta asercja nie zależy od tego tematu — przedistniejąca (pełny przebieg na bazie: NIE_ZMIERZONO).

## Dowód czerwony/zielony (live)
Na bazie NIE_ZMIERZONO: nie zbudowano bundla bazowego (brak osobnego checkoutu). Oczekiwany wynik z kodu: na bazie brak reason/toast/note -> (i) przycisk bez powodu, (ii) brak toasta i komunikatu -> FAIL. Potwierdzone mutacją statycznej części (B2) i zmianami w DOM w teście live (zielony po zmianie).

## BLOKADY
Brak blokujących. Nie zmierzono: zniknięcie komunikatu po narodzinach (scenariusz ii z zwolnieniem miejsca) — brak API do usunięcia jednostki w hooku; poziomy trudności/kosztów (poziom maksymalny: era 3, Praca 100, zasoby 1 000 000 — jak w IRONBIRTH; Trudny/Koszty x4 nie ustawiane, bo wpływa tylko na koszt zakupu, nie na tekst komunikatu; NIE_ZMIERZONO).

## UWAGI-DLA-ORKIESTRATORA
1. Drugi blok `configureCityPanel` w main.ts (ok. linii 50954+, onPurchaseGeneral) ma tę samą logikę toastu; zmieniony w obu miejscach, bo wygląda na efektywną konfigurację. Warto rozważyć deduplikację (osobny temat, poza zakresem).
2. W trakcie sweepu testów (`tools/*general*`, `tools/*recruit*`) testy zapisują zrzuty PNG do dyspozycje/... i plik tools/.empire-recruit-all-bundle.js — przywrócono PNG i usunięto plik; nie są częścią commita.
3. Zadanie w Q48: „po zwolnieniu miejsca generał się rodzi i komunikat znika” — NIE_ZMIERZONO (patrz BLOKADY).
4. Przy pełnym stosie przycisk jest wyszarzony także przed kolejką: to zmiana wyglądu, nie reguły; ewentualne pytanie ABC o wariant (aktywny z ostrzeżeniem vs wyszarzony) jest otwarte, jeśli właściciel woli inaczej.

RUNDY: 2/5 (runda 1 poprzedni operator; ta runda — implementacja + testy)
NASTĘPNY KROK: Evaluator (testy statyczne i live, mutacja, zgodność z allowlistą), potem Obrona i Final Control.
DEPLOY/PUSH: NIE WYKONANO
