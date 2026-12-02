import json
from pathlib import Path
import re
import subprocess
import sys

repo = sys.argv[1] if len(sys.argv) > 1 else 'the-game'
web_pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75'
rust_pin = 'b6f6a999bd1983dd638644f68e1479c56cbb9539'


def read(commit, path):
    return subprocess.check_output(['git', '-C', repo, 'show', f'{commit}:{path}'], text=True)


web_blob = read(web_pin, 'gra/data/econ-params.json')
rust_blob = read(rust_pin, 'rust-port/engine/data/econ-params.json')
web = json.loads(web_blob)['handel_surowce']
rust = json.loads(rust_blob)['handel_surowce']
code = read(rust_pin, 'rust-port/engine/src/domain/diplomacy.rs')
prices_text = re.search(r'let resource_prices_per_block = BTreeMap::from\(\[([\s\S]+?)\]\);', code).group(1)
steps_text = re.search(r'const STEP_TEN_RESOURCES: &\[&str\] = &\[([\s\S]+?)\];', code).group(1)
prices = {key: float(price) for key, price in re.findall(r'\("(\w+)"\.to_owned\(\), (\d+\.\d+)\)', prices_text)}
steps = set(re.findall(r'"(\w+)"', steps_text))
rows = json.loads(Path(__file__).with_name('pin.jsonl').read_text().splitlines()[0])['catalog']
assert set(prices) == {row['id'] for row in rows}
assert all(prices[row['id']] == row['pn'] for row in rows)
assert all((10 if row['id'] in steps else 1) == row['step'] for row in rows)
assert all(web['cena_' + row['id']]['normal'] == rust['cena_' + row['id']]['normal'] == row['pn'] for row in rows)
print(json.dumps({
    'webCatalog': len(rows), 'rustCatalog': len(prices), 'rustStepTen': len(steps),
    'samePriceAndStep': True, 'sameEngineJsonNormalRows': True, 'sameCompleteEconJson': web_blob == rust_blob,
}))
