# 커리어 나침반 도구함

취업·이직·연봉·세금 계산을 위한 무료 정적 웹 도구 모음입니다.
모든 계산은 브라우저에서만 실행되며 입력값은 서버로 전송되지 않습니다.

## 도구
- `salary.html` 연봉 실수령액 계산기
- `unemployment.html` 실업급여(구직급여) 모의계산기
- `severance.html` 퇴직금 계산기
- `charcount.html` 자소서·블로그 글자수 세기
- `eitc.html` 근로장려금 자격·지급액 모의확인
- `yearend.html` 연말정산 공제 체크리스트
- `about.html` 사이트 소개·면책 / `privacy.html` 개인정보처리방침

## 배포
GitHub Pages (`main` 브랜치 `/`)로 제공되며, 커스텀 도메인 `https://calc.sketchon.kr` 로 서비스합니다.
`CNAME` 파일에 도메인이 지정되어 있고, DNS에는 `calc` → `sketch-on.github.io` (CNAME) 레코드가 필요합니다.
기준: 2025년 요율·세율. 제도 개편 시 `assets/calc.js`의 상수와 각 페이지 본문을 함께 갱신하세요.

문의: career001@naver.com
