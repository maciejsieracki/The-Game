STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-UI-SHALLOW-SEA-NAME-EVERYWHERE-Q1
GOAL: „Płytkie morze” wszędzie w widocznych dla gracza etykietach terenu (Q123=A).
ROLA: Evaluator (nie wydaje werdyktu końcowego; status = rekomendacja)
BAZA: a761524e7; KANDYDAT: 8a68aa86eeb18a8eb17207482d02fc60e4007094

ALLOWLISTA (git diff --name-only a761524e7..8a68aa86e): docs/PORADNIK-GRACZA 07, 15, 28, 91; runs/.../10-operator-claude.md; gra/src/data/wikiBundle.json; gra/src/game/text-names.ts; gra/tools/terrain-names-display-guard-test.cjs. W allowliście. Brak zmian logiki; brak osłabionych testów (guard tylko rozszerzony).

BRAMKI (własne, surowe wyniki):
- tsc --noEmit: 1 błąd, znany eventViewport.ts(38,24) TS2488.
- terrain-names-display-guard 9/0; terrain-names-equivalence 23/0; wiki-rules-text-guard 18+3 PASS 0 FAIL; resource-zero-mark 19/0.
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6.
- diplomacy „149/0”: NIE ZMIERZONO (nie zidentyfikowałem testu o tej liczbie; diplomacy-acceptance-points 304/0 zielony; pętla po wszystkich diplomacy-* przekroczyła limit i została przerwana).
- wikiBundle: ponowne uruchomienie bundle-wiki-for-game.cjs nie daje różnicy (bundle zgodny ze źródłami).
- Mutacje własne: M1 text-names wybrzeze -> 'Wybrzeże': FAIL=1 (wykryte). M2 literał 'Wybrzeże' w apostrofach w ui/hud.ts: FAIL=1 (wykryte). M3 literał "Wybrzeże" w cudzysłowie w ui/hud.ts: PASS=9 FAIL=0 (NIEWYKRYTE, luka strażnika). Pliki przywrócone.

ZARZUTY:
1. gra/data/terrain-improvements.json:247 (lodzie_rybackie.teren = „Wybrzeże lub morze”) i :267 (warzelnia_soli.teren = „Wybrzeże, złoże soli (hex.zloze=sol)”). Pole jest renderowane graczowi: gra/src/ui/entityCards/improvementAdapter.ts:167 `{ label: 'Teren', ...proseRowFields(text(improvement.teren)) }` (karta ulepszenia). Gracz widzi „Teren: Wybrzeże lub morze” — GOAL niespełniony. Operator zostawił to jako „do weryfikacji”. Dispatch dopuszcza zmianę etykiet tekstowych w gra/data/*.json; to nie jest klucz lookup.
2. docs/PORADNIK-GRACZA/05-budowa-mapa.md:160: „Łodzie rybackie | Wybrzeże/morze w twoim terytorium” — nazwa terenu niezmieniona; jest też w wikiBundle.json.
3. docs/PORADNIK-GRACZA/10-walka.md:280, :298, :300: preset pola bitwy „wybrzeże (pas wody wzdłuż jednej krawędzi…)” — nazwa terenu/presetu; poradnik/wikiBundle nadal używa jej jako nazwy terenu (założenie: ten sam teren; do potwierdzenia).
4. docs/PORADNIK-GRACZA/02-mapa-swiata.md:61 i :315, PORADNIK-GRACZA-SPIS-TRESCI.md:427–428, :785, encyklopedia/ulepszenia/lodzie_rybackie.md:25 — „wybrzeże/na wybrzeżu” jako teren pod Łodzie rybackie; operator uznał za generyczne, ale w 28-katalog-ulepszen.md ten sam kontekst zmieniono → niespójność. Waga niższa.
5. Strażnik terrain-names-display-guard-test.cjs nie obejmuje: (a) literałów w cudzysłowie/backtick (M3 przechodzi), (b) pól wyświetlanych w gra/data/*.json (zarzut 1 przechodzi na zielono), (c) docs/PORADNIK-GRACZA i wikiBundle (zarzuty 2–3 przechodzą na zielono). Test dowodowy nie dowodzi celu „wszędzie”.
6. K3 (save-roundtrip) i K5 (render na żywo, maks. ustawienia) NIE WYKONANE przez Operatora; K5 przeze mnie również NIE ZMIERZONO.
7. Źródło tytułu bitwy (battleScene.ts:2927 / postBattleSummary.ts:412 `'Teren: ' + data.teren`) nieustalone — NIE ZMIERZONO, czy może pokazać „Wybrzeże”.

OCENA: plusy — text-names.ts poprawny, wikiBundle zgodny, bramki zielone, M1/M2 wykrywane. Minusy — karta ulepszenia nadal pokazuje „Wybrzeże” (zarzut 1), sprzeczne z GOAL; poradnik niespójny (2–4); strażnik za wąski (5).

NASTĘPNY KROK: FAIL -> Operator r2 (to samo ID): poprawić terrain-improvements.json (teren), 05-budowa-mapa.md, rozstrzygnąć 10-walka/02-mapa/spis treści; rozszerzyć strażnik (data/*.json, poradnik, cudzysłowy); ustalić źródło tytułu bitwy; K3/K5.
DEPLOY/PUSH: NIE WYKONANO
