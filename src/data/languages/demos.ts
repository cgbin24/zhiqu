import type { LanguageId } from '@/types';
import { THREE3D_DEMOS } from '@/data/three3d/demos';

/**
 * 练习场案例库 —— 每种语言一组可运行的参考 demo。
 *
 * ArkTS 案例均针对 src/judge/arkts-sim.ts 支持的语法子集编写
 * （@Entry/@Component/@State、Column/Row/Text/Button/TextInput、
 *   属性链、if/else、ForEach、模板串、Math/Date/JSON、自定义方法），
 * 且逐个通过「渲染 + 交互」的本地验证后才收录；
 * 其余语言为对应云端/本地执行器的标准示例。
 */
export interface PlaygroundDemo {
  id: string;
  name: string;
  desc: string;
  code: string;
}

export const PLAYGROUND_DEMOS: Partial<Record<LanguageId, PlaygroundDemo[]>> = {
  // 3D 可视化：案例即完整 HTML（Three.js 自托管于 /vendor，沙箱即改即看）
  '3d': THREE3D_DEMOS.map((dm) => ({ id: dm.id, name: dm.name, desc: dm.desc, code: dm.html })),
  arkts: [
    {
      id: 'counter',
      name: '计数器',
      desc: '@State 状态驱动：点按钮数字自增，界面自动重绘',
      code: `@Entry
@Component
struct Index {
  @State count: number = 0

  build() {
    Column({ space: 16 }) {
      Text(\`点击次数：\${this.count}\`)
        .fontSize(26)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      Button('点我 +1')
        .fontSize(16)
        .backgroundColor('#7c5cf0')
        .onClick(() => {
          this.count = this.count + 1
        })
      Button('归零')
        .fontSize(13)
        .backgroundColor('#334155')
        .onClick(() => {
          this.count = 0
        })
    }
    .width('100%')
    .height('100%')
    .justifyContent(FlexAlign.Center)
  }
}`,
    },
    {
      id: 'calculator',
      name: '计算器',
      desc: '复刻手机计算器：占满宽度的网格、右对齐显示屏、±/%、连续运算',
      code: `@Entry
@Component
struct Index {
  @State display: string = '0'
  @State acc: number = 0
  @State op: string = ''
  @State fresh: boolean = true

  pressDigit(d: string) {
    this.display = this.fresh ? d : (this.display === '0' ? d : this.display + d)
    this.fresh = false
  }

  pressOp(o: string) {
    if (this.op !== '' && !this.fresh) {
      this.equals()
    }
    this.acc = Number(this.display)
    this.op = o
    this.fresh = true
  }

  equals() {
    const b = Number(this.display)
    let r = this.acc
    if (this.op === '+') r = this.acc + b
    if (this.op === '-') r = this.acc - b
    if (this.op === '×') r = this.acc * b
    if (this.op === '÷') r = b === 0 ? 0 : this.acc / b
    this.display = String(r)
    this.acc = r
    this.op = ''
    this.fresh = true
  }

  build() {
    Column({ space: 10 }) {
      Text(this.display)
        .fontSize(40)
        .fontWeight(FontWeight.Bold)
        .fontColor('#f1f5f9')
        .textAlign(TextAlign.End)
        .width('100%')
        .padding(12)
      Row() {
        Button('C').width('25%').height(46).fontSize(18).fontColor('#fca5a5').backgroundColor('#334155').onClick(() => {
          this.display = '0'
          this.acc = 0
          this.op = ''
          this.fresh = true
        })
        Button('±').width('25%').height(46).fontSize(18).fontColor('#fca5a5').backgroundColor('#334155').onClick(() => {
          this.display = String(-Number(this.display))
        })
        Button('%').width('25%').height(46).fontSize(18).fontColor('#fca5a5').backgroundColor('#334155').onClick(() => {
          this.display = String(Number(this.display) / 100)
          this.fresh = false
        })
        Button('÷').width('25%').height(46).fontSize(18).fontColor('#fbbf24').backgroundColor('#334155').onClick(() => this.pressOp('÷'))
      }
      Row() {
        Button('7').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('7'))
        Button('8').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('8'))
        Button('9').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('9'))
        Button('×').width('25%').height(46).fontSize(18).fontColor('#fbbf24').backgroundColor('#334155').onClick(() => this.pressOp('×'))
      }
      Row() {
        Button('4').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('4'))
        Button('5').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('5'))
        Button('6').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('6'))
        Button('-').width('25%').height(46).fontSize(18).fontColor('#fbbf24').backgroundColor('#334155').onClick(() => this.pressOp('-'))
      }
      Row() {
        Button('1').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('1'))
        Button('2').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('2'))
        Button('3').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('3'))
        Button('+').width('25%').height(46).fontSize(18).fontColor('#fbbf24').backgroundColor('#334155').onClick(() => this.pressOp('+'))
      }
      Row() {
        Button('0').width('50%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('0'))
        Button('.').width('25%').height(46).fontSize(18).backgroundColor('#1e293b').onClick(() => this.pressDigit('.'))
        Button('=').width('25%').height(46).fontSize(18).fontColor('#ffffff').backgroundColor('#0a59f7').onClick(() => this.equals())
      }
    }
    .padding(12)
    .height('100%')
    .justifyContent(FlexAlign.End)
  }
}`,
    },
    {
      id: 'notepad',
      name: '记事本',
      desc: 'TextInput 双向同步 + ForEach 列表渲染 + 删除交互',
      code: `@Entry
@Component
struct Index {
  @State notes: string[] = ['欢迎来到记事本，试着添加一条']
  @State draft: string = ''

  build() {
    Column({ space: 12 }) {
      Text('📝 极简记事本')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      TextInput({ placeholder: '写点什么…', text: this.draft })
        .onChange((v: string) => {
          this.draft = v
        })
      Button(\`添加（\${this.draft.length} 字）\`)
        .fontSize(14)
        .backgroundColor('#7c5cf0')
        .onClick(() => {
          if (this.draft.length > 0) {
            this.notes = [...this.notes, this.draft + ' ｜ ' + new Date().toLocaleTimeString()]
            this.draft = ''
          }
        })
      ForEach(this.notes, (n: string, idx: number) => {
        Row({ space: 8 }) {
          Text((idx + 1) + '. ' + n)
            .fontSize(13)
            .fontColor('#cbd5e1')
          Button('删')
            .fontSize(11)
            .backgroundColor('#334155')
            .onClick(() => {
              this.notes = this.notes.filter((x: string, i: number) => i !== idx)
            })
        }
      }, (n: string, idx: number) => idx.toString())
    }
    .padding(16)
    .height('100%')
    .alignItems(HorizontalAlign.Start)
  }
}`,
    },
    {
      id: 'guess',
      name: '猜数字',
      desc: 'Math.random + 条件渲染：大小提示、胜利重开一局',
      code: `@Entry
@Component
struct Index {
  @State secret: number = Math.floor(Math.random() * 100) + 1
  @State guess: string = ''
  @State hint: string = '我想了一个 1~100 的数，猜猜看！'
  @State times: number = 0
  @State win: boolean = false

  build() {
    Column({ space: 12 }) {
      Text('🎲 猜数字')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      Text(this.hint)
        .fontSize(14)
        .fontColor('#94a3b8')
      if (this.win) {
        Text('🎉 恭喜，共猜了 ' + this.times + ' 次')
          .fontSize(16)
          .fontColor('#34d399')
        Button('再来一局')
          .backgroundColor('#22c55e')
          .onClick(() => {
            this.secret = Math.floor(Math.random() * 100) + 1
            this.times = 0
            this.win = false
            this.guess = ''
            this.hint = '新的一局开始！'
          })
      } else {
        TextInput({ placeholder: '输入 1~100', text: this.guess })
          .onChange((v: string) => {
            this.guess = v
          })
        Button('猜！')
          .fontSize(15)
          .backgroundColor('#7c5cf0')
          .onClick(() => {
            const g = Number(this.guess)
            if (isNaN(g) || g < 1 || g > 100) {
              this.hint = '请输入 1~100 的数字'
              return
            }
            this.times = this.times + 1
            if (g === this.secret) {
              this.hint = '答案就是 ' + this.secret
              this.win = true
            } else if (g > this.secret) {
              this.hint = '大了，再试试'
            } else {
              this.hint = '小了，再试试'
            }
          })
      }
      Text('已猜 ' + this.times + ' 次')
        .fontSize(11)
        .fontColor('#64748b')
    }
    .padding(16)
    .height('100%')
    .justifyContent(FlexAlign.Center)
  }
}`,
    },
    {
      id: 'todo',
      name: '待办清单',
      desc: 'class 模型 + ForEach + 完成/删除：不可变更新数组的标准姿势',
      code: `class Todo {
  id: number
  text: string
  done: boolean

  constructor(id: number, text: string, done: boolean = false) {
    this.id = id
    this.text = text
    this.done = done
  }
}

@Entry
@Component
struct Index {
  @State todos: Todo[] = [
    new Todo(1, '学习 ArkTS 状态管理'),
    new Todo(2, '给模拟器点个赞')
  ]
  @State seq: number = 3
  @State draft: string = ''

  build() {
    Column({ space: 12 }) {
      Text('✅ 待办清单')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      TextInput({ placeholder: '新待办…', text: this.draft })
        .onChange((v: string) => {
          this.draft = v
        })
      Button('添加')
        .fontSize(14)
        .backgroundColor('#7c5cf0')
        .onClick(() => {
          if (this.draft.length > 0) {
            this.todos = [...this.todos, new Todo(this.seq, this.draft)]
            this.seq = this.seq + 1
            this.draft = ''
          }
        })
      ForEach(this.todos, (t: Todo) => {
        Row({ space: 8 }) {
          Button(t.done ? '✓' : '○')
            .fontSize(12)
            .backgroundColor(t.done ? '#22c55e' : '#334155')
            .onClick(() => {
              this.todos = this.todos.map((x: Todo) => x.id === t.id ? new Todo(x.id, x.text, !x.done) : x)
            })
          Text((t.done ? '（已完成）' : '') + t.text)
            .fontSize(14)
            .fontColor(t.done ? '#475569' : '#cbd5e1')
        }
      }, (t: Todo) => t.id.toString())
    }
    .padding(16)
    .height('100%')
    .alignItems(HorizontalAlign.Start)
  }
}`,
    },
    {
      id: 'tictactoe',
      name: '井字棋',
      desc: '3×3 棋盘 + 落子切换 + 连线判胜：小游戏状态机完整示范',
      code: `@Entry
@Component
struct Index {
  @State board: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0]
  @State turn: number = 1
  @State winner: string = ''

  checkWin(): number {
    const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
    for (const line of L) {
      const a = this.board[line[0]]
      const b = this.board[line[1]]
      const c = this.board[line[2]]
      if (a !== 0 && a === b && b === c) return a
    }
    return 0
  }

  press(i: number) {
    if (this.winner !== '' || this.board[i] !== 0) return
    this.board = this.board.map((x: number, j: number) => j === i ? this.turn : x)
    const w = this.checkWin()
    if (w !== 0) {
      this.winner = w === 1 ? '✕ 获胜！' : '○ 获胜！'
    } else if (!this.board.includes(0)) {
      this.winner = '平局，棋逢对手'
    } else {
      this.turn = this.turn === 1 ? 2 : 1
    }
  }

  restart() {
    this.board = [0, 0, 0, 0, 0, 0, 0, 0, 0]
    this.turn = 1
    this.winner = ''
  }

  cell(i: number) {
    const v = this.board[i]
    return v === 1 ? '✕' : (v === 2 ? '○' : '')
  }

  bg(i: number) {
    return this.board[i] === 0 ? '#1e293b' : (this.board[i] === 1 ? '#0a59f7' : '#334155')
  }

  build() {
    Column({ space: 12 }) {
      Text('⭕ 井字棋')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      Text(this.winner === '' ? \`轮到 \${this.turn === 1 ? '✕' : '○'} 落子\` : this.winner)
        .fontSize(14)
        .fontColor(this.winner === '' ? '#94a3b8' : '#34d399')
      Row({ space: 6 }) {
        Button(this.cell(0)).width(56).height(56).fontSize(22).backgroundColor(this.bg(0)).onClick(() => this.press(0))
        Button(this.cell(1)).width(56).height(56).fontSize(22).backgroundColor(this.bg(1)).onClick(() => this.press(1))
        Button(this.cell(2)).width(56).height(56).fontSize(22).backgroundColor(this.bg(2)).onClick(() => this.press(2))
      }
      Row({ space: 6 }) {
        Button(this.cell(3)).width(56).height(56).fontSize(22).backgroundColor(this.bg(3)).onClick(() => this.press(3))
        Button(this.cell(4)).width(56).height(56).fontSize(22).backgroundColor(this.bg(4)).onClick(() => this.press(4))
        Button(this.cell(5)).width(56).height(56).fontSize(22).backgroundColor(this.bg(5)).onClick(() => this.press(5))
      }
      Row({ space: 6 }) {
        Button(this.cell(6)).width(56).height(56).fontSize(22).backgroundColor(this.bg(6)).onClick(() => this.press(6))
        Button(this.cell(7)).width(56).height(56).fontSize(22).backgroundColor(this.bg(7)).onClick(() => this.press(7))
        Button(this.cell(8)).width(56).height(56).fontSize(22).backgroundColor(this.bg(8)).onClick(() => this.press(8))
      }
      Button('重新开始')
        .fontSize(13)
        .backgroundColor('#7c5cf0')
        .onClick(() => this.restart())
    }
    .padding(16)
    .height('100%')
    .justifyContent(FlexAlign.Center)
  }
}`,
    },
    {
      id: 'quiz',
      name: '小测验',
      desc: '数组数据 + 选项高亮 + 计分与结算页：多状态联动的典型结构',
      code: `class QA {
  q: string
  options: string[]
  answer: number

  constructor(q: string, options: string[], answer: number) {
    this.q = q
    this.options = options
    this.answer = answer
  }
}

@Entry
@Component
struct Index {
  @State questions: QA[] = [
    new QA('ArkUI 中声明界面结构的方法叫？', ['build()', 'main()', 'init()'], 0),
    new QA('哪个装饰器让界面随数据自动刷新？', ['@Component', '@State', '@Entry'], 1),
    new QA('竖向排列的容器是？', ['Row', 'Stack', 'Column'], 2)
  ]
  @State idx: number = 0
  @State score: number = 0
  @State picked: number = -1
  @State finished: boolean = false

  pick(i: number) {
    if (this.picked !== -1) return
    this.picked = i
    if (i === this.questions[this.idx].answer) {
      this.score = this.score + 1
    }
  }

  next() {
    if (this.idx + 1 >= this.questions.length) {
      this.finished = true
    } else {
      this.idx = this.idx + 1
      this.picked = -1
    }
  }

  restart() {
    this.idx = 0
    this.score = 0
    this.picked = -1
    this.finished = false
  }

  build() {
    Column({ space: 14 }) {
      if (this.finished) {
        Text('🎉 答题结束')
          .fontSize(22)
          .fontWeight(FontWeight.Bold)
          .fontColor('#e2e8f0')
        Text(\`得分：\${this.score} / \${this.questions.length}\`)
          .fontSize(18)
          .fontColor('#fbbf24')
        Button('再来一轮')
          .backgroundColor('#22c55e')
          .onClick(() => this.restart())
      } else {
        Text(\`第 \${this.idx + 1} 题 · 已得 \${this.score} 分\`)
          .fontSize(12)
          .fontColor('#64748b')
        Text(this.questions[this.idx].q)
          .fontSize(16)
          .fontWeight(FontWeight.Bold)
          .fontColor('#e2e8f0')
        ForEach(this.questions[this.idx].options, (opt: string, i: number) => {
          Button(\`\${i + 1}. \${opt}\`)
            .fontSize(14)
            .width('100%')
            .backgroundColor(this.picked === -1 ? '#1e293b' : (i === this.questions[this.idx].answer ? '#22c55e' : (i === this.picked ? '#7c3aed' : '#1e293b')))
            .onClick(() => this.pick(i))
        }, (opt: string) => opt)
        if (this.picked !== -1) {
          Text(this.picked === this.questions[this.idx].answer ? '回答正确！' : '再想想～')
            .fontSize(13)
            .fontColor(this.picked === this.questions[this.idx].answer ? '#34d399' : '#f87171')
          Button('下一题')
            .fontSize(14)
            .backgroundColor('#7c5cf0')
            .onClick(() => this.next())
        }
      }
    }
    .padding(16)
    .height('100%')
    .alignItems(HorizontalAlign.Start)
  }
}`,
    },
    {
      id: 'bmi',
      name: 'BMI 计算器',
      desc: 'TextInput 数值换算 + 健康区间判定：表单型应用的完整流程',
      code: `@Entry
@Component
struct Index {
  @State h: string = '170'
  @State w: string = '60'
  @State bmi: string = ''

  calc() {
    const hh = Number(this.h) / 100
    const ww = Number(this.w)
    if (hh <= 0 || ww <= 0) {
      this.bmi = '请输入有效数值'
      return
    }
    this.bmi = (ww / (hh * hh)).toFixed(1)
  }

  level(): string {
    const v = Number(this.bmi)
    if (isNaN(v) || this.bmi === '') return ''
    if (v < 18.5) return '偏瘦，要多吃饭'
    if (v < 24) return '正常，继续保持'
    if (v < 28) return '偏胖，注意运动'
    return '肥胖，管住嘴迈开腿'
  }

  build() {
    Column({ space: 12 }) {
      Text('💊 BMI 计算器')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      TextInput({ placeholder: '身高（cm）', text: this.h })
        .onChange((v: string) => {
          this.h = v
        })
      TextInput({ placeholder: '体重（kg）', text: this.w })
        .onChange((v: string) => {
          this.w = v
        })
      Button('计算 BMI')
        .fontSize(15)
        .backgroundColor('#7c5cf0')
        .onClick(() => this.calc())
      Text(this.bmi === '' ? '填写身高体重后点「计算」' : \`BMI：\${this.bmi}\`)
        .fontSize(18)
        .fontWeight(FontWeight.Bold)
        .fontColor('#fbbf24')
      Text(this.level())
        .fontSize(13)
        .fontColor('#94a3b8')
    }
    .padding(16)
    .height('100%')
    .justifyContent(FlexAlign.Center)
  }
}`,
    },
    {
      id: 'game2048',
      name: '2048 迷你版',
      desc: '合并滑块 + 随机刷新 + 彩色瓦片：完整游戏状态机与死局检测',
      code: `@Entry
@Component
struct Index {
  @State grid: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  @State score: number = 0
  @State over: boolean = false
  @State winShown: boolean = false

  spawn() {
    const empty: number[] = []
    for (let i = 0; i < 16; i++) {
      if (this.grid[i] === 0) empty.push(i)
    }
    if (empty.length === 0) return
    const pick = empty[Math.floor(Math.random() * empty.length)]
    this.grid = this.grid.map((x: number, i: number) => i === pick ? (Math.random() < 0.9 ? 2 : 4) : x)
  }

  aboutToAppear() {
    this.spawn()
    this.spawn()
  }

  slideLeft(cells: number[]): number[] {
    const vals = cells.filter((x: number) => x !== 0)
    const out: number[] = []
    let i = 0
    while (i < vals.length) {
      if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
        out.push(vals[i] * 2)
        this.score = this.score + vals[i] * 2
        i = i + 2
      } else {
        out.push(vals[i])
        i = i + 1
      }
    }
    while (out.length < 4) out.push(0)
    return out
  }

  move(dir: string) {
    if (this.over) return
    const g = this.grid
    // 统一按行列显式索引写入（next[r * 4 + c]）：
    // 上下方向若用 push 顺序填充会写成列主序，渲染按行主序读取 → 棋盘转置、瓦片乱跳
    const next: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    if (dir === 'left') {
      for (let r = 0; r < 4; r++) {
        const merged = this.slideLeft([g[r * 4], g[r * 4 + 1], g[r * 4 + 2], g[r * 4 + 3]])
        for (let c = 0; c < 4; c++) next[r * 4 + c] = merged[c]
      }
    } else if (dir === 'right') {
      for (let r = 0; r < 4; r++) {
        const merged = this.slideLeft([g[r * 4 + 3], g[r * 4 + 2], g[r * 4 + 1], g[r * 4]])
        for (let c = 0; c < 4; c++) next[r * 4 + c] = merged[3 - c]
      }
    } else if (dir === 'up') {
      for (let c = 0; c < 4; c++) {
        const merged = this.slideLeft([g[c], g[4 + c], g[8 + c], g[12 + c]])
        for (let rr = 0; rr < 4; rr++) next[rr * 4 + c] = merged[rr]
      }
    } else {
      for (let c = 0; c < 4; c++) {
        const merged = this.slideLeft([g[12 + c], g[8 + c], g[4 + c], g[c]])
        for (let rr = 0; rr < 4; rr++) next[rr * 4 + c] = merged[3 - rr]
      }
    }
    if (next.join(',') !== g.join(',')) {
      this.grid = next
      this.spawn()
      if (this.grid.includes(2048) && !this.winShown) {
        this.winShown = true
      }
      if (this.dead()) this.over = true
    }
  }

  dead(): boolean {
    if (this.grid.includes(0)) return false
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        if (this.grid[r * 4 + c] === this.grid[r * 4 + c + 1]) return false
      }
    }
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 3; r++) {
        if (this.grid[r * 4 + c] === this.grid[(r + 1) * 4 + c]) return false
      }
    }
    return true
  }

  tileColor(v: number): string {
    if (v === 0) return '#1e293b'
    if (v === 2) return '#334155'
    if (v === 4) return '#4f46e5'
    if (v === 8) return '#7c5cf0'
    if (v === 16) return '#a855f7'
    if (v === 32) return '#d946ef'
    if (v === 64) return '#ec4899'
    if (v === 128) return '#f97316'
    if (v === 256) return '#ef4444'
    return '#facc15'
  }

  build() {
    Column({ space: 10 }) {
      Text('🎮 2048')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      Text('分数：' + this.score)
        .fontSize(14)
        .fontColor('#fbbf24')
      if (this.winShown) {
        Text('🏆 达成 2048！')
          .fontSize(13)
          .fontColor('#facc15')
      }
      if (this.over) {
        Text('💀 无路可走，点「新游戏」重来')
          .fontSize(13)
          .fontColor('#f87171')
      }
      Column({ space: 4 }) {
        ForEach([0, 1, 2, 3], (r: number) => {
          Row({ space: 4 }) {
            ForEach([0, 1, 2, 3], (c: number) => {
              Text(this.grid[r * 4 + c] === 0 ? '' : String(this.grid[r * 4 + c]))
                .fontSize(this.grid[r * 4 + c] >= 1024 ? 14 : 18)
                .fontWeight(FontWeight.Bold)
                .fontColor('#f1f5f9')
                .backgroundColor(this.tileColor(this.grid[r * 4 + c]))
                .width(56)
                .height(56)
                .textAlign(TextAlign.Center)
            }, (c: number) => c.toString())
          }
        }, (r: number) => r.toString())
      }
      Row({ space: 8 }) {
        Button('←').fontSize(18).backgroundColor('#334155').onClick(() => this.move('left'))
        Button('↑').fontSize(18).backgroundColor('#334155').onClick(() => this.move('up'))
        Button('↓').fontSize(18).backgroundColor('#334155').onClick(() => this.move('down'))
        Button('→').fontSize(18).backgroundColor('#334155').onClick(() => this.move('right'))
      }
      Button('新游戏')
        .fontSize(13)
        .backgroundColor('#7c5cf0')
        .onClick(() => {
          this.grid = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
          this.score = 0
          this.over = false
          this.winShown = false
          this.spawn()
          this.spawn()
        })
    }
    .padding(12)
    .height('100%')
  }
}`,
    },
    {
      id: 'memory',
      name: '记忆翻牌',
      desc: '洗牌 + 翻牌配对 + 连锁状态机：经典记忆游戏完整实现',
      code: `class Card {
  id: number
  icon: string
  flipped: boolean
  matched: boolean

  constructor(id: number, icon: string, flipped: boolean, matched: boolean) {
    this.id = id
    this.icon = icon
    this.flipped = flipped
    this.matched = matched
  }
}

@Entry
@Component
struct Index {
  @State cards: Card[] = []
  @State moves: number = 0
  @State done: boolean = false

  aboutToAppear() {
    const icons = ['🎯', '🎮', '🚀', '💡', '🎲', '⚡']
    const doubled = [...icons, ...icons]
    const shuffled = doubled.sort(() => Math.random() - 0.5)
    this.cards = shuffled.map((icon: string, i: number) => new Card(i, icon, false, false))
  }

  flip(id: number) {
    if (this.done) return
    const open = this.cards.filter((c: Card) => c.flipped && !c.matched)
    if (open.length === 2) {
      this.cards = this.cards.map((c: Card) => (c.flipped && !c.matched) ? new Card(c.id, c.icon, false, false) : c)
    }
    if (this.cards.some((c: Card) => c.id === id && c.flipped && !c.matched)) {
      return
    }
    this.cards = this.cards.map((c: Card) => c.id === id ? new Card(c.id, c.icon, true, c.matched) : c)
    this.moves = this.moves + 1
    const nowOpen = this.cards.filter((c: Card) => c.flipped && !c.matched)
    if (nowOpen.length === 2) {
      const a = nowOpen[0]
      const b = nowOpen[1]
      if (a.icon === b.icon) {
        this.cards = this.cards.map((c: Card) => (c.id === a.id || c.id === b.id) ? new Card(c.id, c.icon, true, true) : c)
      }
    }
    if (this.cards.every((c: Card) => c.matched)) {
      this.done = true
    }
  }

  label(id: number): string {
    const c = this.cards[id]
    return c.flipped || c.matched ? c.icon : '?'
  }

  bg(id: number): string {
    const c = this.cards[id]
    return c.matched ? '#14532d' : (c.flipped ? '#334155' : '#1e293b')
  }

  build() {
    Column({ space: 10 }) {
      Text('🃏 记忆翻牌')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      Text(this.done ? \`🎉 全部配对完成！共翻 \${this.moves} 次\` : \`已翻 \${this.moves} 次 · 找出 6 对图案\`)
        .fontSize(13)
        .fontColor(this.done ? '#34d399' : '#94a3b8')
      ForEach([0, 1, 2], (r: number) => {
        Row({ space: 6 }) {
          ForEach([0, 1, 2, 3], (c: number) => {
            Button(this.label(r * 4 + c))
              .width(56)
              .height(56)
              .fontSize(22)
              .backgroundColor(this.bg(r * 4 + c))
              .onClick(() => this.flip(r * 4 + c))
          }, (c: number) => c.toString())
        }
      }, (r: number) => r.toString())
      if (this.done) {
        Button('再来挑战')
          .fontSize(13)
          .backgroundColor('#7c5cf0')
          .onClick(() => {
            this.moves = 0
            this.done = false
            const icons = ['🎯', '🎮', '🚀', '💡', '🎲', '⚡']
            const doubled = [...icons, ...icons]
            const shuffled = doubled.sort(() => Math.random() - 0.5)
            this.cards = shuffled.map((icon: string, i: number) => new Card(i, icon, false, false))
          })
      }
    }
    .padding(16)
    .height('100%')
  }
}`,
    },
    {
      id: 'typing',
      name: '打字练习',
      desc: '逐字变色反馈 + 实时准确率：TextInput 与逐字渲染的联动',
      code: `@Entry
@Component
struct Index {
  @State sentences: string[] = ['鸿蒙应用开发', '状态驱动界面', '练习造就完美']
  @State target: string = '鸿蒙应用开发'
  @State typed: string = ''
  @State done: boolean = false

  accuracy(): number {
    let ok = 0
    for (let i = 0; i < this.target.length; i++) {
      if (this.typed[i] === this.target[i]) ok = ok + 1
    }
    return Math.round((ok * 100) / this.target.length)
  }

  next() {
    const idx = this.sentences.indexOf(this.target)
    const nxt = this.sentences[(idx + 1) % this.sentences.length]
    this.target = nxt
    this.typed = ''
    this.done = false
  }

  build() {
    Column({ space: 14 }) {
      Text('⌨️ 打字练习')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      Row({ space: 2 }) {
        ForEach(this.target.split(''), (ch: string, i: number) => {
          Text(ch)
            .fontSize(20)
            .fontWeight(FontWeight.Bold)
            .fontColor(this.typed.length > i ? (this.typed[i] === ch ? '#34d399' : '#f87171') : '#475569')
        }, (ch: string, i: number) => i.toString())
      }
      TextInput({ placeholder: '照着上方文字输入', text: this.typed })
        .onChange((v: string) => {
          this.typed = v
          if (this.typed.length >= this.target.length) {
            this.done = true
          }
        })
      Text(\`准确率 \${this.accuracy()}%\`)
        .fontSize(14)
        .fontColor('#fbbf24')
      if (this.done) {
        Text('🎉 完成！')
          .fontSize(16)
          .fontColor('#34d399')
        Button('下一句')
          .fontSize(14)
          .backgroundColor('#7c5cf0')
          .onClick(() => this.next())
      }
    }
    .padding(16)
    .height('100%')
    .alignItems(HorizontalAlign.Start)
  }
}`,
    },
    {
      id: 'mole',
      name: '打地鼠',
      desc: '随机目标 + 命中判定：轻量反应小游戏',
      code: `@Entry
@Component
struct Index {
  @State mole: number = Math.floor(Math.random() * 9)
  @State hits: number = 0
  @State swings: number = 0

  whack(i: number) {
    this.swings = this.swings + 1
    if (i === this.mole) {
      this.hits = this.hits + 1
      this.mole = Math.floor(Math.random() * 9)
    }
  }

  restart() {
    this.hits = 0
    this.swings = 0
    this.mole = Math.floor(Math.random() * 9)
  }

  build() {
    Column({ space: 12 }) {
      Text('🔨 打地鼠')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#e2e8f0')
      Text(\`命中 \${this.hits} / \${this.swings}\`)
        .fontSize(15)
        .fontColor('#fbbf24')
      ForEach([0, 1, 2], (r: number) => {
        Row({ space: 8 }) {
          ForEach([0, 1, 2], (c: number) => {
            Button(this.mole === r * 3 + c ? '🐹' : '🕳')
              .width(52)
              .height(52)
              .fontSize(22)
              .backgroundColor(this.mole === r * 3 + c ? '#7c5cf0' : '#1e293b')
              .onClick(() => this.whack(r * 3 + c))
          }, (c: number) => c.toString())
        }
      }, (r: number) => r.toString())
      Button('重新开始')
        .fontSize(13)
        .backgroundColor('#334155')
        .onClick(() => this.restart())
    }
    .padding(16)
    .height('100%')
    .justifyContent(FlexAlign.Center)
  }
}`,
    },
  ],
  go: [
    {
      id: 'fib',
      name: '递归与循环',
      desc: '函数、循环、格式化输出（云端真实编译运行）',
      code: `package main

import "fmt"

func fib(n int) int {
	if n < 2 {
		return n
	}
	return fib(n-1) + fib(n-2)
}

func main() {
	for i := 0; i <= 10; i++ {
		fmt.Printf("fib(%d) = %d\\n", i, fib(i))
	}
}`,
    },
    {
      id: 'conc',
      name: '并发与通道',
      desc: 'goroutine + WaitGroup + Mutex：Go 的招牌能力',
      code: `package main

import (
	"fmt"
	"sort"
	"sync"
)

func main() {
	results := make([]string, 0)
	var mu sync.Mutex
	var wg sync.WaitGroup

	langs := []string{"ArkTS", "Go", "Rust", "C++"}
	for _, l := range langs {
		wg.Add(1)
		go func(name string) {
			defer wg.Done()
			mu.Lock()
			results = append(results, "你好，"+name)
			mu.Unlock()
		}(l)
	}

	wg.Wait()
	sort.Strings(results)
	for _, s := range results {
		fmt.Println(s)
	}
	fmt.Println("共", len(results), "条问候")
}`,
    },
  ],
  rust: [
    {
      id: 'iter',
      name: '迭代器与 match',
      desc: 'Vec、map/collect、模式匹配（云端真实编译运行）',
      code: `fn main() {
    let nums = vec![3, 1, 4, 1, 5, 9, 2, 6];
    let doubled: Vec<i32> = nums.iter().map(|x| x * 2).collect();
    println!("原数组: {:?}", nums);
    println!("翻倍后: {:?}", doubled);
    for n in &nums {
        match n {
            1..=3 => println!("{}: 小", n),
            4..=6 => println!("{}: 中", n),
            _ => println!("{}: 大", n),
        }
    }
}`,
    },
    {
      id: 'struct',
      name: '结构体与 impl',
      desc: 'struct、impl 方法、可变借用（云端真实编译运行）',
      code: `struct Player {
    name: String,
    hp: i32,
}

impl Player {
    fn new(name: &str, hp: i32) -> Self {
        Player { name: name.to_string(), hp }
    }
    fn hit(&mut self, dmg: i32) {
        self.hp = (self.hp - dmg).max(0);
    }
    fn alive(&self) -> bool {
        self.hp > 0
    }
}

fn main() {
    let mut p = Player::new("冒险者", 100);
    println!("{} 出场，HP {}", p.name, p.hp);
    p.hit(30);
    println!("受到 30 伤害，HP {}", p.hp);
    p.hit(80);
    println!("再受 80 伤害，HP {}", p.hp);
    if p.alive() {
        println!("{} 还在战斗", p.name);
    } else {
        println!("{} 倒下了……", p.name);
    }
}`,
    },
  ],
  cpp: [
    {
      id: 'stl',
      name: 'STL 与 lambda',
      desc: 'vector、sort、lambda 表达式（云端真实编译运行）',
      code: `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> nums{5, 3, 8, 1, 9, 2};
    std::sort(nums.begin(), nums.end());
    int sum = 0;
    for (int n : nums) {
        sum += n;
    }
    std::cout << "排序后:";
    for (int n : nums) {
        std::cout << ' ' << n;
    }
    std::cout << "\\n总和: " << sum << "\\n";
    auto square = [](int x) { return x * x; };
    std::cout << "9 的平方: " << square(9) << std::endl;
    return 0;
}`,
    },
    {
      id: 'wordfreq',
      name: '类与词频统计',
      desc: 'map、istringstream、结构化绑定（云端真实编译运行）',
      code: `#include <iostream>
#include <map>
#include <sstream>
#include <string>

class WordCounter {
    std::map<std::string, int> freq;
public:
    void feed(const std::string& text) {
        std::istringstream in(text);
        std::string w;
        while (in >> w) {
            freq[w]++;
        }
    }
    void report() {
        for (const auto& [word, count] : freq) {
            std::cout << word << ": " << count << "\\n";
        }
    }
};

int main() {
    WordCounter counter;
    counter.feed("arkts go arkts rust go arkts");
    counter.report();
    return 0;
}`,
    },
  ],
  javascript: [
    {
      id: 'chain',
      name: '数组链式变换',
      desc: 'map/filter/reduce、解构、模板串（浏览器内即时执行）',
      code: `const students = [
  { name: '阿智', score: 92 },
  { name: '小码', score: 78 },
  { name: '阿飞', score: 85 },
];

const honor = students
  .filter((s) => s.score >= 80)
  .map((s) => s.name)
  .join('、');

const best = students.reduce((a, b) => (a.score > b.score ? a : b));

console.log(\`荣誉榜：\${honor}\`);
console.log(\`第一名：\${best.name}（\${best.score} 分）\`);
console.log(\`平均分：\${Math.round(students.reduce((t, s) => t + s.score, 0) / students.length)}\`);`,
    },
    {
      id: 'todoclass',
      name: '类与 Map',
      desc: 'class、Map、链式调用（浏览器内即时执行）',
      code: `class TodoApp {
  constructor() {
    this.items = new Map();
  }
  add(id, text) {
    this.items.set(id, { text, done: false });
    return this;
  }
  finish(id) {
    const item = this.items.get(id);
    if (item) item.done = true;
    return this;
  }
  report() {
    const list = [...this.items.entries()].map(([id, it]) => \`\${id}. \${it.text}\${it.done ? " ✓" : ""}\`);
    const done = [...this.items.values()].filter((it) => it.done).length;
    return { list, done, total: this.items.size };
  }
}

const app = new TodoApp().add(1, "学完状态管理").add(2, "写一个 demo").finish(1);
const r = app.report();
console.log(r.list.join("\\n"));
console.log(\`完成 \${r.done}/\${r.total}\`);`,
    },
  ],
  bash: [
    {
      id: 'pipeline',
      name: '管道与统计',
      desc: 'wc 计数、grep 过滤、管道组合（本地终端模拟器执行）',
      code: `echo "=== 每日签到 ==="
echo "Hello, Linux!"
date

echo "=== 管道统计 ==="
echo "Hello, Linux!" | wc -c
echo "one two three four" | wc -w

echo "=== 关键字过滤 ==="
echo "info: 启动完成" | grep "info"
echo "error: 连接失败" | grep "error"

echo "=== 当前状态 ==="
whoami
pwd`,
    },
    {
      id: 'release',
      name: '发布检查',
      desc: '多步检查流程：whoami/pwd/date/grep 组合（本地终端模拟器执行）',
      code: `echo "=== 发布前检查 ==="
echo "[1/3] 检查用户环境"
whoami
pwd

echo "[2/3] 检查系统时间"
date

echo "[3/3] 内容自检"
echo "release v1.0.0 ready" | grep "ready"

echo "全部检查通过，可以发布"`,
    },
  ],
};
