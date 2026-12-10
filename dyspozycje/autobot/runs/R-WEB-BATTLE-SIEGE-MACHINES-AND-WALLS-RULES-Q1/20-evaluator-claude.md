# R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1 — Evaluator (Claude), runda 2/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1
GOAL: niezalezna ocena kandydata dc1be7ca8 (baza d72900e5b) — M1/M2/P1 + dowody.
ZMIANY/COMMIT: ten raport. Kandydat: allowlista OK (git diff --name-only d72900e5b..dc1be7ca8 = raport operatora + gra/tools/battle-siege-machines-walls-mutation-test.cjs; zmiana 1 linii: marker M2-brama dopasowany do battleScene.ts l. 8956). battleScene.ts NIE zmieniony w r2; brak osłabionych testów, brak zmian logiki poza zakresem.

TESTY (własny przebieg w worktree, dc1be7ca8, npm ci --ignore-scripts):
tsc --noEmit rc=0 | battle-siege-machines-walls-test rc=0 (12 scen.) | mutation 8/8 rc=0 | logic 213/213 | tech-tree 20/0 | research 33/0 | unit-replace 21/21 | combat 6/6 | unit-power 6/0 | engagement-lock rc=0 | engagement-lock-mutation rc=0 (13 mutacji) | hybrid-salvo rc=0 | hybrid-salvo-mutation rc=0 | cavalry-melee-exception rc=0 | cavalry-melee-mutation rc=0 (5/5) | skip-equals-auto 42 ok/0 fail.
WLASNA MUTACJA (P1, battleScene.ts l. 10058): `wallDefenderAmmo = this.siegeWallCol >= 0` (usuniety warunek attacker.side === 'def' => pociski ATAKUJACEGO tez nieskonczone w bitwie o mury) -> battle-siege-machines-walls-test rc=0 (PRZEZYLA, niewykryta). Przywrocono plik (git checkout), brak zmian w drzewie.

ZARZUTY:
1. [P1, test/dowod] Brak wykrycia mutacji "pociski atakujacego nieskonczone" (wymaganej wprost w dispatchu: "pociski atakującego nieskończone"). Scenariusze P1 to tylko sc=siege-def-ammo-walls (obronca z murem) i sc=siege-def-ammo-nowalls (kontrola bez murow, siegeWallCol<0); brak sondy ammo ATAKUJACEGO w bitwie z murem. Plik mutacyjny ma 8 mutacji (M1 x5, M2 x2, P1 x1 = tylko "obronca zuzywa"); brak mutacji dla strony atakujacej. Dowod: moja mutacja wyzej, rc=0 z testu. Wymog dispatchu: P1 "bez murów: maleją i się nie odnawiają" + lista mutacji obejmujaca atakujacego.
2. [K8, bramka] Pelna tabela plik|baza|kandydat|rc dla battle-* i siege/wall/gate/mur/katap/taran NIE wykonana (operator przyznaje: "NIE WYKONANO"); jedyna pozycja baza vs kandydat to bitwa-obroncy-mur-kolumny-test (rc=1 oba, przedistniejacy). Brak dowodu braku regresji w ~180 testach po zmianach battleScene.ts (zakres M1/M2/P1 z r1). Nie sprawdzalem tego sam wobec tej luki w dowodzie operatora (NIE ZMIERZONO).
3. [K9, pomiar] Pomiar AUTO przed/po na maksimum (mur kamienny i palisada, >=4 ziarna, szybkosc idx 9: zwyciezca, ocalali, tury, zabici przez katapulty, zablokowani lucznicy, nieskonczone strzaly obroncy) NIE wykonany; ryzyko _meleeBlockedByWall (brama/wieza, R2; l. 8953-8965, 4 miejsca uzycia l. 8983/9033/9050/9084/9415/9945) nieocenione pomiarem. Wymog dispatchu pkt (4) i zadania r2 pkt (3) niespelnione.
4. [raport] Raport operatora: tsc "rc=0 (znany blad eventViewport.ts:38 nie wystapil)" — potwierdzone w moim przebiegu (rc=0); bez zarzutu. Natomiast raport podaje "NIE ZMIERZONO: ...pozostale bramki z listy" mimo ze lista (logic, tech-tree, research, unit-replace, combat, unit-power) nie zostala przez operatora uruchomiona — ja je uruchomilem (zielone), wiec luka to tylko brak dowodu operatora, nie wada kodu.

OCENA: kod M1/M2/P1 przechodzi wszystkie bramki, ktore uruchomilem; wady dotycza kompletnosci dowodow (zarzuty 1-3). Brak werdyktu koncowego (to rola FC).
BLOKADY: brak techniczne. Proxy 403 (android.clients.google.com, www.google.com) bez wplywu.
RUNDY: 2/5
NASTEPNY KROK: r3 Operator: dodac sonde+mutacje ammo atakujacego (z murem), K8 tabela, K9 pomiar na maksimum; albo decyzja orkiestratora o przeniesieniu K9 do osobnego tematu.
DEPLOY-PUSH: NIE WYKONANO
