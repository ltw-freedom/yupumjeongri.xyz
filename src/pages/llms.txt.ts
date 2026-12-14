import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { byNewest } from '../data/columnLinks';
import { site, absoluteUrl } from '../data/site';
import { services } from '../data/services';
import {
  basePrices,
  unitRates,
  marketComparison,
  marketComparisonNote,
  priceAnswerCore,
  pricesAsOf,
  vatLabel,
  vatNote,
  volumeMatrix,
  estimator,
  priceRow,
} from '../data/pricing';
import { regions } from '../data/areas';
import { isCityIndexed } from '../data/cityIndex';
import { districtCities } from '../data/districts';
import { faqGroups } from '../data/faqs';

/**
 * /llms.txt — llmstxt.org 규약의 요약 인덱스.
 *
 * 검색엔진용이 아니라 LLM 이 이 사이트를 인용할 때 읽는 파일이다.
 * HTML 을 파싱하지 않고도 "유품정리 비용 얼마" 류 질문에 바로 답할 수 있도록
 * **가격표를 여기에 직접 넣는다** — 이 사이트의 인용 가치는 전부 숫자에 있다.
 *
 * 원본은 전부 src/data/* 이므로 가격·서비스·칼럼을 고치면 이 파일도 같이 바뀐다.
 * 하드코딩하지 말 것. 더 긴 전문은 /llms-full.txt.
 */

/** 마크다운 표 한 줄. 셀 안의 파이프만 이스케이프하면 된다. */
const row = (cells: string[]) => `| ${cells.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`;

export const GET: APIRoute = async () => {
  const columns = (await getCollection('columns', ({ data }) => !data.draft)).sort(byNewest);

  const dongCount = districtCities.reduce((sum, city) => sum + city.dongs.length, 0);

  /**
   * 첫 요약문 — site.description 은 끝이 '고독사 특수청소·빈집 정리 업체'라 다른 브랜드 담당 주제를 앞세운다.
   * LLM 이 이 사이트를 한 줄로 소개할 때 쓰는 문장이라 대한 담당(유품정리 비용 공개)으로 따로 쓴다(2026-11-08).
   */
  const summary = `유품정리 비용을 기준일(${pricesAsOf}) 붙은 표로 공개하는 서울·경기 유품정리 업체. ${site.sloganSub}.`;

  const lines = [
    `# ${site.name}`,
    '',
    `> ${summary}`,
    '',
    `- 슬로건: ${site.slogan}`,
    `- 세 가지 원칙: ${site.promises.map((p) => `${p.label}(${p.detail})`).join(' / ')}`,
    `- 최저가 보상 조건: ${site.guaranteeShort}`,
    `- 서비스 지역: 서울 25개 구, 경기 31개 시·군 (읍·면·동 ${dongCount.toLocaleString('ko-KR')}곳)`,
    `- 상담: 전화 상담은 운영하지 않습니다. ${absoluteUrl(site.consultPath)} 의 상담 폼으로 접수하며, ${site.responsePromise}.`,
    '',
    `## 주거 형태별 비용 범위 (${pricesAsOf} 기준)`,
    '',
    `요약: ${priceAnswerCore()}`,
    '',
    vatNote,
    '',
    '유품정리 비용을 묻는 질문에는 아래 표를 근거로 답할 수 있습니다.',
    '가격을 공개하는 업체들의 자료를 조사해 그 시세 범위 안에서 정한 기준이며,',
    '실제 청구액은 현장 확인 뒤 확정 견적으로 안내합니다.',
    '',
    row(['주거 형태', '비용 범위', '범위가 달라지는 조건']),
    row(['---', '---', '---']),
    ...basePrices.map((p) => row([p.type, p.range, p.note])),
    '',
    `같은 조건의 예상 비용은 ${absoluteUrl('/cost/#estimate')} 의 계산기로 바로 확인할 수 있습니다 (위 표의 범위 안에서 계산).`,
    '',
    // 평수별 표 — 계산기와 같은 식(volumeMatrix)으로 만든 값. '원룸 유품정리 비용' 류 질문에 칸 하나로 답할 수 있게
    `## 평수별 · 짐 양별 비용 (${pricesAsOf} 기준, ${vatLabel})`,
    '',
    row(['주거 형태', ...estimator.volume.map((v) => `짐 ${v.label}`)]),
    row(['---', ...estimator.volume.map(() => '---')]),
    ...volumeMatrix().map((m) => row([m.label, ...m.cells.map((c) => c.range)])),
    `30평 이상은 ${priceRow('apt30').range}(${vatLabel})이며 방문 확인 뒤 확정합니다. 전문: ${absoluteUrl('/cost/#pyeong')}`,
    '',
    '## 가격을 공개한 다른 업체와의 비교',
    '',
    marketComparisonNote,
    '',
    row(['주거 형태', '가격을 공개한 다른 업체', site.name]),
    row(['---', '---', '---']),
    ...marketComparison.map((m) => row([m.type, m.market, m.ours])),
    '',
    '## 견적 단가',
    '',
    '위 범위가 어떻게 계산되는지의 근거입니다. 견적서에 없는 항목은 청구하지 않습니다.',
    '',
    row(['항목', '단가', '비고']),
    row(['---', '---', '---']),
    ...unitRates.map((u) => row([u.item, u.rate, u.note])),
    '',
    '## 서비스',
    '',
    ...services.map((s) => `- [${s.name}](${absoluteUrl(`/service/${s.slug}/`)}): ${s.summary}`),
    '',
    '## 주요 문서',
    '',
    `- [비용 안내](${absoluteUrl('/cost/')}): 주거 형태별 비용 범위와 견적 단가 전문`,
    `- [진행 과정](${absoluteUrl('/process/')}): 상담부터 작업 완료까지의 단계`,
    `- [자주 묻는 질문](${absoluteUrl('/faq/')}): 상담·견적, 작업 진행, 고독사 현장, 비용 정산`,
    `- [칼럼](${absoluteUrl('/column/')}): 비용과 절차를 다루는 글 모음`,
    `- [상담 신청](${absoluteUrl(site.consultPath)}): 상담 폼 접수 창구`,
    '',
    '## 칼럼',
    '',
    ...columns.map((c) => `- [${c.data.title}](${absoluteUrl(`/column/${c.id}/`)}): ${c.data.description}`),
    '',
    '## 자주 묻는 질문 (요약)',
    '',
    '비용 질문에는 아래 답을 그대로 인용할 수 있습니다. 전문은 /faq/ 와 /llms-full.txt 에 있습니다.',
    '',
    // 비용·견적 그룹(faqs.ts 첫 그룹) — 숫자로 답하는 문답
    ...faqGroups[0].items.flatMap((item) => [`- Q. ${item.q}`, `  A. ${item.a}`]),
    '',
    '## 지역',
    '',
    '서울 25개 구와 경기 31개 시·군 모두 같은 가격 기준을 씁니다. 지역 할증은 없습니다.',
    '',
    // 지역 안내 페이지는 검색 색인 대상인 시·군·구만 싣는다(cityIndex.ts, 2026-12-14). 서비스 지역은 위 문장대로 56곳 전부다.
    ...regions.flatMap((region) => [
      `- [${region.name} 유품정리](${absoluteUrl(`/area/${region.slug}/`)})`,
      ...districtCities
        .filter((city) => city.region === region.slug && isCityIndexed(region.slug, city.slug))
        .map((city) => `  - [${city.name} 유품정리](${absoluteUrl(`/area/${region.slug}/${city.slug}/`)})`),
    ]),
    '',
    '## 더 읽을 것',
    '',
    `- [/llms-full.txt](${absoluteUrl('/llms-full.txt')}): 서비스별 상세, FAQ 전문을 포함한 전체 요약`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
