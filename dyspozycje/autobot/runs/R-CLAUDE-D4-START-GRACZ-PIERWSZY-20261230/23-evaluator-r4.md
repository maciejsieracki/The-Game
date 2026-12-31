STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230
GOAL: Gracz zawsze dostaje miejsce startu jako pierwszy, niezależnie od liczby cywilizacji; pozostałe cywilizacje rozmieszczane są potem; gdy któraś się nie mieści, po założeniu pierwszego miasta komunikat z liczbą niezmieszczonych (Fluent pl i en).

## Ocena
Commit 6974b8bca88d9287a40b7beed695adabc84c6b64, baza ed6a27a963de3040f25331df7a191a5c63daa177. Własny worktree, kod niezmieniony i niezacommitowany przeze mnie. Brak wad wymagających Obrony.

Zakres: przeczytany diff `ed6a27a963..6974b8bca8` (30 plików). Wszystko mieści się w allowliście z dopiskami rund 2 i 4. `gra/` bez zmian, `bridge.rs` bez zmian. Zmiana `p6_d4_player_cluster.rs` spełnia dopisek rundy 4: dla map z klastrem asercje bez zmian, dla map bez klastra sprawdzane są liczba rywali, cywilizacje, właściciele i stolice.

## Kryteria końca (zmierzone samodzielnie)
1. PRAWDA. Tymczasowa sonda (release, niezacommitowana), sesja i pierwsze miasto:
   - wszystkie 257 konfiguracji z pomiaru poz. 26, w których wypada cywilizacja (`civs_placed < requested_typy`, mapy Malenki, Mały i Standardowy): 257/257 start przejezdny z przejezdnym sąsiadem, miasto założone;
   - 30 wierszy `BRAK_KLASTRA_GRACZA` (k2 i k8 na każdej z 15 map): 30/30 jak wyżej, `unplaced = 0`;
   - w każdym z 287 przypadków `unplaced` = żądane obce minus stojące stolice.
2. PRAWDA.
   - Z konstrukcji: wariant player-first różni się od webowego tylko przy pustym układzie gracza i nie dobiera losowań.
   - Pomiar baza kontra HEAD na 56 konfiguracjach (kontynenty, wyspy, pangea i ziemia; mapy z wypadającą cywilizacją i mapy, gdzie wszyscy się mieszczą): skrót całego stanu przed i po pierwszym mieście (bez `sessionId` i `unplacedCivilizations`) identyczny 56/56.
   - Wektorów nie zmieniono.
3. PRAWDA. `startPlan.unplacedCivilizations` nie ma w JSON przy 0, przetrwa zapis i wczytanie. Klucz `session-unplaced-civs` jest w `locales/pl` i `locales/en`. Front pokazuje komunikat raz na generację sesji; wczytana gra z miastem milczy. Utrata wszystkich miast kończy grę, więc nie ma drogi do powtórki po ponownym założeniu.
4. PRAWDA. `p6_d4_player_first_start`: 3 passed, 0 ignored, ok. 32 s w profilu dev. Mutacje niżej.
5. PRAWDA. `p6_d4_player_cluster`, `p6_d4_start_hex`, `bridge_contract` zielone. `p6_d4_rival_distance` nie istnieje w bazie. Dodatkowo przez `P6_D4_PLAYER_CLUSTER` uruchomione pozostałe 8 przypadków `-off` z wektorów (w tym kontrolny kontynenty): zielone.

## Mutacje (moje, wszystkie cofnięte)
| Mutacja | Wynik |
|---|---|
| M1: sesja liczy plan jak web | czerwony 1/3 |
| M2c: stolica gracza przesunięta także przy istniejącym klastrze | czerwony 2/3 (w tym test kryterium 2) |
| M3a: liczba zawsze 0 | czerwony 1/3 |
| M3c: zero trafia do JSON | czerwony 3/3 |
| Front: bez warunku `awaiting` (powtórka po wczytaniu) | czerwone 2 testy node |
| Front: usunięte wywołanie z `refreshSession` (okno 3D) | czerwony 1 test node |
| Front: `count >= 0` | czerwony 1 test node |

## TESTY (RUSTUP_TOOLCHAIN=1.100.1)
- `suite_g04` 381 passed, 4 ignored (zawiera nowy test); `suite_g06` 372 passed (zawiera `p6_m00_skeleton`); `suite_guard` 7; `bridge_contract` 66.
- engine: `cargo fmt --check` i `clippy --all-targets -D warnings` zielone; `generate.py --check` OK.
- `client`, `view-model`, `i18n`: fmt, clippy `-D warnings`, test zielone.
- Front: `npm ci`, typecheck, check, typecheck:harness, harness:i18n, harness:i18n:mutate: kod 0. `node --test`: `src/**` 557 passed, 1 skipped; `tools/*` i `tools/dom-harness/*` 237 passed (bez `testdata-gen`; `tools/native-harness/*` nie uruchamiałem).
- KOD-EN: 0 trafień, 5 ostrzeżeń (nie blokują). `git diff --check` czysty.

## Zgodność z raportami Operatora
Liczby i wyniki z rund 3 i 4 potwierdzone tam, gdzie je powtórzyłem. Zrzut `22-toast-pl.png` obejrzany: komunikat czytelny. Temat nie jest wizualny (logika i dane, istniejący toast), więc nie robiłem własnego zrzutu.

## Uwagi (bez wymaganej poprawki w tym temacie)
- `p6_d4_civ_capacity` (narzędzie pomiaru poz. 26) nadal liczy wariantem webu, więc dla 0 miast-państw na Standardowy/wyspy nie odpowiada sesji. Plik poza allowlistą; kandydat na osobną pozycję.
- W części konfiguracji zapisany pomiar poz. 26 podaje o cywilizację mniej niż prawdziwa sesja. Te mapy z mojej próby są identyczne na bazie i HEAD, więc to nie wynika z tego tematu.
- Mutacje M2 i M2b Operatora przeżyły; uznaję to za brak obserwowalnej różnicy na mapach testu. Kryterium 2 ma czerwieniącą mutację (M2c).
- Kosmetyka: komentarz w `playable_map_gen.rs` przy `build_session_cluster_start_plan` ma jedną niezłamaną długą linię.
- Natywnej aplikacji Tauri nie uruchamiałem; widoczność toastu przy osobnym oknie 3D niesprawdzona na żywo.

ZMIANY/COMMIT: oceniony 6974b8bca88d9287a40b7beed695adabc84c6b64; ten raport dodany jako plik niezacommitowany. Mój worktree ewaluacyjny, `.target` i pliki sondy usunięte.
BLOKADY: brak.
RUNDY: 4 (zlecenie: 4/10; dispatch: limit 5).
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
