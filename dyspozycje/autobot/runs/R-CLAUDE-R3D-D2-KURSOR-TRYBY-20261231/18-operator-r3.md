STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231
GOAL: Naprawić ustalenia Final Control z rundy 2 (zarzut 1 obrony: błędne identyfikatory wyników scaleń; zarzut 5: weryfikacja inwariantu invalidacji cache kursora; punkt 3: uwaga poza tematem) bez zmiany kodu gry i bez zmian w gra/.

ZMIANY/COMMIT:
- Ustalenie 1 (naprawione): w 16-obrona-r2.md, punkt 4, podmieniono identyfikatory wyników scaleń.
  - D2-17 (claude-wip/d2-ladowanie): `git merge-tree --write-tree 8314501aed claude-wip/d2-ladowanie` -> rc 0, wynik da6d37f546360a12f726dd4f5f3e6c4200ca9ea2 (poprzednio błędnie cb97d3b694b65712393336d75a391d49e6551413).
  - D2-81 (origin/rust-port-wip/claude-d2-bitwa-dzwieki-fc): `git merge-tree --write-tree 8314501aed origin/rust-port-wip/claude-d2-bitwa-dzwieki-fc` -> rc 0, wynik 4c57b78465065233eaf4d813f5269f9065bcf3ec (poprzednio błędnie 43962a2d455db7cf312a89aa0b707e58185a1b75).
  - Identyfikatory zweryfikowano ponownie przez powtórzenie polecenia; oba scalenia bez konfliktu, zgodnie z FC.
  - Zmiana wyłącznie tekstowa w dokumentacji rundy. Kod gry nietknięty.
- Ustalenie 2 (zweryfikowane częściowo, patrz NASTĘPNY KROK): odczyt kodu src-tauri/src/gpu3d/runtime.rs:
  - Pole `cursor_at` (L377) czyszczone w `World::reload` (L488) i w `map_input` przy każdym wejściu innym niż `MouseMove`/`CursorLeft` (L969).
  - `SessionChanged` wysyłany po kliknięciu ze zmianą stanu (L991) i z `window_keys.rs:662`.
  - Nie potwierdzono, że każda zmiana stanu silnika przechodzi jedną z tych dróg. Niezweryfikowane ścieżki: zakończenie bitwy, zakończenie ruchu (`tick_move`, L553, zmienia jednostki sceny), `siege_end.rs`, `recovery.rs`, `field_battle.rs`. Kursor nie jest liczony przy `idle` (bitwa, ruch, panel miasta), więc ryzyko jest ograniczone, ale inwariant nie jest udowodniony.
  - Koszt `map_cursor_at` nie został zmierzony (dispatch zakazuje natywnego Tauri, a w tej rundzie nie wykonano pomiaru w przeglądarce).
- Ustalenie 3 (poza tematem, nie blokuje D2-11): `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:68` czerwieni się w dniach 1-9 miesiąca (regex `\d{2}` dla dnia w „Data: 1.01.2027”). Osobny temat, nie zaplanowano w tej rundzie. Próba zapisu sugestii jako zadania w tej sesji nie powiodła się w rundzie 2.
- Commit: tylko pliki 16-obrona-r2.md i 18-operator-r3.md (git add konkretnych plików). Pliku 17-final-control-r2.md nie dodawano, bo jest nieśledzony i nie należy do tej zmiany.

TESTY:
- git merge-tree --write-tree 8314501aed claude-wip/d2-ladowanie: rc 0, drzewo da6d37f546360a12f726dd4f5f3e6c4200ca9ea2.
- git merge-tree --write-tree 8314501aed origin/rust-port-wip/claude-d2-bitwa-dzwieki-fc: rc 0, drzewo 4c57b78465065233eaf4d813f5269f9065bcf3ec.
- git diff --check: OK (brak błędów białych znaków).
- Testy cargo i frontend nie były uruchamiane: zmiana dotyczy wyłącznie tekstu raportu, kod gry się nie zmienił. Cargo: nie uruchomiono, więc nie było czego czyścić z CARGO_TARGET_DIR.
- Pomiar kosztu map_cursor_at: NIE_ZMIERZONO (brak natywnego uruchomienia, zakaz w dispatchu).

BLOKADY:
- Brak blokad wykonawczych dla zmiany tekstowej.
- Ustalenie 2: pełna weryfikacja inwariantu invalidacji cache wymaga przejrzenia ścieżek bitwy, siege_end, recovery i field_battle; zostawiono to Evaluatorowi do weryfikacji, zgodnie z punktem 2 FC (nie blokuje).

RUNDY: 3/10
NASTĘPNY KROK: Evaluator rundy 3 sprawdza: (a) poprawność identyfikatorów w 16-obrona-r2.md punkt 4 (powtórzenie `git merge-tree --write-tree 8314501aed <gałąź>`); (b) inwariant invalidacji `cursor_at` względem ścieżek zmiany stanu silnika wymienionych wyżej, albo wskazanie ścieżki bez invalidacji; (c) ustalenie 3 pozostaje poza tematem i nie wpływa na PASS tematu.
DEPLOY/PUSH: NIE WYKONANO
