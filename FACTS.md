# FACTS — 2027 운세 프롬프트 빌더 (확인 2026-12-02)

이 도구는 사주 네 기둥·일간·오행·십신·2027 세운을 브라우저 안에서 계산하고(풀이는 하지 않음), 그 값을 고정값으로 넣은 프롬프트를 만듭니다. 아래는 도구·캐러셀이 쓰는 사실과 출처입니다.

| 항목 | 내용 | 출처·확인 방법 |
|---|---|---|
| 12절 절입 시각 | `jeol-table.js`(lunar-javascript 1.7.8 천문 계산)의 12절 84개(2021~2027)가 한국천문연구원 달력자료 KST 시·분과 최대 0.52분 차 | 한국천문연구원 달력자료 https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2021~2027 (12/2 12:0x KST 받음, `test/fixtures/kasi-jeolgi.json`) |
| 일주(일진) | 1930~2027년 45개 날짜의 일진이 한국천문연구원 음양력 변환 일진과 전부 같음 | https://astro.kasi.re.kr/life/solc (12/2 12:0x KST, `test/fixtures/kasi-iljin.json`) |
| 연주·월주·일주 교차 확인 | 1930~2015년 무작위 2만 시각에서 lunar-javascript 팔자와 전부 같음 | `tools/xcheck-lunar.js` (12/2 실행) |
| 시주·십신·오행·합충 | 오서둔·오호둔, 십신 생극·음양 규칙, 지지 본기, 육합·육충 표 — 정의대로 구현하고 테스트 | `saju.js`, `test/saju.test.js`. 외부 기관 대조 자료 없음(규칙 자체를 테스트) |
| 2027년은 정미년 | 60간지 계산: 천간 (2027−4) mod 10 = 3 → 정, 지지 (2027−4) mod 12 = 7 → 미 | 계산 + 테스트(`test/kit.test.js` 첫 항목). 2026은 병오로 같은 방식 확인 |
| 같은 질문의 답은 매번·모델마다 다를 수 있음 | 「생성된 내용은 비결정적(non-deterministic)이다」, 「같은 계열 모델도 스냅샷이 다르면 결과가 다를 수 있다」, 모델 종류에 따라 다르게 프롬프트해야 할 수 있다 | OpenAI Prompt engineering 가이드 https://platform.openai.com/docs/guides/prompt-engineering (12/2 확인) |
| 확률적으로 단어를 고름 | temperature가 토큰 선택의 무작위성을 조절, 파라미터 값에 따라 결과가 달라진다. 낮을수록 결정적, 높을수록 다양 | Google Gemini API 프롬프트 전략 https://ai.google.dev/gemini-api/docs/prompting-strategies (12/2 확인). 최신 Gemini는 이 값을 무시하는 모델도 있다고 문서가 밝힘 → 캐러셀은 「매번 다를 수 있다」까지만 씀 |
| 표현을 바꾸면 응답이 달라짐 | 「같은 뜻이어도 다른 단어·표현을 쓰면 다른 응답이 나오는 경우가 많다」 | Gemini 문서(같은 페이지) |
| 맥락·제약·응답 형식을 적으라 | 모델이 필요한 정보를 다 안다고 가정하지 말고 맥락을 주고, 제약(하지 말아야 할 것·분량)과 응답 형식을 지정하라 | Gemini 문서(같은 페이지) |
| 프롬프트를 구역으로 나눔 | 정체성(Identity)·지시(Instructions)·예시(Examples)·맥락(Context)으로 나누고 Markdown·XML 태그로 경계를 표시 | OpenAI 가이드. Gemini 3 권장도 「일관된 구조·구분자·핵심 지시를 앞쪽에」 |
| Claude도 명확성·구조화(XML)·역할 부여를 권장 | 프롬프트 기법으로 명확성·예시·XML 구조화·역할 지정·사고·체이닝 | Anthropic 프롬프트 엔지니어링 개요 https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview (12/2 확인, 세부는 「Prompting best practices」 문서) |

확인하지 못한 것: 모델별 학습 데이터·방식 차이가 답을 어떻게 바꾸는지(공식 문서에서 직접 확인 못 해 쓰지 않음), AI가 만세력을 얼마나 자주 틀리는지(직접 측정 자료 없음 — 그래서 도구가 계산해 고정값으로 넘김), 대운·진태양시(계산 안 함), 운세 풀이의 정확성(근거 없음 — 도구·캐러셀 모두 「재미·참고용」).
