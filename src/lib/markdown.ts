import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: true });

/**
 * 渲染关卡讲解 / 任务 Markdown（内容均为本地编写，非用户输入）。
 *
 * 移动端防御：GFM 表格是典型的横向溢出来源 —— 表格最小内容宽度（长 inline code
 * 单元格不可断行）会沿 grid/flex 链路撑破整页。包一层 overflow-x:auto 的滚动
 * 容器后，宽表格在容器内横向滚动，布局永远不破（.md-table-wrap 样式见 index.css）。
 */
export function renderMarkdown(md: string): string {
  const html = marked.parse(md, { async: false }) as string;
  return html
    .replaceAll('<table>', '<div class="md-table-wrap"><table>')
    .replaceAll('</table>', '</table></div>');
}
