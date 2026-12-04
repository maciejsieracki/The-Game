STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-PLAYER-FEEDBACK-MEASURE-Q1
GOAL: niezależna ocena kandydata 3cf72bc41 (baza dc4149b70) pomiaru widoczności odmowy limitu wojen dla gracza.
ZMIANY-COMMIT: tylko ten raport. Ocena kandydata 3cf72bc41.
TESTY / WERYFIKACJA:
- Allowlista: git diff --name-only dc4149b70..3cf72bc41 = 6 plików: gra/tools/war-limit-feedback-measure.cjs + runs/<ID>/{10-operator-claude.md, dane/*.png x2, dane/probe-s2.json, dane/war-limit-feedback-result.json}. Zgodne. Zero zmian w gra/src, gra/data. Brak osłabionych testów (kandydat nie dotyka testów).
- Czytanie źródła na 3cf72bc41 potwierdza fakty z sekcji 1 raportu: ownerDeclareWarOn main.ts:14532 pomija bramkę dla isMe(attackerId); warLimitAllowsDeclaration main.ts:26453 = tylko console.debug; limitWojenNaturalnaZablokowana (main.ts:47701/47753) trafia tylko do ai.ts, nie do UI; 0 trafień warLimit w gra/src/ui; params: maxWojenNaturalnych=1, maxWojenEpoki=1, limitWojenAktywny=true.
- Dane surowe (war-limit-feedback-result.json): S1, S2, S3 = found:false, "brak przycisku" (okno audiencji owner 3 bez danych). Skryptu NIE uruchamiałem ponownie (build vite + Chromium; zarzut dotyczy braku pomiaru, nie jego wartości). Własna mutacja dla testów dowodowych nie dotyczy (temat bez testów, zero zmian w grze).
BLOKADY: brak
RUNDY: ocena rundy 1/5
NASTĘPNY KROK: Final Control; FAIL wraca do Operatora tego samego ID.
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY
1. Kryterium binarne niespełnione: wymagana tabela S1-S4 z dosłownymi tekstami/stanami przycisku i wynikiem "wojna powstała tak/nie" — wszystkie 4 scenariusze NIE ZMIERZONO (10-operator-claude.md §2; dane: found:false x3, S4 w ogóle nie uruchomiony). Dispatch dopuszcza NIE ZMIERZONO tylko "po realnej próbie"; próba była jedna (setupThirdParties + contact, owner 3), bez prób alternatyw (nadanie danych audiencji syntetycznemu AI, sandbox z >=2 realnymi AI, rzeczywista gra Egipt/Trudny z hakiem).
2. Brak werdyktu S1 w wymaganej formie (GRACZ NIE DOSTAJE / DOSTAJE INFORMACJĘ / NIE ZMIERZONO). Raport §3 formułuje wniosek z kodu, nie werdykt; faktycznym werdyktem jest NIE ZMIERZONO, niewypowiedziane wprost.
3. Brak pomiaru na maksimum ustawień (Trudny, Egipt, koszty x4, dyplomacja trudna, rivers=Dużo, civTypesCount=14); "hak nie pozwala" bez udokumentowanej próby. Złamana stała zasada testowania właściciela 2026-11-26.
4. S4 (limit 2 sojuszy) nie zmierzony i nie przeanalizowany z kodu: raport pomija, że maxSojuszyNaCywilizacje (ai-ai-alliance-limit.ts, ai-ai-alliance-tick.ts) dotyczy sojuszy AI<->AI (filtr aiCivs), więc dla gracza reguły limitu sojuszy może nie być; dispatch wymagał tej odpowiedzi ("jeśli reguła istnieje").
5. Tabela ścieżek (§1) niepełna: brak ścieżki przejęcia zbuntowanego miasta (FALA 954 z dodatku) oraz ścieżki ai.ts z limitWojenNaturalnaZablokowana.
6. Wniosek §3 ("gracz nie zobaczy odmowy, bo odmowy nie ma", "AI nie wypowie graczowi") oparty wyłącznie na czytaniu kodu; nie zmierzono na żywo, czy gracz z 1 wojną/rozejmem faktycznie blokuje AI w realnej turze.
7. Jakość skryptu: martwy kod (sandboxSetup + void), `audienceOpen = ... || true` zawsze true, nagłówek opisuje S1 jako "0<->2 realny ownerDeclareWarOn", a implementacja używa startowej wojny 0<->1; brak zrzutu S3; probe-s2.json to osobny przebieg, brak jednego spójnego zbioru surowych danych S1-S3.
8. Raport §2 powołuje się na "poprzedni przebieg" z __truceTestDebug.declareWar(0,2), usunięty ze skryptu — brak śladu w danych, niereprodukowalne.

SUMMARY: Allowlista i zero zmian w grze OK; fakty z kodu (limit omija gracza jako napastnika, odmowa AI tylko console.debug, brak tekstu w UI) potwierdzone czytaniem źródła. Pomiar na żywo, istota tematu, NIE został wykonany (S1-S4 NIE ZMIERZONO po jednej próbie, bez maksimum ustawień, bez werdyktu S1, bez analizy S4). Kryterium binarne niespełnione -> FAIL, poprawka rundą 2.
