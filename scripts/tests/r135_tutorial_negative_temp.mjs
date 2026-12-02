import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const original = JSON.parse(fs.readFileSync('src/core/oreki-tutorial-data.json', 'utf8'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tutorial-negative-'));
try {
  const cases = [
    c => { c.stageGoal = '旧目标'; },
    c => { c.numbers.find(n => n.label === '终局判据').value = '1e1000'; },
    c => { c.table.rows.find(r => r[0] === '终局')[1] = '1e1000'; },
    c => { c.steps.find(s => s.text.includes('10^(9e15)')).text = '旧目标'; },
  ];
  for (const [i, mutate] of cases.entries()) {
    const fixture = structuredClone(original);
    mutate(fixture.chapters.find(c => c.stageKey === 'doomed'));
    const file = path.join(dir, String(i) + '.json');
    fs.writeFileSync(file, JSON.stringify(fixture));
    const result = spawnSync('node', ['scripts/validate_tutorial.mjs', file], { encoding: 'utf8' });
    if (result.status !== 1 || !result.stdout.includes('FAIL [7 终局]')) throw Error('negative case ' + i + ' did not fail rule 7: ' + result.stdout + result.stderr);
    console.log('negative case ' + i + ': rejected');
  }
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
