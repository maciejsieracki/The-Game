# FAKTY — R-WEB-BATTLE-MANUAL-MODE-AI-DOCTRINES-DECISION-Q71 (jedyne źródło faktów dla turnieju C-018)
Źródło: audyt R-WEB-BATTLE-PLAYER-VS-AI-RULE-SYMMETRY-AUDIT-Q1 (refs/keep/SIDESYM-r1-fc = de618fa90da2a3a9fc5efa58fa9009b93e6cef35), tabela wiersz 4 (battleScene.ts ~6404), obrona r2.
## Sytuacja w grze
Doktryny jednostek komputera (np. Szturm, Atak, Obrona — zachowania taktyczne AI) działają w bitwie sterowanej automatycznie (AUTO). Gdy gracz włączy w bitwie tryb ręczny, kod WYŁĄCZA doktryny dla obu stron, także dla komputera: jednostki AI działają wtedy prostszą ścieżką (jeden ruch i jeden cios na aktywację, bez doktryn). Czyli zachowanie przeciwnika zależy od tego, czy gracz steruje ręcznie. Brak jawnej decyzji właściciela o doktrynach AI w trybie ręcznym; test w repozytorium (poza doktryną) potwierdza ścieżkę „jeden krok”.
Pomiar częściowy (2 ziarna, gracz broniący, scenariusz 0): w trybie ręcznym AI kończyło bitwy wcześniej (rundy 8 i 10) niż w AUTO (rundy 11–13); n za małe na wniosek. Ręczny gracz atakujący bez rozkazów nie kończy bitwy.
## Warianty
A) Zostawić: w trybie ręcznym AI bez doktryn (prostsze, szybsze bitwy; zachowanie komputera inne niż w AUTO).
B) Doktryny AI działają także w trybie ręcznym tak jak w AUTO (komputer zachowuje się tak samo niezależnie od sterowania gracza; może zmienić długość i wyniki bitew ręcznych).
NIE ZMIERZONO: wpływ B na wyniki bitew ręcznych; tryb ręczny z w pełni grającym graczem.
