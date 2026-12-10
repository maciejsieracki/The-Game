STATUS: BLOCK (częściowo: K1 czesciowy wykonany; K2–K5 NIE wykonane w tej rundzie)
DOMAIN: GAME (teksty/UI/dokumentacja)
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: teksty i UI bitwy zgodne z USTALENIAMI Z1–Z10 oraz danymi jednostek (hybrydy, Medżaj, zasada zwarcia, Evocati, test zelazo-super, audyt K1)
ZMIANY/COMMIT: f4704fd21 — tylko dyspozycje/autobot/runs/R-WEB-BATTLE-TEXTS-UI-B6-Q1/K1-audyt.md (plik audytu częściowego). Brak zmian w gra/ i docs/. baza: ebfb05805
TESTY: NIE URUCHOMIONO (K3/K4 nie wykonane). NIE ZMIERZONO: test zelazo-super (czy czerwony), liczby pocisków hybryd w danych, zasięg Medżaj (2) vs D1, pełny audyt UI/wiki/poradnika.
BLOKADY: brak zakończonego audytu K1 (UI gra/src/ui/** i wikiBundle.json nieprzejrzane); brak poprawek K2 (teksty hybryd dwie rubryki WRĘCZ/RZUT, tooltipy zasięgu, zasada zwarcia w poradniku/wiki); brak K3 (strażnik wiki-rules-text-guard-test: nowe frazy zwarcia); brak bramek K4 i zrzutów K5.
RUNDY: 1/5 (wykonano: K1 częściowo). Decyzje wymagające właściciela: brak.
NASTĘPNY KROK: runda 2 — dokończyć K1 (gra/src/ui, wikiBundle, ruch-i-cios-w-bitwie.md), następnie K2 (minimalne poprawki tekstów, wikiBundle wyłącznie przez node gra/tools/bundle-wiki-for-game.cjs), K3 (strażnik), K4 (tsc, testy wskazane w dispatchu), K5 (PNG lub NIE ZMIERZONO).
Ustalenia z danych (1 runda): Hastati/Evocati 6, Thorakites/Drużynnik/Wojownik germański/Gaesatae 4 (atak dystansowy = siła rzutu, zgodne z Q92); Triari nie-hybryda; Medżaj: Dystans, atak dystansowy 4, zasięg 2 (do weryfikacji).
DEPLOY/PUSH: NIE WYKONANO
