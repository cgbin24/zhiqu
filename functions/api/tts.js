/**
 * TTS 音频代理 —— 解决浏览器直连免费 TTS 端点的死穴，并按音质提供多引擎：
 *
 * 1. se      StreamElements TTS（Amazon Polly 人声 Brian/Amy，音质最佳、句内停顿自然）
 * 2. google  Google Translate TTS（服务器端从 CF 边缘可达，客户端直连被墙也无妨）
 * 3. baidu   百度翻译 TTS（单词 128kbps 高音质；句子只有 24kbps 低码率——编解码
 *            伪音会产生"信号不好"式破音，故仅作回退）
 * 4. youdao  有道词典 TTS（句子请求常 500/限流，作末位回退）
 *
 * 服务器端请求不受 Referer 防盗链（百度）与网络封锁（Google/StreamElements）影响；
 * 客户端拿到同源音频字节后用 Web Audio 播放（blob 解码 100% 可靠）。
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
  const engine = url.searchParams.get('engine') || 'baidu';
  if (!text) return json({ error: 'missing text' }, 400);

  const spd = Math.max(1, Math.min(5, Math.round(Number(url.searchParams.get('spd')) || 3)));
  let target;
  const headers = { 'User-Agent': UA };

  switch (engine) {
    case 'se': {
      const voice = (url.searchParams.get('voice') || 'Brian').slice(0, 20);
      target = `https://api.streamelements.com/kappa/v2/speech?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(text.slice(0, 300))}`;
      break;
    }
    case 'google': {
      // ttsspeed: 0.24 ~ 1.0（由 spd 1-5 折算）
      const ts = Math.max(0.24, Math.min(1, spd / 5)).toFixed(2);
      target = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text.slice(0, 200))}&tl=en&client=tw-ob&ttsspeed=${ts}`;
      headers.Referer = 'https://translate.google.com/';
      break;
    }
    case 'youdao': {
      target = `https://dict.youdao.com/dictvoice?type=2&audio=${encodeURIComponent(text)}`;
      break;
    }
    default: {
      // 关键：请求头不带 Referer —— 百度对携带第三方 Referer 的请求返回 0 字节
      target = `https://fanyi.baidu.com/gettts?lan=en&text=${encodeURIComponent(text)}&spd=${spd}&source=web`;
    }
  }

  try {
    const upstream = await fetch(target, { headers });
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
