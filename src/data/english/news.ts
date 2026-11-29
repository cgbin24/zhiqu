/**
 * 实时新闻抓取 —— Hacker News 公共 API（无需 Key、自带 CORS）。
 *
 * 抓取当前热榜标题作为"实时新闻预览练习"的真实语料；
 * 网络不可用/超时（4s）时返回空数组，UI 回退到精选新闻池。
 */

export interface LiveNewsItem {
  title: string;
  url?: string;
}

export async function fetchLiveNews(limit = 5): Promise<LiveNewsItem[]> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const ids: number[] = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json', { signal: ctrl.signal }).then((r) => r.json());
    clearTimeout(timer);
    const picks = await Promise.all(
      ids.slice(0, limit).map((id) =>
        fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, { signal: ctrl.signal })
          .then((r) => r.json())
          .catch(() => null),
      ),
    );
    return picks
      .filter(Boolean)
      .map((it) => ({ title: (it as { title?: string }).title ?? '', url: (it as { url?: string }).url }))
      .filter((it) => it.title.length > 0);
  } catch {
    return [];
  }
}
