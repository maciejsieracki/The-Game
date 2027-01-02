STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-INSTALATOR-GPU3D-20270101
GOAL: Poz. 123 — ustalić, czy instalator Windows powstaje bez cechy gpu3d; jeśli tak i 3D domyślne jest już wdrożone, dodać cechę w kroku budowania (tylko workflow); jeśli nie, raport z gotową zmianą jako diff.
ZMIANY/COMMIT: Stan końcowy 7fdab882fe (claude-wip/d5-inst). Diff względem bazy bc89fe4427 (merge-base = bc89fe4427) obejmuje wyłącznie katalog runu: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md. Zmian w workflow, tools/** i gra/ brak. Allowlista zachowana. Nie commitowano, nie pushowano.
TESTY: (szczegóły w tabeli K1/K3 poniżej)
  - actionlint .github/workflows/*.yml: rc=0 (uwaga: samo `actionlint .github/workflows` zwraca rc=3 z powodu podania katalogu; to wada wywołania, nie pliku)
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 971, pass 971, fail 0, skipped 0, todo 0 (29 plików testowych)
  - node tools/i18n/check-new-code-en.mjs --base bc89fe4427: 0 trafień, 0 ostrzeżeń, 0 dodanych linii w zakresie, rc=0
  - git diff --check bc89fe4427 HEAD: rc=0; git diff --check (stan roboczy): rc=0
  - Kompilacja cargo: nie uruchamiana (brak zmian kodu; zgodnie z K2 nie była wymagana). Nie tworzono CARGO_TARGET_DIR, nic do usunięcia. Natywna aplikacja Tauri nie była uruchamiana.
BLOKADY: Brak po stronie tematu. Poza zakresem (nie blokuje): wpis poz. 123 w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:497 nadal mówi `default = []`, podczas gdy src-tauri/Cargo.toml:21 ma `default = ["gpu3d"]`. Plik nie jest na allowliście; aktualizacja należy do orkiestratora. Zgodnie z K2 sam instalator nie wymaga już zmiany: gpu3d wchodzi przez cechy domyślne, a krok `cargo tauri build --bundles msi,nsis --ci -- --locked` (tauri-windows.yml:69) nie używa --no-default-features. Realne uruchomienie okna 3D w instalatorze można potwierdzić tylko przebiegiem CI na Windows (poza tym tematem, bez rerunu).
RUNDY: 1/10 (bez rund naprawczych)
NASTĘPNY KROK: Orkiestrator: (a) zaktualizować wpis poz. 123 w ZADANIA-DZIALOW.md:497 (default = [] -> default = ["gpu3d"], decyzja R-CLAUDE-P4-3D-DOMYSLNIE z 2026-12-31) i zamknąć temat jako niepotrzebny do zmiany; (b) poz. 122 (wyzwalacz, koszt) pozostaje poza zakresem.
DEPLOY/PUSH: NIE WYKONANO

## Pomiar kryteriów końca (K1–K3) na 7fdab882fe

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: Cargo.toml stan | `grep -n 'default = ' src-tauri/Cargo.toml` -> `21:default = ["gpu3d"]`; :22 `gpu3d = ["dep:civ-renderer", "dep:pollster", "dep:gtk", "dep:windows"]` | spełnione (ustalone) |
| K1: tauri.conf* stan | `grep -c '"features"' src-tauri/tauri.conf.json` -> 0 (brak nadpisania cech) | spełnione (ustalone) |
| K1: tauri-windows.yml stan | `grep -n 'gpu3d\|cargo tauri build' .github/workflows/tauri-windows.yml` -> :24 komentarz „since 2026-12-31 the default features include gpu3d”; :69 `cargo tauri build --bundles msi,nsis --ci -- --locked` (bez --features / --no-default-features) | spełnione (ustalone) |
| K1: status D2 poz. 7 (plik:linia) | `sed -n 113p dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` -> „7. FRONT-PRZELACZNIK-B — 3D domyślne … ✅ ZROBIONE 2026-12-23” | spełnione (ustalone) |
| K1: rozstrzygnięcie premisy dispatchu | Dispatch zakładał `default = []`; na 7fdab882fe jest `default = ["gpu3d"]` (Cargo.toml:21), więc premisa „instalator bez gpu3d” jest nieaktualna | spełnione (ustalone) |
| K2: warunek gałęzi „instalator bez gpu3d i 3D domyślne wdrożone” | Warunek fałszywy (gpu3d obecny przez default, krok build bez --no-default-features). Nie dodawano cechy, brak diffa w workflow | spełnione (gałąź: brak zmian) |
| K2: pomiar cargo check z cechą | Nie wykonano: brak zmian w kodzie i workflow, a pełna kompilacja wymaga GTK/Windows SDK | niemierzalne lokalnie; powód podany |
| K3: actionlint 0 | `actionlint .github/workflows/*.yml` -> rc=0 | spełnione |
| K3: tools/*.test.mjs i tools/i18n/*.test.mjs zielone | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` -> tests 971, pass 971, fail 0 | spełnione |
| K3: git diff --check czysty | `git diff --check bc89fe4427 HEAD` rc=0; `git diff --check` rc=0 | spełnione |
| K3: bramka języka 0 | `node tools/i18n/check-new-code-en.mjs --base bc89fe4427` -> 0 trafień, 0 ostrzeżeń, rc=0 | spełnione |
| K3: nie uruchamiać natywnej aplikacji | Nie uruchamiano | spełnione |
| K3: nie rozszerzać wyzwalaczy (poz. 122) | `git diff --name-only bc89fe4427 HEAD` -> wyłącznie 3 pliki w katalogu runu; .github/workflows nie zmienione | spełnione |
| Allowlista | `git diff --name-only bc89fe4427 HEAD` -> wyłącznie katalog runu (w allowliście) | spełnione |
| Merge-base | `git merge-base 7fdab882fe bc89fe4427` -> bc89fe44270f1c78c37211347105d5a83cf6b754 | spełnione |

Kryteria niemierzalne lokalnie: skutek cechy gpu3d w binarce instalatora Windows (wymaga CI windows-2022). Powód: brak GTK/Windows SDK i zakaz uruchamiania natywnej aplikacji.

## Orzeczenia per zarzut

1. NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: ODDAL dla tematu. Teza „brak wad w zakresie tematu” jest prawdziwa: diff 99904b0abd i cały zakres bc89fe4427..7fdab882fe mieszczą się w allowliście, a ustalenia Operatora i Obrony są zgodne ze stanem repo. Uwaga poza zakresem (nit ZADANIA-DZIALOW.md:497, `default = []`) jest prawdziwa, ale plik nie jest na allowliście tematu; przekazuję ją orkiestratorowi do integracji, nie do poprawki w tym temacie.

Odpowiedź Obrony nr 1 (odrzucenie zarzutu z dowodem) jest zasadna i zgodna z tym orzeczeniem.

## Uzasadnienie werdyktu

PASS-WITH-NOTES, defenseNeeded=false: nie ma wady wymagającej kolejnej rundy. Operator poprawnie zamknął premisę dispatchu (default = [] jest nieaktualne), a brak zmian w workflow jest właściwą odpowiedzią na K2. Uwagi (poz. 123 w ZADANIA-DZIALOW.md, nieweryfikowalność lokalna cechy gpu3d na Windows) nie wymagają poprawki przed integracją tematu.
