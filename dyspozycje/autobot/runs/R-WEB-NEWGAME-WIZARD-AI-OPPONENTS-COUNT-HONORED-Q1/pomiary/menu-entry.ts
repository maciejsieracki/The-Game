// Pomiar (tylko odczyt): opcje suwaka "Cy" (typy cywilizacji) w kreatorze dla kazdej epoki startu.
import { civTypesMenuForMapLabel } from '../../../../../gra/src/map/newGameMapDefaults';
import civsRaw from '../../../../../gra/data/civs.json';

const roster = (civsRaw as any).cywilizacje as any[];
for (const epoch of ['kamien', 'braz', 'zelazo']) {
  for (const size of ['Standardowy', 'Duży', 'Ogromny']) {
    const b = civTypesMenuForMapLabel(size, epoch, roster as any);
    console.log(JSON.stringify({ epoch, size, opcje: b.opts, domyslny: b.opts[b.domyslny] }));
  }
}
