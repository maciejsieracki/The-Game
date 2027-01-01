# Prawy klik w trakcie marszu — web (pin 07d2fbd72) → port

Web: `gra/src/main.ts` na pinie. Port: `src-tauri/src/gpu3d/`.

| Zachowanie web (plik:linia) | Port przed | Port po | Ocena |
| --- | --- | --- | --- |
| PPM `mouseup` button 2 → `dismissPlayerUnitSelectionIfAny`, bez strażnika `isAnimating` (`:32352-32358`) | `World::click` zwracał `Changed`, pętla robiła pełne `reload` | `map_input` woła `clear_selection` jak dla Escape, tylko przerysowanie | ZROBIONE |
| Odznaczenie w oknie 3D: `selectedId = null`, pierścień, zasięg i trasa znikają (`:7096-7103`) | znikały | znikają | ZROBIONE |
| Odznaczenie w panelach: `setArmyListSelectedId(null)` i `refreshD1bHud()` od razu przy kliknięciu, także w trakcie animacji (`:7104-7105`) | po PPM `main` odświeżał się w następnej klatce (przeładowanie ucinało marsz i zwalniało zdarzenie); po Escape w trakcie glide dopiero po dojściu | PPM i Escape w marszu: `main` dowiaduje się ze zdarzeniem marszu po dojściu figurki (`runtime.rs:1010-1013`), do tego czasu pokazuje stare zaznaczenie (`cameraFocusPanels.ts:335`, `:352`) | RÓŻNICA (kryterium 2 i D2-48: wcześniejsze zdarzenie stanu pokazałoby w `main` pozycję docelową przed dojściem figurki; kandydat na osobny temat: zdarzenie „tylko zaznaczenie” dla `main`) |
| PPM w marszu wieloturowym kasuje resztę zaplanowanej trasy; plan marszu z celem ataku zostaje (`:7091` → `:31050-31052`; plan powstaje przed animacją, `:31285`) | kasował (`ClearSelection`, `rust-port/engine/src/domain/playable.rs:2551-2558`) | bez zmian; „figurka dochodzi do celu” oznacza tu cel odcinka z tej tury | ZROBIONE |
| Animacja po PPM trwa do końca (`:7090-7106` jej nie dotyka; `ANIM_FINISH` `:44084-44115`) | ucięta przy kliknięciu (zmierzone: 13 zamiast 20 kroków porównania) | pozycje żetonów co klatkę równe przebiegowi bez kliknięcia | ZROBIONE |
| `stopMarch()` dopiero z końcem animacji (`:44114`) | Stop przy kliknięciu | Start i Stop w tych samych klatkach co bez kliknięcia | ZROBIONE |
| Po końcu animacji bez zaznaczenia nie ma pierścienia ani przejścia do następnej armii (`:44165`, `:44200`) | zdarzenia do `main` szły przed końcem marszu | te same zdarzenia w tych samych klatkach co bez kliknięcia; przypadek `the right button on the way` w `next-army.json` przechodzi przez prawdziwy `main.ts` | ZROBIONE |
| PPM tuż po rozkazie (web startuje animację synchronicznie w kliknięciu, `:31373-31428`) | klik przed załadowaniem klatki marszu: brak animacji i dźwięku | `clear_selection` przy oczekującym `reload` nie odświeża klatki; glide i dźwięk startują | ZROBIONE |
| Escape w trakcie animacji: odznacza, animacja trwa, bez strażnika (`:43910`, `:43925`) | w trakcie glide działał; przed załadowaniem klatki marszu gubił animację i dźwięk (zmierzone: zero zdarzeń dźwięku) | oba przypadki jak web | ZROBIONE |
| Escape: liczba zdarzeń stanu do `main` (port, web nie ma tego kanału) | 2 przy dojściu (kontrakt D2-48, `next-army.json`) | bez zmian: 2; PPM daje 1, jak marsz bez kliknięcia | ZROBIONE (port) |
| LPM w pustkę w trakcie animacji: zablokowany (`:32373`) | zablokowany (`move_anim` / `march_sent`) | bez zmian | ZROBIONE |
| `contextmenu` w trakcie animacji nic nie robi poza `preventDefault` (`:32218-32220`) | brak osobnej obsługi w oknie | bez zmian | ZROBIONE |
| Naciśnięcie dowolnego przycisku zamyka listy boczne (`ui/hudPanelDismiss.ts`) | `map3d://map-press` | bez zmian | ZROBIONE |
| PPM w trybie budowy: tylko `exitBuildMode()`, zaznaczenie zostaje (`:32355`, `:32222-32225`) | okno odznacza i nie wychodzi z trybu budowy | bez zmian | RÓŻNICA (istniała przed tematem, poza GOAL: tryb budowy należy do `main`) |
| PPM przy otwartym wyborze „miasto czy jednostka” nie odznacza (`:6748`) | okno woła `clear_selection` | bez zmian | RÓŻNICA (istniała przed tematem; wybór otwiera się tylko bez zaznaczenia, więc bez skutku) |
| Natywne okno i Windows | — | — | NIE_ZMIERZONO |
