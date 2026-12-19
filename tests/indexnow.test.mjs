// IndexNow 스크립트(scripts/indexnow.mjs)의 인자 검사 — npm test.
// 스크립트를 자식 프로세스로 돌리되 fetch 를 가짜로 바꿔 끼워, 어떤 경우에도 네이버·IndexNow 로 나가지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../scripts/indexnow.mjs', import.meta.url));

/** 스크립트보다 먼저 실행돼 fetch 를 기록만 하는 가짜로 바꾼다 (node --import data:…) */
const FAKE_FETCH =
  'data:text/javascript,' +
  encodeURIComponent(
    "globalThis.fetch = async (url, init) => { console.log('FETCH ' + url + ' ' + init.body); return new Response('', { status: 200 }); };",
  );

function run(...args) {
  const res = spawnSync(process.execPath, ['--import', FAKE_FETCH, SCRIPT, ...args], { encoding: 'utf8' });
  return { code: res.status, out: res.stdout, err: res.stderr, sent: res.stdout.includes('FETCH ') };
}

test('Git Bash 가 바꾼 인자(C:/Program Files/Git/…)는 보내지 않고 종료 코드 1', () => {
  const r = run('C:/Program Files/Git/column/foo/');
  assert.equal(r.code, 1);
  assert.equal(r.sent, false);
  assert.match(r.err, /C:\/Program Files\/Git\/column\/foo\//);
  assert.match(r.err, /앞 슬래시를 빼고/);
});

test('역슬래시 꼴·다른 드라이브·설치 폴더가 중간에 든 꼴도 멈춘다', () => {
  for (const arg of ['C:\\Program Files\\Git\\cost\\', 'D:/Git/column/foo/', 'c:/tools/git/', 'x/Program Files/Git/faq/']) {
    const r = run(arg);
    assert.equal(r.code, 1, arg);
    assert.equal(r.sent, false, arg);
  }
});

test('바뀐 인자가 하나라도 섞이면 멀쩡한 경로도 보내지 않는다', () => {
  const r = run('cost/', 'C:/Program Files/Git/column/foo/', 'faq/');
  assert.equal(r.code, 1);
  assert.equal(r.sent, false);
});

test('사이트 경로는 그대로 받는다 — 앞 슬래시 없는 꼴, 리눅스·PowerShell 의 앞 슬래시 꼴, 전체 주소', () => {
  const r = run('column/foo/', '/cost/', '/', 'faq', 'https://yupumjeongri.xyz/process/');
  assert.equal(r.code, 0, r.err);
  const bodies = r.out
    .split('\n')
    .filter((line) => line.startsWith('FETCH '))
    .map((line) => JSON.parse(line.slice(line.indexOf('{'))));
  assert.equal(bodies.length, 2); // 네이버 + api.indexnow.org
  for (const body of bodies) {
    assert.deepEqual(body.urlList, [
      'https://yupumjeongri.xyz/column/foo/',
      'https://yupumjeongri.xyz/cost/',
      'https://yupumjeongri.xyz/',
      'https://yupumjeongri.xyz/faq/',
      'https://yupumjeongri.xyz/process/',
    ]);
  }
});
