# R4 (Operator obrona r3; poprawka: wynik = result.winner): przeliczenie tabeli K4 bezposrednio z surowych JSON (dowody/). Zero symulacji; tylko odczyt.
# Uzycie: python3 -I pomiary/recheck-k4.py   (uruchamiane z katalogu runs/R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1)
import json, statistics, sys, os
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dowody')
def load(*names):
    out = []
    for n in names:
        out += json.load(open(os.path.join(BASE, n)))
    return out
def row(label, recs):
    A = O = L = 0; rounds = []; atk_alive = []; def_alive = []; bA = bD = dA = dD = 0; orders = []; kd = []; kA = []
    for r in recs:
        eh = r.get('endHp') or []
        aa = sum(1 for u in eh if u['side'] == 'atk' and u['alive'])
        da = sum(1 for u in eh if u['side'] == 'def' and u['alive'])
        # Wynik = pole result.winner silnika (nie liczba 'alive', ktora liczy tez rozbite-ale-zyjace jednostki).
        w = (r.get('result') or {}).get('winner')
        if w == 'atakujacy': A += 1
        elif w == 'obronca': O += 1
        else: L += 1
        rounds.append(r['rounds']); atk_alive.append(aa); def_alive.append(da)
        bA += r['blowsAtk']; bD += r['blowsDef']; dA += r['dmgAtk']; dD += r['dmgDef']
        orders.append(r['playerOrders']); kA.append(r['killsAtk']); kd.append(r['killsDef'])
    n = len(recs)
    med = statistics.median(rounds)
    print(f"{label:<58} n={n:2d} A/O/L={A}/{O}/{L} rundy_med={med:5.1f} ({min(rounds)}-{max(rounds)}) "
          f"zywi_atk={statistics.mean(atk_alive):4.1f} zywi_obr={statistics.mean(def_alive):4.1f} "
          f"ciosy={bA}/{bD} obrazenia={dA}/{dD} zabici_atk/obr={statistics.mean(kA):.1f}/{statistics.mean(kd):.1f} rozkazy_med={statistics.median(orders)}")
    return recs
def per_scen(label, recs):
    for scen in sorted(set(r['scen'] for r in recs)):
        row(f"{label} [{scen[:9]}]", [r for r in recs if r['scen'] == scen])
print('== lustro + mieszana, rozbicie na skladniki (n=12 na wiersz, chyba ze podano inaczej) ==')
per_scen('AUTO kandydat ed46bfefe', load('r3-B-cand-auto.json'))
per_scen('AUTO baza 1a571aee1', load('r3-B-base-auto.json'))
per_scen('RECZNA B7+B5 ce03de1b3 produkcja', load('r3-C-b7-B5-shim0.json'))
per_scen('RECZNA B7 bez B5 ebfb05805 shim=1', load('r3-C-b7-noB5-shim1.json'))
per_scen('RECZNA B7 bez B5 ebfb05805 produkcja (E+E2)', load('r3-E-b7-noB5-shim0.json', 'r3-E2-b7-noB5-shim0-s456.json'))
per_scen('RECZNA kandydat MUTACJA nofmr (F)', load('r3-F-cand-nofmr-attack.json'))
print('== kandydat produkcja, rozkaz move, ziarna 1-2 (A/A2/A3), wszystko z plikow ==')
per_scen('RECZNA kandydat plain move', load('r3-A-cand-plain.json', 'r3-A2-cand-plain.json', 'r3-A3-cand-plain.json'))
per_scen('RECZNA kandydat nofmr move', load('r3-A-cand-nofmr.json', 'r3-A2-cand-nofmr.json', 'r3-A3-cand-nofmr.json'))
print('== R4: baza 1a571aee1 w trybie RECZNYM (attack, shim=0, produkcja), 6 ziaren x 2 sklady, poziom max ==')
per_scen('RECZNA baza 1a571aee1 produkcja (R4)', load('r4-base-manual-attack-shim0.json'))
