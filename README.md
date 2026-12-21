# NEON LADDER

Three.js 기반 3D 사다리타기 웹 게임입니다. PC와 모바일에서 바로 플레이할 수 있습니다.

- Demo: https://ladder.divlook.dev/

## 주요 기능

- **3D 사다리 레이스**: 전원 동시 출발, 1명씩 추적 카메라(Follow-Cam), 막판 슬로우모션 연출
- **미스터리 가리기**: 중간 사다리를 숨기고 진행 경로 주변만 실시간으로 공개
- **반전 이벤트**: 부스터·중력 함정·숨겨진 반전 게이트 (1:1 결과 공정성 유지)
- **대량 복붙 입력**: 줄바꿈·쉼표·탭·엑셀 2열 붙여넣기, 수량 문법(`꽝x5`, `커피*2`, `상품권(3)`), 최대 60명
- **결과 공유**: 텍스트 복사, PNG 결과 카드 저장/공유, 설정 포함 URL 공유
- **다국어 & 효과음**: 한국어·English·日本語·中文 지원, Web Audio 효과음(음소거 가능)

## 실행

```bash
npm install
npm run dev     # 개발 서버
npm test        # 단위 테스트
npm run build   # 타입 체크 및 out/ 정적 빌드
```

## 기술 스택

TypeScript · Vite · Three.js · Vitest · Firebase Hosting
