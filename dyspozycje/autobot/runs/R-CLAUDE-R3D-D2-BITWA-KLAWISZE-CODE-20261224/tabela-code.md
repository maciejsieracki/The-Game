# Tabela klawiszy: `code` czy `key` (D2-37)

Web: pin `07d2fbd72`. `bS` = `gra/src/battle/battleScene.ts`, `cam` = `gra/src/render/camera.ts`, `main` = `gra/src/main.ts`.
Port PRZED: baza `7f3213f393`. Port PO: commit tego tematu. Ścieżki portu: `src-tauri/src/gpu3d/` i `src-tauri/frontend-v2/public/map3d/input.js`.
Wszystkie słuchacze web są na `window`. Słuchacze bitwy pomijają zdarzenia z pól tekstowych (`isEditableTarget`, `bS:20746-20753`), poza zoomem; strona okna 3D nie ma pól tekstowych.

## Bitwa

| Klawisz | Web (linia, pole, modyfikatory) | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Przesuw: fizyczne W, A, S, D i strzałki, wciśnięcie i puszczenie | `bS:10814-10834`, `code` (`KeyW/A/S/D`, `Arrow*`); modyfikatorów nie sprawdza | `input.js` słał sam `key`; `battle_camera.rs` `pan_key(key)` zamieniał literę na `code` jak na QWERTY | `input.js:58-63` (`codeDown`/`codeUp` z `key` i `code`) → `camera.rs:109` `key_event` → `battle_camera.rs:53-69` (`code`) | ZROBIONE |
| Strzałki bloku numerycznego (NumLock wyłączony) | `code` = `Numpad4…`, więc bitwa stoi | przesuwały (`key` = `ArrowLeft`) | nie przesuwają bitwy, przesuwają mapę | ZROBIONE |
| Zoom `+ = Add`, `- _ Subtract` | `bS:10802-10811`, `key`; bez modyfikatorów i bez kontroli pola tekstowego | `key` | `key` (`battle_camera.rs:59`) | ZROBIONE (bez zmian) |
| V, tempo | `bS:10869-10878`, `code === 'KeyV'` albo `key` v/V; nie z Ctrl/Meta/Alt | `siege_lead.rs` `BattleKey::of` | to samo | ZROBIONE (bez zmian) |
| H, paski | `bS:10887-10899`, `key`; nie z Ctrl/Meta/Alt | `key` | `key` | ZROBIONE (bez zmian) |
| P, pauza | `bS:10914-10920`, `key`; nie z Ctrl/Meta/Alt | `key` | `key` | ZROBIONE (bez zmian) |
| Klawisz z dwiema rolami w bitwie: Neo `v` na fizycznym W (tempo i przesuw), Neo `p` na fizycznym V (tempo i pauza), Workman `h` na fizycznym D (paski i przesuw) | każdy słuchacz decyduje osobno, działają obie role | tylko jedna rola (`battleKey` nie szedł do kamery; `of` zwracał jeden wynik) | obie role: `battle_camera.rs:53`, `siege_lead.rs:119-133`, `runtime.rs:778-793` | ZROBIONE |
| I, statystyki; M, dźwięk; Ctrl+M, scalanie; R, tryb ręczny; spacja, rozkazy; Escape, marsz-atak | `bS:10901` (`key`), `:10936` (`key`), `:11715` (`key`, Ctrl/Meta), `:17406` (`key`), `:17423` (`code` albo `key`), `:17408` (`key`) | brak funkcji w oknie 3D | brak funkcji w oknie 3D | BRAK ŹRÓDŁA (funkcji nie ma w porcie; poza tematem) |
| Każdy klawisz: odblokowanie dźwięku | `bS:3524` | brak | brak | BRAK ŹRÓDŁA |
| `blur` | bitwa nie ma słuchacza `blur`; klawisz trzymany do `keyup` | tak samo | tak samo; powrót fokusu do okna 3D zwalnia klawisze (`mod.rs` `focus_inputs`, D2-26) | ZROBIONE (bez zmian) |
| Zdarzenie bez `code` | bitwa nie przesuwa | przesuwa po `key` | przesuwa po `key` (`battle_camera.rs:63`) | RÓŻNICA: wymaga jej kryterium 4 |

## Mapa

| Klawisz | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Przesuw w, a, s, d, strzałki | `cam:222-223`, `:278-281`, `key.toLowerCase()`; bez modyfikatorów i pól tekstowych | `key` (`camera.rs` `to_camera_inputs`) | `key` (`camera.rs:209-214`) | ZROBIONE (bez zmian) |
| Litera przesuwu na fizycznym V (Colemak-DH: `d`) | mapa jedzie | mapa stała: `input.js` wysyłał `battleKey`, a kamera mapy go pomijała | mapa jedzie (`camera.rs:211`, `battle.rs:444`) | ZROBIONE |
| Puszczenie po zmianie znaku (przełączony układ, AltGr wciśnięty w trakcie) | `cam:223` usuwa tylko znak z `keyup`; pierwszy znak zostaje, mapa jedzie dalej | jak web: mapa jechała dalej | puszczenie zdejmuje wszystko, co ten fizyczny klawisz wpisał (`camera.rs:433`, `typed_by`) | RÓŻNICA: wymaga jej kryterium 3; pole `webMap` w `key-layouts.json` |
| `blur` | `cam:212` zeruje tylko kursor | jak web | jak web | ZROBIONE (bez zmian) |
| Lewo/prawo przy otwartym panelu miasta | `cityUxFrame.ts:131-146`, `key` | `camera.rs` `city_panel_takes` | ta sama reguła też dla `codeDown` (`camera.rs:406`) | ZROBIONE (bez zmian) |

## Klawisze gry dla `main`

| Klawisz | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| N | `main:44027-44040`, `code === 'KeyN'` albo `key` | `keyDown` z `code` i `repeat` | bez zmian | ZROBIONE (bez zmian) |
| Spacja, Escape, 1, 2, Enter | `main:43908-43990`, `ui/cityUnitPick.ts:241-260` | j.w. | bez zmian | ZROBIONE (bez zmian) |
| Strzałki okna wyboru | `cityUnitPick.ts:251` | druga wiadomość `toMainCopy` | bez zmian (`input.js:44`) | ZROBIONE (bez zmian) |
| Klawisz gry, który jest też klawiszem okna (Halmak: `n` na fizycznym D) | działają obie role | tylko koniec tury, bitwa stała | wejście kamery i kopia dla `main`; w bitwie kopia odpada (`window_keys.rs` `route`) | ZROBIONE |

## Fokus w oknie `main`

| Klawisz | Web | Port | Wynik |
|---|---|---|---|
| Przesuw bitwy przy fokusie w `main` | jedna strona, `code` | `controller/cameraKeys.ts:30-43` wysyła tylko w, a, s, d i strzałki, sam `key` | RÓŻNICA: przy AZERTY lub cyrylicy z fokusem w `main` bitwa dalej czyta `key`. Plik poza allowlistą (`controller/`), lista wejść z `main` jest zamknięta w `mod.rs` (też poza listą). Do osobnego tematu. |
