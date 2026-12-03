#!/usr/bin/env python3
"""Tabele tura po turze dla miast-państw (ownerId 9-11 lub 53-55 w runach max).

Wejście: JSON z runu harnessu (R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1/evidence/*.json,
gałąź origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0). Wyjście: markdown na stdout.
Uruchamiać z -I (bez lokalnych modułów). Brak zmian w grze; wyłącznie odczyt JSON.

Użycie: python3 -I analiza-tabel-tura.py <run.json> <owner_ids np. 9,10,11>
"""
import json
import sys


def main():
    path = sys.argv[1]
    owners = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else [9, 10, 11]
    d = json.load(open(path, encoding='utf-8'))
    print(f"### civ={d['civ']} seed={d['seed']} tur={d['turns']} "
          f"settings={json.dumps(d['settings'], ensure_ascii=False)}")
    print()
    print('| tura | miasto (q,r) | owner | pop | wzrost% | racja | wzrostUlam | pop-sum CS |')
    print('|---|---|---|---|---|---|---|---|')
    for t in d['perTurn']:
        cs = sorted(
            [c for c in t['dump']['cities'] if c['ownerId'] in owners],
            key=lambda c: (c['q'], c['r']),
        )
        if not cs:
            continue
        total = sum(c['population'] for c in cs)
        for i, c in enumerate(cs):
            ulam = c.get('wzrostUlamkowy')
            ulam_s = '' if ulam is None else f"{ulam:.4f}"
            tot_s = str(total) if i == 0 else ''
            print(f"| {t['turn']} | {c['name']} ({c['q']},{c['r']}) | {c['ownerId']} | "
                  f"{c['population']} | {c.get('wzrostProcent')} | {c.get('poziomRacji')} | "
                  f"{ulam_s} | {tot_s} |")
    print()


if __name__ == '__main__':
    main()
