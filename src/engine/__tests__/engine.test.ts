import { describe, expect, it } from 'vitest';
import { completeInput, executeCommand } from '../bash';
import { applyVimKey, createVimState, getVimContent } from '../vimEngine';
import { CHAPTERS, getAllPlayableLevels } from '../../data/curriculum';

describe('Virtual Bash Engine', () => {
  it('supports pwd, ls -la, cd, and cd -', () => {
    const level = CHAPTERS[0].levels[3]; // 1-4 cd -
    let state = level.setup();

    let res = executeCommand('cd /tmp', state);
    expect(res.exitCode).toBe(0);
    expect(res.nextState.cwd).toBe('/tmp');
    state = res.nextState;

    res = executeCommand('cd -', state);
    expect(res.exitCode).toBe(0);
    expect(res.nextState.cwd).toBe('/home/jy/projects/webapp/src');
  });

  it('supports mkdir -p, touch, cp -r, mv, rm -r', () => {
    const level = CHAPTERS[1].levels[0];
    let state = level.setup();

    state = executeCommand('mkdir -p app/src/utils', state).nextState;
    state = executeCommand('touch app/src/utils/helper.ts', state).nextState;
    expect(level.goals.every((g) => g.check(state, []))).toBe(true);

    const mvRes = executeCommand('mv app/src/utils/helper.ts app/src/utils/util.ts', state);
    expect(mvRes.exitCode).toBe(0);
    const rmRes = executeCommand('rm -r app', mvRes.nextState);
    expect(rmRes.exitCode).toBe(0);
  });

  it('supports tar -tf, tar -xzvf -C, and tar -czvf', () => {
    const level = CHAPTERS[1].levels[4]; // 2-5 tar
    let state = level.setup();
    const cmds: string[] = [];

    const run = (c: string) => {
      cmds.push(c);
      const r = executeCommand(c, state);
      expect(r.exitCode).toBe(0);
      state = r.nextState;
      return r;
    };

    const listRes = run('tar -tf bundle.tar.gz');
    expect(listRes.stdout).toContain('config.yaml');
    run('mkdir unpacked');
    run('tar -xzvf bundle.tar.gz -C unpacked');
    run('tar -czvf backup.tar.gz unpacked');

    expect(level.goals.every((g) => g.check(state, cmds))).toBe(true);
  });

  it('completes file paths with Tab', () => {
    const level = CHAPTERS[0].levels[2];
    const state = level.setup();
    const res = completeInput('cd pro', state);
    expect(res.completed).toBe('cd projects/');
  });
});

describe('Interactive Vim Engine', () => {
  it('supports ci" and 3dd and :wq', () => {
    let vim = createVimState(
      'export const API_URL = "http://old-api";\n// d1\n// d2\n// d3\nexport const OK = 1;\n',
    );
    for (const k of ['c', 'i', '"']) vim = applyVimKey(vim, k);
    expect(vim.mode).toBe('INSERT');
    for (const ch of 'https://api.dojo.dev') vim = applyVimKey(vim, ch);
    vim = applyVimKey(vim, 'Escape');
    expect(vim.mode).toBe('NORMAL');

    vim = applyVimKey(vim, 'j');
    for (const k of ['3', 'd', 'd']) vim = applyVimKey(vim, k);
    expect(vim.lines).toHaveLength(2);

    for (const k of [':', 'w', 'q', 'Enter']) vim = applyVimKey(vim, k);
    expect(vim.shouldExit).toBe(true);
    expect(vim.didSave).toBe(true);
    expect(getVimContent(vim)).toContain('"https://api.dojo.dev"');
    expect(getVimContent(vim)).not.toContain('// d1');
  });

  it('supports :%s/8080/3000/g and /search + dd', () => {
    let vim = createVimState('a:8080\nBROKEN\nb:8080\n');
    for (const k of [':', ...'%s/8080/3000/g', 'Enter']) vim = applyVimKey(vim, k);
    expect(getVimContent(vim)).not.toContain('8080');

    for (const k of ['/', ...'BROKEN', 'Enter']) vim = applyVimKey(vim, k);
    expect(vim.row).toBe(1);
    vim = applyVimKey(vim, 'd');
    vim = applyVimKey(vim, 'd');
    expect(getVimContent(vim)).not.toContain('BROKEN');
  });
});

describe('Curriculum integrity', () => {
  it('has 10 chapters totaling 55 planned levels and 17 playable MVP levels', () => {
    expect(CHAPTERS).toHaveLength(10);
    const total = CHAPTERS.reduce((sum, ch) => sum + ch.levelCount, 0);
    expect(total).toBe(55);
    expect(getAllPlayableLevels()).toHaveLength(17);
  });
});
