# R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1 — Final Control (runda FC 1)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (ekonomia / handel) — plan dokumentacyjny, zero zmian gra/
TEMAT: R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1 (Q122=B)
GOAL: plan liczenia Soli/Konia/Żelaza jako towarów sztukowych (pomiar stanu, warianty, decyzje, kroki).
ZMIANY/COMMIT: kandydat f2599cdd56692192ec82497599ff2834cd9a0a25; `git merge-base --is-ancestor b3275e04b f2599cdd5` = TAK; `git diff --stat b3275e04b f2599cdd5` = 2 pliki, +206 (10-operator-claude.md, 30-obrona-claude.md), wszystko w allowliście runs/<ID>/, 0 zmian gra/.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONE — diff to wyłącznie Markdown w runs/, gra/ identyczna z bazą b3275e04b, brak node_modules w worktree, 5,1 GB wolnego; wynik bramek nie może się zmienić względem bazy. Testy tematu: brak (plan). Pomiary w grze: NIE ZMIERZONO.
BLOKADY: brak.
RUNDY: FC 1/5 (Operator r1, Evaluator FAIL, obrona r2, FC).
NASTĘPNY KROK: orkiestrator poprawia plan wg uwag U1-U5, potem pytanie ABC (turniej C-018) o wariant H; P0 (pomiar) przed jakąkolwiek zmianą kodu.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja zarzutów (własny odczyt kodu na bazie b3275e04b)

1. Zarzut 1 — słuszny, obrona potwierdzona: `main.ts:3954-3967` `quantityTradableGoodOptions` filtruje po `HANDEL_SUROWCE_CENA_ROW`; `diplomacy-value-catalog.ts:271-275` zawiera `cena_sol`, `cena_kon`, `cena_zelazo`; `main.ts:29055-29062` podaje do UI jednocześnie opcje boolean i ilościowe. Paczka „przepiąć na surowiec_ilosc” była bezprzedmiotowa; obrona to uznała. ODDAL (uznane).
2. Zarzut 2 — słuszny: komentarz `diplomacy-goods.ts:44-45` („czysty dostęp boolean … żelazo/koń/… sól — bez sztuk”) jest sprzeczny z `NO_COUNT_KEYS = {'ceramika'}` (l. 96); obrona wskazuje go do poprawki w P1. ODDAL.
3. Zarzut 3 — obrona częściowo: `TradeRouteResourceKey` (`trade-routes.ts:1848`) i `STADNINA_HORSE_COST=50` (`livestock-unlock.ts:136`) potwierdzone; zdanie o Spichlerzu usunięte; `save.ts` i `resources*.json` uczciwie NIE ZMIERZONO. Akceptowalne dla planu.
4. Zarzut 4 — słuszny: `KROK_BLOK_ROW_BY_ERA` 1/2/3 → kroki 10/50/100 (`diplomacy-value-catalog.ts:366-376`).
5. Zarzut 5 — słuszny: B1 i B3 scalone w wariant H; H i B2 różnią się skutkiem (B2 zmienia koszt armii).
6. Zarzut 6 — przyjęty: `gra/tools/surowce-dostep-test.cjs` istnieje; `grep HIGHCOST gra/src` = brak (potwierdzone); kreator i suwaki jawnie NIE ZWERYFIKOWANE.

## Uwagi (do poprawy planu; nie blokują, bo plan nie zmienia kodu)

U1. BŁĄD FAKTYCZNY w obronie (K1 tabela „Handel (oba wpisy)” i wariant H): twierdzi, że `sol`, `kon` i `zelazo` mają duplikat boolean+ilość. Własny odczyt: `_resourceAccessPn` (`diplomacy-value-catalog.ts:76-93`) jest budowany z pól `surowiecOdblokowany` ulepszeń terenu; w danych występują m.in. `kon`, `sol`, `ruda_zelaza`, `ruda_cyny`, `zloto`, ale NIE `zelazo`. Duplikat boolean istnieje więc dla Soli i Konia; Żelazo ma wyłącznie wpis ilościowy. Wariant H (usunięcie boolean-duplikatu) dotyczy tylko `sol` i `kon`.
U2. W K1 zaznaczyć, że dostęp do Żelaza idzie przez `zelazo-access.ts`, nie przez wpis boolean katalogu dyplomacji.
U3. Który wpis (boolean/ilość) gracz realnie widzi w przeglądarce: NIE ZMIERZONO (P0, pierwszy krok implementacji).
U4. Pytanie do właściciela (K3 pkt 1) przeredagować wg ZASAD ABC (język skutku dla gry, bez nazw plików/funkcji) i przepuścić przez turniej C-018; po U1 skutek dla gracza dotyczy Soli i Konia („dwie pozycje → jedna w sztukach”).
U5. Maksimum ustawień (trudność hard, suwak 100%, mapa Duży, 60 tur, 4 ziarna) niezweryfikowane w kreatorze; weryfikacja w P0.

## UWAGI-DLA-ORKIESTRATORA

Nie utworzono żadnych sesji ani zadań. Nie integrowano, nie pushowano.
