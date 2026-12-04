'use strict';
// R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1 runda 2 — bundle POMIAROWY (poza repo, outDir z ENDTURN_ARMY_DIST).
// Wstrzykuje do main.ts jedynie sondę `__endturnModalProbe.openArmy()`, która wywołuje publiczną funkcję
// showArmyMergePanel (ten sam panel, który gra pokazuje przy łączeniu armii). Logika gry NIE jest zmieniana.
const { defineConfig } = require('vite');

const probe = `
    (window as any).__endturnModalProbe = {
      openArmy: () => {
        const row = (id: string) => ({ id, typeId: 'Wojownik', typeLabel: 'Wojownik', name: 'Wojownik', icon: '', ruchLeft: 2, ruchMax: 2 });
        showArmyMergePanel({
          hexLabel: '(0,0)', existing: [row('probe-a')] as any, arriving: row('probe-b') as any,
          arrivingCount: 1, onMerge: () => {}, onSeparate: () => {},
        });
        return isArmyMergePanelOpen();
      },
    };
`;

const inject = {
  name: 'endturn-modal-live-army-probe',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/main.ts')) {
      const anchor = '    (window as any).__civ_getResearchedTechs = () => Array.from(player.zbadane);';
      if (!code.includes(anchor)) throw new Error('Army probe: main anchor missing');
      return code.replace(anchor, anchor + '\n' + probe);
    }
    return null;
  },
};

module.exports = defineConfig({
  root: '.',
  plugins: [inject],
  build: {
    outDir: process.env.ENDTURN_ARMY_DIST || '/tmp/claude-0-endturn-q1-r2/dist-army',
    emptyOutDir: true,
    minify: false,
  },
});
