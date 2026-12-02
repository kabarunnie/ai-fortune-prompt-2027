const test = require('node:test');
const assert = require('node:assert');
const S = require('../saju.js');
const JEOL = require('../jeol-table.js');
const JQ = require('./fixtures/kasi-jeolgi.json');
const IJ = require('./fixtures/kasi-iljin.json');
const P = (y, m, d, time = '') => S.calc({ year: y, month: m, day: d, time });
const four = r => [r.pillars.year.ko, r.pillars.month.ko, r.pillars.day.ko, r.pillars.hour ? r.pillars.hour.ko : null];
const MONTH_JEOL = { 입춘: 2, 경칩: 3, 청명: 4, 입하: 5, 망종: 6, 소서: 7, 입추: 8, 백로: 9, 한로: 10, 입동: 11, 대설: 0, 소한: 1 };

test('12절 시각표가 한국천문연구원 2021~2027 절기 시각(KST, 분)과 1분 안으로 맞다', () => {
  let n = 0, max = 0;
  for (const [y, rows] of Object.entries(JQ.data)) for (const [nm, m, d, h, mi] of rows) {
    if (!(nm in MONTH_JEOL)) continue;
    const kasi = Date.UTC(+y, m - 1, +d, +h, +mi) - 9 * 3600e3;
    const near = JEOL.filter(r => r[1] === MONTH_JEOL[nm]).map(r => Math.abs(r[0] * 1000 - kasi)).sort((a, b) => a - b)[0];
    max = Math.max(max, near); n++;
    assert.ok(near < 60e3, `${y} ${nm} 차이 ${near / 1000}초`);
  }
  assert.strictEqual(n, 84); assert.ok(max < 60e3);
});

test('일주: 한국천문연구원 일진 45개 날짜와 모두 같다 (1930~2027)', () => {
  const ent = Object.entries(IJ.data); assert.ok(ent.length >= 45);
  for (const [ds, iljin] of ent) {
    const [y, m, d] = ds.split('-').map(Number);
    const p = S.dayPillar(y, m, d); assert.strictEqual(`${p.ko}(${p.han})`, iljin, ds);
  }
});

test('입춘 경계: 2024-02-04 17:27 KST 전후로 연주·월주가 바뀐다', () => {
  assert.deepStrictEqual(four(P(2024, 2, 4, '17:26')).slice(0, 3), ['계묘', '을축', '무술']);
  assert.deepStrictEqual(four(P(2024, 2, 4, '17:28')).slice(0, 3), ['갑진', '병인', '무술']);
});
test('입춘 경계: 2021-02-03 23:59, 2025-02-03 23:10, 2027-02-04 10:46 KST', () => {
  assert.deepStrictEqual(four(P(2021, 2, 3, '23:58')).slice(0, 2), ['경자', '기축']);
  assert.deepStrictEqual(four(P(2021, 2, 4, '00:01')).slice(0, 2), ['신축', '경인']);
  assert.deepStrictEqual(four(P(2025, 2, 3, '23:09')).slice(0, 2), ['갑진', '정축']);
  assert.deepStrictEqual(four(P(2025, 2, 3, '23:11')).slice(0, 2), ['을사', '무인']);
  assert.deepStrictEqual(four(P(2027, 2, 4, '10:45')).slice(0, 2), ['병오', '신축']);
  assert.deepStrictEqual(four(P(2027, 2, 4, '10:47')).slice(0, 2), ['정미', '임인']);
});
test('월 경계: 2024 경칩(3/5 11:23 KST) 전후 정묘월', () => {
  assert.strictEqual(P(2024, 3, 5, '11:22').pillars.month.ko, '병인');
  assert.strictEqual(P(2024, 3, 5, '11:24').pillars.month.ko, '정묘');
});
test('시각 없이 절입일이면 월주·연주를 단정하지 않고 확인 필요 + 두 후보', () => {
  const r = P(2024, 2, 4);
  assert.strictEqual(r.flags.length, 1); assert.match(r.flags[0], /입춘/); assert.match(r.flags[0], /계묘.*갑진/);
  assert.strictEqual(P(1995, 3, 14).flags.length, 0);
});
test('2027년 = 정미(丁未), 2027년 월주 12개가 임인월부터 계축월까지', () => {
  assert.strictEqual(P(2027, 6, 1, '12:00').pillars.year.han, '丁未');
  const ms = S.months2027();
  assert.deepStrictEqual(ms.map(x => x.pillar.ko), ['임인', '계묘', '갑진', '을사', '병오', '정미', '무신', '기유', '경술', '신해', '임자', '계축']);
  assert.strictEqual(ms[0].kst, '2027-02-04 10:46');
});
test('시주: 오서둔 규칙(갑·기일 갑자시 … 무·계일 임자시)과 23시 야자시·경계 표시', () => {
  // 2000-01-01 무오일 → 12:00 무오시, 2024-02-04 무술일 → 17:00 신유시
  assert.strictEqual(P(2000, 1, 1, '12:00').pillars.hour.ko, '무오');
  assert.strictEqual(P(2024, 2, 4, '18:00').pillars.hour.ko, '신유');
  const z = P(1995, 3, 14, '23:10');            // 갑진일 23시대 → 다음 날(을사일) 천간으로 병자시
  assert.strictEqual(z.pillars.day.ko, '갑진'); assert.strictEqual(z.pillars.hour.ko, '병자');
  assert.ok(z.flags.some(f => /23시대/.test(f)));
  assert.ok(P(1995, 3, 14, '13:10').flags.some(f => /경도 보정/.test(f)));
  assert.strictEqual(P(1995, 3, 14, '14:00').flags.length, 0);
});
test('23시대 확인 필요 상자에 당일 일간 시주 후보를 구체적으로 적는다', () => {
  const z = P(1995, 3, 14, '23:10');            // 이 도구(다음날 일간 시두): 병자시, 당일 일간 시두: 갑자시
  assert.strictEqual(z.pillars.day.ko, '갑진');
  assert.strictEqual(z.pillars.hour.ko, '병자');
  const f = z.flags.find(x => /23시대/.test(x));
  assert.ok(f);
  assert.match(f, /당일 일간으로 보면 갑자\(甲子\) 같은 다른 값이 나올 수 있어요/);
  assert.match(f, /다음날 일간으로 병자\(丙子\)시/);
});
test('경도 보정 후보: −30분과 −32분을 모두 걸어 03:31 같은 2분 구간도 알린다', () => {
  const f = (y, m, d, t) => P(y, m, d, t).flags.filter(x => /시주 경계/.test(x));
  // 1995-03-14 03:31 → 시계 병인시, −32분이면 02:59 을축시로 바뀜(−30분만 보면 놓침)
  const a = P(1995, 3, 14, '03:31');
  assert.strictEqual(a.pillars.hour.ko, '병인');
  assert.strictEqual(f(1995, 3, 14, '03:31').length, 1);
  assert.match(f(1995, 3, 14, '03:31')[0], /약 −30~32분/);
  assert.ok(a.alt.hour && a.alt.hour.b === 1);                       // 축시
  // 경계 시각 앞뒤: 03:00·03:29(−30분도 바뀜), 03:30(−32분만 바뀜)은 후보, 03:32는 아님
  for (const t of ['03:00', '03:29', '03:30', '03:31']) assert.strictEqual(f(1995, 3, 14, t).length, 1, t);
  for (const t of ['03:32', '02:59', '04:00']) assert.strictEqual(f(1995, 3, 14, t).length, 0, t);
});
test('경도 보정 후보: 1954-03-21~1961-08-09(표준시 UTC+8:30)는 −2분으로 따로 계산한다', () => {
  const f = (y, m, d, t) => P(y, m, d, t).flags.filter(x => /시주 경계/.test(x));
  // 1957-12-01 11:10 → −30분이면 사시로 바뀌지만 이 기간 보정은 −2분(11:08)이라 오시 그대로 → 후보 없음
  const a = P(1957, 12, 1, '11:10');
  assert.strictEqual(f(1957, 12, 1, '11:10').length, 0);
  assert.strictEqual(a.alt.hour, null);
  // 11:01(−2분이면 10:59 사시)은 후보로 「약 −2분」 표시, 11:02는 아님
  assert.match(f(1957, 12, 1, '11:01')[0], /약 −2분/);
  assert.doesNotMatch(f(1957, 12, 1, '11:01')[0], /−30/);
  assert.strictEqual(f(1957, 12, 1, '11:02').length, 0);
  // 기간 경계: 1954-03-20은 보통(−30~32분), 1954-03-21과 1961-08-09는 −2분, 1961-08-10은 다시 보통
  assert.match(f(1954, 3, 20, '11:10')[0], /약 −30~32분/);
  assert.strictEqual(f(1954, 3, 21, '11:10').length, 0);
  assert.strictEqual(f(1961, 8, 9, '11:10').length, 0);
  assert.match(f(1961, 8, 10, '11:10')[0], /약 −30~32분/);
});
test('한국 시계의 옛 시간대·서머타임을 반영한다(1955 UTC+9:30 서머타임, 1988 UTC+10)', () => {
  assert.strictEqual(new Date(S.seoulToUtc(1988, 7, 1, 12, 0)).toISOString(), '1988-07-01T02:00:00.000Z');
  assert.strictEqual(new Date(S.seoulToUtc(1995, 3, 14, 12, 0)).toISOString(), '1995-03-14T03:00:00.000Z');
  assert.strictEqual(new Date(S.seoulToUtc(1955, 6, 15, 12, 0)).toISOString(), '1955-06-15T02:30:00.000Z');
});
test('일간·오행·십신: 1995-03-14(시각 모름) 을해년 기묘월 갑진일', () => {
  const r = P(1995, 3, 14);
  assert.deepStrictEqual(four(r), ['을해', '기묘', '갑진', null]);
  assert.strictEqual(r.dayMaster.han, '甲');
  assert.deepStrictEqual(r.elements.counts, [3, 0, 2, 0, 1]);
  assert.deepStrictEqual([r.sipsin.yearStem, r.sipsin.monthStem, r.sipsin.yearBranch, r.sipsin.monthBranch, r.sipsin.dayBranch], ['겁재', '정재', '편인', '겁재', '편재']);
  assert.deepStrictEqual([r.annual.stemSipsin, r.annual.branchSipsin], ['상관', '정재']);
});
test('세운 未와 원국 지지의 충(丑)·육합(午)만 표시', () => {
  assert.ok(P(2024, 2, 4, '17:00').annual.natal.some(x => /축\(丑\) 충/.test(x)));
  assert.ok(P(2000, 1, 1, '12:00').annual.natal.some(x => /오\(午\) 육합/.test(x)));
  assert.deepStrictEqual(P(1995, 3, 14).annual.natal, []);
});
