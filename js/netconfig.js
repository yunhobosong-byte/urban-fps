window.UrbanFPS = window.UrbanFPS || {};
// =====================================================================
// 온라인 연결 설정
//  · TURN_URL: Cloudflare TURN 임시 자격 증명을 주는 주소 (cloudflare/turn-worker.js 를 배포한 Worker 주소)
//    비워 두면 STUN 만 사용 (집 와이파이끼리는 대부분 되지만 학교·회사·휴대폰 데이터는 실패할 수 있음)
//  · 설정 방법: cloudflare/TURN-설정방법.md
// =====================================================================
window.UrbanFPS.TURN_URL = '';
