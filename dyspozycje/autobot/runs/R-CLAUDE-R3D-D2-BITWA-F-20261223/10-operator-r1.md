STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223
GOAL: Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web.
ZMIANY/COMMIT: kod aa7a8fb40ed8d16ad2c9ae49bdf3aa5888516c98 (gałąź lokalna claude-wip/d2-bitwa-f, baza dc2b5e70a); po nim commit z tym raportem

## Wynik w skrócie
Po samej komendzie StartSiegeStorm okno 3D otwiera bitwę, prowadzi ją do końca, zapisuje wynik i wraca na mapę. Sprawdzone testami pętli okna na dwóch bitwach (taran z wieżami, katapulta). Prawdziwego okna nie uruchamiano: NIE_ZMIERZONO.

Bitwy nie da się jeszcze zacząć z gry: brakuje przycisku szturmu (D2-44).

## Co zmieniono (src-tauri/)
- `src/gpu3d/siege_lead.rs` (nowy): prowadzenie bitwy, czyli kroki, prędkość, koniec i błędy.
- `src/gpu3d/battle.rs`: `open_siege`, `feed`, pauza, paski; `sync(None)` nie zamyka bitwy silnika.
- `src/gpu3d/runtime.rs`, `mod.rs`, `camera.rs`: podpięcie do pętli okna i nowy rodzaj wejścia `BattleKey`.
- `src/lib.rs`: `engine_command` woła `handle_request`, które oddaje odpowiedź oblężenia oknu.
- `frontend-v2/public/map3d/input.js`: V, H i P wysyłane jako `battleKey`.
- Testy: `src/gpu3d/siege_tests.rs` (nowy), `testdata/battle-keys.json`, `map3dInput.test.mjs`.

## Kryteria
1. PRAWDA. Główny test woła `handle_request`, tę samą funkcję co `engine_command`. Scena jest z `setup`, opcje z `playback_opts_of`. W bitwie z wieżami pada strzał wieży i nie ma błędu odtwarzania.
2. PRAWDA. Kroki wysyła tylko wątek renderowania okna (`civ-gpu3d`), raz na klatkę okna i dopiero gdy zebrało się 16 ms (silnik liczy pełne klatki po 16 ms). Delta najwyżej 100 ms. Zegar okna = `frame.vNow` po każdej odpowiedzi. Blokada silnika: patrz Koszt.
3. PRAWDA. Odpowiedź trafia do kolejki okna jeszcze pod blokadą silnika, więc kolejność jest kolejnością silnika, także gdy komendę wysłało UI. Okno nie wysyła nic, gdy czeka nieprzeczytana odpowiedź. Test porównuje scenę z klatką silnika po każdym kroku, a wszystkie akcje z osobnym przebiegiem samego silnika (identyczne). Skip sprawdzony na starcie, w środku, w pauzie i z innego wątku.
4. PRAWDA. SessionChanged w połowie walki przeładowuje mapę, bitwa trwa. Zamyka ją faza applied, aborted albo nowa sesja. Potem mapa pokazuje stan silnika i jej kamera reaguje na klawisze. Dodatkowo: jednostka, która weszła do zdobytego miasta, nie powoduje skoku kamery (inaczej okno brało to za marsz).
5. PRAWDA, opis niżej. Test: dokładnie jedna odpowiedź applied, a stan gry równy stanowi z samego silnika.
6. PRAWDA. `tabela-klawisze.md`: V, H i P ZROBIONE; I, M, R, Ctrl+M, Esc i spacja BRAK ŹRÓDŁA i nic nie robią.
7. PRAWDA. Spacja, Esc i N są w bitwie zatrzymywane jak dotąd (testy D2-27, D2-28 i D2-29 zielone). Gdy fokus ma `main`, koniec tury odrzuca sam silnik (`ensure_no_siege_battle`).
8. PRAWDA. Błąd odtwarzania: jeden wpis, walka idzie dalej, paski z klatki. Błąd silnika lub sceny: jeden wpis, Abort (po końcu walki Finish), powrót na mapę. Testy obu przypadków; przy nieudanym otwarciu sprawdzone, że silnik nie ma już bitwy.
9. PRAWDA, liczby niżej.
10. PRAWDA. Obraz GPU ze środka różni się od startowego o 936 z 144 000 pikseli (taran) i 804 (katapulta); dwa obrazy startowe z rzędu są identyczne. Zrzut ze środka obejrzany: brama otwarta, oddziały przy murze.

## Koniec walki
- Web: po walce ekran końca, a wynik stosuje przycisk „Zakończ bitwę” (battleScene.ts:10718-10733), potem wraca mapa.
- Port: okno nie ma ekranu końca (D2-45). Pole walki zostaje widoczne 2 s czasu rzeczywistego, tyle ile żyją w web ostatnie liczby obrażeń (:9967), po czym okno samo wysyła FinishSiegeBattle. Pauza po końcu walki tego nie wstrzymuje.
- Gdy UI wcześniej samo wyśle Finish, okno go nie powtarza (test). D2-45 zastąpi te 2 s decyzją gracza.

## Koszt
Karta: llvmpipe (LLVM 20.1.2, 256 bits), procesor zamiast karty gracza. Debug, silnik z opt-level 2.

| Pomiar | Mediana | Maksimum |
|---|---|---|
| krok silnika pod blokadą, mała mapa testowa | 0,07 ms | 0,7 ms |
| cała klatka logiki okna, 1x | 0,07 ms | 0,8 ms |
| cała klatka logiki okna, 512x | 0,09 ms | 1,1 ms |
| kopia stanu gry, mapa Standardowy (20 160 pól) | 0,8 ms (średnia z 50) | nie mierzono |
| klatka bitwy 480x300 z odczytem do pamięci, 1x | 7,2 s | 7,3 s |

- Każda komenda bitwy kopiuje cały stan gry, więc na mapie Standardowy blokada trwa ok. 1 ms na krok (oszacowanie: krok plus kopia).
- Czas rysowania mówi tylko o llvmpipe. Karty gracza NIE_ZMIERZONO.

## TESTY
| Bramka | PRZED | PO |
|---|---|---|
| cargo test --features gpu3d --lib | 165 zielonych, 2 pominięte | 179 zielonych, 3 pominięte |
| cargo test --lib bez cechy | nie mierzono | 24 zielone |
| node --test, lista z dispatchu | 324 | 325 |
| clippy z cechą gpu3d i bez niej (--all-targets) | nie mierzono | bez ostrzeżeń |
| tsc --noEmit, cargo fmt --check, git diff --check | tsc i fmt czyste | czyste |

Trzeci pominięty test to nowy pomiar kosztu (`perf_siege_step_and_frame`), uruchomiony ręcznie.

Cofnięcie poprawki: 14 mutacji, każda czerwieni co najmniej jeden nowy test (m.in. zamykanie przez sync, opcje domyślne, brak kroków, brak apply_snapshot, brak Abort po błędzie, pauza, brak Finish, krok przed cudzą odpowiedzią, brak przekazania z `handle_request`). Dwie z nich (brak kroków, brak apply_snapshot) za pierwszym razem przekroczyły limit czasu, bo test bez kroków się zapętlał. Dodałem ograniczenie pętli i powtórzyłem obie: czerwone.

## Próbne scalenie (git merge-tree)
- `claude-wip/d2-wyciek-resize` (d72480c13): bez konfliktu.
- `claude-d2-miasto-jednostka-fc` (35db9059f; gałąź lokalna już nie istnieje): jeden konflikt w `runtime.rs`, `handle_cmd`. Zostają obie zmiany: najpierw `siege.session_changed`, potem `route_cmd` z `covered`.
- `claude-wip/d2-zdarzenie-stanu` (274fbb1a4, w toku, spoza dispatchu): konflikty w `mod.rs` i `runtime.rs`. Przy scaleniu wynik bitwy musi też wysłać zdarzenie do `main` (uwaga 1).

## UWAGI
1. Wynik zapisuje okno, więc `main` nie dostaje zdarzenia o zmianie stanu i jego panele pokazują stan sprzed bitwy do następnego odświeżenia. To ta sama luka co przy klikach na mapie (D2-30).
2. Dla D2-44: StartSiegeStorm wysyła UI, a StepSiegeBattle już nie, bo kroki robi okno. Gdy okno 3D nie działa (build bez gpu3d, nieudany start karty, Linux przed pierwszym pokazaniem okna), bitwy nie prowadzi nikt i silnik blokuje koniec tury. Przycisk musi to sprawdzić.
3. V, H i P działają, gdy fokus ma okno 3D. Naciśnięte w `main` nie docierają (jego lista klawiszy jest zamknięta, `main.ts` poza zakresem).
4. Zminimalizowane lub ukryte okno prowadzi bitwę dalej; web w tle stoi. Tak zostawiłem celowo, bo trwająca bitwa blokuje koniec tury w `main`.
5. Skip albo zmiana prędkości wysłane przez UI w trakcie walki każą silnikowi odtworzyć bitwę od początku (sesja jest pamiętana w wątku, który ją prowadzi). Kosztu nie zmierzono; klawisz V tego nie dotyczy.
6. `BattlePlayback::calls` rośnie przez całą bitwę (renderer, poza zakresem).
7. Samego `engine_command` test nie woła, bo wymaga aplikacji Tauri. Niesprawdzone testem zostaje przekazanie `siege_answer` przez stan aplikacji.
8. Pliki pomocnicze i logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-F-20261223/. Katalog `.target` usunięty.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
