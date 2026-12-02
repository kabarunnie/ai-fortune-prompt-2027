const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../kit.js');
const base = { year: 1995, month: 3, day: 14 };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('대상 해는 2027년(정미년)', () => {
  assert.strictEqual(K.TARGET_YEAR, 2027); assert.match(K.TARGET_LABEL, /정미/);
  assert.match(K.buildStructured(base).text, /2027년 세운: 정미\(丁未\)/);
});
test('검증: 연·월·일 필수, 없는 날짜·잘못된 시각 거부', () => {
  assert.ok(K.validate(base).ok);
  assert.deepStrictEqual(K.validate({ year: 1995 }).errors.sort(), ['day', 'month']);
  assert.ok(K.validate({ year: 1929, month: 1, day: 1 }).errors.includes('year'));
  assert.ok(K.validate({ year: 1995, month: 2, day: 30 }).errors.includes('day'));
  assert.ok(K.validate({ ...base, time: '24:00' }).errors.includes('time'));
  assert.ok(K.validate({ ...base, time: '07:05' }).ok);
  assert.ok(K.validate({ ...base, interests: [] }).errors.includes('interests'));
  assert.ok(K.validate({ ...base, tone: 'x' }).errors.includes('tone'));
});
test('프롬프트: 역할 → 고정값 → 풀이 순서 → 규칙 → 답 형식 예시 → 자기 점검 순서', () => {
  const t = K.buildStructured(base).text;
  const idx = ['# 역할', '# 입력 — 고정값', '# 풀이 순서', '# 규칙', '# 답 형식 예시', '# 마지막 자기 점검'].map(h => t.indexOf(h));
  assert.ok(idx.every(i => i >= 0)); assert.deepStrictEqual([...idx].sort((a, b) => a - b), idx);
  assert.match(t, /명리학\(사주\) 풀이 보조/);
  const order = ['일간의 특성', '2027년 세운과 일간의 관계', '분야별 풀이', '실천 3가지'].map(h => t.indexOf(h));
  assert.deepStrictEqual([...order].sort((a, b) => a - b), order);
});
test('프롬프트: 도구가 계산한 고정값(네 기둥·일간·오행·십신·세운)이 들어가고 다시 계산 금지', () => {
  const t = K.buildStructured(base).text;
  assert.match(t, /연주 을해\(乙亥\) · 월주 기묘\(己卯\) · 일주 갑진\(甲辰\) · 시주 정보 없음/);
  assert.match(t, /일간: 갑\(甲\)/); assert.match(t, /목 3 · 화 0 · 토 2 · 금 0 · 수 1/);
  assert.match(t, /천간 정\(丁, 화\) = 상관/); assert.match(t, /다시 계산하거나 바꾸지 말고/);
});
test('프롬프트: 고지·단정 금지·정보 없음·전문가 상의·자기 점검이 항상 들어간다', () => {
  for (const o of [base, { ...base, time: '13:10', length: 'long', tone: 'humor' }, { year: 2015, month: 2, day: 4 }]) {
    const t = K.buildStructured(o).text;
    assert.ok(t.includes(K.DISCLAIMER)); assert.match(t, /단정하지 마/); assert.match(t, /"정보 없음"/);
    assert.match(t, /전문가와 상의/); assert.match(t, /고정값과 한 글자라도 다른지/); assert.match(t, /## 자기 점검/);
  }
});
test('경계 사례는 프롬프트에 「확인 필요」 두 후보로 들어간다', () => {
  assert.match(K.buildStructured({ year: 2015, month: 2, day: 4 }).text, /확인 필요: 이날 입춘 절입/);
  assert.match(K.buildStructured({ ...base, time: '13:10' }).text, /확인 필요: 시주 경계 시각/);
  assert.doesNotMatch(K.buildStructured(base).text, /확인 필요:/);
});
test('자기 점검 1은 「확인 필요」 후보를 제외하고, 후보 줄은 고정값이 아님을 밝힌다', () => {
  const t = K.buildStructured({ ...base, time: '13:10' }).text;
  assert.match(t, /「확인 필요」로 적힌 후보는 제외 — 고정값과 달라도 지우지 마/);
  assert.match(t, /아래 「확인 필요」 줄은 고정값이 아니라 다른 계산 방식의 후보야/);
  assert.ok(t.indexOf('다른 계산 방식의 후보야') < t.indexOf('- 확인 필요: 시주 경계 시각'));
  // 후보가 없으면 후보 안내 줄도 없다(자기 점검의 제외 문구는 항상 있음)
  assert.doesNotMatch(K.buildStructured(base).text, /다른 계산 방식의 후보야/);
});
test('선택 항목 반영: 분야·상황·말투·분량(자세히면 2027 월주 12개)', () => {
  const t = K.buildStructured({ ...base, interests: ['relation', 'study'], status: 'student', tone: 'warm', length: 'long' }).text;
  assert.match(t, /관계·연애, 공부·시험/); assert.match(t, /현재 상황: 학생/); assert.match(t, /다정하게/);
  assert.match(t, /입춘 02-04 10:46~ 임인\(壬寅\)/); assert.match(t, /소한 01-06 04:54~ 계축\(癸丑\)/);
});
test('시각을 넣으면 시주가 계산된다', () => {
  assert.match(K.buildStructured({ ...base, time: '07:30' }).text, /시주 무진\(戊辰\)/);
});
test('한 줄 질문은 고정값 없이 짧다(비교용)', () => {
  const o = K.buildOneLine(base);
  assert.strictEqual(o.text, '양력 1995년 3월 14일생이야. 2027년(정미년) 운세 알려줘.');
  assert.doesNotMatch(o.text, /#|일간|고정값/);
});
test('잘못된 입력은 INVALID 오류', () => {
  assert.throws(() => K.buildStructured({ year: 1995 }), e => e.code === 'INVALID');
});
test('후속 질문 5개, 첫 분야 이름 포함, 근거 점검 질문 있음', () => {
  const f = K.followUps({ ...base, interests: ['health'] });
  assert.strictEqual(f.length, 5); assert.match(f[1].text, /건강 습관/); assert.ok(f.some(x => /고정값과 한 줄씩 대조/.test(x.text)));
});

test('복사: 클립보드 성공·거부 후 보조 복사·빈 글·직접 복사 안내', async () => {
  const ok = await K.copyText('abc', { writeText: async () => {} });
  assert.deepStrictEqual([ok.ok, ok.reason], [true, 'clipboard']);
  const deny = await K.copyText('abc', { writeText: async () => { throw new Error('denied'); } }, () => true);
  assert.deepStrictEqual([deny.ok, deny.reason], [true, 'fallback']);
  const manual = await K.copyText('abc', null, () => false);
  assert.deepStrictEqual([manual.ok, manual.reason], [false, 'manual']);
  assert.strictEqual((await K.copyText('   ', null)).reason, 'empty');
});

test('개인정보: 코드에 네트워크·저장소·쿠키 사용이 없다', () => {
  const src = ['kit.js', 'saju.js', 'jeol-table.js', 'index.html'].map(read).join('\n');
  for (const bad of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie']) {
    assert.ok(!src.includes(bad), bad + ' 사용 금지');
  }
});

test('개인정보: 외부 스크립트·글자 입력칸(이름 등) 없음, AI 링크는 새 창 noopener', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.match(html, /src="jeol-table.js"[\s\S]*src="saju.js"[\s\S]*src="kit.js"/);
  assert.doesNotMatch(html, /<textarea|type="text"|type="email"|type="tel"/);
  assert.ok(K.AI_LINKS.every(l => /^https:\/\//.test(l.url)));
  assert.match(html, /rel="noopener noreferrer"/);
});
