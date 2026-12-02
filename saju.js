/* 사주 네 기둥 계산 (브라우저·Node 공용, 서버 없음).
 * - 연주: 입춘 절입 시각 기준 / 월주: 12절 절입 시각 기준 (jeol-table.js, 한국천문연구원 2021~2027 값과 최대 0.52분 차 검증)
 * - 일주: 한국 시계 날짜(자정 기준)의 율리우스 적일로 60갑자 (한국천문연구원 일진과 대조)
 * - 시주: 시계 시각 그대로(경도 보정 없음; 보정을 쓰는 방식은 −30~32분, 1954-03-21~1961-08-09는 −2분 후보로 표시), 오서둔(五鼠遁). 23시대는 야자시(일주는 그날, 시간은 다음 날 천간) 규칙.
 * - 한국 시계 → UTC는 Intl 'Asia/Seoul' 시간대 자료(1954~61 UTC+8:30, 서머타임 반영)로 바꾼다.
 * 경계에 걸리면 값을 단정하지 않고 flags에 「확인 필요」와 후보를 남긴다. */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./jeol-table.js'));
  else root.Saju = f(root.JEOL);
})(typeof self !== 'undefined' ? self : this, function (JEOL) {
  'use strict';
  const GAN = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const GAN_H = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const JI = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const JI_H = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const EL = ['목', '화', '토', '금', '수'];
  const EL_H = ['木', '火', '土', '金', '水'];
  const GAN_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  const JI_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  const JI_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];     // 지지 본기(정기) 천간: 子癸 丑己 寅甲 卯乙 辰戊 巳丙 午丁 未己 申庚 酉辛 戌戊 亥壬
  const SIPSIN = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];
  const REL = ['나와 같은 기운(비겁)', '내가 생하는 기운(식상)', '내가 극하는 기운(재성)', '나를 극하는 기운(관성)', '나를 생하는 기운(인성)'];
  const LIUHE = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };   // 육합
  const JIE_NAME = { 2: '입춘', 3: '경칩', 4: '청명', 5: '입하', 6: '망종', 7: '소서', 8: '입추', 9: '백로', 10: '한로', 11: '입동', 0: '대설', 1: '소한' };

  const gz = (s, b) => ({ s, b, ko: GAN[s] + JI[b], han: GAN_H[s] + JI_H[b] });
  const fmt = p => p ? `${p.ko}(${p.han})` : '정보 없음';
  const mod = (a, n) => ((a % n) + n) % n;

  function seoulOffsetMs(utcMs) {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(utcMs)).reduce((o, x) => (o[x.type] = x.value, o), {});
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - utcMs;
  }
  /* 한국 시계 시각 → UTC(ms) */
  function seoulToUtc(y, m, d, h, mi) {
    const wall = Date.UTC(y, m - 1, d, h, mi);
    let u = wall - 9 * 3600e3;
    for (let i = 0; i < 3; i++) u = wall - seoulOffsetMs(u);
    return u;
  }
  /* utc(ms) 직전 절입 [시각(s), 월지] */
  function lastJeol(utcMs) {
    const t = utcMs / 1000; let lo = 0, hi = JEOL.length - 1;
    if (t < JEOL[0][0] || t >= JEOL[hi][0] + 40 * 86400) throw new Error('range');
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (JEOL[mid][0] <= t) lo = mid; else hi = mid - 1; }
    return JEOL[lo];
  }
  function yearMonthAt(utcMs) {
    const [ts, mb] = lastJeol(utcMs);
    const solarY = new Date((ts + 9 * 3600) * 1000).getUTCFullYear();       // 그 절이 든 해(KST)
    const yr = mb === 1 ? solarY - 1 : solarY;   // 소한(1월)~입춘 전은 전년 연주, 대설(12월)~은 그해 연주
    const year = gz(mod(yr - 4, 10), mod(yr - 4, 12));
    const order = mod(mb - 2, 12);            // 寅=0
    const month = gz(mod(year.s * 2 + 2 + order, 10), mb);
    return { year, month, jeol: { name: JIE_NAME[mb], utc: ts * 1000 } };
  }
  function jdn(y, m, d) {   // 그레고리력 율리우스 적일(정오 기준 정수)
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayPillar(y, m, d) { const i = mod(jdn(y, m, d) + 49, 60); return gz(i % 10, i % 12); }
  // 1954-03-21 ~ 1961-08-09: 한국 표준시가 UTC+8:30(동경 127.5°)이라 서울(약 127°) 경도 보정은 약 −2분
  function inUtc830(y, m, d) { const k = y * 10000 + m * 100 + d; return k >= 19540321 && k <= 19610809; }
  function hourBranch(min) { return Math.floor(mod(min + 60, 1440) / 120); }
  function hourPillar(dayStem, branch) { return gz(mod((dayStem % 5) * 2 + branch, 10), branch); }
  function sipsin(dm, stem) {
    const r = mod(GAN_EL[stem] - GAN_EL[dm], 5); return SIPSIN[r][(dm % 2) === (stem % 2) ? 0 : 1];
  }
  function relOf(dm, el) { return REL[mod(el - GAN_EL[dm], 5)]; }
  const kstText = ms => { const d = new Date(ms + 9 * 3600e3); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };

  /* input: { year, month, day, time:'HH:MM' | '' } (양력, 한국 시계) */
  function calc(input) {
    const y = +input.year, m = +input.month, d = +input.day;
    const hasTime = !!(input.time && /^\d{1,2}:\d{2}$/.test(input.time));
    const flags = [];
    let ym, ymAlt = null;
    if (hasTime) {
      const [hh, mi] = input.time.split(':').map(Number);
      ym = yearMonthAt(seoulToUtc(y, m, d, hh, mi));
    } else {
      const a = yearMonthAt(seoulToUtc(y, m, d, 0, 0)), b = yearMonthAt(seoulToUtc(y, m, d, 23, 59));
      ym = a;
      if (a.month.ko !== b.month.ko) {
        ymAlt = b;
        flags.push(`이날 ${b.jeol.name} 절입(${kstText(b.jeol.utc)} KST)이 있어 태어난 시각 없이는 월주${a.year.ko !== b.year.ko ? '·연주' : ''}를 정할 수 없음: 절입 전 ${fmt(a.year)}년 ${fmt(a.month)}월 / 절입 후 ${fmt(b.year)}년 ${fmt(b.month)}월`);
      }
    }
    const day = dayPillar(y, m, d);
    let hour = null, hourAlt = null;
    if (hasTime) {
      const [hh, mi] = input.time.split(':').map(Number); const t = hh * 60 + mi;
      const br = hourBranch(t);
      const stemDay = t >= 23 * 60 ? dayPillar(...nextDate(y, m, d)).s : day.s;   // 야자시
      hour = hourPillar(stemDay, br);
      // 서울 경도 보정을 쓰는 방식: 보통 −30~32분(사이트마다 30·32분), 표준시가 동경 127.5°였던 기간은 −2분.
      const [cMin, cMax, cLabel] = inUtc830(y, m, d) ? [2, 2, '약 −2분'] : [30, 32, '약 −30~32분'];
      let tAlt = null;
      for (let c = cMax; c >= cMin; c--) { if (hourBranch(t - c) !== br) { tAlt = t - c; break; } }
      if (tAlt !== null) {
        const br2 = hourBranch(tAlt);
        const stem2 = tAlt >= 23 * 60 ? dayPillar(...nextDate(y, m, d)).s : day.s;
        hourAlt = hourPillar(stem2, br2);
        flags.push(`시주 경계 시각: 시계 시각 그대로면 ${fmt(hour)}시, 서울 경도 보정(${cLabel})을 하면 ${fmt(hourAlt)}시`);
      }
      if (t >= 23 * 60) {
        const sameDayHour = hourPillar(day.s, br); // 당일 일간으로 시두를 세는 방식
        flags.push(`23시대 출생: 일주를 그날(${fmt(day)})로 보는 방식(야자시)과 다음 날(${fmt(dayPillar(...nextDate(y, m, d)))})로 보는 방식이 있음. 사이트에 따라 23시대 시주를 당일 일간으로 보면 ${fmt(sameDayHour)} 같은 다른 값이 나올 수 있어요(이 도구는 다음날 일간으로 ${fmt(hour)}시)`);
      }
    }
    const dm = day.s;
    const chars = [ym.year.s, ym.month.s, day.s].map(s => GAN_EL[s]).concat([ym.year.b, ym.month.b, day.b].map(b => JI_EL[b]));
    if (hour) chars.push(GAN_EL[hour.s], JI_EL[hour.b]);
    const counts = [0, 0, 0, 0, 0]; chars.forEach(e => counts[e]++);
    const ss = {
      yearStem: sipsin(dm, ym.year.s), monthStem: sipsin(dm, ym.month.s), hourStem: hour ? sipsin(dm, hour.s) : null,
      yearBranch: sipsin(dm, JI_MAIN[ym.year.b]), monthBranch: sipsin(dm, JI_MAIN[ym.month.b]), dayBranch: sipsin(dm, JI_MAIN[day.b]), hourBranch: hour ? sipsin(dm, JI_MAIN[hour.b]) : null,
    };
    const AY = 2027, ann = gz(mod(AY - 4, 10), mod(AY - 4, 12));   // 丁未
    const natalB = [['연지', ym.year.b], ['월지', ym.month.b], ['일지', day.b]].concat(hour ? [['시지', hour.b]] : []);
    const branchRel = [];
    for (const [nm, b] of natalB) {
      if (mod(b - ann.b, 12) === 6) branchRel.push(`${JI[ann.b]}(${JI_H[ann.b]})–${nm} ${JI[b]}(${JI_H[b]}) 충`);
      if (LIUHE[ann.b] === b) branchRel.push(`${JI[ann.b]}(${JI_H[ann.b]})–${nm} ${JI[b]}(${JI_H[b]}) 육합`);
    }
    return {
      pillars: { year: ym.year, month: ym.month, day, hour },
      alt: { yearMonth: ymAlt ? { year: ymAlt.year, month: ymAlt.month } : null, hour: hourAlt },
      dayMaster: { s: dm, ko: GAN[dm], han: GAN_H[dm], el: EL[GAN_EL[dm]], elHan: EL_H[GAN_EL[dm]], yin: dm % 2 === 1 },
      elements: { counts, basis: hour ? 8 : 6 },
      sipsin: ss,
      annual: {
        pillar: ann, stemSipsin: sipsin(dm, ann.s), branchSipsin: sipsin(dm, JI_MAIN[ann.b]),
        stemRel: relOf(dm, GAN_EL[ann.s]), branchRel: relOf(dm, JI_EL[ann.b]), natal: branchRel,
      },
      flags, hasTime,
    };
  }
  function nextDate(y, m, d) { const t = new Date(Date.UTC(y, m - 1, d + 1)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
  /* 2027년 월별 월주와 절입 시각(KST) */
  function months2027() {
    return JEOL.filter(([ts]) => ts * 1000 >= Date.UTC(2027, 1, 1) && ts * 1000 < Date.UTC(2028, 0, 20))
      .map(([ts, mb]) => ({ name: JIE_NAME[mb], kst: kstText(ts * 1000), pillar: yearMonthAt(ts * 1000 + 1000).month }));
  }
  return { calc, dayPillar, yearMonthAt, seoulToUtc, months2027, fmt, GAN, GAN_H, JI, JI_H, EL, EL_H, kstText };
});
