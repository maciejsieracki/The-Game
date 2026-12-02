# Z1 — BLOCK / INFRA

Własna próba infrastrukturalna Evaluatora (bez zmian w repozytorium):

- utworzenie `AF_UNIX/SOCK_STREAM` zakończyło się `Operation not permitted`
  (errno 1), więc nie ma kwalifikowanego kanału do odtworzenia granicy procesu
  Tauri;
- `pkg-config --exists gtk+-3.0` zwrócił 1;
- `pkg-config --exists webkit2gtk-4.1` zwrócił 1.

Sondy DOM → stdio `current-bridge` nie zastępują dowodu faktycznego okna
Tauri i `engine_command`. Werdykt Z1: **BLOCK/INFRA**, bez zarzutu GAME i bez
zmiany kandydata.
