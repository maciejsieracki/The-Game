import sys, re
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf8').read()
line = "execFileSync('tar', ['-xf', join(workDir, 'pin.tar'), '-C', workDir]);"
assert s.count(line) == 1, s.count(line)
ins = line + "\nwriteFileSync(join(workDir, 'gra/data/units.json'), execFileSync('git', ['-C', repoRoot, 'show', '07d2fbd72:gra/data/units.json']));"
open(dst, 'w', encoding='utf8').write(s.replace(line, ins))
print('patched', dst)
