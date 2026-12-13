---
name: autobot-tauri
description: "Prowadź orkiestrację i odbiór portu The Game Web → Rust/Tauri w CIV1–CIV4. Użyj do przekazania zadania, sprawdzenia START, usunięcia blokady lub wznowienia pracy. Nie dotyczy CIV Web ani publikacji gry."
---

# AutoBot: port Rust/Tauri

Otwórz [wspólny rejestr Tauri](https://github.com/maciejsieracki/The-Game/blob/docs/tauri-autobot-register-20261212/dyspozycje/rust-port/REJESTR-RUST.md), [rdzeń AutoBot](https://github.com/maciejsieracki/The-Game-Autobot/blob/6eb79e8f6c033bab8bd5cee60ba4a29369297792/.agents/skills/autobot-orchestration/SKILL.md) i [profil Rust/Tauri](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md). Z rdzenia odczytaj 02 przed przekazaniem roli, 03 przy wznowieniu i 04 przy blokadzie. Nie stosuj referencji 06 CIV Web ani jego poziomów. Jeżeli nie ma automatycznego wykrycia, otwórz ten plik przez przypięty Git; potwierdź tryb odczytu, nie deklaruj instalacji.

**Cel wspólny:** P0–P7 z prawdziwym przebiegiem „Nowa gra” → jeden `CreateSession` w Rust → natywna mapa z tej samej sesji; sam ten wycinek nie zamyka P7. Pełny Web PIN dopiero po odbiorze P7, na wejściu P8. CIV1 odpowiada za frontend i kreator, CIV2 za dane i kontrakt Rust, CIV3 za natywne renderowanie, CIV4 za build i niezależną bramkę natywną. CIV0 uzgadnia przekazania, nie zastępuje wykonawców.

1. Przy otwarciu tury odczytaj stan istniejącego ID: etap, właściciel, exact SHA, aktywny wykonawca, ostatni dowód i następna bramka. Rozróżnij przyjęcie dyspozycji przez czat od ACK wykonawcy i jego rzeczywistej pierwszej czynności.
2. Przy READY najpierw potwierdź właściwy dispatcher, rezerwację, prospektywny `00-dispatch`, model, zasoby i wyłączność. Najwyżej cztery aktywne karty globalnie, osobne sloty Cargo i 3D; nie zwalniaj M18 na podstawie raportu. Poza 3D Operator Luna Medium, Ewaluator/Final Control Luna High; 3D według profilu. Nie uruchamiaj duplikatu przy nieznanej dostawie.
3. Po DONE prześlij dokładne wejście jednemu następcy. Operator → niezależny Ewaluator → w razie zarzutów ten sam Operator w Obronie → niezależna reocena → osobny Final Control. ACK bez właściwej czynności nie jest żółtym statusem.
4. Przy BLOCK zachowaj ID, właściciela, miejsce i niezaliczoną bramkę. Odblokuj ten sam zakres lub rusz rozłączny krok już otwartego toru. Gdy obowiązuje Hermes, nie zastępuj jego Kanbana plikiem, zwykłą wiadomością lub skryptem. Brak odczytu/rezerwacji lub kwalifikowanej roli to BLOCK z właścicielem i warunkiem wznowienia; nie fabrykuj START i nie ponawiaj zamkniętego pilotażu.
5. Odbiór zdarzeniowy wykonuj niezwłocznie, a istniejący heartbeat asekuracyjnie. W rejestrze utrwal ID, rolę, czas i pierwszy dowód; jeżeli po terminalu nie ma legalnego następcy, zapisz konkretne brakujące wejście i weryfikację. Odczyt tego pliku nie legalizuje zmiany zasad gry, uruchomienia adaptera, nowej puli, merge'u ani wdrożenia.
