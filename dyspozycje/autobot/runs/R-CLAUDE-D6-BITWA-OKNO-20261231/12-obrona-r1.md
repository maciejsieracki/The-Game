# R-CLAUDE-D6-BITWA-OKNO-20261231 (38-B) — Obrona, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BITWA-OKNO-20261231
GOAL: Po marszu z atakiem gracz widzi okno bitwy jak w webie (pin 07d2fbd72), może ją rozstrzygnąć albo anulować, a gra nie utyka; w widoku 2D i 3D.

Oba zarzuty przyjęte i naprawione.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — dopóki trwa ekran wyniku, okno nowej bitwy czeka. `apply` (`fieldBattle.ts:359-366`) nie otwiera wtedy okna, a zamknięcie wyniku (`:296-300`: Kontynuuj, Enter, Esc) wywołuje `apply()` i dopiero ono otwiera okno. Dowód: test „a battle opened under the result waits for its end; one key serves one window" (`fieldBattle.test.mjs:286`) sprawdza trzy sposoby zamknięcia razy Enter i Esc w nowym oknie. Zamknięcie wyniku nie wysyła żadnej komendy, a następny klawisz wysyła dokładnie jedną. Na starym `fieldBattle.ts` test jest czerwony („no window under the result").
2. PRZYJMUJĘ — dodany wpis `Las: 'k07a-fundament-las'` (`fieldBattle.ts:108`), bez zmiany `locales/`. Dowód: test zmiany języka sprawdza tytuł i wiersz terenu po angielsku dla `Las`, `Wzgórza` i `Morze` (`fieldBattle.test.mjs:452` i dalej). Na starym kodzie jest czerwony („You are attacking: Las").

## ZMIANY/COMMIT

Kod końcowy: `c6f5123651` (nad nim tylko commit tego raportu). Baza rundy: `e08d4b6c45`.

- `7b3f5a7a06`: poprawki obu zarzutów i testy.
- `c6f5123651`: oznaczenie polskich etykiet silnika w teście dla bramki i18n.

Zmienione są tylko `src-tauri/frontend-v2/src/controller/fieldBattle.ts` i `fieldBattle.test.mjs`. Bez `gra/`, `locales/`, silnika i kodu Rust.

Dwa zachowania dodane przy zarzucie 1:

- Gdy nowa bitwa czeka pod ekranem wyniku, okno `main` jest raz wysuwane przed mapę 3D. Bez tego gracz, który kliknął w mapie 3D, mógłby nie widzieć, że gra czeka na odpowiedź.
- Jeśli czekająca bitwa zniknie ze stanu przed zamknięciem wyniku, okno się nie otwiera i mapa wraca. Ma to osobny test.

## TESTY

- `fieldBattle.test.mjs` na `c6f5123651`: 16 z 16 (przed rundą 14).
- Nowe testy na starym `fieldBattle.ts`: czerwone dla obu zarzutów.
- `tools/bramki-przed-push.mjs` na `c6f5123651`: 10 z 10 szybkich bramek zielonych. Pierwszy przebieg, na `7b3f5a7a06`, miał czerwoną `i18n-kod-en` (słowo „Wzgórza" w teście); poprawione w `c6f5123651`.
- Testy node `src/**` z `testdata-gen` na `7b3f5a7a06`: 654, z tego 647 zielonych, 0 czerwonych, 7 pominiętych. Późniejszy commit zmienił tylko zapis listy w `fieldBattle.test.mjs`.
- `npm run typecheck` na `7b3f5a7a06`: czysto.

Nie uruchomiono:

- `cargo test --features gpu3d` i clippy src-tauri: w tej rundzie nie zmienił się żaden plik Rust ani plik danych testu. Ostatni wynik to 429 zielonych na `e08d4b6c45` (Evaluator).
- Długich bramek: pełne testy i clippy silnika, `client`, `bridge_contract.cjs`.
- Natywnej aplikacji (zakaz w zadaniu). Wysunięcie okna przed mapę 3D sprawdza tylko test w jsdom: wiadomość `fieldBattleShown` jest wysyłana raz.

## Uwagi

- Luka 8 z raportu Operatora zostaje w węższej postaci: mapa 3D nadal przyjmuje kliknięcia pod ekranem wyniku, a web ją blokuje. Nowa bitwa nie jest już jednak rozstrzygana bez wiedzy gracza.
- Przytrzymany Enter: system powtarza klawisz, więc po zamknięciu wyniku powtórzenie może trafić w nowe okno. Przeniesione okna nie odróżniają powtórzeń. Nie zmieniałem tego i nie mierzyłem.
- Plik `11-evaluator-r1.md` jest w worktree niezacommitowany; zostawiłem go bez zmian.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator, ponowna ocena
DEPLOY/PUSH: NIE WYKONANO
