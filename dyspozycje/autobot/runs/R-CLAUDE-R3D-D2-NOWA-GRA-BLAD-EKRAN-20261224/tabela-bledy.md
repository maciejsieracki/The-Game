# Błędy w `onStart` (`src-tauri/frontend-v2/src/main.ts`)

Skróty: E = ekran „Nie udało się utworzyć gry” / „Nowa gra nie została uruchomiona, ale Twoje ustawienia są zachowane. Wróć do kreatora i spróbuj ponownie.”
K = przycisk „Wróć do kreatora” (także Enter i Escape): kreator na ostatnim kroku z wyborami i ziarnem tej próby; „Utwórz grę” wysyła jeden nowy `create_session`.
PRZED: w każdym wierszu poza 13 i 14 była strona „Tworzenie gry nie zostało potwierdzone przez silnik” z surowym błędem (dla odmowy mostu dosłownie `[object Object]`) i bez wyjścia.

| # | Błąd | Skąd | Stan silnika | Co widzi gracz | Co robi przycisk | Test (`main.newgame-error.test.mjs`) |
|---|---|---|---|---|---|---|
| 1 | Odmowa silnika (`engine_rejected`, `invalid_request`, `internal`) | `bridge.rs` `CreateSession`: `self.game = PlayableGame::new(params)…?` | gra NIE powstała; dotychczasowa gra i jej generacja bez zmian | E | K | engine refusal |
| 2 | Błąd wysłania zdarzenia (`event_emission`) | `src-tauri/src/lib.rs` `engine_command`: `app.emit` po wykonaniu komendy | gra POWSTAŁA, front dostał odmowę | E | K; nowa gra zastępuje osieroconą | event emission error… |
| 3 | Zerwany transport (`invoke` odrzuca `Error`; też brak `__TAURI__`) | `controller/transport.ts` | NIE WIADOMO | E | K; jeśli gra powstała, nowa ją zastępuje | broken transport |
| 4 | Odrzucenie samym tekstem | Tauri: błąd deserializacji argumentów | gra NIE powstała | E | K | rejection with a text |
| 5 | Brak id sesji | `error-no-session-id` | gra powstała (jest generacja) | E | K; zastępuje | response without a session id |
| 6 | Odpowiedź bez stanu (`TypeError`) | odczyt `response.result.state` | gra powstała (jest generacja) | E | K; zastępuje | response without a state |
| 7 | Brak generacji | `sessionEvents.ts` `STALE_SESSION_RESPONSE`; dalszy `error-no-generation` w main.ts jest drugim zabezpieczeniem, dziś nieosiągalnym | NIE WIADOMO (zwykle powstała) | E | K; zastępuje | response without a generation |
| 8 | Odpowiedź na inne żądanie | jw. | NIE WIADOMO | E | K; zastępuje | response to another request |
| 9 | Błąd `render_session` | `lib.rs` `render_session` | gra POWSTAŁA | E | K; zastępuje | render_session refused |
| 10 | Błąd dekodowania mapy | `decodeRenderSession` | gra POWSTAŁA | E | K; zastępuje | render_session that cannot be decoded |
| 11 | Mapa z innej generacji | `error-stale-render` | gra POWSTAŁA | E | K; zastępuje | render of another session |
| 12 | Wyjątek przy rysowaniu widoku gry | `presentSession` po ustawieniu `activeGeneration` | gra POWSTAŁA | E; `activeGeneration` wraca do 0, więc klawisze gry (np. N) nic nie wysyłają | K; ekran startowy odzyskuje też przełącznik widoku mapy | session view that cannot be drawn |
| 13 | Poprzednia próba jeszcze trwa (`CREATE_SESSION_BUSY`): gracz wyszedł z kreatora w trakcie tworzenia i ponowił | `sessionEvents.ts` | rozkaz drugiej próby NIE wyszedł; pierwsza powstaje | ten sam tytuł, treść: „Poprzednia próba utworzenia gry jeszcze trwa. Odczekaj chwilę, wróć do kreatora i spróbuj ponownie: Twoje ustawienia są zachowane.” | K; po zakończeniu pierwszej nowa ją zastępuje | the first try is still running… |
| 14 | Nieaktualna odpowiedź lub błąd porzuconej próby (`attempt !== latestStartAttempt`) | main.ts, po `await` i w `catch` | gra mogła powstać | nic: zostaje ekran błędu, kreator albo nowa gra | nie dotyczy | the first try is still running…; a late failure of an abandoned try…; `main.newgame-reopen.test.mjs` |

Brak jakiejkolwiek odpowiedzi (obietnica bez końca) nie rzuca błędu: jak dotąd gracz widzi kreator z wyszarzonym „Utwórz grę” i może wyjść paskiem kroków. Limitu czasu nie dodano, bo duża mapa może powstawać długo.

## Dwie gry i stara gra
Silnik trzyma jedną grę (`self.game`); `create_session` ją podmienia i nadaje nową generację. Druga próba nie zostawia więc dwóch gier, a widok powstaje wyłącznie z generacji z odpowiedzi tej próby.

## Gra trwająca przed otwarciem kreatora (kryterium 5)
Dziś taki stan nie istnieje w oknie głównym: kreator otwiera tylko „Nowa gra” z ekranu startowego, a widok gry zastępuje ten ekran i nie ma tego przycisku (test „the game view has no way to the wizard”). Po powrocie z ekranu błędu i anulowaniu kreatora gracz jest na ekranie startowym, bez udawanej gry. Odmowa silnika (wiersz 1) nie rusza gry w silniku; pozostałe wiersze mogą zostawić w nim grę niepokazaną (osieroconą), którą zastąpi następna próba. Jeśli kiedyś „Nowa gra” trafi do widoku gry, trzeba tu dodać powrót do trwającej gry.
Okno 3D: po wierszach 2 i 5–12 silnik ma grę, więc `gpu3d::notify_state_changed` może ją w oknie 3D pokazać; rozkazy z okna głównego nie wychodzą, bo `activeGeneration` = 0. Natywnie NIE_ZMIERZONO.

## Pola `NewGameParams` po powrocie
Test „the wizard resumes with every field of NewGameParams” porównuje listę pól z interfejsem w źródle; każde pole i każda opcja zaawansowana ma wartość inną niż domyślna. Wyjątek: `startPreview` nie jest wyborem gracza (podgląd liczony przez silnik, w porcie wyłączony). Hot-seat i ustawienia nieobsługiwane przez Rust są sprawdzone w samym kreatorze, bo z main.ts gracz nie może ich dziś włączyć.
Ziarno: pierwsza ponowna próba ma to samo; po wyjściu z ostatniego kroku i powrocie kreator losuje nowe, jak web (`gra/src/ui/newGameFlow.ts:2146` @07d2fbd72). Dzięki temu gracz ma wyjście także wtedy, gdy zawodzi konkretne ziarno.
