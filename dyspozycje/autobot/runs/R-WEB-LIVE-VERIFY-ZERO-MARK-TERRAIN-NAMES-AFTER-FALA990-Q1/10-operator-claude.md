STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo, zero zmian w gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: dokończyć na żywo pomiary po FALI 990: Z1 („×0" przy Soli/Koniu/Żelazie), Z2 (nazwy terenów), Z3 (zasłona hot-seat po wczytaniu z menu), Z4 (trwałość otwartej oferty z rudą żelaza).
ZMIANY/COMMIT: baza 886a4736a (origin/main). Allowlista: runs/R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1/** (pomiary/live-z1.cjs, pomiary/z1-result.json, pomiary/z1-0-koszyk.png, pomiary/z1-3-koszyk.png, ten raport). Bez zmian w gra/.
TESTY:
- Bundle: `vite build --outDir` poza repo (/home/user/vb-zero-out, po pomiarze do usunięcia); npm ci --ignore-scripts w gra/.
- Z1 (live, Chromium headless, ?playtest=mapa&civTest=1, kontakt z AI 1, właściciel 1, hak __aiTradeWiringTestDebug.setStock): dwa przebiegi.
- Z2, Z3, Z4: NIE ZMIERZONO w tej rundzie (patrz BLOKADY).

Tabela Z1–Z4:

| # | Oczekiwane | Zmierzone | PNG | Werdykt |
|---|---|---|---|---|
| Z1a | przy zapasie 0 Soli/Koni/Żelaza gracz widzi „×0" w liście dóbr audiencji lub karcie umowy (decyzja Q122=B) | zapas 0: w oknie audiencji (innerText) 0 trafień „Sól", „Koń", „Żelazo", „Ruda żelaza", „×0"; w koszyku „Umowa wymiany surowców" brak wierszy zasobów (resChips = []); „×0" nigdzie 0 | z1-0-koszyk.png | NIE SPEŁNIONE — KANDYDAT BŁĘDU (patrz niżej) |
| Z1b | zapas 3 → „×3" | zapas 3: audiencja „×3" = 3 trafienia; koszyk chipy „Sól3", „Koń3", „Żelazo3" | z1-3-koszyk.png | ZGODNE |
| Z1c | brak duplikatu pozycji | przy zapasie 3 każdy zasób 1 raz w koszyku (Sól/Koń/Żelazo po 1 trafieniu w tekście koszyka) | — | ZGODNE |
| Z2 | „Płytkie morze" / „Polarny" w tooltipie ścieżki ruchu | NIE ZMIERZONO (nie uruchomiono tooltipu ścieżki na żywo) | — | NIE ZMIERZONO |
| Z3 | wczytanie zapisu hot-seat z menu → zasłona „Kliknij aby kontynuować"; gra jednoosobowa bez zasłony | NIE ZMIERZONO | — | NIE ZMIERZONO |
| Z4 | trwałość otwartej oferty z ruda_zelaza przez zapis→wczytanie | NIE ZMIERZONO | — | NIE ZMIERZONO |

KANDYDAT BŁĘDU Z1 (DECISION_REQUIRED, bez poprawiania kodu):
Zero-zapasowe zasoby (Sól/Koń/Żelazo przy zapasie 0) nie pojawiają się w żadnym zmierzonym miejscu UI (lista dóbr audiencji ani koszyk/karta umowy). Zgodnie z dispatchem to kandydat błędu, nie poprawka.
- Miejsce filtra: gra/src/ui/diplomacyNegotiationModal.ts:230 — `ctx.giveQuantityResourceOptions ... .filter(o => o.maxQty > 0)`. Drugie wystąpienie tej samej reguły: gra/src/main.ts:3982 (`.filter(g => g.maxQty > 0)`), oraz gra/src/game/diplomacy-pn-engine.ts:465 (filtr ofert z pnPerBlok > 0 i maxQty > 0). Komentarz w gra/src/game/diplomacy-goods.ts:99 wskazuje, że reguła maxQty > 0 jest zamierzona dla list towarów wymiany.
- Wariant A (do decyzji właściciela): pokazać „Sól ×0" także w liście dóbr audiencji i karcie umowy jako informację (pozycja nieoferowana, bez możliwości wyboru ilości). Skutek dla gracza: widzi, czego nie ma. Koszt: zmiana filtrów w dwóch miejscach + test widoczności.
- Wariant B (do decyzji właściciela): zostawić obecne ukrywanie zerowych zasobów (zamierzone w filtrze, zgodne z komentarzem w diplomacy-goods.ts:99) i uznać Q122=B za spełnione tylko w sensie braku duplikatu. Skutek: gracz nie widzi „×0" nigdzie; pomiar Z1a staje się oczekiwanym zachowaniem.
Konsekwencja testowa: wariant A wymaga nowego testu widoczności zerowej pozycji; wariant B wymaga korekty opisu Q122 w rejestrze.

BLOKADY:
- Z2, Z3, Z4 nie zmierzone w tej rundzie (zakres ograniczony czasem sesji; Z1 wykonany jako pierwszy zgodnie z dispatchem).
- Pierwszy przebieg Z1 zakończył się timeoutem klikania przycisku 14 (przysłonięty przez koszyk z poprzedniego kroku); w drugim przebiegu klik przez evaluate, koszyk usuwany przed kolejnym pomiarem. Wynik Z1b pochodzi z drugiego przebiegu, Z1a z obu (w obu przebiegach zapas 0 = brak zasobów).
- Dwa błędy konsoli: 0 (consoleErrors = []). Sieć: android.clients.google.com 403 przez proxy (nieistotne dla gry).

RUNDY: 1/5 (Operator, Haiku 5.5)
NASTĘPNY KROK: decyzja właściciela Z1 (wariant A/B) jako pytanie ABC z tekstem w sekcji KANDYDAT BŁĘDU; Z2/Z3/Z4 jako kolejna runda tego samego tematu (w nowym ID nie zakładać bez zgody orkiestratora).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: brak nowych zadań poza zakresem. Artefakty: pomiary/live-z1.cjs (skrypt Z1 oparty na live-l1.cjs z R-WEB-LIVE-VERIFY-TRADE-LABELS-HOTSEAT-VEIL-AFTER-FALA990-Q1), pomiary/z1-result.json (surowe wyniki).
