#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repository = path.resolve(__dirname, '..');
// Podzial joba CI (R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101): bez flagi uruchamiane sa obie czesci
// (pelny przebieg lokalny). `--contract-only` = lista handlerow, test engine, kontrakt frontendu;
// `--probe-only` = lista handlerow, probe powloki Tauri. Suma obu trybow = pelny przebieg.
const argumentsList = process.argv.slice(2);
const contractOnly = argumentsList.includes('--contract-only');
const probeOnly = argumentsList.includes('--probe-only');
if (contractOnly && probeOnly) {
  console.error('bridge_contract.cjs: --contract-only and --probe-only cannot be combined');
  process.exit(2);
}
const manifest = path.join(repository, 'rust-port', 'engine', 'Cargo.toml');
const target = fs.mkdtempSync(path.join(os.tmpdir(), 'civ-engine-bridge-'));
const cleanupPaths = new Set([target]);
const engineLock = path.join(repository, 'rust-port', 'engine', 'Cargo.lock');
const hadEngineLock = fs.existsSync(engineLock);

function cleanup() {
  for (const directory of cleanupPaths) {
    fs.rmSync(directory, { force: true, recursive: true });
  }
  if (!hadEngineLock) {
    fs.rmSync(engineLock, { force: true });
  }
}

process.on('exit', cleanup);

function run(program, args, options = {}) {
  const result = spawnSync(program, args, {
    cwd: repository,
    encoding: 'utf8',
    env: { ...process.env, ...(options.env ?? {}) },
    stdio: options.stdio ?? 'inherit',
    timeout: options.timeout ?? 1_200_000,
  });
  assert.equal(result.error, undefined, `${program} ${args.join(' ')} could not start`);
  assert.equal(result.status, 0, `${program} ${args.join(' ')} failed`);
}

function runExpectedFailure(program, args, options = {}) {
  const result = spawnSync(program, args, {
    cwd: repository,
    encoding: 'utf8',
    env: { ...process.env, ...(options.env ?? {}) },
    stdio: 'pipe',
    timeout: options.timeout ?? 1_200_000,
  });
  assert.equal(result.error, undefined, `${program} ${args.join(' ')} could not start`);
  assert.notEqual(result.status, null, `${program} ${args.join(' ')} timed out`);
  assert.notEqual(result.status, 0, `${program} ${args.join(' ')} unexpectedly passed`);
  assert.ok(
    `${result.stdout}\n${result.stderr}`.trim().length > 0,
    `${program} ${args.join(' ')} failed without diagnostics`,
  );
  return result;
}

const shell = fs.readFileSync(path.join(repository, 'src-tauri', 'src', 'lib.rs'), 'utf8');
const rustContract = fs.readFileSync(
  path.join(repository, 'rust-port', 'engine', 'tests', 'bridge_contract.rs'),
  'utf8',
);

// Pelna lista komend Tauri (K1, R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223). Ta sama lista jest
// jawnie w rust-port/engine/tests/bridge_contract.rs (asercja `handlers`). Kolejnosc bez
// znaczenia; brak, nadmiar, duplikat albo nieznana komenda w ktorejkolwiek liscie czerwieni test.
const EXPECTED_TAURI_HANDLERS = [
  'engine_command',
  'render_session',
  'settings::get_language_setting',
  'settings::set_language_setting',
  'settings::set_system_language',
  'get_map_view',
  'set_map_view',
  'focus_map3d',
  'gpu3d_input',
  'save_slots::list_saves',
  'save_slots::write_save',
  'save_slots::read_save',
  'save_slots::delete_save',
  'save_slots::allocate_save_slot',
  'save_slots::set_last_played',
];

function tauriHandlers(shellSource) {
  const invocations = [...shellSource.matchAll(/generate_handler!\[([^\]]*)\]/g)];
  assert.equal(
    invocations.length,
    1,
    `expected one generate_handler! invocation, found ${invocations.length}`,
  );
  return invocations[0][1]
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');
}

function rustContractHandlers(rustSource) {
  const assertion = rustSource.match(/assert_eq!\(\s*handlers,\s*\[([^\]]*)\]/);
  assert.ok(assertion, 'bridge_contract.rs has no explicit handlers assertion');
  return [...assertion[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
}

function assertHandlerContract(shellSource, rustSource) {
  const expected = [...EXPECTED_TAURI_HANDLERS].sort();
  assert.deepStrictEqual(
    [...tauriHandlers(shellSource)].sort(),
    expected,
    'Tauri handler list differs from EXPECTED_TAURI_HANDLERS',
  );
  assert.deepStrictEqual(
    [...rustContractHandlers(rustSource)].sort(),
    expected,
    'rust bridge_contract.rs handler list differs from EXPECTED_TAURI_HANDLERS',
  );
}

function mutate(text, pattern, replacement) {
  const mutated = text.replace(pattern, replacement);
  assert.notEqual(mutated, text, `mutation control did not change the source: ${pattern}`);
  return mutated;
}

assertHandlerContract(shell, rustContract);
// Negatywne kontrole asercji (mutacje w pamieci, czerwienieja przed jakimkolwiek cargo):
// usuniety engine_command, dodana nieznana komenda, rozjazd listy w bridge_contract.rs.
assert.throws(
  () =>
    assertHandlerContract(
      mutate(shell, /\n\s+engine_command,/, ''),
      rustContract,
    ),
  /differs from EXPECTED_TAURI_HANDLERS/,
  'removing engine_command from generate_handler! must fail the contract',
);
assert.throws(
  () =>
    assertHandlerContract(
      mutate(shell, /(generate_handler!\[\s*)/, '$1unknown_probe, '),
      rustContract,
    ),
  /differs from EXPECTED_TAURI_HANDLERS/,
  'an unknown command in generate_handler! must fail the contract',
);
assert.throws(
  () =>
    assertHandlerContract(
      shell,
      mutate(rustContract, /(assert_eq!\(\s*handlers,\s*\[\s*)"engine_command",/, '$1'),
    ),
  /bridge_contract\.rs handler list differs/,
  'a Rust contract list without engine_command must fail the contract',
);
// `--handlers-only`: quick local gate. It exits before the first cargo call, so the Tauri shell
// probe is neither compiled nor run; this result does not replace a full run of this file.
if (process.argv.slice(2).includes('--handlers-only')) {
  console.log('bridge contract handler lists: PASS (--handlers-only)');
  console.log('tauri shell behavioral probe: NOT RUN (--handlers-only)');
  process.exit(0);
}
const bridge = fs.readFileSync(
  path.join(repository, 'rust-port', 'engine', 'src', 'bridge.rs'),
  'utf8',
);
const frontend = fs.readFileSync(
  path.join(repository, 'src-tauri', 'frontend', 'index.html'),
  'utf8',
);
const frontendScript = fs.readFileSync(
  path.join(repository, 'src-tauri', 'frontend', 'main.js'),
  'utf8',
);
assert.match(bridge, /pub const TAURI_COMMAND: &str = "engine_command"/);
assert.match(bridge, /pub const EVENT_STATE_CHANGED: &str = "engine_state_changed"/);
assert.match(shell, /#\[tauri::command\]/);
assert.match(shell, /fn engine_command/);
assert.doesNotMatch(shell, /pub fn engine_command/);
assert.match(shell, /app\.emit\(event\.channel\(\), event\)/);
for (const id of ['start-new-game', 'more-button', 'continue-game', 'load-game', 'about-game', 'settings-button', 'exit-game']) {
  assert.match(frontend, new RegExp(`id=["']${id}["']`), `menu control ${id} is missing`);
}
assert.match(frontend, /id=["']continue-game["'][^>]*disabled/);
assert.match(frontend, /id=["']load-game["'][^>]*disabled/);
assert.match(frontend, /Więcej/);
assert.match(frontend, /Wczytaj grę/);
assert.match(frontend, /O grze/);
assert.match(frontend, /Wyjdź/);
assert.match(frontendScript, /buildStartGameParams/);
assert.match(frontendScript, /typSwiata/);
assert.match(frontendScript, /worldDensity/);
assert.match(frontendScript, /selectedAiCivIds/);
assert.match(frontendScript, /unsupportedFeatures/);
assert.match(frontendScript, /getWizardParams/);

const TAURI_INTEGRATION_TEST = String.raw`

#[cfg(test)]
mod bridge_shell_integration {
    use std::sync::{Arc, Mutex};

    use serde_json::json;
    use tauri::Listener;

    use super::{bridge::*, configure};

    #[test]
    fn registered_command_returns_and_emits_through_mock_shell() {
        let app = configure(tauri::test::mock_builder())
            .build(tauri::test::mock_context(tauri::test::noop_assets()))
            .expect("mock Tauri app builds");
        let event_payload = Arc::new(Mutex::new(None));
        let event_payload_for_listener = Arc::clone(&event_payload);
        app.listen(EVENT_STATE_CHANGED, move |event| {
            *event_payload_for_listener.lock().expect("event mutex") =
                Some(event.payload().to_owned());
        });

        let webview = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .expect("mock webview builds");
        let request = tauri::webview::InvokeRequest {
            cmd: TAURI_COMMAND.to_owned(),
            callback: tauri::ipc::CallbackFn(0),
            error: tauri::ipc::CallbackFn(1),
            url: "tauri://localhost".parse().expect("valid test URL"),
            body: tauri::ipc::InvokeBody::Json(json!({
                "request": serde_json::to_value(BridgeRequest::new(
                    "req-1",
                    EngineCommand::AddPlayer {
                        // 77, not 7: since bca73cb0e (R-CLAUDE-SESJA-AI-C-A-20261221, "AI jako
                        // pelni gracze w state.players") the default playable scenario holds the AI
                        // owners of the start plan in players, including player 7, so
                        // AddPlayer(7) is rejected as DuplicatePlayer (engine behaves correctly,
                        // playable.rs add_player). Before that commit the probe's id 7 was free.
                        id: 77,
                        name: "Ada".to_owned(),
                    },
                )).expect("request serializes"),
            })),
            headers: Default::default(),
            invoke_key: tauri::test::INVOKE_KEY.to_owned(),
        };

        let response = tauri::test::get_ipc_response(&webview, request)
            .expect("registered command returns a response")
            .deserialize::<serde_json::Value>()
            .expect("response JSON");
        assert_eq!(response["requestId"], "req-1");
        let players = response["result"]["state"]["players"]
            .as_array()
            .expect("players array");
        assert!(players.iter().any(|player| player["name"] == "Ada"));

        let event = event_payload
            .lock()
            .expect("event mutex")
            .clone()
            .expect("registered command emits state event");
        let event: serde_json::Value = serde_json::from_str(&event).expect("event JSON");
        assert_eq!(event["contractVersion"], CONTRACT_VERSION);
        assert_eq!(event["requestId"], "req-1");
        assert_eq!(event["kind"], "state_changed");
    }
}
`;

// Probe = kopia calego crate src-tauri (ten sam Cargo.toml, lock, build.rs, zrodla i
// moduly), z jedyna zmiana: cecha `test` tauri (mock shell) i dopisana sonda w lib.rs.
// Stary probe kompilowal tylko lib.rs, wiec przestal sie kompilowac, gdy powloka dostala
// moduly (render_payload, settings) i zaleznosci civ-client/civ-view-model.
const PROBE_EXCLUDED_DIRECTORIES = new Set(['target', 'node_modules', 'dist']);

function createTauriProbe(source) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'the-game-bridge-contract-tauri-'));
  cleanupPaths.add(root);
  // CI (R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101): BRIDGE_PROBE_TARGET_DIR = stala sciezka cargo
  // target, ktora job moze zapisac w cache. Sama sciezka root jest losowa (mkdtemp), wiec cache
  // dziala dla zaleznosci z rejestru; pakiety lokalne przebuduja sie przy kazdym biegu.
  // Bez zmiennej zachowanie lokalne jest bez zmian (target w root, usuwany przy wyjsciu).
  const persistentTarget = process.env.BRIDGE_PROBE_TARGET_DIR;
  const srcTauri = path.join(root, 'src-tauri');
  fs.symlinkSync(path.join(repository, 'rust-port'), path.join(root, 'rust-port'), 'dir');
  fs.cpSync(path.join(repository, 'src-tauri'), srcTauri, {
    recursive: true,
    filter: (from) => !PROBE_EXCLUDED_DIRECTORIES.has(path.basename(from)),
  });

  const manifestPath = path.join(srcTauri, 'Cargo.toml');
  const manifestText = fs.readFileSync(manifestPath, 'utf8');
  const tauriDependency = /tauri = \{ version = "=2\.11\.5", features = \[\] \}/;
  assert.match(manifestText, tauriDependency, 'desktop shell tauri dependency line changed');
  fs.writeFileSync(
    manifestPath,
    manifestText.replace(tauriDependency, 'tauri = { version = "=2.11.5", features = ["test"] }'),
  );

  const sourcePath = path.join(srcTauri, 'src', 'lib.rs');
  fs.writeFileSync(sourcePath, `${source}${TAURI_INTEGRATION_TEST}`);
  return {
    manifest: manifestPath,
    source: sourcePath,
    target: persistentTarget || path.join(root, 'cargo-target'),
  };
}

function runTauriProbe(probe) {
  const cargoArgs = [
    'test',
    '--manifest-path',
    probe.manifest,
    '--locked',
    '--offline',
    '--target-dir',
    probe.target,
    '-j',
    '1',
    // Only the shell probe runs; the rest of the desktop shell suite is gpu3d/CI territory.
    '--',
    'bridge_shell_integration',
  ];
  run('cargo', cargoArgs, { env: { CARGO_INCREMENTAL: '0' } });

  const original = fs.readFileSync(probe.source, 'utf8');

  const publicMutation = original.replace(
    'fn engine_command<R: Runtime>(',
    'pub fn engine_command<R: Runtime>(',
  );
  assert.notEqual(publicMutation, original, 'public-command mutation did not change the probe');
  fs.writeFileSync(probe.source, publicMutation);
  const publicFailure = runExpectedFailure('cargo', cargoArgs, {
    env: { CARGO_INCREMENTAL: '0' },
  });
  assert.match(
    `${publicFailure.stdout}\n${publicFailure.stderr}`,
    /E0255|duplicate definitions|__cmd__engine_command/,
    'public command mutation failed without the expected Tauri duplicate-symbol diagnostic',
  );
  fs.writeFileSync(probe.source, original);

  // Zachowuje typ wyniku `.map_err(...)?` po wywolaniu (inaczej mutacja nie kompiluje sie
  // i czerwienieje z innego powodu niz brak zdarzenia): emisja pominieta, typ Result zostaje.
  const eventMutation = original.replace(
    'app.emit(event.channel(), event)',
    'Ok::<(), String>({ let _ = event.channel(); })',
  );
  assert.notEqual(eventMutation, original, 'event mutation did not change the probe');
  fs.writeFileSync(probe.source, eventMutation);
  const eventFailure = runExpectedFailure('cargo', cargoArgs, {
    env: { CARGO_INCREMENTAL: '0' },
  });
  assert.match(
    `${eventFailure.stdout}\n${eventFailure.stderr}`,
    /registered_command_returns_and_emits_through_mock_shell/,
    'event mutation failed without the expected shell-probe test',
  );
  assert.match(
    `${eventFailure.stdout}\n${eventFailure.stderr}`,
    /registered command emits state event/,
    'event mutation failed without the expected state-event assertion',
  );
  fs.writeFileSync(probe.source, original);

  // Usuniecie engine_command z listy rejestracji (lib.rs: `generate_handler![...]`, wiersz
  // po wierszu). Test probe wola te komende przez IPC, wiec musi czerwienic w runtime.
  const registrationMutation = original.replace(
    '            engine_command,\n            render_session,\n',
    '            render_session,\n',
  );
  assert.notEqual(
    registrationMutation,
    original,
    'registration mutation did not change the probe',
  );
  fs.writeFileSync(probe.source, registrationMutation);
  const registrationFailure = runExpectedFailure('cargo', cargoArgs, {
    env: { CARGO_INCREMENTAL: '0' },
  });
  assert.match(
    `${registrationFailure.stdout}\n${registrationFailure.stderr}`,
    /registered_command_returns_and_emits_through_mock_shell/,
    'registration mutation failed without the expected shell-probe test',
  );
  fs.writeFileSync(probe.source, original);
}

if (!probeOnly) {
  // The Rust side of the contract is an engine integration test
  // (rust-port/engine/tests/bridge_contract.rs, which includes src-tauri/src/lib.rs
  // as text). It runs through the engine manifest, the same way rust-engine.yml does.
  run('cargo', [
    'test',
    '--manifest-path',
    manifest,
    '--test',
    'bridge_contract',
    '--locked',
    '--offline',
    '--target-dir',
    target,
  ]);
  run(process.execPath, [path.join(repository, 'tests', 'frontend_contract.cjs')]);
}
if (contractOnly) {
  console.log('tauri shell behavioral probe: NOT RUN (--contract-only)');
  console.log('bridge contract tests (engine and frontend part): PASS (--contract-only)');
  process.exit(0);
}
const tauriProbe = createTauriProbe(shell);
try {
  runTauriProbe(tauriProbe);
  console.log('tauri shell behavioral probe: PASS (registration/event mutation controls)');
} finally {
  cleanup();
}
if (probeOnly) {
  console.log('bridge contract tests (Tauri shell probe part): PASS (--probe-only)');
} else {
  console.log('bridge contract tests: PASS');
}
