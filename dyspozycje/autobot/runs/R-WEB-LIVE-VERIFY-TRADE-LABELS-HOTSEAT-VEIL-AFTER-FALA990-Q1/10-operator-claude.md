# R-WEB-LIVE-VERIFY-TRADE-LABELS-HOTSEAT-VEIL-AFTER-FALA990-Q1 — raport Operatora (runda 2/5)

STATUS: BLOCK (L1–L3 NIE ZMIERZONO; blokada B1 wymaga decyzji o haku testowym)
DOMAIN: GAME (weryfikacja na żywo; bez zmian w grze)
TEMAT: R-WEB-LIVE-VERIFY-TRADE-LABELS-HOTSEAT-VEIL-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo w Chromium L1 (lista ofert w oknie negocjacji), L2 (zapis/wczytanie z rudą żelaza i legacy 'ruda'), L3 (zasłona hot-seat po wczytaniu).
BAZA: origin/main 886a4736a (detached), bez zmian kodu gry.
ZMIANY/COMMIT: tylko pliki runu: `pomiary/live-l1.cjs`, `pomiary/probe-audience-owners.cjs`, `pomiary/l1-probe-audiencja-owner3.png`, ten raport. Brak zmian w `gra/src`, brak haka testowego (patrz BLOKADY).

## Wynik tabeli L1–L3

| Pozycja | Oczekiwane | Zmierzone | PNG | Werdykt |
|---|---|---|---|---|
| L1 lista ofert w oknie negocjacji („Umowa wymiany surowców”) | Sól/Koń/Żelazo z ×N także ×0; osobne Ruda miedzi/żelaza/cyny; brak „(hex.zloze=sol)”; „Płytkie morze”; „Polarny” | NIE ZMIERZONO: okno koszyka nie otworzyło się (przycisk akcji 14 zablokowany dla AI, patrz niżej) | `pomiary/l1-probe-audiencja-owner3.png` (pokazuje „Brak danych audiencji.”) | NIE ZMIERZONO |
| L2 zapis→wczytanie z rudą żelaza i legacy 'ruda' | wczytanie bez błędu | NIE ZMIERZONO (nie uruchamiano, poza zakresem tej rundy) | — | NIE ZMIERZONO |
| L3 hot-seat: zasłona po wczytaniu | zasłona przy tym samym aktywnym graczu i po wczytaniu z menu; brak zasłony w jednoosobowej | NIE ZMIERZONO (nie uruchamiano) | — | NIE ZMIERZONO |

## Co zostało wykonane (fakty z surowego wyjścia)

1. K1 (przegląd testów-szablonów): przeczytano `gra/tools/diplomacy-basket-duplicate-ui-test.cjs` (klik przycisków koszyka w jsdom) i `gra/tools/capture-trade-basket-preview.cjs` (statyczny podgląd, NIE żywa gra). Testy `diplomacy-live-balance-preview-test.cjs` to test jednostkowy renderera, nie live. W `main.ts` istnieją debug-hooki: `__audienceRelTestDebug` (`setupThirdParties`, `getContacts`, `openAudience`, `closeAudience`), `__dealsLiveDebug`, `__buildRequestTestDebug`, `__hotSeatTestDebug`. Żaden hook NIE nadaje graczowi zasobów (brak `setResource`/`addStock`).
2. Build: `npm ci --ignore-scripts` w worktree OK; `vite build --outDir /home/user/vb-live-out --emptyOutDir` EXIT 0 (index.html 17 886 137 B). Bundle poza repo.
3. Pomiar L1 (`pomiary/live-l1.cjs`, Playwright + /usr/bin/google-chrome, flagi `--disable-gpu --no-sandbox --disable-dev-shm-usage`, `file://…?playtest=mapa`): bootstrap OK (`turn === 1`, `citiesLen > 0`), 0 pageerror/console.error. `getContacts()` zwraca `[1]` nawet po `setupThirdParties()`.
4. Probe (`pomiary/probe-audience-owners.cjs`): `openAudience(3)` i `openAudience(2)` → w oknie „Brak danych audiencji.” i zero przycisków `button[data-aid]`. Próba `[3,4,5,2]` w skrypcie L1: żaden przycisk „14” nie jest aktywny (w tym dla kontaktu 1, który jest graczem).

## BLOKADY (jawnie)

- B1 (główna): AI-cywilizacje 2–5 NIE są kontaktami gracza w `?playtest=mapa` (`getDiplomaticContacts()` = `diplomaticallyDiscoveredOwnersSet` ustawiany wyłącznie przez widzenie/FoW; `setupThirdParties()` ustawia relacje i nazwy cywilizacji, nie odkrycie). Dlatego okno audiencji dla AI nie ma danych i nie da się kliknąć „Umowa wymiany surowców”. Istniejący test `diplomacy-relacje-ai-ai-audiencja-live-test.cjs` potwierdza ten stan jako zamierzony (`getContacts()` zawiera 1, nie zawiera 2–5).
- B2: nie ma hooka nadającego zasoby graczowi (wymagany przez dispatch tylko, jeśli żaden test nie potrafi otworzyć listy). Obecna blokada to B1 (kontakt), nie zasoby. Dlatego nie dodano haka w `gra/src/main.ts`.
- B3: L2 i L3 nie były uruchomione w tej rundzie (czas i zakres L1 zajęły rundę).

## Rekomendowany następny krok (decyzja orkiestratora)

- Wariant A (mały hak testowy, pod istniejącą flagą `?playtest=`): w `__audienceRelTestDebug.setupThirdParties()` (main.ts, obok `aiOwnerCivMap.set`) dodać odkrycie ownerów 2–5 (`diplomaticallyDiscoveredOwnersSet().add(oid)`) — działa tylko w sandboxie playtest, bez wpływu na grę bez flagi. Wymaga poszerzenia allowlisty o `gra/src/main.ts` (już dopuszczone w dispatchu jako „minimalny hak”) oraz testu statycznego „bez flagi hak nie działa”. Po haku: ponowić L1 (skrypt gotowy) i dodać zasoby przez istniejące dane startowe, jeśli lista pokaże „×0”.
- Wariant B: zdjąć odkrycie przez FoW (przejście jednostką) — kosztowne, odradzane.
- L2/L3: osobne przebiegi wzorowane na `gra/tools/hotseat-drugi-fotel-tura-test.cjs` i `hotseat-etap7-saveload-test.cjs` (nie uruchamiane w tej rundzie).

## Testy statyczne

Nie uruchamiano bramek tsc/logic/tech-tree/… — zmian w `gra/` nie wprowadzono (K5 nie dotyczy).

## Sprzątanie

- `/home/user/vb-live-out` (bundle + diag) do usunięcia po zakończeniu rundy (poza repo, wymagane przez dispatch).
- `/home/user/The-Game/.claude/worktrees/wf_npm.log` usunięty.

NASTĘPNY KROK: runda 3 — hak odkrycia kontaktów AI pod `?playtest=` (wariant A), potem L1 → L3.
DEPLOY/PUSH: NIE WYKONANO
