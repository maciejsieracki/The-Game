# FINAL CONTROL r1: R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223
GOAL: Rozmiar danych mgły w render_session przy 168x120 jest zmierzony na realistycznych i najgorszych stanach i pilnowany testem z limitem.

## Zarzuty

Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0). Poniżej własna weryfikacja.

## ZMIANY/COMMIT

- Oceniany stan: `e261b06f7298f816ceebcd47e2b22f7958476aae`; merge-base z dispatchem: `d466b1ddf` (jego rodzic to baza `ec43520e9`).
- Zakres: `src-tauri/src/lib.rs` (+3, `#[cfg(test)] mod`), nowy `src-tauri/src/render_payload_fog_tests.rs` (294), raport Operatora. Wszystko w allowliście. `render_payload.rs` bez zmian.

## Kryteria końca

1. PRAWDA. Powtórzony pomiar daje te same bajty co tabela Operatora we wszystkich 12 wierszach. Układy syntetyczne są oznaczone w teście i raporcie.
2. PRAWDA. Limity: 8 000 B (największy pomiar 5 579 B, zapas 2 421 B) i 20 000 B (14 508 B, zapas 5 492 B). Najgorszy układ ma dokładną granicę 80 641 B; wzór 4n sprawdzony, jest poprawny. `measure` porównuje mapę i klatkę po przejściu przez tekst JSON dla każdego stanu.
3. PRAWDA. Limit 500 000 B bez zmian. Najgorsza mgła na Kontynentach: 466 938 B; na klatce z wyłączoną mgłą 493 023 B. Na Wyspach całość przekracza limit także bez mgły (uwaga 1).
4. PRAWDA. Własna mutacja (wyłączone łączenie odcinków w `rle`): oba nowe testy czerwone (84 156 B i 85 980 B > 8 000 B). Dotychczasowy test całości został zielony (limit 500 000 B jej nie łapie), więc nowe testy wnoszą realną ochronę.
5. PRAWDA. Format drutu bez zmian; przekroczenie całości opisano jako DECISION_REQUIRED z wariantami i kosztem.

## TESTY

- `cargo test --lib` (src-tauri): 23/23, czas testów 87,10 s.
- Mutacja RLE: 2 czerwone, 3 zielone w filtrze `fog_payload compact_`; mutacja cofnięta.
- `cargo clippy --lib --tests -- -D warnings -A clippy::incompatible_msrv`: czysto. Wyjątek dotyczy znanego długu (poz. 16).
- `cargo fmt --check`, `git diff --check`: czysto.
- Nie uruchamiano testów client i frontendu (nie dotknięte). Nie powtarzano mutacji `reveal: None`, pomiaru 600 tur ani tabeli wariantów V1/V2; to pozostają pomiary Operatora.

## Uwagi (nie wymagają poprawki przed integracją)

1. DO DECYZJI CZŁOWIEKA, poza zakresem mgły: na świecie "Wyspy" (seed 13732, Łatwy) cała odpowiedź ma na starcie 552 551 B, a przy wyłączonej mgle 546 972 B, czyli ponad limit 500 000 B. Potwierdzone własnym pomiarem. Mgła odpowiada za około 1 %. Nowy test drukuje tę całość, ale jej nie pilnuje, a dotychczasowy test mierzy tylko Kontynenty. Do rozstrzygnięcia: czy limit ma obowiązywać dla każdego typu świata i czy otworzyć osobny temat kodowania rzek i `hexState`.
2. Nowe testy wydłużają bramkę src-tauri z około 35 s do 87 s (według pomiaru Operatora przed zmianą).

BLOKADY: brak dla tego tematu.
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora; uwagę 1 przekazać do decyzji właściciela.
DEPLOY/PUSH: NIE WYKONANO
