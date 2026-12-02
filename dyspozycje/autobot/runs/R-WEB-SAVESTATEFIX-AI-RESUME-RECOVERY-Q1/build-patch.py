import subprocess,pathlib,difflib,hashlib,sys
root=pathlib.Path(__file__).parent
commit='1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09'
files=['gra/src/main.ts','gra/src/ui/preBattle.ts']
patch=[]
for p in files:
 base=subprocess.check_output(['git','-C','/workspace/The-Game','show',f'{commit}:{p}'],text=True)
 s=base
 if p.endswith('main.ts'):
  edits=[
   ('''    let aiCmdResume: AiCmdResume | null = null;''','''    let aiCmdResume: AiCmdResume | null = null;
    // Isolated test-build observer. The optional sink is absent in product builds.
    const savestatefixObserve = (type: string, details: Record<string, unknown>, line: number): void => {
      if (!isCivTestEnabled(window.location.search)) return;
      try { (window as any).__savestatefixObserver?.emit({ type, details, source: { file: 'gra/src/main.ts', line } }); }
      catch { /* telemetry must not affect game behavior */ }
    };'''),
   ('''          const runAiPhase = async (): Promise<void> => {
            aiTurnAwaitingBattle = false;''','''          const runAiPhase = async (): Promise<void> => {
            savestatefixObserve('ai-phase-enter', { turn }, 46365);
            aiTurnAwaitingBattle = false;'''),
   ('''            const resumeCmdIdx = aiCmdResume?.cmdIdx ?? 0;
            aiCmdResume = null;''','''            const resumeCmdIdx = aiCmdResume?.cmdIdx ?? 0;
            savestatefixObserve('resume-tuple-read', { present: aiCmdResume !== null, ownerIdx: startOi, cmdIdx: resumeCmdIdx, ownerList: aiOwnerListResumed }, 46384);
            aiCmdResume = null;'''),
   ('''            for (let ci = cmdStart; ci < commands.length; ci++) {
              const cmd = commands[ci]!;
              try {''','''            for (let ci = cmdStart; ci < commands.length; ci++) {
              const cmd = commands[ci]!;
              savestatefixObserve('ai-command-dispatch', { ownerId, ownerIdx: oi, cmdIdx: ci, commandType: cmd.type, commandId: JSON.stringify(cmd) }, 48672);
              try {'''),
   ('''                    aiCmdResume = {
                      ownerList: ownerLoopList,
                      ownerIdx: oi,
                      commands,
                      cmdIdx: ci + 1,
                    };
                    aiTurnAwaitingBattle = true;''','''                    savestatefixObserve('ai-attack-dispatch', { ownerId, defenderOwnerId: defender.ownerId, commandType: cmd.type, commandId: JSON.stringify(cmd), turn }, 48902);
                    aiCmdResume = {
                      ownerList: ownerLoopList,
                      ownerIdx: oi,
                      commands,
                      cmdIdx: ci + 1,
                    };
                    savestatefixObserve('resume-tuple-write', { ownerId, ownerIdx: oi, cmdIdx: ci + 1, commandId: JSON.stringify(cmd), ownerList: ownerLoopList, origin: 'production-attack-branch' }, 48908);
                    aiTurnAwaitingBattle = true;'''),
   ('''        if (result.ok) {
          setLastPlayedSlotId(slotId);
          savePresence.markPresent();''','''        savestatefixObserve('production-save-result', { slotId, ok: result.ok, reason: result.reason ?? null }, 43241);
        savestatefixObserve(result.ok ? 'production-save-success' : 'production-save-failure', { slotId, ok: result.ok }, 43241);
        if (result.ok) {
          setLastPlayedSlotId(slotId);
          savePresence.markPresent();'''),
   ('''        showHintMessage(
          `Wczytano: «${label}» (tura ${turn})<br><span style="opacity:.85;font-size:11px">${saveContextLine(saved)}</span>`,''','''        savestatefixObserve('production-load-success', { slotId, turn, fromInGamePause }, 52592);
        showHintMessage(
          `Wczytano: «${label}» (tura ${turn})<br><span style="opacity:.85;font-size:11px">${saveContextLine(saved)}</span>`,''')]
 else:
  edits=[('''  overlay.querySelector('[data-act="save"]')?.addEventListener('click', () => {
    if (!cb.onSave) return;''','''  overlay.querySelector('[data-act="save"]')?.addEventListener('click', () => {
    try { (window as any).__savestatefixObserver?.emit({ type: 'save-control-click', details: { via: 'dom-event-listener', selector: '.pb-overlay [data-act="save"]' }, source: { file: 'gra/src/ui/preBattle.ts', line: 961 } }); } catch { /* telemetry only */ }
    if (!cb.onSave) return;''')]
 for old,new in edits:
  n=s.count(old)
  if n!=1: raise SystemExit(f'{p}: expected exactly one anchor, found {n}: {old[:90]!r}')
  s=s.replace(old,new,1)
 (root/(pathlib.Path(p).name+'.original')).write_text(base)
 (root/(pathlib.Path(p).name+'.instrumented')).write_text(s)
 patch.extend(difflib.unified_diff(base.splitlines(True),s.splitlines(True),fromfile='a/'+p,tofile='b/'+p))
 print(f'{p}: base={hashlib.sha256(base.encode()).hexdigest()} instrumented={hashlib.sha256(s.encode()).hexdigest()}')
(root/'instrumentation.patch').write_text(''.join(patch))
manifest={'schema':'savestatefix-instrumentation-manifest-v1','sourceCommit':commit,'baseSourceSha256':{'gra/src/main.ts':hashlib.sha256(subprocess.check_output(['git','-C','/workspace/The-Game','show',f'{commit}:{files[0]}'])).hexdigest(),'gra/src/ui/preBattle.ts':hashlib.sha256(subprocess.check_output(['git','-C','/workspace/The-Game','show',f'{commit}:{files[1]}'])).hexdigest()},'instrumentedSourceSha256':{f:hashlib.sha256((root/(pathlib.Path(f).name+'.instrumented')).read_bytes()).hexdigest() for f in files},'patchSha256':hashlib.sha256((root/'instrumentation.patch').read_bytes()).hexdigest(),'runnerSha256':hashlib.sha256((root/'natural-resume-runner.cjs').read_bytes()).hexdigest()}
(root/'instrumentation-manifest.json').write_text(__import__('json').dumps(manifest,indent=2)+'\n')
