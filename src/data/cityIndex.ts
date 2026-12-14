/**
 * 시·군·구 페이지 색인 기준 — 여기 있는 시·군·구만 검색 색인 대상이다(2026-12-14 운영자 결정, docs/seo-naver.md 4-22).
 * 없는 시·군·구 페이지는 `noindex, follow` 이고 사이트맵·llms.txt 목록에서 빠진다. 페이지·내부 링크·번호 칸은 그대로라 방문자는 쓴다.
 *
 * 배경: 2026-11-15 에 동 1,096쪽을 색인에서 뺀 뒤 한 달이 지나도 네이버·구글의 사이트 단위 평가가 돌아오지 않았다
 * (Yeti 하루 0~12회, 구글 주간 노출 3회). 남은 색인 대상 101쪽 가운데 56쪽이 같은 틀의 시·군·구 페이지였다.
 * 그 지역에서 실제로 다른 내용이 있는 곳만 남긴다.
 *
 * 넣는 기준(하나라도 해당) — 근거를 옆에 적는다. 근거 없이 늘리지 않는다.
 *  - curated : areas.ts 에 손으로 쓴 지역 특징·비용 요소·FAQ 가 있다
 *  - case    : cases.ts 에 그 지역의 실제 현장 사진이 있다
 *  - column  : 그 지역만 다룬 칼럼이 있다
 *  - consult : 그 시·군·구(또는 그 동) 페이지에서 실제 접수가 났다(D1 events, 2026-10)
 *
 * astro.config.mjs(사이트맵)와 [city]/index.astro(robots 메타), llms*.txt.ts 가 이 파일 하나를 본다.
 */
export const indexedCityReasons: Record<string, string> = {
  'seoul/gangnam': 'curated',
  'seoul/songpa': 'curated, case, column',
  'seoul/seocho': 'curated',
  'seoul/gwanak': 'curated, consult',
  'seoul/mapo': 'curated, consult',
  'seoul/gangdong': 'case',
  'seoul/jungnang': 'case',
  'seoul/gwangjin': 'case',
  'gyeonggi/seongnam': 'curated, column, consult',
  'gyeonggi/suwon': 'curated',
  'gyeonggi/goyang': 'curated, column',
  'gyeonggi/gwangju': 'case',
  'gyeonggi/paju': 'column',
  'gyeonggi/gunpo': 'consult',
  'gyeonggi/gimpo': 'consult',
};

/** 이 시·군·구 페이지가 검색 색인 대상인가 */
export function isCityIndexed(region: string, city: string): boolean {
  return `${region}/${city}` in indexedCityReasons;
}
