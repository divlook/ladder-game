# divlook.dev 홈페이지

`homepage/` 폴더는 Cloudflare Pages의 `divlook` 프로젝트에 직접 업로드하는 정적 사이트입니다. 게임의 Firebase 빌드 및 배포와 별도로 관리합니다.

- 미리보기는 저장소 루트에서 `python3 -m http.server 5379 --bind 127.0.0.1 --directory docs/homepage`를 실행한 후 http://127.0.0.1:5379/ 에서 확인합니다.
- 배포할 때는 `docs/homepage/` 안의 파일과 하위 폴더를 압축합니다. 압축 파일 최상위에 `index.html`이 있어야 합니다. Cloudflare Pages에서 사용자 설정 도메인이 `divlook.dev`인지 확인한 뒤 새 배포를 생성합니다.
- 배포 후 홈과 `/privacy/`가 정상 응답하고 게임 링크가 열리는지 확인합니다.
- `ads.txt`는 [IAB Tech Lab 규격 4.9절](https://iabtechlab.com/wp-content/uploads/2022/04/Ads.txt-1.1.pdf#page=19)에 따라 승인한 광고 판매자가 없음을 표시합니다. 이전 게시자 정보가 캐시에 남지 않도록 배포에 포함합니다.
- 예시 링크는 게임의 `src/core/shareCodec.ts`에서 해석합니다. 링크를 테스트할 때는 기존 명단이 바뀌지 않도록 별도 브라우저 프로필을 사용하세요.
- `divlook.woff2`는 Pretendard Variable 1.3.9를 이 페이지에 사용하는 글자만 남겨 만든 폰트입니다. 문구를 바꿀 때 시스템 폰트로 표시되는 글자가 있는지 확인하세요. 배포 시 `pretendard-license.txt`도 포함합니다.
