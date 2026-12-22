# 온라인 중계 서버(TURN) 켜기 — Cloudflare 무료

와이파이만 되면 학교·회사·카페·휴대폰 데이터에서도 친구와 연결되게 하는 설정입니다.
Cloudflare TURN 은 매달 1,000GB 까지 무료이고, 전 세계 Cloudflare 망을 써서 가까운 곳으로 중계합니다.
(이 게임은 한 판에 몇 MB 정도라 무료 한도를 넘을 일은 거의 없습니다)

한 번만 하면 됩니다. 약 10분.

## 1. Cloudflare 가입
<https://dash.cloudflare.com/sign-up> 에서 무료 계정을 만듭니다.

## 2. TURN 키 만들기
1. 대시보드 왼쪽 메뉴 **Realtime** → **TURN Server** (또는 Calls → TURN)
2. **Create** 를 눌러 이름(예: `urban-ops`)을 정하고 만듭니다.
3. 화면에 나오는 두 값을 메모장에 복사해 둡니다.
   - **Turn Token ID** → 아래에서 `TURN_KEY_ID`
   - **API Token** → 아래에서 `TURN_KEY_API_TOKEN` (이 값은 비밀입니다. 게임 코드나 GitHub 에 올리지 마세요)

## 3. Worker 만들기
1. 대시보드 왼쪽 **Workers & Pages** → **Create** → **Create Worker**
2. 이름을 `urban-ops-turn` 처럼 정하고 **Deploy**
3. **Edit code** 를 눌러 기존 내용을 모두 지우고, 이 폴더의 `turn-worker.js` 내용을 통째로 붙여 넣은 뒤 **Deploy**
4. Worker 의 **Settings → Variables and Secrets** 에서 **Add** 로 두 개를 추가합니다. 종류는 **Secret** 으로 고릅니다.
   - `TURN_KEY_ID` = 2단계의 Turn Token ID
   - `TURN_KEY_API_TOKEN` = 2단계의 API Token
5. Worker 주소를 복사합니다. 예: `https://urban-ops-turn.내아이디.workers.dev`
6. 브라우저 주소창에 그 주소를 열었을 때 `{"iceServers":[...]}` 가 보이면 성공입니다.

## 4. 게임에 주소 넣기
`js/netconfig.js` 의 한 줄을 바꿉니다.

```js
window.UrbanFPS.TURN_URL = 'https://urban-ops-turn.내아이디.workers.dev';
```

이 주소는 비밀이 아닙니다 (진짜 키는 Worker 안에만 있음). 바꾼 뒤 커밋하면 끝입니다.

## 참고
- Worker 는 게임 사이트(`https://yunhobosong-byte.github.io`)와 파일로 연 게임에서 온 요청만 받습니다.
  다른 주소에서도 쓰려면 Worker 변수에 `ALLOWED_ORIGINS` 를 추가하고 쉼표로 주소를 나열하세요.
- 사용량은 대시보드 Realtime → TURN Server 에서 볼 수 있습니다.
