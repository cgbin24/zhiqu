/**
 * TTS 音频代理 —— 解决浏览器直连免费 TTS 端点的两大死穴：
 *
 * 1. 百度翻译 TTS 按 Referer 防盗链：浏览器 Audio 元素必然携带站点 Referer，
 *    返回 0 字节 HTML（MediaError code 4）；服务器端请求不带 Referer 则正常返回 MP3。
 * 2. 有道词典 TTS 对句子请求偶发 500（单词正常）：代理层做健康判定与降级。
 *
 * 客户端拿到同源音频字节后转 blob 播放（blob URL 播放 100% 可靠）。
 * 仅代理固定模板的两个上游，文本截断 500 字符，响应带边缘缓存与 CORS 头。
 */

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}

function audioResponse(buf) {
  return new Response(buf, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const text = (url.searchParams.get('text') || '').trim().slice(0, 500);
  const engine = url.searchParams.get('engine') === 'youdao' ? 'youdao' : 'baidu';
  if (!text) return json({ error: 'missing text' }, 400);

  let target;
  if (engine === 'youdao') {
    target = `https://dict.youdao.com/dictvoice?type=2&audio=${encodeURIComponent(text)}`;
  } else {
    const spd = Math.max(1, Math.min(5, Math.round(Number(url.searchParams.get('spd')) || 3)));
    // 关键：请求头不带 Referer —— 百度对携带第三方 Referer 的请求返回 0 字节
    target = `https://fanyi.baidu.com/gettts?lan=en&text=${encodeURIComponent(text)}&spd=${spd}&source=web`;
  }

  try {
    const upstream = await fetch(target, { headers: { 'User-Agent': UA } });
    if (!upstream.ok) return json({ error: `upstream ${upstream.status}` }, 502);
    const ct = upstream.headers.get('content-type') || '';
    if (!ct.includes('audio')) return json({ error: `non-audio ${ct}` }, 502);
    const buf = await upstream.arrayBuffer();
    if (buf.byteLength < 512) return json({ error: 'empty audio' }, 502);
    return audioResponse(buf);
  } catch {
    return json({ error: 'upstream fetch failed' }, 502);
  }
}
