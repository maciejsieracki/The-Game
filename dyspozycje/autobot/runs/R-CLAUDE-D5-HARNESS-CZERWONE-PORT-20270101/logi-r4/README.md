# logi-r4 — odtwarzalność pomiarów (obrona r4, zarzut 7)

Skrypty `run-r4.sh`, `run-ui2b.sh`, `run-ui2b-86.sh` zapisują do `$S/hcz-r4-logi`
i `$S/hcz-r4-tmp`, a pin czytają z `$S/pin-07d2fbd72` i `$S/pin-86d510c`
(`S=/tmp/claude-0/s/978716030049/scratchpad`). Katalogi pinów nie są w repo,
więc przed uruchomieniem trzeba je odtworzyć z commitów webu:

```bash
S=/tmp/claude-0/s/978716030049/scratchpad
mkdir -p $S/pin-07d2fbd72 $S/pin-86d510c $S/hcz-r4-logi $S/hcz-r4-tmp
git -C /home/user/The-Game archive 07d2fbd72 gra/src gra/data | tar -x -C $S/pin-07d2fbd72
git -C /home/user/The-Game archive 86d510c66 gra/src gra/data | tar -x -C $S/pin-86d510c
```

Worktree harnessu: `$S/wt-hcz` (gałąź `claude-wip/d5-hcz`), uruchomienia z
`src-tauri/frontend-v2`. Skrypty są zapisem historycznym; ich ścieżki nie zostały
zmienione, aby log odpowiadał temu, co faktycznie uruchomiono.

Wyniki pomiarów r4 (commit harnessu 1601496184 lub wcześniejszy, patrz pole
`pin`/czasy w plikach) są w tym katalogu: `level1a-07d2fbd72.out/json`,
`c4-07d2fbd72.*`, `level2-07d2fbd72.*`, `cycles-07d2fbd72.*`,
`hud-empire-07d2fbd72.*`, `ui2b-07d2fbd72.*`, `ui2b-86d510c.*`.
Pomiary ui2d i ui2e-cycles na HEAD są w `../logi-r6/`.
