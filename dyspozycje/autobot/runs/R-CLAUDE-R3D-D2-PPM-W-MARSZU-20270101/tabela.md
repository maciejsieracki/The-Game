# Prawy klik w trakcie marszu — web (pin 07d2fbd72) → port

Web: `gra/src/main.ts` na pinie. Port: `src-tauri/src/gpu3d/`.

| Zachowanie web (plik:linia) | Port przed | Port po | Ocena |
| --- | --- | --- | --- |
| PPM `mouseup` button 2 → `dismissPlayerUnitSelectionIfAny`, bez strażnika `isAnimating` (`:32352-32358`) | `World::click` zwracał `Changed`, pętla robiła pełne `reload` | `map_input` woła `clear_selection` jak dla Escape, tylko przerysowanie | ZROBIONE |
| Odznaczenie: `selectedId = null`, pierścień, zasięg i trasa znikają (`:7096-7106`) | znikały | znikają | ZROBIONE |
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
