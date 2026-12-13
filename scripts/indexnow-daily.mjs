// 하루 한 번 GitHub Actions 에서 돈다(.github/workflows/indexnow-daily.yml). 운영 사이트맵에서 lastmod 가
// 고른 날(한국 시간. 예약 실행은 전날 하루, 손으로 돌리면 기본 오늘)인 주소만 골라 네이버·IndexNow(빙 등)에 알린다.
// 왜: 클라우드 예약 루틴에서는 네이버 IndexNow 가 403 으로 막힌다(2026-12 확인, 사용자 PC·GitHub 러너에서는 열린다).
//     루틴은 그대로 api.indexnow.org 로 바로 알리고, 네이버는 이 작업이 다음 날 알린다.
//     예약 실행이 전날 하루를 고르는 까닭: GitHub 예약 실행은 몇 시간에서 하루 가까이 늦게 돌 때가 있어(2026-12-11~13 은 예정 21:40 보다 약 16시간 늦은 다음 날 14~15시) 그때 '오늘'로 고르면 그날 늦게 바뀐 주소가 빠진다.
// 저장소 파일을 읽지 않고 배포된 사이트맵만 보므로, 실제로 공개된 주소만 보낸다. 의존성 없음(Node 20+).
//
// 환경 변수: INDEXNOW_HOST(예: example.com) · INDEXNOW_KEY(공개 키, https://호스트/키.txt) · INDEXNOW_SITEMAP(사이트맵 주소)
//           DAYS(기본 1 = 하루, 2 = 그 전날부터) · UNTIL_DAYS_AGO(기본 0 = 오늘까지, 1 = 어제까지 — 예약 실행은 1)
//           DRY_RUN=1(보내지 않고 고른 주소만 출력). DAYS·UNTIL_DAYS_AGO 가 정수가 아니면 아무것도 보내지 않는다
// 네이버가 2xx 가 아니면 종료 코드 1 — 워크플로가 실패로 표시되고 GitHub 이 메일로 알린다.
const HOST = process.env.INDEXNOW_HOST;
const KEY = process.env.INDEXNOW_KEY;
const SITEMAP = process.env.INDEXNOW_SITEMAP;
const DAYS = Number(process.env.DAYS || 1);
const UNTIL = Number(process.env.UNTIL_DAYS_AGO || 0);
const DRY = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';
if (!HOST || !KEY || !SITEMAP) {
  console.error('INDEXNOW_HOST · INDEXNOW_KEY · INDEXNOW_SITEMAP 이 필요합니다.');
  process.exit(1);
}
if (!Number.isInteger(DAYS) || DAYS < 1 || !Number.isInteger(UNTIL) || UNTIL < 0) {
  // 숫자가 아닌 값('2일' 등)을 그대로 쓰면 날짜 창이 깨진다. 아무것도 보내지 않고 멈춘다
  console.error(`DAYS 는 1 이상, UNTIL_DAYS_AGO 는 0 이상의 정수여야 합니다 (받은 값: DAYS=${process.env.DAYS}, UNTIL_DAYS_AGO=${process.env.UNTIL_DAYS_AGO}). 아무것도 보내지 않습니다.`);
  process.exit(1);
}

const kstDate = (offsetDays) => new Date(Date.now() + 9 * 3600_000 - offsetDays * 86400_000).toISOString().slice(0, 10);
const since = kstDate(UNTIL + DAYS - 1);
const today = kstDate(UNTIL); // 창의 끝 날(예약 실행은 어제)

async function get(url) {
  const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`, { headers: { 'cache-control': 'no-cache' } });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

// 사이트맵 색인(sitemapindex)이면 하위 사이트맵을 모두 읽는다
async function entries(url, depth = 0) {
  const xml = await get(url);
  const blocks = [...xml.matchAll(/<(url|sitemap)>([\s\S]*?)<\/\1>/g)];
  const out = [];
  for (const [, kind, body] of blocks) {
    const loc = body.match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1];
    const lastmod = body.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/)?.[1] ?? '';
    if (!loc) continue;
    if (kind === 'sitemap') {
      if (depth < 2) out.push(...(await entries(loc, depth + 1)));
    } else out.push({ loc: loc.replace(/&amp;/g, '&'), day: lastmod.slice(0, 10) });
  }
  return out;
}

// process.exit 대신 exitCode — 열린 fetch 연결이 정리된 뒤 끝나게 한다
async function main() {
  const all = await entries(SITEMAP);
  const urls = [...new Set(all.filter((e) => e.day >= since && e.day <= today && new URL(e.loc).host === HOST).map((e) => e.loc))];
  console.log(`사이트맵 ${all.length}개 중 lastmod ${since === today ? today : `${since}~${today}`}(한국 시간) ${urls.length}개`);
  for (const u of urls.slice(0, 50)) console.log(`  ${u}`);
  if (!urls.length) {
    console.log('고른 날에 바뀐 주소가 없어 보내지 않습니다.');
    return void (process.exitCode = 0);
  }
  if (urls.length > 200) {
    // 사이트 전체의 lastmod 가 한꺼번에 바뀐 날(빌드 설정 변경 등)은 대량 제출이 되므로 멈추고 사람이 본다
    console.error(`::error::바뀐 주소가 ${urls.length}개로 200개를 넘어 보내지 않습니다. 확인 뒤 필요하면 직접 보내세요.`);
    return void (process.exitCode = 1);
  }
  if (DRY) {
    console.log('DRY_RUN: 보내지 않았습니다.');
    return void (process.exitCode = 0);
  }

  const body = JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls });
  let naverOk = false;
  for (const [name, endpoint] of [['네이버', 'https://searchadvisor.naver.com/indexnow'], ['IndexNow(빙 등)', 'https://api.indexnow.org/indexnow']]) {
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body, signal: AbortSignal.timeout(30_000) });
      const text = (await res.text()).trim().slice(0, 200);
      console.log(`${name} ${endpoint} → ${res.status} (${urls.length}개)${text ? ` ${text}` : ''}`);
      if (name === '네이버') naverOk = res.ok;
    } catch (e) {
      console.log(`${name} ${endpoint} → 연결 실패 (${e.message})`);
    }
  }
  if (!naverOk) {
    console.error('::error::네이버 IndexNow 가 2xx 가 아닙니다. 위 응답을 확인하세요.');
    return void (process.exitCode = 1);
  }
}

await main();
