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

## 광고 배치

`npm run dev`에서는 실제 광고 요청 없이 미리보기 배너를 표시합니다. 게임 배경은 전체 화면을 채우며, 하단 조작부와 오른쪽 게임 영역은 각 배너와 20px 떨어집니다. 간격은 `src/styles/main.css`의 `--ad-gap`으로 조절합니다.

| 브라우저 영역 (CSS px) | 하단 | 오른쪽 |
| --- | --- | --- |
| 너비 320 미만 또는 높이 700 미만 | 없음 | 없음 |
| 너비 320~467 | 320×50 | 없음 |
| 너비 468~767 | 468×60 | 없음 |
| 너비 768~1599 | 728×90 | 없음 |
| 너비 1600~1919 | 728×90 | 160×600 |
| 너비 1920 이상 | 728×90 | 300×600 |

높이 700~849px에서는 728×90 대신 468×60을 사용합니다. 기준은 `src/platform/ads.ts`의 `adLayout()`에서 변경할 수 있습니다.

### 운영 설정

Firebase 배포 시 GitHub Actions 저장소 변수에 아래 값을 지정합니다. 로컬 운영 빌드는 Git에 포함되지 않는 `.env.production.local`을 사용합니다.

- `VITE_ADSENSE_CLIENT`에 공개 게시자 ID(`ca-pub-`와 숫자 16자리)를 설정하면 운영 빌드에 계정 확인 메타 태그와 `out/ads.txt`를 생성합니다. 자동 광고 스크립트는 `ladder.divlook.dev`에서만 요청합니다. ID가 없거나 형식이 맞지 않거나 스크립트 로드에 실패하면 광고 공간을 확보하지 않습니다.
- `VITE_AD_PLACEMENTS`는 게임에서 공간을 확보할 위치입니다. 기본값은 `both`이며 `bottom`, `right`, `off`를 지원합니다. `off`는 스크립트 로드도 끕니다.
- 로컬에서 `VITE_AD_PREVIEW=true npm run build`를 실행하면 광고 요청 없이 미리보기용 빌드를 만들 수 있습니다.

배포 후 `https://ladder.divlook.dev/ads.txt`와 `https://divlook.dev/ads.txt`의 게시자 ID가 일치하는지 확인합니다. 루트 주소의 파일은 Cloudflare Pages에서 별도로 관리합니다. [AdSense 사이트](https://support.google.com/adsense/answer/12170421?hl=ko)에서는 `divlook.dev`의 승인 상태를 확인합니다.

[AdSense 자동 광고 설정](https://support.google.com/adsense/answer/9305577?hl=ko)에서도 사용할 위치에 맞춰 앵커는 하단만, 사이드 레일은 오른쪽만 선택합니다. 동적 앵커와 전면 광고 등 나머지 형식은 끕니다. 이 설정은 코드에서 변경되지 않습니다.

표의 크기와 20px 간격은 미리보기 및 게임 영역 계산에 적용됩니다. Google이 실제 광고 크기, 위치, 노출 여부를 결정하며, 스크립트가 로드된 후에는 광고가 표시되지 않아도 예약 공간이 남을 수 있습니다. 실제 게재 전 [게임 광고 배치 안내](https://support.google.com/adsense/answer/2768340?hl=ko)와 [사용자 조작 방해 정책](https://support.google.com/publisherpolicies/answer/11035030?hl=ko)을 확인하세요.
