import re,sys
p='gra-p/src/main.ts'
s=open(p,encoding='utf8').read()
start=s.index("    (window as any).__growthAudit = {\n      dump: () => ({ turn, cities:")
end=s.index("      setOwnerRation:", start)
new='''    (window as any).__growthAudit = {
      dump: () => {
        const nodes = buildAllTerritoryNodes();
        const hexList: any[] = [];
        for (const key of Object.keys(map.hexes)) { const h: any = map.hexes[key]; if (h && h.ulepszenie && h.ulepszenie !== 'brak' && h.ulepszenie !== 'Brak') hexList.push(h); }
        const kindOf = (oid: number): string => isHuman(oid) ? 'gracz' : isBarbarian(oid) ? 'barb' : isOwnerClusterCityState(oid, ownerCityStateOpts()) ? 'cs' : typCityCopyOwners.has(oid) ? 'kopia' : 'ai';
        const ownersSeen = [...new Set(cities.map((c: any) => c.ownerId))];
        const owners: any = {};
        for (const oid of ownersSeen) {
          const t: any = getLastEmpireFoodTick(oid as number);
          const st: any = empireFoodStates.get(oid as number);
          owners[String(oid)] = { kind: kindOf(oid as number), zapasyPanstwa: st ? st.zapasyPanstwa : null, zapasyPrzed: t ? t.zapasyPrzed : null, zapasyPo: t ? t.zapasyPo : null,
            uprawa: t ? t.uprawaHodowla : null, wyzw: t ? t.wyzwienieLudnosci : null, nadwyzka: t ? t.nadwyzka : null, pomoc: t ? t.pomocMiastom : null,
            wojsko: t ? t.wojsko : null, przyrost: t ? t.przyrostZapasow : null, glodWojska: t ? t.glodWojska : null,
            stockpileOpt: autoRationsStockpileOwners.has(oid as number), epoka: (typeof empireEpochForOwner === 'function' ? empireEpochForOwner(oid as number) : null) };
        }
        return { turn, owners, cities: cities.map((c: any) => { const g = cityGrowthLive(c, map); const o: any = {};
          for (const k of Object.keys(c)) { const v = c[k]; if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') o[k] = v;
            else if (Array.isArray(v) && v.every((x: any) => typeof x === 'string')) o[k] = v; }
          o.wzrostProcent = g ? g.procentNaTure : null; o.nakarmione = g ? g.nakarmione : null;
          o.poziomRacjiOverride = c.poziomRacjiOverride === true;
          o.ownerKind = kindOf(c.ownerId);
          const t: any = getLastEmpireFoodTick(c.ownerId);
          const row: any = t ? t.perCityRows.find((r: any) => r.cityId === c.id) : null;
          if (row) { o.row = { produkcja: row.produkcja, kosztRacji: row.kosztRacji, bilans: row.bilans, wzrost: row.wzrostProcent, fed: row.nakarmione, bd: row.breakdown || null }; }
          const os: any = cityOrderState.get(c.id);
          if (os) { o.szczescie = os.szczescie ?? null; o.zdrowieOs = os.zdrowie ?? null; const cu = os.citizenUpkeep; o.upkeep = cu ? { missing: cu.missing, available: cu.available, growthPctDelta: cu.growthPctDelta, happinessDelta: cu.happinessDelta, required: cu.required } : null; }
          o.built = cityBuilt.get(c.id) || [];
          const imp: any = {}; let ownedImp = 0;
          for (const h of hexList) { const d = axialDistance(c.q, c.r, h.coords.q, h.coords.r); if (d > 3) continue;
            if (territoryOwnerAt(h.coords.q, h.coords.r, nodes) !== c.ownerId) continue; const k = (d <= 2 ? 'd2_' : 'd3_') + String(h.ulepszenie); imp[k] = (imp[k] || 0) + 1; ownedImp++; }
          o.imp = imp;
          return o; }) };
      },
'''
s=s[:start]+new+s[end:]
open(p,'w',encoding='utf8').write(s)
