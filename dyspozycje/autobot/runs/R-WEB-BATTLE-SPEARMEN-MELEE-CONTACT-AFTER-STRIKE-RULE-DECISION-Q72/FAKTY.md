# FAKTY — R-WEB-BATTLE-SPEARMEN-MELEE-CONTACT-AFTER-STRIKE-RULE-DECISION-Q72 (jedyne źródło faktów dla turnieju C-018)
Źródło: audyt R-WEB-BATTLE-PLAYER-VS-AI-RULE-SYMMETRY-AUDIT-Q1 (refs/keep/SIDESYM-r1-fc = de618fa90da2a3a9fc5efa58fa9009b93e6cef35), obrona r2 zarzut 4, FC (powtórzył sondę 12v12, ziarna 1–2, AUTO i potwierdził).
## Sytuacja w grze
Reguła ruchu po ciosie (zatrzask wzwarcia: po zderzeniu pełny ruch, jeden cios na turę, ruch po ciosie) NIE uruchamia się w bitwach, w których biorą udział same Hastati: kod rozpoznaje „wzwarcie” tylko dla jednostek bez zasięgu (funkcja wyklucza jednostki rangedBase), a wszystkie 24 Hastati w pomiarze mają zasięg 2 (rangedBase). Skutek zmierzony: w bitwach samych Hastati (lustro 10v10 i 12v12) liczba kroków po ciosie wynosi 0 po obu stronach. Dotyczy obu stron jednakowo (symetrycznie). Reguła z 2026-12-05/Q64 (po ciosie stoi lub zmienia kąt) i dawna reguła pełnego ruchu po ciosie nie działają więc dla tych jednostek w ogóle.
## Warianty
A) Zostawić: Hastati (zasięg 2) nie podlegają regule ruchu po ciosie w starciu wręcz — walczą w miejscu/tak jak dziś.
B) Włączyć wzwarcie także dla jednostek z zasięgiem 2: w zwarciu podlegają tej samej regule po ciosie co reszta piechoty (zmienia przebieg bitew z Hastati i z udziałem jednostek o zasięgu 2).
NIE ZMIERZONO: które inne jednostki mają zasięg 2 poza Hastati; wpływ B na wyniki bitew i na łuczników/rzucających.
Powiązane: wynik lustrzanych bitew — obrońca wygrywa (10v10 5/5, 12v12 4/5; Wilson 95% [0,60; 0,98]); przyczyna nieustalona (osobny temat diagnostyczny), nie część tego pytania.
