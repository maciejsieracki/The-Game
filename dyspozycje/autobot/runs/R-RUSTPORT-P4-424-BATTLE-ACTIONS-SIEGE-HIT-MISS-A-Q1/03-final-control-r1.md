# #424 A · Final Control r1/5

## Werdykt

**PASS — część A.** Kontrola wykonana na źródle `HEAD dc287e5411a1547a474e63bb9e00416fd304275d`, przy dispatchu `d4f3208cd07f22636f443e4837ab71b858587fa1`.

## Rozstrzygnięcie zarzutów

1. **ODDAL.** `424-a-operator/web-probe.json` (SHA-256 `366ce684bd4edfb5979714901ce0a20416017deb0b43bfa38ff9ba9f03566c2c`) jest izolowanym fixture z innymi parametrami (`hitPct=70`, HP `20`, `dmg=58`), więc sam nie był dowodem parytetu sceny. Nie jest to jednak różnica produktu: pełny przypięty WEB trace dla `rt_mur_machiny_wylom` pokazuje dokładnie `d1→a2`, `T=139248`, `dmg=2`, `DMG a2 2` oraz `a5→d1`, `T=149328`, `dmg=0` bez `DMG` (`web-scene-trace-full.log`, SHA-256 `cf304ca0c283d388899a0e4525dd51b59521d7aa82240cabef23a74f7e2b7d5d`). Odpowiada to obronie r1 i Rustowi.

2. **ODDAL.** Początkowe wiązanie tylko po parze jednostek było niejednoznaczne, lecz nowa sonda wiąże rekord w tej samej klatce producenta przez `(attacker,target,land_at)`, wymaga jednego pending `Shot`, `land_at == v_now`, jednego nowego rekordu celu i sprawdza callback. Gotową `./424-a-operator/prod_probe_interleaved` odtworzono w cwd runu: **rc=0**, wynik identyczny z zapisanym `prod-interleaved.log` (SHA-256 obu `32887984671a62a25dd3f6f30b107448ea4534a3c8ae277a3b3b50cb982a6803`). Kontrolne fakty: `d1→a2` `138864→139248`, `hit_pct=39`, `roll=16.185780870728195`, `missed=false`, `dmg=2`, `damage_callback=true`; `a5→d1` `148944→149328`, `hit_pct=40`, `roll=61.068209051154554`, `missed=true`, `dmg=0`, `damage_callback=false`; `seen_hit=true`, `seen_miss=true`, `pending_shots=0`.

## Granice i dług

To jest PASS wyłącznie dla **#424 A**. **#424 B pozostaje nieotwarte** i nie wynika z tego raportu żadne upoważnienie do zmiany produktu ani publikacji. Nie stwierdzam rzeczywistego długu produktu. Pozostaje jedynie neutralny dług dokumentacyjny: izolowany `web-probe.json` może być mylony z trace’em scenariusza; nie blokuje to A po dołączeniu pełnego trace’u i dowodu interleaved.
