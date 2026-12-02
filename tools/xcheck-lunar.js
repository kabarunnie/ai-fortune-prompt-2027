const {Solar}=require('lunar-javascript'); const S=require('../saju.js');
const H={'甲':'갑','乙':'을','丙':'병','丁':'정','戊':'무','己':'기','庚':'경','辛':'신','壬':'임','癸':'계','子':'자','丑':'축','寅':'인','卯':'묘','辰':'진','巳':'사','午':'오','未':'미','申':'신','酉':'유','戌':'술','亥':'해'};
const ko=s=>[...s].map(c=>H[c]).join('');
let n=0,bad=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const t0=Date.UTC(1930,0,10),t1=Date.UTC(2016,0,1);
for(let i=0;i<20000;i++){
  const u=t0+rnd()*(t1-t0); const bj=new Date(u+8*3600e3);
  const e=Solar.fromYmdHms(bj.getUTCFullYear(),bj.getUTCMonth()+1,bj.getUTCDate(),bj.getUTCHours(),bj.getUTCMinutes(),bj.getUTCSeconds()).getLunar().getEightChar();
  const r=S.yearMonthAt(u); n++;
  if(ko(e.getYear())!==r.year.ko||ko(e.getMonth())!==r.month.ko) bad.push([new Date(u).toISOString(),e.getYear(),e.getMonth(),r.year.ko,r.month.ko]);
  // 일주: 같은 날짜 정오 기준 비교
  const k=new Date(u+9*3600e3); const e2=Solar.fromYmdHms(k.getUTCFullYear(),k.getUTCMonth()+1,k.getUTCDate(),12,0,0).getLunar().getEightChar();
  if(ko(e2.getDay())!==S.dayPillar(k.getUTCFullYear(),k.getUTCMonth()+1,k.getUTCDate()).ko) bad.push(['day',k.toISOString()]);
}
console.log('samples',n,'mismatch',bad.length,bad.slice(0,5));
