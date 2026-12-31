STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania (mapLoadingOverlay.ts), a nie pusty albo nieokreślony obraz okna.
ZMIANY/COMMIT: ee5e34262b na gałęzi claude-wip/d2-ladowanie, baza aaf2a4626157f954a0d7cc0e1433c4363a0e5d79. Diff względem bazy (bez dispatchu): 4 pliki, wszystkie w allowliście:
- src-tauri/frontend-v2/public/map3d/index.html (+43)
- src-tauri/src/gpu3d/mod.rs (+22)
- src-tauri/src/gpu3d/runtime.rs (+39)
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md (+37)
Zakres: OK. Nie dotknięto gra/, rust-port/, .github/, scene.rs, siege_tests.rs, testdata/city-attack.json, lib.rs. Pin web 07d2fbd72 istnieje; odnośniki web z tabeli (mapLoadingOverlay.ts:48 rgba(8,12,18,.92), :185 „Tworzenie świata”, :188 „Przygotowanie…”, :209/:225 „Upłynęło”, :178 „Wczytywanie zapisu”; main.ts:44826 load, :44946 nowa gra) sprawdzone przez git show: zgodne.
TESTY:
- Ocena własna (świeży worktree na ee5e3426, usunięty po ocenie): diff przeczytany w całości; tools/i18n/check-new-code-en.mjs --base aaf2a46 --head HEAD: 0 trafień, EXIT=0 (uwaga: ten skrypt NIE skanuje index.html, patrz ustalenie 3).
- Nie uruchamiałem ponownie cargo (kompilacja od zera, limit czasu i dysk wspólny); wynik operatora (400 passed, clippy, fmt) traktuję jako NIESPRAWDZONE przez Evaluatora. Test first_frame_hook_runs_once_at_the_first_presented_frame wywołuje wyłącznie notify_first_frame (runtime.rs:1850-1863), więc jego wynik nie dowodzi wywołania w pętli.
- Okno natywne i Windows: NIE_ZMIERZONO (zgodnie z dispatchem).
BLOKADY:
- Kryterium 2 NIE SPEŁNIONE: test nie jest „przez prawdziwą pętlę okna”; cofnięcie wywołania notify_first_frame w thread_main (runtime.rs:1710) nie czerwieni żadnego testu. Sam operator to przyznaje w tabela.md („Zastrzeżenia”).
- Widoczność nakładki NIEZWERYFIKOWANA, a wpisy „ZROBIONE” w tabela.md wiersze 1, 3, 6, 7, 9, 10, 12 opierają się na założeniu, którego kod sam przeczy (ustalenie 1). Reguła „przeciw samooszukiwaniu” z dispatchu wyklucza element w DOM, którego gracz nie widzi.
- Tryb load (tytuł „Wczytywanie zapisu”, meta, postęp fazowy) i stan błędu: BRAK W PORCIE (przyznane przez operatora). GOAL mówi o „ładowaniu” bez zastrzeżenia, a dispatch każe mierzyć nowa gra, wczytanie i błąd (ustalenie 2).
RUNDY: 1/10 (ostatni werdykt: FAIL, ta runda)
NASTĘPNY KROK: Operator (ten sam ID, ta sama gałąź) usuwa sprzeczności i domyka kryterium 2; Evaluator r2 i Final Control. Decyzja właściciela wymagana tylko w punkcie 1 (czy natywna weryfikacja warstwy jest konieczna przed READY_FOR_DEPLOY) i w punkcie 2 (czy tryb load/błąd wchodzi w ten temat, czy idzie do osobnego ID).
DEPLOY/PUSH: NIE WYKONANO

ZNALEZIONE USTALENIA (plik:linia, oczekiwana poprawka):

1. Nakładka może być niewidoczna za powierzchnią wgpu (wiersze „ZROBIONE” w tabela.md, 1/3/6/7/9/10/12, są niezasadne). Dowód w kodzie: src-tauri/src/gpu3d/mod.rs:1-18 (dokumentacja warstw): spike RR-T1 na Linux/X11 pokazał, że HTML webview tego samego okna NIE jest widoczny nad powierzchnią wgpu; wybrano wariant B, w którym okno map3d ma pustą, przezroczystą webview i wgpu „wygrywa” nad nią. Okno jest tworzone z visible(false) (mod.rs:304-307) i pokazywane później; powierzchnia wgpu powstaje leniwie po pokazaniu (surface.rs:1-12). Skutek: nakładka HTML z index.html:11-22 jest widoczna co najwyżej do utworzenia powierzchni; od tej chwili okno pokazuje solid CLEAR_COLOR (runtime.rs:323), czyli dokładnie to, co dispatch nazywa „pusty obraz”. Oczekiwana poprawka: albo dowód natywny (wymagany zakaz uruchamiania, więc status NIE_ZMIERZONO), albo zmiana statusów w tabela.md na „NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu”, bez „ZROBIONE”, oraz jawny wpis w BLOKADACH. Nie wolno zapisywać „nakładka zasłania” (tabela.md, wiersz 12 i sekcja „PRZED/PO”) jako fakt.

2. Kryterium 2 z dispatchu nie jest spełnione (runtime.rs:1838-1863). Test first_frame_hook_runs_once_at_the_first_presented_frame testuje tylko helper notify_first_frame. Oczekiwana poprawka: test na prawdziwej ścieżce (np. wydzielenie decyzji „czy ta klatka to klatka sesji” do funkcji czystej, wywoływanej z pętli, z testem, który czerwienieje po usunięciu wywołania w runtime.rs:1710), albo jawne przyznanie w tabela.md, że kryterium 2 NIE jest spełnione, z eskalacją do właściciela. Samo „zastrzeżenie” nie zamyka kryterium.

3. Tryb load i stan błędu w porcie nie są zrobione, a GOAL mówi o ładowaniu ogólnie (index.html:17 na sztywno „Tworzenie świata”; web: mapLoadingOverlay.ts:172-188 wybiera tytuł wg mode, a :237-252 pokazuje błąd z „Spróbuj ponownie”). Oczekiwana poprawka: przekazanie trybu do okna (np. parametr w URL lub zdarzenie przed pokazaniem) i etykiety load, albo decyzja właściciela o rozdzieleniu na osobny ID, zapisana w tabela.md z odnośnikiem do decyzji.

4. Napis „Przygotowanie…” nie ma markera i18n-allow: src-tauri/frontend-v2/public/map3d/index.html:33. Wszystkie inne polskie napisy w tym pliku mają marker w tej samej linii. Oczekiwana poprawka: dopisać `<!-- i18n-allow: web copy mlo-phase-start (locales/pl/ui-panels.ftl) -->` w tej samej linii. Uwaga: tools/i18n/check-new-code-en.mjs raportuje tylko 2 pliki (mod.rs, runtime.rs), więc bramka CI tego nie złapie; to naruszenie zasady z dispatchu, nie błąd bramki.

5. Test notify_first_frame: linia runtime.rs:1863 („notify_first_frame(&mut none);”) nie ma asercji. Nit: dopisać asercję, że wywołanie bez haczyka nie panikuje, albo usunąć to wywołanie.

6. Tabela (tabela.md) podaje runtime.rs:1856 jako drugie wywołanie w teście; zgodne z kodem. Brak poprawki poza punktem 1.

Uwagi procesowe:
- Dispatch wymaga, by bramki długie (gpu3d-lokalnie, bridge-contract, harness mapa-duza) były wykonane lub jawnie NIESPRAWDZONE; operator zostawił je NIESPRAWDZONE, co jest dopuszczalne dla rundy, ale nie zamyka kryterium 3 przed Final Control.
