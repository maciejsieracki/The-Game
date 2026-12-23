#!/bin/bash
# Skrypt startowy srodowiska: narzedzia native-harness (Xvfb, WebKitWebDriver, tauri-driver 2.2.0).
# Idempotentny, nieinteraktywny, bez sekretow. Nie dotyka repo The-Game (dziala tez bez niego).
# Blad apt z dotychczasowej listy pakietow konczy skrypt kodem != 0, jak dotad; brak webkit2gtk-driver tylko ostrzega.
# Brak cargo albo nieudana instalacja tauri-driver (takze po limicie 900 s): komunikat i kod 0, sesja startuje dalej.
set -e
export DEBIAN_FRONTEND=noninteractive
export PATH="$PATH:/usr/local/bin:/root/.cargo/bin"
apt-get update -qq
apt-get install -y -qq libwebkit2gtk-4.1-0 libwebkit2gtk-4.1-dev xvfb xauth build-essential libssl-dev librsvg2-dev libayatana-appindicator3-dev libxdo-dev file
apt-get install -y -qq webkit2gtk-driver || echo "UWAGA: webkit2gtk-driver niedostepny; WebKitWebDriver nie bedzie w PATH"
if command -v tauri-driver >/dev/null 2>&1; then
  echo "tauri-driver: juz jest w PATH"
elif ! command -v cargo >/dev/null 2>&1; then
  echo "UWAGA: brak cargo, pomijam tauri-driver 2.2.0"
elif timeout 900 cargo install --locked --version 2.2.0 tauri-driver --root /usr/local; then
  echo "tauri-driver 2.2.0 zainstalowany: /usr/local/bin/tauri-driver"
else
  echo "UWAGA: instalacja tauri-driver 2.2.0 nie powiodla sie (lub przekroczyla 900 s); sesja startuje dalej"
fi
exit 0
