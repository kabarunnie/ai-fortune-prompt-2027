/* 2027 운세 프롬프트 빌더 — 순수 로직 (브라우저·Node 공용).
 * 사주 네 기둥·일간·오행·십신은 saju.js가 이 브라우저 안에서 계산하고, 이 파일은 그 값을 AI에게 보낼 글에 "고정값"으로 넣는다.
 * 네트워크 요청과 브라우저 저장 기능을 쓰지 않는다. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./saju.js'));
  else root.Fortune = factory(root.Saju);
})(typeof self !== 'undefined' ? self : this, function (Saju) {
  'use strict';

  const TARGET_YEAR = 2027;
  const TARGET_LABEL = '2027년(정미년)';

  const OPTIONS = {
    status: { none: '밝히지 않음', worker: '직장인', student: '학생·취업 준비', free: '프리랜서·사업', etc: '그 외' },
    interests: { work: '일·커리어', money: '돈 관리', relation: '관계·연애', health: '건강 습관', study: '공부·시험', move: '이동·이사' },
    tone: { plain: '담백하게', warm: '다정하게', humor: '가볍고 유머 있게' },
    length: { short: '짧게(분야별 1문장)', normal: '보통(분야별 2~3문장)', long: '자세히(2027년 월별 흐름 포함)' },
  };
  const DEFAULTS = { year: '', month: '', day: '', time: '', status: 'none', interests: ['work', 'money'], tone: 'plain', length: 'normal' };
  const DISCLAIMER = '재미로 보는 풀이이고 AI 답은 참고용이에요';

  function norm(input) {
    const o = Object.assign({}, DEFAULTS, input || {});
    o.interests = Array.isArray(o.interests) ? o.interests.filter(k => OPTIONS.interests[k]) : DEFAULTS.interests.slice();
    o.time = (o.time || '').trim();
    return o;
  }

  function validate(input) {
    const o = norm(input), errors = [];
    const y = Number(o.year), m = Number(o.month), d = Number(o.day);
    if (o.year === '' || !Number.isInteger(y) || y < 1930 || y > 2015) errors.push('year');
    if (o.month === '' || !Number.isInteger(m) || m < 1 || m > 12) errors.push('month');
    if (o.day === '' || !Number.isInteger(d) || d < 1 || d > 31) errors.push('day');
    else if (!errors.includes('year') && !errors.includes('month')) {
      const dt = new Date(Date.UTC(y, m - 1, d));
      if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) errors.push('day');
    }
    if (o.time && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(o.time)) errors.push('time');
    for (const k of ['status', 'tone', 'length']) if (!OPTIONS[k][o[k]]) errors.push(k);
    if (!o.interests.length) errors.push('interests');
    return { ok: errors.length === 0, errors: Array.from(new Set(errors)) };
  }
  function mustValid(input) {
    const v = validate(input);
    if (!v.ok) { const e = new Error('invalid:' + v.errors.join(',')); e.code = 'INVALID'; e.fields = v.errors; throw e; }
    return norm(input);
  }

  const F = p => Saju.fmt(p);
  function birthText(o) { return `양력 ${Number(o.year)}년 ${Number(o.month)}월 ${Number(o.day)}일, ${o.time ? `${o.time} (한국 시계 시각, 경도 보정 없음)` : '태어난 시각 모름'}`; }

  /* 계산 결과 → 고정값 줄들 */
  function fixedLines(o, r) {
    const p = r.pillars, s = r.sipsin, a = r.annual, c = r.elements.counts;
    const dm = r.dayMaster;
    const L = [
      `- 출생: ${birthText(o)}`,
      `- 사주 원국: 연주 ${F(p.year)} · 월주 ${F(p.month)} · 일주 ${F(p.day)} · 시주 ${p.hour ? F(p.hour) : '정보 없음'}`,
      `- 일간: ${dm.ko}(${dm.han}) — ${dm.yin ? '음' : '양'}의 ${dm.el}(${dm.elHan})`,
      `- 오행 개수(천간과 지지 본기 ${r.elements.basis}글자 기준): 목 ${c[0]} · 화 ${c[1]} · 토 ${c[2]} · 금 ${c[3]} · 수 ${c[4]}`,
      `- 십신(일간 기준): 연간 ${s.yearStem} · 월간 ${s.monthStem} · 시간 ${s.hourStem || '정보 없음'} / 연지 ${s.yearBranch} · 월지 ${s.monthBranch} · 일지 ${s.dayBranch} · 시지 ${s.hourBranch || '정보 없음'}`,
      `- 2027년 세운: ${F(a.pillar)} — 천간 정(丁, 화) = ${a.stemSipsin}, ${a.stemRel} / 지지 미(未, 토, 본기 기己) = ${a.branchSipsin}, ${a.branchRel}`,
      `- 세운 지지와 원국 지지의 합·충: ${a.natal.length ? a.natal.join(', ') : '육합·충 없음'}`,
    ];
    if (r.flags.length) L.push('- (아래 「확인 필요」 줄은 고정값이 아니라 다른 계산 방식의 후보야. 고정값은 위 값 그대로 쓰고, 후보는 지우지 말고 함께 적어)', ...r.flags.map(f => `- 확인 필요: ${f}`));
    return L;
  }

  function buildStructured(input) {
    const o = mustValid(input);
    const r = Saju.calc(o);
    const interests = o.interests.map(k => OPTIONS.interests[k]);
    const each = o.length === 'short' ? '1문장' : '2~3문장';
    const steps = [
      '일간의 특성: 일간의 음양·오행과 오행 개수(많은 기운·없는 기운)를 근거로 2~3문장.',
      '2027년 세운과 일간의 관계: 세운 천간·지지의 십신과 오행 생극(위 고정값)을 근거로 풀이. 원국 지지와의 합·충은 고정값에 적힌 것만 다뤄.',
      `분야별 풀이: ${interests.join(', ')} (각 ${each}). 문장마다 근거가 된 고정값을 괄호로 붙여.`,
    ];
    if (o.length === 'long') steps.push('2027년 월별 흐름: 아래 「2027년 월주」 고정값의 달마다 한 줄. 월주와 일간의 십신 관계만 근거로 써.');
    steps.push('2027년에 해 볼 실천 3가지: 생활에서 바로 할 수 있게 구체적으로.');
    steps.push('마무리 한 줄: 결정은 내가 한다는 문장.');
    const lines = [
      '# 역할',
      '너는 명리학(사주) 풀이 보조야. 아래 고정값은 계산 도구가 절기 시각(한국 표준시)에 맞춰 계산한 값이야. 간지·오행·십신을 다시 계산하거나 바꾸지 말고 그대로 써. 이 풀이는 재미로 보는 콘텐츠이고 과학적 근거가 없다는 점을 지켜.',
      '',
      '# 입력 — 고정값 (다시 계산하지 마)',
      `- 대상 해: ${TARGET_LABEL}`,
      ...fixedLines(o, r),
    ];
    if (o.length === 'long') lines.push(`- 2027년 월주(절입 시각 KST): ${Saju.months2027().map(x => `${x.name} ${x.kst.slice(5)}~ ${F(x.pillar)}`).join(' / ')}`);
    lines.push(
      `- 보고 싶은 분야: ${interests.join(', ')}`,
      `- 현재 상황: ${OPTIONS.status[o.status]}`,
      '- 대운·성별: 정보 없음 (이번 풀이에서 쓰지 마)',
      '',
      '# 풀이 순서',
      ...steps.map((t, i) => `${i + 1}. ${t}`),
      '',
      '# 규칙',
      `1. 첫 줄에 "${DISCLAIMER}"라고 한 줄만 먼저 밝혀.`,
      '2. 고정값과 다른 간지·오행 개수·십신을 쓰지 마. 「확인 필요」로 표시된 항목은 한쪽으로 정하지 말고 두 후보를 함께 적어.',
      '3. 입력에 없는 정보(대운, 성별, 태어난 시각이 없으면 시주 등)는 지어내지 말고 "정보 없음"으로 둬.',
      '4. 단정하지 마. "~할 수 있어요", "~해 보면 좋아요"처럼 말하고, 불안을 키우는 말(사고·재난·병·이별 예고)은 쓰지 마.',
      '5. 건강·돈·법률 같은 중요한 결정은 이 풀이로 정하지 말고 전문가와 상의하라는 한 줄을 마무리 앞에 붙여.',
      `6. 말투: ${OPTIONS.tone[o.tone]}.`,
      '',
      '# 답 형식 예시 (모양만 따라 해. [ ] 안은 위 고정값으로 채우고, 예시 문장을 그대로 쓰지 마)',
      DISCLAIMER,
      '## 1) 일간의 특성',
      '[일간]은 [음양·오행]이라 …한 면이 있다고 봐요. (근거: 일간 [ ], 오행 [ ] 많음)',
      '## 2) 2027 세운과 일간',
      '세운 천간 [ ]은 일간에게 [십신]이라 …해 볼 수 있어요. (근거: 세운 천간 = [십신])',
      '## 3) 분야별',
      '### [분야]',
      '… (근거: [고정값 항목])',
      '## 4) 실천 3가지',
      '1. …',
      '## 5) 마무리',
      '…',
      '## 자기 점검',
      '- 고정값과 다른 값: [없음 / 고친 곳]',
      '- 단정한 표현: [없음 / 고친 곳]',
      '',
      '# 마지막 자기 점검 (답을 내기 전에 꼭)',
      '1. 답에 쓴 연주·월주·일주·시주, 일간, 오행 개수, 십신이 위 고정값과 한 글자라도 다른지 확인하고, 다르면 고정값대로 고쳐. (「확인 필요」로 적힌 후보는 제외 — 고정값과 달라도 지우지 마)',
      '2. "반드시", "틀림없이", "~할 것이다" 같은 단정이 있는지 확인하고 고쳐.',
      '3. 확인 결과를 답 맨 끝 「## 자기 점검」 아래 두 줄로 적어.',
      `분량: ${OPTIONS.length[o.length]}`,
    );
    const text = lines.join('\n');
    return { text, chars: text.length, mode: 'structured', calc: r };
  }

  /* 한 줄 질문: 비교용(구조·고정값 없음) */
  function buildOneLine(input) {
    const o = mustValid(input);
    const text = `양력 ${Number(o.year)}년 ${Number(o.month)}월 ${Number(o.day)}일${o.time ? ` ${o.time}` : ''}생이야. ${TARGET_LABEL} 운세 알려줘.`;
    return { text, chars: text.length, mode: 'oneline' };
  }

  function followUps(input) {
    const o = mustValid(input);
    return [
      { label: '월별로 더 자세히', text: '방금 풀이를 2027년 월주(절기 기준)마다 한 줄씩 다시 정리해 줘. 앞에서 준 고정값만 근거로 쓰고, 근거가 약한 달은 "근거 약함"이라고 표시해.' },
      { label: '한 분야만 깊게', text: `방금 풀이에서 "${OPTIONS.interests[o.interests[0]]}" 분야만 자세히 풀어 줘. 근거가 된 십신·오행을 괄호로 붙이고, 이번 달에 해 볼 일 3가지를 구체적으로 알려줘.` },
      { label: '표로 정리', text: '방금 풀이를 표로 정리해 줘. 열은 "분야 / 한 줄 요약 / 근거(고정값) / 실천 1가지"로 해 줘.' },
      { label: '근거 다시 점검', text: '방금 답에서 쓴 간지·오행 개수·십신을 처음 준 고정값과 한 줄씩 대조해서 다른 곳이 있으면 알려 주고 고쳐 줘.' },
      { label: '한계 알려줘', text: '이 풀이를 어디까지 믿어도 되는지, 명리 해석이 학파마다 갈리는 부분이 어디인지 솔직하게 알려줘.' },
    ];
  }

  const COPY_MSG = {
    ok: '복사했어요. 쓰는 AI에 붙여 넣으세요.',
    empty: '복사할 글이 없어요. 먼저 프롬프트를 만들어 주세요.',
    manual: '이 브라우저는 자동 복사가 안 돼요. 위 글을 길게 눌러 직접 복사하세요.',
  };
  async function copyText(text, clipboard, fallback) {
    if (!text || !String(text).trim()) return { ok: false, reason: 'empty', msg: COPY_MSG.empty };
    if (clipboard && typeof clipboard.writeText === 'function') {
      try {
        await Promise.race([clipboard.writeText(text), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 1500))]);
        return { ok: true, reason: 'clipboard', msg: COPY_MSG.ok };
      } catch (e) { /* 권한 거부·시간 초과 → 아래로 */ }
    }
    try { if (fallback && fallback() === true) return { ok: true, reason: 'fallback', msg: COPY_MSG.ok }; } catch (e) { /* 무시 */ }
    return { ok: false, reason: 'manual', msg: COPY_MSG.manual };
  }

  const AI_LINKS = [
    { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/' },
    { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/' },
    { id: 'claude', name: 'Claude', url: 'https://claude.ai/' },
  ];

  return { TARGET_YEAR, TARGET_LABEL, OPTIONS, DEFAULTS, DISCLAIMER, AI_LINKS, validate, buildStructured, buildOneLine, followUps, copyText, COPY_MSG };
});
