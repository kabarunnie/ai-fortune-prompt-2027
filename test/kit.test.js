const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../kit.js');
const base = { year: 1995, month: 3, day: 14 };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('대상 해는 2027년(정미년)', () => {
  assert.strictEqual(K.TARGET_YEAR, 2027);
  assert.match(K.TARGET_LABEL, /2027년\(정미년\)/);
  // 60간지 검산: (2027-4)%10=3 → 정, (2027-4)%12=7 → 미
  assert.strictEqual('갑을병정무기경신임계'[(2027 - 4) % 10], '정');
  assert.strictEqual('자축인묘진사오미신유술해'[(2027 - 4) % 12], '미');
});

test('검증: 연도 필수·범위, 월일 형식', () => {
  assert.strictEqual(K.validate({}).ok, false);
  assert.deepStrictEqual(K.validate({ year: 1929 }).errors, ['year']);
  assert.deepStrictEqual(K.validate({ year: 2016 }).errors, ['year']);
  assert.strictEqual(K.validate({ year: 2000 }).ok, true);          // 연도만 있어도 됨
  assert.deepStrictEqual(K.validate({ year: 2000, month: 13 }).errors, ['month']);
  assert.deepStrictEqual(K.validate({ year: 2000, day: 5 }).errors, ['month']); // 일만 있으면 월 필요
});

test('검증: 양력은 없는 날짜 거부, 음력은 30일까지', () => {
  assert.deepStrictEqual(K.validate({ year: 2001, month: 2, day: 30 }).errors, ['day']);
  assert.deepStrictEqual(K.validate({ year: 2001, month: 2, day: 29 }).errors, ['day']); // 평년
  assert.strictEqual(K.validate({ year: 2000, month: 2, day: 29 }).ok, true);          // 윤년
  assert.strictEqual(K.validate({ year: 2001, month: 2, day: 30, calendar: 'lunar' }).ok, true);
  assert.deepStrictEqual(K.validate({ year: 2001, month: 2, day: 31, calendar: 'lunar' }).errors, ['day']);
});

test('검증: 알 수 없는 선택값·분야 비어 있음 거부', () => {
  assert.ok(K.validate({ ...base, tone: 'x' }).errors.includes('tone'));
  assert.ok(K.validate({ ...base, interests: [] }).errors.includes('interests'));
  assert.ok(K.validate({ ...base, interests: ['nope'] }).errors.includes('interests'));
});

test('구조화 프롬프트: 4칸(역할·입력·규칙·출력 형식)이 순서대로 있다', () => {
  const t = K.buildStructured(base).text;
  const idx = ['# 역할', '# 입력', '# 규칙', '# 출력 형식'].map(h => t.indexOf(h));
  assert.ok(idx.every(i => i >= 0), '4칸 모두 있어야 함');
  assert.deepStrictEqual(idx.slice().sort((a, b) => a - b), idx);
  assert.match(t, /1995년 3월 14일 \(양력\)/);
  assert.match(t, /2027년\(정미년\)/);
});

test('구조화 프롬프트: 고지·단정 금지·결정 대신 안 함·정보 없음 규칙이 항상 들어간다', () => {
  for (const o of [base, { ...base, length: 'short' }, { ...base, lens: 'zodiac', tone: 'humor' }]) {
    const t = K.buildStructured(o).text;
    assert.ok(t.includes(K.DISCLAIMER));
    assert.match(t, /단정하지 마/);
    assert.match(t, /전문가와 상의/);
    assert.match(t, /지어내거나 가정하지 말고/);
    assert.match(t, /확인 필요/);
  }
});

test('선택 항목이 프롬프트에 반영된다(분야·관점·말투·분량)', () => {
  const t = K.buildStructured({ ...base, interests: ['health', 'study'], lens: 'both', tone: 'warm', length: 'long', timeslot: 'night', status: 'student', gender: 'f' }).text;
  assert.match(t, /건강 습관, 공부·시험/);
  assert.match(t, /사주 명리와 띠·별자리 둘 다/);
  assert.match(t, /말투: 다정하게/);
  assert.match(t, /월별 흐름: 1월부터 12월까지/);
  assert.match(t, /저녁·밤\(18~24시\)/);
  assert.match(t, /학생·취업 준비/);
  assert.match(t, /성별: 여성/);
  assert.doesNotMatch(K.buildStructured({ ...base, length: 'normal' }).text, /월별 흐름/);
});

test('음력이면 양력 환산 확인 규칙이 붙고, 양력이면 없다', () => {
  assert.match(K.buildStructured({ ...base, calendar: 'lunar' }).text, /음력 생일이야/);
  assert.doesNotMatch(K.buildStructured(base).text, /음력 생일이야/);
});

test('연도만 넣어도 만들어지고 월·일은 비어 있다', () => {
  const t = K.buildStructured({ year: 1988 }).text;
  assert.match(t, /출생: 1988년 \(양력\)/);
  assert.doesNotMatch(t, /1988년 \d월/);
});

test('한 줄 질문은 구조 없이 짧다(비교용)', () => {
  const o = K.buildOneLine(base);
  assert.strictEqual(o.text, '양력 1995년 3월 14일생이야. 2027년(정미년) 운세 알려줘.');
  assert.ok(o.chars < 60);
  assert.doesNotMatch(o.text, /# 역할/);
});

test('잘못된 입력은 INVALID 오류', () => {
  assert.throws(() => K.buildStructured({ year: 1800 }), e => e.code === 'INVALID' && e.fields.includes('year'));
  assert.throws(() => K.buildOneLine({}), e => e.code === 'INVALID');
});

test('후속 질문 5개, 첫 분야 이름 포함', () => {
  const f = K.followUps({ ...base, interests: ['money', 'work'] });
  assert.strictEqual(f.length, 5);
  assert.ok(f.every(x => x.label && x.text));
  assert.match(f[1].text, /돈 관리/);
  assert.match(K.followUps({ ...base, lens: 'zodiac' })[3].text, /사주 명리 관점/);
  assert.match(K.followUps({ ...base, lens: 'saju' })[3].text, /띠·별자리 관점/);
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
  const src = read('kit.js') + '\n' + read('index.html');
  for (const bad of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie']) {
    assert.ok(!src.includes(bad), bad + ' 사용 금지');
  }
});

test('개인정보: 외부 스크립트·글자 입력칸(이름 등) 없음, AI 링크는 새 창 noopener', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(html, /<textarea|type="text"|type="email"|type="tel"/);
  assert.ok(K.AI_LINKS.every(l => /^https:\/\//.test(l.url)));
  assert.match(html, /rel="noopener noreferrer"/);
});
