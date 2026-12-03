# R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1
GOAL: Niezależnie ocenić kandydata 828be551b (baza 4aadd3f01): czy dynamicznie wykazano, że wojna wymuszona z ochrony rebeliantów omija limit wojen naturalnych.
ZMIANY/COMMIT: ten raport. Allowlista kandydata (git diff --name-only 4aadd3f01..828be551b): 10-operator-claude.md, evidence/warlimit-force-run3.json, gra/tools/war-limit-rebel-force-live.cjs — tylko dozwolone ścieżki; zero zmian w gra/src, gra/data, civ-test-hooks.ts. Brak osłabionych testów (żaden istniejący test nie zmieniony).
TESTY (własne, surowe wyjścia):
- npm ci --ignore-scripts + tsc --noEmit: exit 0.
- Harness kandydata, własny build vite do /tmp/ev-rebel/build, Chromium headless: natural_X_po_S1=1, kontrola_S2_para_XA_w_wojnie=false, natural_X_po_wymuszeniu_S3=2, limit_przekroczony=true — zgodne z evidence/warlimit-force-run3.json (S3: para X-A wojna/naturalna, miasto ownerId 1001, rebelState false; konsola: tylko log odmowy limitu w kontroli S2).
- MUTACJA własna (usunięcie `!force &&` w bramce main.ts ok. l.14515, tymczasowo, cofnięte): wynik natural_X_po_wymuszeniu_S3=1, limit_przekroczony=false. Harness jest czuły na dokładnie tę bramkę, dowód nie jest tautologią. main.ts przywrócony (git checkout), brak diffu.
- Kod: bramka `if (!force && !isMe(attackerId) && !warLimitAllowsDeclaration(...)) return;` (main.ts ok. l.14515); jedyny force=true: triggerRebelProtectionWarConsequence (l.14576), wołany w l.19284 i l.41689. Komentarz nad ownerDeclareWarOn mówi o pominięciu guardu pokoju, o limicie nie wspomina; w dispatchach/rejestrze nie znalazłem wpisu o wyjątku limitu (grep). Wniosek Operatora (BŁĄD GRY kandydat, intencja nierozstrzygnięta) uznaję za uzasadniony.
- NIE uruchomiono: 5 bramek referencyjnych z dispatchu ani testów regresji (kandydat nie zmienia gra/src; nie ma czego regresować) — NIE_ZMIERZONO.
BLOKADY: brak techniczne.
ZARZUTY (PASS-WITH-NOTES, nie blokujące):
1. gra/tools/war-limit-rebel-force-live.cjs + raport 10: ustawienia maksymalne (Trudny, dyplomacja trudna, barbarzyńcy Trudny, koszty x4) NIE ustawione, Operator sam to deklaruje; wymóg zasady testowania niespełniony, ale nie ma dowodu, że bramka od nich zależy (warLimitAllows czyta flagę i params). Do rozważenia w kolejnej rundzie lub jawne założenie.
2. Raport 10, nagłówek: w komentarzu harnessu (linie 17-18) opis S3 mówi o captureViaSiegeSurrender, a faktycznie użyto captureViaBattle (lejek 2); komentarz stale. Kosmetyka.
3. Nie pokryto drugiej składowej (wojna epoki) ani lejka oblężniczego (l.19284); zdobywca X to syntetyczny AI bez miast; pomiar w turze 1. Zasięg wniosku ograniczony do bramki, nie częstości w grze — Operator to zaznaczył.
4. Gałąź isMe(attackerId): gracz jako zdobywca i tak nie podlega limitowi — nie dotyczy błędu, ale rozstrzygnięcie ABC powinno to uwzględnić (limit dotyczy tylko AI).
RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Obrona, potem Final Control; decyzja o intencji = pytanie ABC właściciela (wyjątek vs blokada wojny przy przejęciu miasta).
DEPLOY/PUSH: NIE WYKONANO
