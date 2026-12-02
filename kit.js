/* 2027 운세 프롬프트 빌더 — 순수 로직 (브라우저·Node 공용).
 * 이 파일은 운세를 계산하지 않습니다. 입력값을 AI에게 보낼 "글"로 조립할 뿐이고, 네트워크 요청과 브라우저 저장 기능을 쓰지 않습니다. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Fortune = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TARGET_YEAR = 2027;
  const TARGET_LABEL = '2027년(정미년)'; // 2027 = 정미년(丁未年). 60간지: (2027-4)%10=3 정, (2027-4)%12=7 미

  const OPTIONS = {
    calendar: { solar: '양력', lunar: '음력' },
    timeslot: { unknown: '모름', dawn: '새벽(0~6시)', morning: '오전(6~12시)', afternoon: '오후(12~18시)', night: '저녁·밤(18~24시)' },
    gender: { none: '밝히지 않음', f: '여성', m: '남성' },
    status: { none: '밝히지 않음', worker: '직장인', student: '학생·취업 준비', free: '프리랜서·사업', etc: '그 외' },
    interests: { work: '일·커리어', money: '돈 관리', relation: '관계·연애', health: '건강 습관', study: '공부·시험', move: '이동·이사' },
    lens: { saju: '사주 명리 관점', zodiac: '띠·별자리 관점', both: '사주 명리와 띠·별자리 둘 다' },
    tone: { plain: '담백하게', warm: '다정하게', humor: '가볍고 유머 있게' },
    length: { short: '짧게(10줄 안쪽)', normal: '보통(분야별 2~3문장)', long: '자세히(월별 흐름 포함)' },
  };

  const DEFAULTS = { year: '', month: '', day: '', calendar: 'solar', timeslot: 'unknown', gender: 'none', status: 'none', interests: ['work', 'money'], lens: 'saju', tone: 'plain', length: 'normal' };

  const DISCLAIMER = '재미로 보는 풀이이고 AI 답은 참고용이에요';

  function norm(input) {
    const o = Object.assign({}, DEFAULTS, input || {});
    o.interests = Array.isArray(o.interests) ? o.interests.filter(k => OPTIONS.interests[k]) : DEFAULTS.interests.slice();
    return o;
  }

  function validate(input) {
    const o = norm(input), errors = [];
    const y = Number(o.year), m = o.month === '' ? null : Number(o.month), d = o.day === '' ? null : Number(o.day);
    if (o.year === '' || !Number.isInteger(y) || y < 1930 || y > 2015) errors.push('year');
    if (m !== null && (!Number.isInteger(m) || m < 1 || m > 12)) errors.push('month');
    if (d !== null) {
      if (m === null) errors.push('month');
      else if (!Number.isInteger(d) || d < 1 || d > 31) errors.push('day');
      else if (o.calendar === 'solar' && Number.isInteger(y) && y >= 1930 && y <= 2015) {
        const dt = new Date(Date.UTC(y, m - 1, d));
        if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) errors.push('day'); // 2월 30일 같은 날짜
      } else if (o.calendar === 'lunar' && d > 30) errors.push('day');
    }
    for (const k of ['calendar', 'timeslot', 'gender', 'status', 'lens', 'tone', 'length']) if (!OPTIONS[k][o[k]]) errors.push(k);
    if (!o.interests.length) errors.push('interests');
    return { ok: errors.length === 0, errors: Array.from(new Set(errors)) };
  }

  function dateText(o) {
    let s = `${Number(o.year)}년`;
    if (o.month !== '') s += ` ${Number(o.month)}월`;
    if (o.day !== '') s += ` ${Number(o.day)}일`;
    return s;
  }
  function birthText(o) { return `${dateText(o)} (${OPTIONS.calendar[o.calendar]})`; }

  function mustValid(input) {
    const v = validate(input);
    if (!v.ok) { const e = new Error('invalid:' + v.errors.join(',')); e.code = 'INVALID'; e.fields = v.errors; throw e; }
    return norm(input);
  }

  /* 구조화 프롬프트: 역할 · 입력 · 규칙 · 출력 형식 4칸 */
  function buildStructured(input) {
    const o = mustValid(input);
    const interests = o.interests.map(k => OPTIONS.interests[k]);
    const rules = [
      `첫 줄에 "${DISCLAIMER}"라고 한 줄만 먼저 밝혀.`,
      '입력에 없는 정보(태어난 시간, 성별 등)는 지어내거나 가정하지 말고 "정보 없음"으로 두고, 그 부분 풀이는 빼.',
      `풀이 관점은 "${OPTIONS.lens[o.lens]}"이야. 어떤 관점으로 풀었는지 한 줄로 밝히고, 해석은 방식에 따라 다를 수 있다고 말해.`,
      '간지·별자리·띠를 계산해야 할 때 계산이 확실하지 않으면 단정하지 말고 "확인 필요"라고 표시해.',
      '단정하지 마. "~할 수 있어요", "~해 보면 좋아요"처럼 말하고, 불안을 키우는 말(사고·재난·병·이별 예고)은 쓰지 마.',
      '건강·돈·법률 같은 중요한 결정은 이 풀이로 정하지 말고 전문가와 상의하라는 한 줄을 마지막에 붙여.',
    ];
    if (o.calendar === 'lunar') rules.splice(2, 0, '음력 생일이야. 양력으로 바꿔 쓴 날짜를 먼저 적어서 내가 확인할 수 있게 해.');
    rules.push(`말투: ${OPTIONS.tone[o.tone]}.`);
    const out = ['한 줄 요약', `분야별 풀이: ${interests.join(', ')}` + (o.length === 'short' ? ' (각 1문장)' : ' (각 2~3문장)')];
    if (o.length === 'long') out.push('월별 흐름: 1월부터 12월까지 한 줄씩');
    out.push('2027년에 해 볼 작은 실천 3가지 (구체적으로)');
    out.push('마지막 한 줄: 결정은 내가 한다는 문장');
    const lines = [
      '# 역할',
      '너는 새해 운세를 읽기 쉬운 글로 풀어 주는 어시스턴트야. 이 풀이는 재미로 보는 콘텐츠이고 과학적·의학적·법적 근거가 없다는 점을 지켜.',
      '',
      '# 입력 (내가 직접 적은 정보. 여기에 없는 정보는 쓰지 마)',
      `- 대상 해: ${TARGET_LABEL}`,
      `- 출생: ${birthText(o)}`,
      `- 태어난 시간대: ${OPTIONS.timeslot[o.timeslot]}`,
      `- 성별: ${OPTIONS.gender[o.gender]}`,
      `- 현재 상황: ${OPTIONS.status[o.status]}`,
      `- 보고 싶은 분야: ${interests.join(', ')}`,
      `- 풀이 관점: ${OPTIONS.lens[o.lens]}`,
      '',
      '# 규칙',
      ...rules.map((r, i) => `${i + 1}. ${r}`),
      '',
      '# 출력 형식',
      ...out.map((r, i) => `${i + 1}) ${r}`),
      `분량: ${OPTIONS.length[o.length]}`,
    ];
    const text = lines.join('\n');
    return { text, chars: text.length, mode: 'structured' };
  }

  /* 한 줄 질문: 비교용(구조 없음) */
  function buildOneLine(input) {
    const o = mustValid(input);
    const text = `${OPTIONS.calendar[o.calendar]} ${dateText(o)}생이야. ${TARGET_LABEL} 운세 알려줘.`;
    return { text, chars: text.length, mode: 'oneline' };
  }

  function followUps(input) {
    const o = mustValid(input);
    const other = o.lens === 'zodiac' ? '사주 명리 관점' : '띠·별자리 관점';
    return [
      { label: '월별로 더 자세히', text: '방금 풀이를 1월부터 12월까지 월별로 한 줄씩 다시 정리해 줘. 근거가 약한 달은 "근거 약함"이라고 표시해.' },
      { label: '한 분야만 깊게', text: `방금 풀이에서 "${OPTIONS.interests[o.interests[0]]}" 분야만 자세히 풀어 줘. 내가 이번 달에 해 볼 일 3가지를 구체적으로 알려줘.` },
      { label: '표로 정리', text: '방금 풀이를 표로 정리해 줘. 열은 "분야 / 한 줄 요약 / 실천 1가지"로 해 줘.' },
      { label: '다른 관점으로 다시', text: `같은 정보로 이번엔 ${other}으로 다시 풀어 줘. 앞의 풀이와 달라진 부분이 있으면 표시해 줘.` },
      { label: '한계 알려줘', text: '이 풀이를 어디까지 믿어도 되는지, 틀릴 수 있는 부분이 어디인지 솔직하게 알려줘.' },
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
