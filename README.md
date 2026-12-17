# iidb 262 final · 08 C 「그래도 인쇄」

인쇄되지 않는 색을, 그래도 인쇄하는 웹 포스터. 졸업전시판.

화면의 색은 빛(RGB)이고 종이의 색은 잉크(CMYK)다. 관람객은 `rgb(0 255 0)`의 숫자를 좌우로 끌어 색을 고르고, 그 색을 인쇄해 본다.
잉크로 만들 수 없는 색이면 인쇄소의 교정 전표가 반려하고, 그래도 인쇄하면 탁해진 교정지가 나온다.
관람객이 고른 색은 화면 왼쪽의 출력 대기열에 쌓인다.

![반려된 상태](previews/preview-1.png)

## 열기

`index.html`을 브라우저(크롬 권장)로 연다. 빌드 과정은 없다. 글꼴(나눔명조, Courier Prime)은 Google Fonts에서 받는다.

- 전시: 전체 화면(F11) 또는 `chrome --kiosk index.html`
- 관람객 기록 비우기: 주소 끝에 `?reset`을 붙여 한 번 연다

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 마크업 |
| `script.js` | JS: 색 계산 · 숫자 끌기 · 관람객 기록 · 커서 · 날짜 |
| `style/reset.css` | 초기화 (box-sizing · margin 0 · 기본값 정리) |
| `style/tokens.css` | 타입 스케일(√2) · 서체 · 간격 · 색(oklch) · 라이트/다크 |
| `style/base.css` | 화면 · 라이트/다크 · 상태 라디오 · 단추 · 접근성 |
| `style/poster.css` | 부품별(위계 · 색 · 뼈대 · 대기열 · 경고창 · 취소 · 인쇄 · 커서) + 반응형 |
| `STYLEGUIDE.md` | 디자인 시스템과 코드 설명 |
