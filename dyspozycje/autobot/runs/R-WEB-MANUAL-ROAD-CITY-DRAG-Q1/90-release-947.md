# R-WEB-MANUAL-ROAD-CITY-DRAG-Q1 — ROBOCZA FALA 947

STATUS: DEPLOYED AND VERIFIED (11/11)

- Przy aktywnym narzędziu Droga można przeciągnąć lewym przyciskiem od własnego miasta do drugiego. Gra pokazuje trasę i przy zwolnieniu przycisku zleca budowę odcinków zgodnie ze zwykłymi regułami, w tym kosztami Pracy.
- Final Control PASS-WITH-NOTES: `ef793076e8c289ae522928dd24941c8024b28743`.
- Źródło po integracji: `6e9eef9148887381c1f8b094949429f122235436`. Publikacja: `73c8d66626660e5425f631995862e242e70f3f20`.
- Po integracji: test planera i powiązania z kodem interfejsu PASS, parzystość budowy dróg 17/17, spójność dróg 99/99, TypeScript PASS, Vite PASS (1089 modułów), weryfikacja manifestu PASS. Trzy pakiety audio identyczne z FALĄ 946.
- Ograniczenie: gest, widoczność podglądu i koszt w żywej rozgrywce pozostają niezweryfikowane. Budowa może ukończyć jedynie początek trasy, jeśli zabraknie Pracy. Porównanie odczytu opiera się na sumie kompletnego pliku po osadzeniu stempla.
- Bundle MD5: `1b998fd1bb600ab85da48a137b8b3519`.

| Artefakt | SHA-256 potwierdzone przez Git i GitHub Raw |
| --- | --- |
| Gra-ROBOCZA.html | `98c23918d14ab05b4eb5c3da903ef7c0a124a2817b76955e9b07f837e11c9d1e` |
| START.html | `bd68037ccf034e804bebcbdf31d010682ce2c880c50c65232de22af3ce4356f1` |
| ROBOCZA-MANIFEST.json | `53d2ee093fcfdd55055917d298e6135f98b33137f304741cdce6a8fb97ff2666` |
