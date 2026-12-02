// 12절(월이 바뀌는 절기) 시각표 생성: lunar-javascript(MIT, 6tail) 천문 계산(베이징 시 UTC+8) → UTC 분 단위 정수.
const {Solar}=require('lunar-javascript');
const JIE={'立春':2,'惊蛰':3,'清明':4,'立夏':5,'芒种':6,'小暑':7,'立秋':8,'白露':9,'寒露':10,'立冬':11,'大雪':0,'小寒':1}; // 값=월지 인덱스(子0..亥11)
const all=new Map();
for(let y=1928;y<=2033;y++){
  const t=Solar.fromYmd(y,6,1).getLunar().getJieQiTable();
  for(const k of Object.keys(t)){ const nm=k; if(!(nm in JIE)) continue; const s=t[k];
    const ms=Date.UTC(s.getYear(),s.getMonth()-1,s.getDay(),s.getHour(),s.getMinute(),s.getSecond())-8*3600e3;
    all.set(Math.round(ms/1000), JIE[nm]); }
}
const rows=[...all.entries()].sort((a,b)=>a[0]-b[0]).filter(([s])=>{const y=new Date(s*1000).getUTCFullYear();return y>=1929&&y<=2032});
// 연속성 점검: 월지가 1씩 증가해야 함
for(let i=1;i<rows.length;i++) if((rows[i-1][1]+1)%12!==rows[i][1]) throw new Error('gap at '+i);
const out=`/* 12절 절입 시각표 1929~2032 (UTC, 초). [시각, 월지 인덱스 子0…亥11]
 * 생성: lunar-javascript 1.7.8 (MIT, Copyright (c) 2018 6tail) 의 천문 계산값을 UTC로 바꿔 저장 (_saju-lab/gen-table.js).
 * 검증: 한국천문연구원 달력자료 2021~2027 24절기 시각(KST, 분)과 비교, 최대 차 0.52분 (test/saju.test.js). */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.JEOL = f(); })(typeof self !== 'undefined' ? self : this, function () {
  return ${JSON.stringify(rows)};
});
`;
require('fs').writeFileSync(require('path').join(__dirname,'..','jeol-table.js'),out); console.log(rows.length, (out.length/1024).toFixed(1)+'KB', new Date(rows[0][0]*1000).toISOString(), new Date(rows.at(-1)[0]*1000).toISOString());
