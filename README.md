# 밤결사주 · 한지·금박 공개 주문 페이지

`index.html` + `assets/` 로만 이루어진 **정적 사이트**입니다. 서버·빌드 과정이 필요 없습니다.

- **운영 주소**: https://rhqjatjr96-lab.github.io/bamgyeol-saju/
- **저장소**: https://github.com/rhqjatjr96-lab/bamgyeol-saju (GitHub Pages · `main` / 루트)

## 페이지 구성 (모바일 우선, 390px 기준 설계)
1. **Hero** — 한지·금박 초승달 엠블럼, `밤에 혼자 읽는 한지 사주 리포트`, `무료로 내 사주 한 장 보기` / `4페이지 샘플 보기`
2. **`#muryo` 무료로 먼저 보세요** — 생년월일(양/음력·윤달) + 태어난 시간(선택) + 성별 → **브라우저 안에서 즉시 계산** (원국 년·월·일·시, 오행 요약, 2027 정미년 丁未 십성 한 줄, "어느 글자 때문에 이렇게 읽었나요?" 근거 설명). 아래에 `4쪽 한지 리포트 보기 →` CTA
3. **밤결사주의 기준** — 근거부터 보여 드립니다 / 겁주지 않습니다 / 현실에서 쓸 수 있게
4. **채널 허브** — Threads @bamgyeol_saju · 당근 비즈프로필(QR·앱 열기 모달)
5. **샘플 미리보기** — 실제 4쪽 한지 PDF (이름·생년월일 마스킹본) 스와이프 갤러리 + 라이트박스 확대 + PDF 원본 링크
6. **오픈 50% 가격표 (3종)** — 2027 정밀 신년운세 14,900원(BEST) / 커플 궁합·재회 심화 29,000원 / 프리미엄 10년 대운 종합 49,000원 + 커스텀 질문 +4,900원. 카드 클릭 → 신청서 상품 자동 선택 + 스크롤
7. **복붙 신청서 만들기** — 입력 즉시 DM 양식 실시간 생성, 빈칸 검증, `신청 양식 복사하기`(클립보드 차단 시 미리보기 전체 선택 안내)
8. **입금 안내** — 카카오뱅크 3333-05-0450006 · `계좌번호 복사` · ① 양식 복사 → ② 입금+캡처 → ③ @bamgyeol_saju DM
9. **FAQ · Footer(면책 문구)**

## 배포 (GitHub Pages)
```bash
cd downloads/bamgyeol-saju-site
git add . && git commit -m "밤결사주 공개 주문 페이지"
git push origin main
```
저장소 → Settings → Pages → Branch `main` / `/ (root)`.

- `og:image` / `twitter:image` / `canonical` / `og:url` 은 운영 주소의 절대 URL로 맞춰 두었습니다. 도메인이 바뀌면 함께 바꿔 주세요.
- 루트의 빈 `.nojekyll` 파일은 GitHub Pages가 Jekyll 빌드 없이 정적 파일을 그대로 올리게 합니다.

## 참고
- 외부 요청은 Google Fonts 하나뿐이며, 차단 환경에서도 `assets/fonts/`의 Nanum Myeongjo/Gothic woff2 로 자동 대체됩니다.
- 입력한 생년월일 등은 어디에도 전송되지 않습니다(전부 클라이언트 계산, `assets/saju-tables.js` + `assets/saju-engine.js`).
- 계산 범위: 양력 1920~2026년 출생 / 음력 1920~2040년(윤달 지원), 절기 경계는 KST 기준.
