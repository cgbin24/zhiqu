import type { LanguageId } from '@/types';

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
  ],
  bash: [
    {
      id: 'pipeline',
      name: '管道与过滤',
      desc: 'echo/date/管道过滤/统计（本地终端模拟器执行）',
      code: `echo "=== 每日签到 ==="
echo "Hello, Linux!"
date

echo "=== 管道演示 ==="
echo -e "banana\\napple\\ncherry\\napple" | sort | uniq -c

echo "=== 关键字过滤 ==="
echo -e "info: 启动完成\\nwarn: 内存偏高\\ninfo: 服务就绪\\nerror: 连接失败" | grep "error"`,
    },
  ],
};
