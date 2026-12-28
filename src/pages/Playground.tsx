import { useState } from 'react';
import { Loader2, Play, Trash2 } from 'lucide-react';
import { CodeEditor } from '@/components/CodeEditor';
import { TerminalSim } from '@/components/TerminalSim';
import { ArkPreview } from '@/components/ArkPreview';
import { ThreePreview } from '@/components/ThreePreview';
import { LAB_META, MathLab } from '@/components/MathLab';
import { CAREER_LAB_META, CareerLab, isCareerLab } from '@/components/CareerLab';
import { LANGUAGES, LANG_MAP } from '@/data/languages/registry';
import { PLAYGROUND_DEMOS } from '@/data/languages/demos';
import { TERMINAL_SCENARIOS } from '@/data/linux/playground';
import type { LabKind } from '@/data/math/types';
import { executeCode } from '@/judge/judge';
import { useProgress } from '@/store/progress';
import type { ExecResult } from '@/types';

/** 自由练习场：任意语言、任意代码、自定义 stdin；另含 Linux 终端演练模式。
 *  ArkTS 额外挂载鸿蒙预览模拟器；「重置模板/切换语言/载入案例」都会
 *  bump previewKey 强制模拟器重建会话（否则代码与模板相同时 setCode
 *  不触发 source 变化，模拟器会保留旧会话状态，看起来"没被重置"）。 */
export function Playground() {
  const [langId, setLangId] = useState(LANGUAGES[0].id);
  const lang = LANG_MAP[langId];
  const playground = useProgress((s) => s.playground);
  const savePlayground = useProgress((s) => s.savePlayground);
  const recordRun = useProgress((s) => s.recordRun);

  const [code, setCode] = useState(playground[langId] ?? lang.template);
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecResult | null>(null);
  const [linuxMode, setLinuxMode] = useState(false);
  const is3D = langId === '3d';
  // 实用数学：练习场 = 10 个交互实验台（没有代码可运行）
  const isMath = langId === 'math' || langId === 'career';
  const isCareer = langId === 'career';
  const labMeta: Record<string, { title: string; desc: string }> = isCareer ? CAREER_LAB_META : LAB_META;
  const [labKind, setLabKind] = useState<LabKind>('compound');
  // 切换课程后，原选中的实验台不属于当前课程时，回到该课程的第一个
  const activeLab: LabKind = labKind in labMeta ? labKind : (Object.keys(labMeta) as LabKind[])[0];
  const [previewKey, setPreviewKey] = useState(0);
  const [buildToken, setBuildToken] = useState(0);
  const [scenarioId, setScenarioId] = useState(TERMINAL_SCENARIOS[0].id);
  const scenario = TERMINAL_SCENARIOS.find((s) => s.id === scenarioId) ?? TERMINAL_SCENARIOS[0];
  const demos = PLAYGROUND_DEMOS[langId];

  const switchLang = (id: typeof langId) => {
    setLangId(id);
    setCode(playground[id] ?? LANG_MAP[id].template);
    setResult(null);
    setPreviewKey((k) => k + 1);
  };

  const loadDemo = (code: string) => {
    setCode(code);
    setStdin('');
    setResult(null);
    setPreviewKey((k) => k + 1);
  };

  const run = async () => {
    if (running) return;
    setRunning(true);
    setResult(null);
    recordRun(true);
    // ArkTS：点「运行」才构建模拟器画面（切换 demo/编辑代码不自动渲染）
    if (langId === 'arkts') setBuildToken((k) => k + 1);
    try {
      const res = await executeCode({ lang: langId, source: code, stdin });
      setResult(res);
    } catch (err) {
      setResult({
        executed: false,
        compileError: err instanceof Error ? err.message : String(err),
        stdout: '', stderr: '', exitCode: null, provider: 'godbolt',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-lg font-bold text-slate-100">自由练习场</h1>
        {LANGUAGES.filter((l) => l.id !== 'prompt').map((l) => (
          <button
            key={l.id}
            onClick={() => { switchLang(l.id); setLinuxMode(false); }}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all ${
              l.id === langId && !linuxMode ? 'text-white' : 'border-night-700 text-slate-400 hover:text-slate-200'
            }`}
            style={l.id === langId && !linuxMode ? { borderColor: l.color, background: `${l.color}22`, color: l.color } : undefined}
          >
            {l.name}
          </button>
        ))}
        <button
          onClick={() => setLinuxMode(!linuxMode)}
          className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all ${
            linuxMode ? 'text-white' : 'border-night-700 text-slate-400 hover:text-slate-200'
          }`}
          style={linuxMode ? { borderColor: '#a3e635', background: '#a3e63522', color: '#a3e635' } : undefined}
        >
          🐧 Linux 终端
        </button>
        <div className="flex-1" />
        {!linuxMode && !isMath && (
          <>
            <button
              onClick={() => { setCode(lang.template); setResult(null); setPreviewKey((k) => k + 1); }}
              className="flex items-center gap-1 rounded-lg border border-night-700 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200"
            >
              <Trash2 size={12} /> 重置模板
            </button>
            {is3D ? (
              <button
                onClick={() => setPreviewKey((k) => k + 1)}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-1.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110"
              >
                <Play size={14} /> 刷新预览
              </button>
            ) : (
              <button
                onClick={run}
                disabled={running}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-1.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110 disabled:opacity-50"
              >
                {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} 运行
              </button>
            )}
          </>
        )}
      </div>

      {demos && !linuxMode && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">📚 案例库</span>
          {demos.map((d) => (
            <button
              key={d.id}
              title={d.desc}
              onClick={() => loadDemo(d.code)}
              className="rounded-lg border border-night-700 bg-night-850 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-quest-500/50 hover:text-quest-300"
            >
              {d.name}
            </button>
          ))}
        </div>
      )}

      {linuxMode ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {TERMINAL_SCENARIOS.map((s) => (
              <button
                key={s.id}
                onClick={() => setScenarioId(s.id)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all ${
                  s.id === scenarioId ? 'text-white' : 'border-night-700 text-slate-400 hover:text-slate-200'
                }`}
                style={linuxMode ? { borderColor: '#a3e635', background: '#a3e63522', color: '#a3e635' } : undefined}
              >
                {s.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            {scenario.desc} —— 状态在会话内延续（cd 之后 pwd 试试）；↑↓ 翻历史，「清屏」只清显示不清状态。
          </p>
          <TerminalSim key={scenario.id} fsJson={scenario.fs} className="h-[68vh] min-h-[420px]" />
        </div>
      ) : isMath ? (
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">🧮 实验台</span>
            {(Object.keys(labMeta) as LabKind[]).map((k) => (
              <button
                key={k}
                onClick={() => setLabKind(k)}
                title={labMeta[k].desc}
                aria-pressed={k === activeLab}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all ${
                  k === activeLab ? 'text-white' : 'border-night-700 text-slate-400 hover:text-slate-200'
                }`}
                style={k === activeLab ? { borderColor: lang.color, background: `${lang.color}22`, color: lang.color } : undefined}
              >
                {labMeta[k].title}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-night-700 bg-night-900 p-4">
            <div className="mb-3 text-sm text-slate-300">{labMeta[activeLab].desc} —— 拖动滑块或勾选条目，数字和结果实时变化。数字均为教学假设。</div>
            {isCareerLab(activeLab) ? <CareerLab key={activeLab} kind={activeLab} /> : <MathLab key={activeLab} kind={activeLab} />}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="h-[52vh] min-h-[340px]">
            <CodeEditor
              value={code}
              language={lang.monaco}
              onChange={(v) => { setCode(v); savePlayground(langId, v); }}
            />
          </div>
          <textarea
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder="标准输入 stdin（可选）…"
            className="mt-3 w-full resize-y rounded-xl border border-night-700 bg-night-900 px-3 py-2 font-mono text-xs text-slate-300 outline-none focus:border-quest-500/50"
          />
        </div>

        <div className="rounded-xl border border-night-700 bg-night-900 p-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">输出</div>
          {running && (
            <div className="flex items-center gap-2 py-6 text-sm text-slate-400">
              <Loader2 size={15} className="animate-spin text-sky-400" /> 正在云端编译运行…
            </div>
          )}
          {!running && !result && <div className="py-6 text-xs text-slate-600">写点代码，然后点「运行」！支持 {lang.name} 全部标准库。</div>}
          {!running && result && (
            <div className="space-y-3">
              {!result.executed && (
                <pre className="max-h-[46vh] overflow-auto whitespace-pre-wrap rounded-lg bg-night-950 p-3 font-mono text-xs leading-relaxed text-orange-300">
                  {result.compileError}
                </pre>
              )}
              {result.executed && (
                <>
                  <pre className="max-h-[36vh] overflow-auto whitespace-pre-wrap rounded-lg bg-night-950 p-3 font-mono text-xs leading-relaxed text-emerald-200">
                    {result.stdout || '（无标准输出）'}
                  </pre>
                  {result.stderr && (
                    <div>
                      <div className="mb-1 text-[10px] font-bold uppercase text-amber-400/70">stderr</div>
                      <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-night-950 p-3 font-mono text-[11px] leading-relaxed text-amber-300/80">{result.stderr}</pre>
                    </div>
                  )}
                  <div className="text-[10px] text-slate-600">
                    退出码 {result.exitCode ?? '—'} · via {result.provider}{result.timeMs != null ? ` · ${result.timeMs}ms` : ''}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        </div>
      )}

      {/* ArkTS：接入鸿蒙真机外观预览模拟器（与关卡页同一引擎）。
          autoBuild=false：切换 demo/编辑代码不自动渲染，点「运行」才构建画面；
          key 变化强制重建组件 —— 重置/载入案例后手机回到未构建的初始状态 */}
      {langId === 'arkts' && !linuxMode && (
        <div className="mt-4">
          <ArkPreview key={previewKey} source={code} runtime="{}" launcher autoBuild={false} buildToken={buildToken} />
        </div>
      )}

      {/* 3D 可视化：沙箱实时渲染（Three.js 自托管于 /vendor，编辑防抖 900ms 自动刷新） */}
      {is3D && !linuxMode && (
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-sky-300">🧊 3D 沙箱</span>
            编辑代码 0.9 秒后自动重渲染 · 点「刷新预览」立即生效
          </div>
          <ThreePreview html={code} refreshKey={previewKey} height="480px" />
        </div>
      )}
    </div>
  );
}
