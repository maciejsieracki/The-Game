// R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224: Tauri save slot service (`saveSlots.ts`) over a fake shell.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createTauriSaveSlotsService } from './saveSlots.ts';
import { LocalizedError } from './localizedError.ts';

const localesDir = new URL('../../../../locales/', import.meta.url);
const commandsRs = readFileSync(new URL('../../../src/lib.rs', import.meta.url), 'utf8');

const COMMANDS = ['list_saves', 'write_save', 'read_save', 'delete_save', 'allocate_save_slot', 'set_last_played'];

/** A reply of `list_saves` exactly as `save_slots::SaveSlotsDto` serializes it. */
const LISTING = {
  slots: [
    {
      slotId: 'rzym-1',
      label: 'Rzym',
      tura: 3,
      savedAt: '2026-12-24T10:00:00.000Z',
      mapSize: 'Standardowy',
      worldType: 'kontynenty',
      civId: 'rzymianie',
      unitsCount: 2,
      citiesCount: 1,
      seed: 13732,
      saveOrigin: '',
    },
  ],
  lastPlayed: 'rzym-1',
  autosaves: [],
  storageAvailable: true,
  diskSlotPrefix: 'fsa:',
};

/** Fake shell: one handler per command; records every call. */
function shell(handlers = {}) {
  const calls = [];
  return {
    calls,
    async invoke(command, args) {
      calls.push([command, args]);
      if (!(command in handlers)) throw new Error(`unexpected command ${command}`);
      return handlers[command](args);
    },
  };
}

/** The Tauri rejection of a `SaveSlotError`: the serialized object, not an `Error`. */
const failing = (code, message) => ({ code, message });

async function rejected(promise) {
  return promise.then(() => assert.fail('expected a rejection'), (error) => error);
}

test('the six save commands are registered in the shell under the names the service calls', () => {
  for (const name of COMMANDS) {
    assert.ok(commandsRs.includes(`save_slots::${name}`), name);
  }
});

test('list decodes the shell reply and keeps the disk prefix and empty autosaves', async () => {
  const transport = shell({ list_saves: () => structuredClone(LISTING) });
  const dto = await createTauriSaveSlotsService(transport).list();
  assert.deepEqual(dto, LISTING);
  assert.deepEqual(transport.calls, [['list_saves', {}]]);
});

test('list drops fields the shell did not promise and rejects a malformed reply by name', async () => {
  const extra = { ...LISTING, unknownField: 1, slots: [{ ...LISTING.slots[0], extra: true }] };
  const dto = await createTauriSaveSlotsService(shell({ list_saves: () => extra })).list();
  assert.equal('unknownField' in dto, false);
  assert.equal('extra' in dto.slots[0], false);

  const broken = [
    { ...LISTING, storageAvailable: 'yes' },
    { ...LISTING, slots: {} },
    { ...LISTING, slots: [{ ...LISTING.slots[0], unitsCount: -1 }] },
    { ...LISTING, slots: [{ ...LISTING.slots[0], seed: 1.5 }] },
    { ...LISTING, lastPlayed: 7 },
    { ...LISTING, diskSlotPrefix: undefined },
    null,
  ];
  for (const reply of broken) {
    const error = await rejected(createTauriSaveSlotsService(shell({ list_saves: () => reply })).list());
    assert.ok(error instanceof LocalizedError, JSON.stringify(reply));
    assert.equal(error.textKey, 'err-save-slots-bad-response', JSON.stringify(reply));
  }
});

test('a rejected command becomes a LocalizedError with the player text of its code', async () => {
  const transport = shell({
    delete_save: () => { throw failing('not_found', 'no save in slot "x"'); },
  });
  const error = await rejected(createTauriSaveSlotsService(transport).delete('x'));
  assert.ok(error instanceof LocalizedError);
  assert.equal(error.message, 'no save in slot "x"');
  assert.equal(error.textKey, 'err-save-slots-not-found');
  assert.deepEqual(transport.calls, [['delete_save', { slot: 'x' }]]);
});

test('every error code of the shell has a player text; unknown codes fall back', async () => {
  const codes = ['invalid_slot', 'not_found', 'corrupt', 'invalid_content', 'invalid_meta', 'forbidden_window', 'permission_denied', 'io'];
  for (const code of codes) {
    const transport = shell({ read_save: () => { throw failing(code, `${code} happened`); } });
    const error = await rejected(createTauriSaveSlotsService(transport).read('rzym-1'));
    assert.equal(error.textKey, `err-save-slots-${code.replaceAll('_', '-')}`, code);
  }
  for (const thrown of [failing('constructor', 'x'), failing('toString', 'y'), new Error('Tauri runtime unavailable')]) {
    const transport = shell({ read_save: () => { throw thrown; } });
    const error = await rejected(createTauriSaveSlotsService(transport).read('rzym-1'));
    assert.equal(error.textKey, 'err-save-slots-unknown', String(thrown.code));
    assert.equal(error.message, thrown.message);
  }
});

test('allocate returns the new slot id and rejects an empty or non-text reply', async () => {
  const transport = shell({ allocate_save_slot: ({ label }) => `${label}-id` });
  assert.equal(await createTauriSaveSlotsService(transport).allocateSlotId('Rzym'), 'Rzym-id');
  assert.deepEqual(transport.calls, [['allocate_save_slot', { label: 'Rzym' }]]);
  for (const reply of ['', 3, null]) {
    const error = await rejected(createTauriSaveSlotsService(shell({ allocate_save_slot: () => reply })).allocateSlotId('x'));
    assert.equal(error.textKey, 'err-save-slots-bad-response', String(reply));
  }
});

test('write and read move the save text unchanged in both directions', async () => {
  const text = '{"state":{"turn":3},"note":"\u0142\u00f3d\u017a \u2014 end\\n"}\r\n';
  const stored = new Map();
  const transport = shell({
    write_save: ({ slot, content }) => {
      stored.set(slot, content);
      return { ...LISTING.slots[0], slotId: slot };
    },
    read_save: ({ slot }) => stored.get(slot),
  });
  const slots = createTauriSaveSlotsService(transport, () => new Date('2026-12-24T10:00:00.000Z'));
  const meta = await slots.write('rzym-2', text, 'Rzym');
  assert.equal(meta.slotId, 'rzym-2');
  assert.deepEqual(transport.calls[0], [
    'write_save',
    { slot: 'rzym-2', content: text, label: 'Rzym', savedAt: '2026-12-24T10:00:00.000Z' },
  ]);
  assert.equal(await slots.read('rzym-2'), text);
  assert.equal(await slots.read('rzym-2'), text, 'the same bytes on every read');
});

test('the save time is read from the injected clock at each write, never from the listing', async () => {
  const times = ['2026-12-24T10:00:00.000Z', '2028-02-29T23:59:59.999Z'];
  const sent = [];
  const transport = shell({
    write_save: ({ slot, savedAt }) => {
      sent.push(savedAt);
      return { ...LISTING.slots[0], slotId: slot, savedAt };
    },
    list_saves: () => structuredClone(LISTING),
  });
  const clock = () => new Date(times.shift());
  const slots = createTauriSaveSlotsService(transport, clock);
  await slots.list();
  assert.deepEqual(sent, [], 'listing takes no time');
  await slots.write('a', '{}', '');
  await slots.write('b', '{}', '  padded  ');
  assert.deepEqual(sent, ['2026-12-24T10:00:00.000Z', '2028-02-29T23:59:59.999Z']);
  assert.equal(transport.calls[2][1].label, '  padded  ', 'the label is sent as given; the shell trims it');
});

test('write refuses a label or time the shell rejects, with the player text of invalid_meta', async () => {
  const transport = shell({
    write_save: () => { throw failing('invalid_meta', 'save label must be at most 120 characters'); },
  });
  const error = await rejected(createTauriSaveSlotsService(transport, () => new Date(0)).write('a', '{}', 'x'.repeat(121)));
  assert.ok(error instanceof LocalizedError);
  assert.equal(error.textKey, 'err-save-slots-invalid-meta');
});

test('read rejects a reply that is not text; write rejects a malformed meta header', async () => {
  const reader = createTauriSaveSlotsService(shell({ read_save: () => ({ notText: true }) }));
  assert.equal((await rejected(reader.read('a'))).textKey, 'err-save-slots-bad-response');
  const writer = createTauriSaveSlotsService(shell({ write_save: () => ({ slotId: 'a' }) }));
  assert.equal((await rejected(writer.write('a', '{}', ''))).textKey, 'err-save-slots-bad-response');
});

test('setLastPlayed sends the slot id; a missing save is refused by the shell', async () => {
  const transport = shell({
    set_last_played: ({ slot }) => {
      if (slot !== 'rzym-1') throw failing('not_found', `no save in slot ${JSON.stringify(slot)}`);
      return null;
    },
  });
  const slots = createTauriSaveSlotsService(transport);
  await slots.setLastPlayed('rzym-1');
  const error = await rejected(slots.setLastPlayed('nope'));
  assert.equal(error.textKey, 'err-save-slots-not-found');
  assert.deepEqual(transport.calls.map(([command]) => command), ['set_last_played', 'set_last_played']);
});

test('every save error key exists in the Polish and the English catalog', () => {
  const keys = [...new Set(readFileSync(new URL('./saveSlots.ts', import.meta.url), 'utf8')
    .match(/err-save-slots-[a-z-]+/g))];
  assert.ok(keys.length >= 9, String(keys.length));
  for (const lang of ['pl', 'en']) {
    const catalog = readFileSync(new URL(`${lang}/ui-save-slots.ftl`, localesDir), 'utf8');
    for (const key of keys) {
      assert.match(catalog, new RegExp(`^${key} = `, 'm'), `${lang}: ${key}`);
    }
  }
});
