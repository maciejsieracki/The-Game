# ZASADA MODELI AUTOBOT (CLAUDE.md, stała zasada 2) — czytaj PRZED każdym startem Workflow
- Operator = HAIKU 5.5 domyślnie (poprawki, testy, dokumentacja, REPIN z gotową tabelą, parametry, małe UI).
- Operator = SONNET tylko z PISEMNYM UZASADNIENIEM w dispatchu i w args.sonnetWhy (temat obiektywnie trudny: duży diff, wiele ścieżek, balans AI, kod Rust > 1 partii) albo po 5 nieudanych rundach Haiku tego samego ID (drabina: rundy 6–10, Operator i Obrona = SONNET 5.6 effort medium, numeracja ciągła; właściciel 2026-12-30). Po 10 rundach LIMIT-10-EXCEEDED.
- Operator = OPUS 5.5 (wszystkie etapy) tylko dla pamięci/GPU/grafiki Rust.
- Obrona = HAIKU w rundach 1–5 (w rundach 6–10 jak Operator: SONNET medium). Evaluator = SONNET. Final Control = SONNET.
- args.opModel ustawiaj ŚWIADOMIE per temat; nie kopiuj z poprzedniego wywołania.
- Skrypt WEB-NEW.js wymusza: Sonnet na Operatorze bez args.sonnetWhy, args.haikuFailures>=5 i args.round>=6 = błąd; Obrona = Haiku w rundach 1–5, w rundach 6–10 Sonnet (poza Opus).
- Etykiety agentów w oknie Background tasks zawierają etap i model.
