// =====================================================================
// Cloudflare Worker — URBAN OPS 온라인용 TURN 임시 자격 증명 발급
//  · 브라우저가 이 주소를 부르면 24시간짜리 TURN 아이디/비밀번호를 받아 감
//  · 진짜 비밀 키(TURN_KEY_ID, TURN_KEY_API_TOKEN)는 Worker 비밀 값에만 있고 브라우저에는 안 감
//  · 설정 방법: cloudflare/TURN-설정방법.md
// =====================================================================
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || 'https://yunhobosong-byte.github.io').split(',').map((s) => s.trim()).filter(Boolean);
    // 게임 사이트 · 파일로 연 게임(Origin: null)만 허용
    const ok = !origin || origin === 'null' || allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? (origin || '*') : allowed[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!ok) return new Response('forbidden', { status: 403, headers: cors });
    if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return new Response('TURN 키가 설정되지 않았습니다', { status: 500, headers: cors });

    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 86400 })
    });
    const headers = { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    if (!r.ok) return new Response(JSON.stringify({ error: 'cloudflare ' + r.status }), { status: 502, headers });
    return new Response(await r.text(), { headers });
  }
};
