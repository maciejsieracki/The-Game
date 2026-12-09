# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Operator (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar/diagnoza; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalić mechanizm przewagi obrońcy w scenie 1 na 1 i czy jest zamierzony. Skutek dla gracza: czy atakujący (zwykle gracz) ma wbudowaną wadę w bitwie ręcznej/scenie.
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da (origin/main), worktree odłączony od tego SHA.
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/**`. gra/ bez zmian w commicie; sonda pomiarowa była tymczasowa (usunięta z worktree), jej patch i driver są w `pomiary/`.
TESTY: pomiary w Chromium (headless, vite dev, `pomin`, tryb pewny i losowy). `tsc` i pełny zestaw testów NIE URUCHAMIANO (to pomiar, bez zmian kodu). `npm ci --ignore-scripts` w gra/ wykonane, bez `build`/`dev`.
BLOKADY: K2–K4 (symetria, teren zerowy, wyłączone morale/pościg, fort) i ślad aktywacji poza pierwszą parą NIE ZMIERZONO w tej rundzie; kontrola K1 (zamiana kolejności) NIE ZADZIAŁAŁA (patrz §3). Składy: 3v3 wrecz, mieszany, dystansowy zmierzone, ale bez kontroli rozdzielającej.
RUNDY: 1/5
NASTĘPNY KROK: (a) naprawić sondę K1 (wymuszenie kolejności w pętli tury, nie w `turnOrder`) i dodać start 4 kratek (odległość 4 zamiast 5) jako kontrolę mechanizmu MP; (b) tabela „czy atakujący wykonuje cios po dojściu w aktywacji, gdy nie ma zatrzasku” — wymaga śladu `_strikeOnArrival`; (c) pytanie zamierzoności do właściciela wg ZASAD ABC, po ustaleniu skutku.
DEPLOY/PUSH: NIE WYKONANO

## 1. Wniosek (klasyfikacja)

**Mechanizm: USTALONY** (ślad + kod). **Zamierzenie: NIEUSTALONE.** Klasyfikacja końcowa: **NIEUSTALONE** dla zamierzenia; mechanizm jest zmierzony.

- Ślad rundy 1 (12/12 przebiegów, obie orientacje, seedy 1–6, tryb pewny): atakujący startuje 5 kratek od obrońcy z MP 4. W swojej aktywacji (n=1) przechodzi 4 kratki, staje przy wrogu i ma MP 0, **bez ciosu**. Obrońca (n=2) jest już przy nim (odległość 1) i **zadaje pierwszy cios** (`d1` w sekwencji). Wynik: obrońca wygrywa 100% w tym układzie.
- Pierwszy cios nie jest kwestią kolejności tury (kontrola K1 nie zadziałała, §3). Przyczyną jest połączenie dwóch reguł w kodzie:
  1. Ruch zjada cały zapas MP w aktywacji (`gra/src/battle/battleScene.ts:6185`, `if (ru.moveLeft <= 0) { done(); return; }`), a atakujący dochodzi do kontaktu dokładnie wyczerpując MP.
  2. „Cios na dojściu” (`_strikeOnArrival`, `battleScene.ts:9335–9337`) działa tylko, gdy `_fullMoveRuleActive` jest prawdziwe, czyli przy `_meleeLatched` (`battleScene.ts:9329`, marker `FULLMOVE_LATCH`). Zatrzask wzwarcia nie jest ustawiony przed pierwszym ciosem w bitwie, więc w rundzie 1 dochodzący nie uderza i kontakt wygrywa ten, kto jest już przy wrogu w swojej aktywacji.
- Skutek dla gracza (bez rekomendacji): w scenie 1 na 1, gdy strony startują 5 kratek od siebie, atakujący ma w pierwszym kontakcie zawsze wadę pierwszego ciosu w tej rundzie, bo jego aktywacja kończy się na dojściu.
- Czy zamierzone: **NIEUSTALONE**. Grep `USTALENIA-WLASCICIELA.md` (gałąź dispatchów, `runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/`) na `pierwsz|inicjatyw|kolejno|cios|zwarcie|rozbieg|odleg`: trafienia tylko w Z1 (zwarcie wzajemne), Z7 (blokowany bije tego, z którym zwarł się pierwszy), D1, H2, M1, A1 (zasadzka). Brak zapisu o pierwszym ciosie w rundzie 1 ani o tym, że dochodzący nie uderza przed zatrzaskiem. Komentarz w kodzie (`battleScene.ts:9335`) mówi o cios na dojściu „po zatrzasku wzwarcia”, a zachowanie przed zatrzaskiem nie jest tam opisane jako zamierzone.

## 2. Tabela: ślad rundy 1 per seed

Pełna tabela: `pomiary/trace-1v1.md`. Skrót (identyczny dla seedów 1–6 i obu orientacji, bo tryb pewny i pozycje startu są stałe):

| Seed | Orientacja | Akt. 1 | Ruch | Akt. 2 | Pierwszy cios | Zwycięzca |
|---|---|---|---|---|---|---|
| 1–6 | barb / player | atk (31,77), odl. 5, MP 4 | 5 → 1, MP 0, bez ciosu | def (36,77), odl. 1 | def (dmg 5) | obrońca 12/12 |

Morale i HP przed pierwszym ciosem: 50/22 obie strony. Po pierwszym ciosie obrońcy: morale atakującego 27,3, HP 17. Sekwencja ciosów rundy 1: `d1 a1 a2 d2 d2 d3 d4 d5 d6`.

## 3. Tabela kontroli

| Kontrola | Wynik | Status |
|---|---|---|
| K1 — wymuszona kolejność (zamiana par w `turnOrder`) | ślad bez zmian: atk przed def, pierwszy cios def, 12/12 obrona | NIE ZMIERZONO (sonda nie zmieniła kolejności; setter wywołany 6×, efekt zerowy — przyczyna nieustalona) |
| K2 — symetryczne rozstawienie (odl. 4 lub zamiana ról pozycji) | NIE ZMIERZONO | |
| K3 — zerowy teren / teren pola | NIE ZMIERZONO (scena w `Rownina`) | |
| K4 — wyłączone morale i pościg | NIE ZMIERZONO | |
| K5 — fort w scenie | NIE ZMIERZONO | |

Wniosek z kontroli: nie rozdzielono przyczyny. Kontrola K1 jest jedyną, która mogła to zrobić, i nie zadziałała; mechanizm z §1 jest więc wnioskiem z kodu i śladu, a nie wynikiem eksperymentu porównawczego.

## 4. Tabela składów (poza 1 na 1)

Pełna tabela: `pomiary/comp-3v3.md`. Scena, tryb losowy, seedy 1–8, obie orientacje (`pomin`, Równina, bez fortu). Obie orientacje dały identyczne wyniki.

| Skład | Obrońca wygrywa % | Atakujący wygrywa % | Mediana rund |
|---|---|---|---|
| 3 Wojownik vs 3 Wojownik | 100 (8/8) | 0 | 16 |
| 2 Wojownik + 1 Łucznik vs to samo | 50 | 50 | 15 |
| 3 Łucznik + 3 Oszczepnik vs to samo | 37,5 | 62,5 | 15 |

Wniosek ograniczony: przewaga obrońcy w czystej piechocie wręcz utrzymuje się w 3v3 (8/8), ale w składzie z dystansowymi zanika (mieszany 50%) i odwraca się (dystansowy: atakujący 62,5%). N=8 na komórkę to mała próba, bez przedziałów ufności. Nie wiadomo, czy odwrócenie w dystansowym wynika z pierwszego ciosu, czy ze strzałów — nie zmierzono.

## 5. Odpowiedź na pytanie właściciela

Czy atakujący (zwykle gracz) ma wbudowaną wadę w scenie ręcznej/AUTO: **tak, w tym konkretnym układzie** (1 na 1, start 5 kratek, MP 4), zmierzono w 12/12 przebiegów. Czy to zamierzone: NIEUSTALONE. Nie formułujemy rekomendacji decyzji. Pytanie do właściciela tylko po wyjaśnieniu skutku w rozstawieniach innych niż 5 kratek (NASTĘPNY KROK a).

## 6. Pliki

- `pomiary/trace-1v1.md` — ślad rundy 1 per seed + kontrola K1 (NIE ZMIERZONO).
- `pomiary/comp-3v3.md` — składy poza 1 na 1.
- `pomiary/dane-surowe.json.gz` — surowe wyniki (ślad aktywacji, ciosy, składy).
- `pomiary/instrumentacja.patch` — patch sondy względem `gra/tools/battle-scene-probe-entry.ts` (tymczasowy, nie w gra/).
- `pomiary/trace-driver.cjs` — driver uruchamiający sondę (skopiowany z worktree).

## 7. Uwagi dla orkiestratora

- Zmierzona przewaga obrońcy w 1 na 1 zgadza się z wnioskiem z `R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1` (30-obrona, §2): cios obrońcy w rundzie 1 w 100% przebiegów. Ten raport wskazuje mechanizm w kodzie (ruch zjada MP + brak ciosu na dojściu przed zatrzaskiem), który tamten raport oznaczył jako nieustalony.
- Dwa nieprzetestowane wnioski: zachowanie przy 4 kratkach (wtedy MP wystarcza na cios?) i zachowanie w składach po zatrzasku. Nie wnioskować poza zmierzony układ.
- Zasada testowania „maksimum”: nie dotyczy tej sceny (brak suwaka); poziom pomiaru to stała konfiguracja sondy (`pomin`, pewne/losowe, Równina).
- Zgodnie z CLAUDE.md: decyzje o grze (czy dochodzący ma uderzać w rundzie 1) są pytaniem do właściciela; nie wpisywałem ich jako decyzji.
