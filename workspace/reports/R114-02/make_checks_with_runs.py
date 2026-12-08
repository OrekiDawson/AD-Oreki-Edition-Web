#!/usr/bin/env python3
# 合并 checks 输入 + 真实 completion_runs；evidence 字符串路径转为 {path,git_blob_sha,size_bytes}（用真实 git 对象）
import json, sys, pathlib, subprocess
BASE = 'docs/avd-acceptance/2026-11-16-a12b5cd6'
REPO = '/home/oreki/AD-Oreki-Unified/worktrees/android/acceptance-evidence'
def find_acc():
    for root in (pathlib.Path.cwd(), pathlib.Path('/home/oreki/AD-Oreki-Unified/android/AD_Oreki_Edition_Android')):
        p = root/BASE
        if (p/'acceptance-input.json').is_file() and (p/'run-180min'/'android-completion.json').is_file():
            return p
    raise SystemExit('acceptance dir not found')
def blob_info(commit, path):
    sha = subprocess.check_output(['git','-C',REPO,'rev-parse',f'{commit}:{path}'], text=True).strip()
    size = int(subprocess.check_output(['git','-C',REPO,'cat-file','-s',sha], text=True).strip())
    return {'path': path, 'git_blob_sha': sha, 'size_bytes': size}
def main():
    ev = sys.argv[1]
    ACC = find_acc()
    base = json.loads((ACC/'acceptance-input.json').read_text())
    android = json.loads((ACC/'run-180min'/'android-completion.json').read_text())
    android['evidence_commit_sha'] = ev
    android['evidence'] = [blob_info(ev, p) for p in android['evidence']]
    web = {
        'platform': 'web',
        'source_sha': 'fffd66fb4569068c52dc2f9ac60624c83c6cc1d1',
        'evidence_commit_sha': '48c81dd001d3a339e770d112238cecf0cf549ff5',
        'started_at': '2026-11-16T01:06:02+08:00',
        'finished_at': '2026-11-16T01:41:13+08:00',
        'elapsed_seconds': 2111.2,
        'fresh_save': True,
        'game_end': True,
        'evidence': [{'path':'reports/R104/web/run-20261116-010600/summary.json','git_blob_sha':'dd632bb89bf1ee5040a068f791efd8ff1e380ece','size_bytes':30591}],
    }
    doc = {
        'device': base['device'],
        'accepted_at': base.get('accepted_at') or '2026-11-16T04:20:00+08:00',
        'checks': base['checks'],
        'screenshots': base.get('screenshots') or [BASE + '/screenshots/' + n for n in ('01-main.png','03-new-save.png','12-cold-start.png','20-fresh-negative.png','21-imported-eternity.png','22-restart.png')],
        'completion_runs': [android, web],
    }
    out = ACC/'checks-with-runs.json'
    out.write_text(json.dumps(doc, ensure_ascii=False, indent=1))
    print(json.dumps({'out': str(out), 'android_items': len(android['evidence']), 'android_elapsed': android['elapsed_seconds']}, ensure_ascii=False))
if __name__ == '__main__': main()