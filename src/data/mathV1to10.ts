import type { ChoiceQuestion, FillQuestion } from '../core/types';

export const MATH_PAPERS_META = [
  {
    "code": "V01",
    "title": "排雷扫盲保底卷（一）",
    "tier": "第一阶·排雷扫盲保底"
  },
  {
    "code": "V02",
    "title": "排雷扫盲保底卷（二）",
    "tier": "第一阶·排雷扫盲保底"
  },
  {
    "code": "V03",
    "title": "排雷扫盲保底卷（三）",
    "tier": "第一阶·排雷扫盲保底"
  },
  {
    "code": "V04",
    "title": "南开仿真卷（一）",
    "tier": "第二阶·南开区1:1标准仿真"
  },
  {
    "code": "V05",
    "title": "南开仿真卷（二）",
    "tier": "第二阶·南开区1:1标准仿真"
  },
  {
    "code": "V06",
    "title": "南开仿真卷（三）",
    "tier": "第二阶·南开区1:1标准仿真"
  },
  {
    "code": "V07",
    "title": "南开仿真卷（四）",
    "tier": "第二阶·南开区1:1标准仿真"
  },
  {
    "code": "V08",
    "title": "考前全真冲刺卷（一）",
    "tier": "第三阶·考前全真押题冲刺"
  },
  {
    "code": "V09",
    "title": "考前全真冲刺卷（二）",
    "tier": "第三阶·考前全真押题冲刺"
  },
  {
    "code": "V10",
    "title": "考前全真冲刺卷（三）",
    "tier": "第三阶·考前全真押题冲刺"
  }
] as const;

export const MATH_V1_V10_OBJECTIVES: Array<ChoiceQuestion | FillQuestion> = [
  {
    "id": "MATH-V01-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 1,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch15·对称轴条数(D01)",
    "prompt": "下列平面图形中，对称轴条数恰好为 $3$ 条的是（　　）",
    "options": [
      "长方形",
      "等边三角形",
      "等腰直角三角形",
      "圆"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V01-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 2,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch18·科学记数法(L8·K20盲盒)",
    "prompt": "某款芯片电路线宽为 $0.0000048\\text{ m}$，将数据 $0.0000048$ 用科学记数法表示为（　　）",
    "options": [
      "$4.8 \\times 10^{-5}$",
      "$4.8 \\times 10^{-6}$",
      "$48 \\times 10^{-7}$",
      "$0.48 \\times 10^{-5}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V01-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 3,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch18·分式识别防π陷阱(L4·K08盲盒)",
    "prompt": "下列各式：$\\dfrac{2}{x}$，$\\dfrac{x + 1}{3}$，$\\dfrac{a}{\\pi}$，$\\dfrac{x}{x - 2}$ 中，分式的个数是（　　）",
    "options": [
      "$1$ 个",
      "$2$ 个",
      "$3$ 个",
      "$4$ 个"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V01-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 4,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch13/15·等腰双解验三边(D08)",
    "prompt": "已知等腰三角形的两边长分别为 $3\\text{ cm}$ 和 $7\\text{ cm}$，则它的周长为（　　）",
    "options": [
      "$13\\text{ cm}$",
      "$17\\text{ cm}$",
      "$13\\text{ cm}$ 或 $17\\text{ cm}$",
      "$10\\text{ cm}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V01-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 5,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch16/18·幂运算与负指数(L8·K19盲盒)",
    "prompt": "下列运算正确的是（　　）",
    "options": [
      "$a^2 \\cdot a^3 = a^6$",
      "$(-2a^2)^3 = -6a^6$",
      "$2^{-3} = -8$",
      "$\\left(\\dfrac{1}{3}\\right)^{-2} = 9$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V01-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 6,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch15·坐标轴对称符号",
    "prompt": "在平面直角坐标系中，点 $P(-3, 5)$ 关于 $x$ 轴对称的点的坐标是（　　）",
    "options": [
      "$(3, 5)$",
      "$(-3, -5)$",
      "$(3, -5)$",
      "$(5, -3)$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V01-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 7,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch14·全等判定HL与SSA陷阱(D10)",
    "prompt": "在 $\\text{Rt}\\triangle ABC$ 和 $\\text{Rt}\\triangle DEF$ 中，$\\angle C = \\angle F = 90^\\circ$，已知 $AC = DF$，若补充下列一个条件，仍**不能**判定 $\\text{Rt}\\triangle ABC \\cong \\text{Rt}\\triangle DEF$ 的是（　　）",
    "options": [
      "$AB = DE$",
      "$BC = EF$",
      "$\\angle A = \\angle D$",
      "$\\angle A + \\angle B = 90^\\circ$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V01-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 8,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch18·分式基本性质与最简分式(L5·K11/K12盲盒)",
    "prompt": "下列分式变形正确的是（　　）",
    "options": [
      "$\\dfrac{a + 1}{b + 1} = \\dfrac{a}{b}$",
      "$\\dfrac{a + 2}{a} = 2$",
      "$\\dfrac{-x}{x - y} = \\dfrac{x}{y - x}$",
      "$\\dfrac{x^2 + y^2}{x + y} = x + y$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V01-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 9,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch17·因式分解辨析(L1-L2盲盒)",
    "prompt": "下列各式从左到右的变形中，属于因式分解且分解**彻底**的是（　　）",
    "options": [
      "$x(x - 2) = x^2 - 2x$",
      "$2x^2 - 8 = 2(x^2 - 4)$",
      "$a^2 - 6a + 9 = (a - 3)^2$",
      "$m^2 - 4m + 3 = m(m - 4) + 3$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V01-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 10,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch15·垂直平分线周长转化",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = 8$，$BC = 11$，$AC$ 的垂直平分线 $DE$ 分别交 $BC$、$AC$ 于点 $D$、$E$，连接 $AD$，则 $\\triangle ABD$ 的周长为（　　）",
    "options": [
      "$16$",
      "$19$",
      "$22$",
      "$27$"
    ],
    "answer": "B",
    "figUrl": "./math-figs/V01_Q10.png"
  },
  {
    "id": "MATH-V01-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 11,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch16·添括号两同一反与完全平方式(D15)",
    "prompt": "计算 $(x - y + 3)(x - y - 3)$ 时，正确的分组变形及结果是（　　）",
    "options": [
      "$[x - (y - 3)][x - (y + 3)] = x^2 - y^2 - 9 + 6y$",
      "$[(x - y) + 3][(x - y) - 3] = x^2 - 2xy + y^2 - 9$",
      "$[(x - y) + 3][(x - y) - 3] = x^2 - y^2 - 9$",
      "$[x + (3 - y)][x - (3 + y)] = x^2 - y^2 + 9$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V01-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V01",
    "qNo": 12,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch15·等腰三角形一腰高双解(D08防复发)",
    "prompt": "若等腰三角形一腰上的高与另一腰的夹角为 $35^\\circ$，则这个等腰三角形的顶角度数为（　　）",
    "options": [
      "$55^\\circ$",
      "$125^\\circ$",
      "$55^\\circ$ 或 $125^\\circ$",
      "$70^\\circ$ 或 $110^\\circ$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V01-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V01",
    "qNo": 13,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch18·零指数与负指数计算(L8·K19盲盒)",
    "prompt": "计算：$(2026 - \\pi)^0 + \\left(\\dfrac{1}{2}\\right)^{-2} - 3^{-1} \\times 6 = $________．",
    "accepted": [
      "3"
    ],
    "displayAnswer": "$3$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V01-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V01",
    "qNo": 14,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch18·分式值为0双检(L4·K10红灯)",
    "prompt": "若分式 $\\dfrac{|x| - 4}{x - 4}$ 的值为 $0$，则 $x$ 的值为________．",
    "accepted": [
      "-4"
    ],
    "displayAnswer": "$-4$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V01-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V01",
    "qNo": 15,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch17·两步因式分解与留1占座(L1/K07红灯)",
    "prompt": "分解因式：$a^2 - b^2 + a - b = $________．",
    "accepted": [
      "(a+b+1)(a-b)",
      "(a-b)(a+b+1)"
    ],
    "displayAnswer": "$(a - b)(a + b + 1)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V01-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V01",
    "qNo": 16,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch16·完全平方式求尾常数(D15旧雷)",
    "prompt": "若多项式 $x^2 - 14x + m$ 是一个完全平方式，则常数 $m$ 的值为________．",
    "accepted": [
      "49"
    ],
    "displayAnswer": "$49$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V01-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V01",
    "qNo": 17,
    "chapter": "V01 · 排雷扫盲保底卷（一）",
    "tag": "Ch13/15·三角形折叠导角",
    "prompt": "如图，把 $\\triangle ABC$ 沿 $DE$ 折叠，使点 $A$ 落在三角形内部点 $A'$ 处，若 $\\angle A = 40^\\circ$，则 $\\angle 1 + \\angle 2 = $________度．",
    "accepted": [
      "80"
    ],
    "displayAnswer": "$80$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V01_Q17.png"
  },
  {
    "id": "MATH-V02-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 1,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch15·轴对称图形识别",
    "prompt": "下列四个汉字艺术字中，可以看作轴对称图形的是（　　）",
    "options": [
      "中",
      "国",
      "津",
      "南"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V02-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 2,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·微米科学记数法换算(L8·K20盲盒)",
    "prompt": "已知某种花粉直径为 $25\\text{ }\\mu\\text{m}$（$1\\text{ }\\mu\\text{m} = 10^{-6}\\text{ m}$），用科学记数法表示该花粉直径为（　　）",
    "options": [
      "$25 \\times 10^{-6}\\text{ m}$",
      "$2.5 \\times 10^{-5}\\text{ m}$",
      "$2.5 \\times 10^{-7}\\text{ m}$",
      "$0.25 \\times 10^{-4}\\text{ m}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V02-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 3,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·分式恒有意义(L4·K09盲盒)",
    "prompt": "下列分式中，无论 $x$ 取何值，一定有意义的是（　　）",
    "options": [
      "$\\dfrac{x - 1}{x + 1}$",
      "$\\dfrac{x}{x^2 - 1}$",
      "$\\dfrac{x + 2}{x^2 + 1}$",
      "$\\dfrac{1}{|x| - 1}$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V02-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 4,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch13·三角形三边关系与外角",
    "prompt": "若一个三角形的两边长分别为 $4$ 和 $9$，则第三边长**不可能**是（　　）",
    "options": [
      "$6$",
      "$8$",
      "$11$",
      "$13$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V02-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 5,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch16/18·负指数与幂混合(L8·K19盲盒)",
    "prompt": "已知 $a = (-2)^0$，$b = \\left(-\\dfrac{1}{2}\\right)^{-1}$，$c = (-2)^{-2}$，则 $a$、$b$、$c$ 的大小关系是（　　）",
    "options": [
      "$b < c < a$",
      "$c < b < a$",
      "$b < a < c$",
      "$a < c < b$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V02-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 6,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch15·坐标对称求参",
    "prompt": "若点 $A(m, 2)$ 与点 $B(3, n)$ 关于 $y$ 轴对称，则 $m + n$ 的值为（　　）",
    "options": [
      "$-1$",
      "$1$",
      "$-5$",
      "$5$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V02-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 7,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·分式扩倍性质(L5·K11盲盒)",
    "prompt": "如果把分式 $\\dfrac{2x}{x + y}$ 中的 $x$ 和 $y$ 都扩大到原来的 $3$ 倍，那么分式的值（　　）",
    "options": [
      "扩大到原来的 $3$ 倍",
      "不变",
      "缩小到原来的 $\\dfrac{1}{3}$",
      "扩大到原来的 $9$ 倍"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V02-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 8,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·三项连除防串位(K15红灯)",
    "prompt": "计算 $\\dfrac{a^2}{b} \\div \\dfrac{a}{b^2} \\div \\dfrac{a}{b}$ 的结果是（　　）",
    "options": [
      "$a$",
      "$b^2$",
      "$ab^2$",
      "$\\dfrac{b}{a}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V02-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 9,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch17·完全平方整体换元(L2盲盒)",
    "prompt": "把多项式 $(x - y)^2 - 6(x - y) + 9$ 分解因式的结果是（　　）",
    "options": [
      "$(x - y - 3)^2$",
      "$(x - y + 3)^2$",
      "$(x - y - 9)^2$",
      "$(x + y - 3)^2$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V02-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 10,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch15·含30°直角三角形＋角平分线(M2盲盒)",
    "prompt": "如图，在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle B = 30^\\circ$，$AD$ 平分 $\\angle CAB$ 交 $BC$ 于点 $D$．若 $CD = 3$，则 $BC$ 的长为（　　）",
    "options": [
      "$6$",
      "$9$",
      "$12$",
      "$15$"
    ],
    "answer": "B",
    "figUrl": "./math-figs/V02_Q10.png"
  },
  {
    "id": "MATH-V02-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 11,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch16·不含某次项求参(M6遗失纸扫雷)",
    "prompt": "若 $(x + 3)(x^2 - mx + 2)$ 的展开式中不含 $x^2$ 项，则 $m$ 的值为（　　）",
    "options": [
      "$-3$",
      "$3$",
      "$0$",
      "$6$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V02-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V02",
    "qNo": 12,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·最简分式与约分防错约(K12/K14红灯)",
    "prompt": "下列分式中，是最简分式的是（　　）",
    "options": [
      "$\\dfrac{3x - 9}{x - 3}$",
      "$\\dfrac{x^2 - 4}{x + 2}$",
      "$\\dfrac{a^2 + b^2}{a + b}$",
      "$\\dfrac{m^2 - 2m + 1}{m - 1}$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V02-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V02",
    "qNo": 13,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·负指数化正指数分式(L8·K19盲盒)",
    "prompt": "化简 $(2a^{-2}b)^3 \\cdot a^4 b^{-2}$（结果不含负整数指数幂）为________．",
    "accepted": [
      "8b/a^2"
    ],
    "displayAnswer": "$\\dfrac{8b}{a^2}$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V02-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V02",
    "qNo": 14,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·分式值为0隐藏无解(L4·K10红灯)",
    "prompt": "若分式 $\\dfrac{x^2 - 9}{x + 3}$ 的值为 $0$，则 $x = $________．",
    "accepted": [
      "3"
    ],
    "displayAnswer": "$3$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V02-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V02",
    "qNo": 15,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch17·两步因式分解防早停(L1盲盒)",
    "prompt": "分解因式：$2xy^2 - 18x = $________．",
    "accepted": [
      "2x(y+3)(y-3)",
      "2x(y-3)(y+3)"
    ],
    "displayAnswer": "$2x(y + 3)(y - 3)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V02-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V02",
    "qNo": 16,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch18·最简公分母找高次幂(L5·K13红灯)",
    "prompt": "分式 $\\dfrac{1}{x^2 - 4}$ 与 $\\dfrac{1}{x^2 - 4x + 4}$ 的最简公分母是________．",
    "accepted": [
      "(x+2)(x-2)^2",
      "(x-2)^2(x+2)"
    ],
    "displayAnswer": "$(x + 2)(x - 2)^2$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V02-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V02",
    "qNo": 17,
    "chapter": "V02 · 排雷扫盲保底卷（二）",
    "tag": "Ch15·垂平将军饮马区分折线和与周长(D16红灯)",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = AC = 10$，$BC = 6$，直线 $l$ 是 $AB$ 的垂直平分线，交 $AC$ 于点 $D$，点 $P$ 是直线 $l$ 上的一个动点，则 $PB + PC$ 的最小值为________．",
    "accepted": [
      "10"
    ],
    "displayAnswer": "$10$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V02_Q17.png"
  },
  {
    "id": "MATH-V03-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 1,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch15·轴对称与对称轴",
    "prompt": "下列图形中，不是轴对称图形的是（　　）",
    "options": [
      "线段",
      "角",
      "等腰梯形",
      "一般平行四边形"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V03-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 2,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·科学记数法还原小数(L8·K20盲盒)",
    "prompt": "把用科学记数法表示的数 $3.05 \\times 10^{-4}$ 还原成普通小数，正确的是（　　）",
    "options": [
      "$0.00305$",
      "$0.000305$",
      "$0.0000305$",
      "$0.00035$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V03-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 3,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·分式无意义条件(L4·K09盲盒)",
    "prompt": "当 $x$ 取何值时，分式 $\\dfrac{x + 2}{2x - 6}$ **无意义**？（　　）",
    "options": [
      "$x = -2$",
      "$x = 3$",
      "$x \\ne 3$",
      "$x = -3$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V03-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 4,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch13·三角形中线平分面积(M2盲盒)",
    "prompt": "在 $\\triangle ABC$ 中，$AD$ 是 $BC$ 边上的中线，$E$ 是 $AD$ 的中点．若 $\\triangle ABC$ 的面积为 $24$，则 $\\triangle ABE$ 的面积为（　　）",
    "options": [
      "$4$",
      "$6$",
      "$8$",
      "$12$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V03-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 5,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·分数系数化整(L5·K11盲盒)",
    "prompt": "不改变分式的值，把分式 $\\dfrac{0.2x + y}{0.5x - 0.3y}$ 的分子、分母中各项系数都化为整数，结果为（　　）",
    "options": [
      "$\\dfrac{2x + y}{5x - 3y}$",
      "$\\dfrac{2x + 10y}{5x - 3y}$",
      "$\\dfrac{2x + 10y}{5x - 30y}$",
      "$\\dfrac{20x + 10y}{5x - 3y}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V03-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 6,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch16·幂的逆用巧算(M5遗失纸扫雷)",
    "prompt": "已知 $2^m = 3$，$2^n = 5$，则 $2^{2m - n}$ 的值为（　　）",
    "options": [
      "$\\dfrac{6}{5}$",
      "$\\dfrac{9}{5}$",
      "$4$",
      "$45$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V03-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 7,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·异分母相减防塌分母(K17红灯)",
    "prompt": "化简 $\\dfrac{4}{x^2 - 4} + \\dfrac{1}{2 - x}$ 的结果是（　　）",
    "options": [
      "$\\dfrac{1}{x + 2}$",
      "$-\\dfrac{1}{x + 2}$",
      "$\\dfrac{x - 2}{x - 4}$",
      "$\\dfrac{x + 6}{x^2 - 4}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V03-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 8,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch17·双连拆因式分解(L2盲盒)",
    "prompt": "把 $(x^2 + 1)^2 - 4x^2$ 分解因式的最终结果是（　　）",
    "options": [
      "$(x^2 + 2x + 1)(x^2 - 2x + 1)$",
      "$(x + 1)^2(x - 1)^2$",
      "$(x^2 + 1 + 2x)(x^2 + 1 - 2x)$",
      "$(x^2 - 1)^2$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V03-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 9,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch16·完全平方式求中间项双解",
    "prompt": "若 $4x^2 + kx + 9$ 是一个完全平方式，则 $k$ 的值为（　　）",
    "options": [
      "$6$",
      "$12$",
      "$\\pm 6$",
      "$\\pm 12$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V03-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 10,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch14/15·等边三角形旋转全等导角",
    "prompt": "如图，在等边三角形 $ABC$ 中，点 $D$、$E$ 分别在边 $BC$、$AC$ 上，且 $BD = CE$，$AD$ 与 $BE$ 相交于点 $P$，则 $\\angle APE$ 的度数为（　　）",
    "options": [
      "$45^\\circ$",
      "$55^\\circ$",
      "$60^\\circ$",
      "$75^\\circ$"
    ],
    "answer": "C",
    "figUrl": "./math-figs/V03_Q10.png"
  },
  {
    "id": "MATH-V03-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 11,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·解分式方程去分母防漏乘(L9·K21盲盒)",
    "prompt": "解分式方程 $\\dfrac{2}{x - 1} - 1 = \\dfrac{x}{1 - x}$ 时，去分母化为整式方程正确的是（　　）",
    "options": [
      "$2 - 1 = -x$",
      "$2 - (x - 1) = x$",
      "$2 - (x - 1) = -x$",
      "$2 - x - 1 = -x$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V03-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V03",
    "qNo": 12,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch14/15·角平分线与垂平综合判断",
    "prompt": "下列命题中，**错误**的是（　　）",
    "options": [
      "线段垂直平分线上的点与这条线段两个端点的距离相等",
      "角的内部到角的两边距离相等的点在角的平分线上",
      "等腰三角形底边上的中线、高线和顶角平分线互相重合",
      "有两边和其中一边的对角分别相等的两个三角形一定全等"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V03-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V03",
    "qNo": 13,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·负指数与零指数运算(L8·K19)",
    "prompt": "计算：$(-1)^{2026} + (3.14 - \\pi)^0 - 2^{-2} \\times 8 = $________．",
    "accepted": [
      "0"
    ],
    "displayAnswer": "$0$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V03-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V03",
    "qNo": 14,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·分式值为0双检(L4·K10红灯)",
    "prompt": "若分式 $\\dfrac{(x - 2)(x + 5)}{x^2 - 4}$ 的值为 $0$，则 $x$ 的值为________．",
    "accepted": [
      "-5"
    ],
    "displayAnswer": "$-5$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V03-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V03",
    "qNo": 15,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch17·提公因式综合分解(L1盲盒)",
    "prompt": "分解因式：$a^2(x - y) + 4(y - x) = $________．",
    "accepted": [
      "(a+2)(a-2)(x-y)",
      "(a+2)(x-y)(a-2)",
      "(a-2)(a+2)(x-y)",
      "(a-2)(x-y)(a+2)",
      "(x-y)(a+2)(a-2)",
      "(x-y)(a-2)(a+2)"
    ],
    "displayAnswer": "$(x - y)(a + 2)(a - 2)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V03-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V03",
    "qNo": 16,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch18·通分乘分子防分配律漏乘(K13红灯)",
    "prompt": "将分式 $\\dfrac{1}{y^2 - 4}$ 与 $\\dfrac{y}{y^2 + 4y + 4}$ 通分后，第二个分式的分子应化为________．",
    "accepted": [
      "(y-2)y",
      "y(y-2)",
      "y^2-2y"
    ],
    "displayAnswer": "$y^2 - 2y$（或 $y(y - 2)$）",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V03-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V03",
    "qNo": 17,
    "chapter": "V03 · 排雷扫盲保底卷（三）",
    "tag": "Ch15·等腰＋垂直平分线导角",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = AC$，$\\angle A = 40^\\circ$，$AB$ 的垂直平分线 $MN$ 交 $AC$ 于点 $D$，连接 $BD$，则 $\\angle DBC = $________度．",
    "accepted": [
      "30"
    ],
    "displayAnswer": "$30$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V03_Q17.png"
  },
  {
    "id": "MATH-V04-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 1,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch15·轴对称图形辨析",
    "prompt": "下列绿色能源与环保标志图形中，属于轴对称图形且对称轴不止一条的是（　　）",
    "options": [
      "等腰三角形标志",
      "正六边形标志",
      "直角三角形标志",
      "平行四边形标志"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V04-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 2,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch18·科学记数法(L8·K20)",
    "prompt": "某种新型纳米滤膜的孔径为 $0.000000085\\text{ m}$，用科学记数法表示为（　　）",
    "options": [
      "$8.5 \\times 10^{-7}$",
      "$8.5 \\times 10^{-8}$",
      "$8.5 \\times 10^{-9}$",
      "$85 \\times 10^{-9}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V04-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 3,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch18·分式有意义双禁值(L4·K09)",
    "prompt": "使分式 $\\dfrac{x + 3}{(x - 2)(x + 5)}$ 有意义的 $x$ 的取值范围是（　　）",
    "options": [
      "$x \\ne 2$",
      "$x \\ne -5$",
      "$x \\ne 2$ 或 $x \\ne -5$",
      "$x \\ne 2$ 且 $x \\ne -5$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V04-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 4,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch13·三角形高线与外角导角",
    "prompt": "在 $\\triangle ABC$ 中，$\\angle B = 50^\\circ$，$\\angle C = 30^\\circ$，$AD$ 是 $BC$ 边上的高，$AE$ 是 $\\angle BAC$ 的平分线，则 $\\angle DAE$ 的度数为（　　）",
    "options": [
      "$10^\\circ$",
      "$15^\\circ$",
      "$20^\\circ$",
      "$25^\\circ$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V04-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 5,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch16·整式乘除与幂运算",
    "prompt": "下列计算正确的是（　　）",
    "options": [
      "$(2a^2)^3 = 6a^6$",
      "$a^6 \\div a^2 = a^3$",
      "$(a - b)^2 = a^2 - b^2$",
      "$(-a)^3 \\cdot (-a)^2 = -a^5$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V04-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 6,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch18·分式三号变号法则(L5·K11)",
    "prompt": "下列分式与 $-\\dfrac{a - b}{a + b}$ 相等的是（　　）",
    "options": [
      "$\\dfrac{b - a}{a + b}$",
      "$\\dfrac{a - b}{-a + b}$",
      "$\\dfrac{b - a}{-a - b}$",
      "$\\dfrac{a + b}{b - a}$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V04-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 7,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch17·因式分解提公因式与平方差",
    "prompt": "将 $m^3 - 4m$ 分解因式的结果是（　　）",
    "options": [
      "$m(m^2 - 4)$",
      "$m(m - 2)^2$",
      "$m(m + 2)(m - 2)$",
      "$(m^2 + 2m)(m - 2)$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V04-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 8,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch18·分式乘方与除法(K15)",
    "prompt": "计算 $\\left(-\\dfrac{2x}{y}\\right)^3 \\div \\dfrac{4x^2}{y^2}$ 的结果是（　　）",
    "options": [
      "$\\dfrac{2x}{y}$",
      "$-\\dfrac{2x}{y}$",
      "$-\\dfrac{2x}{y^2}$",
      "$-\\dfrac{4x}{y}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V04-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 9,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch15·等腰三角形角度分类讨论(D08)",
    "prompt": "已知等腰三角形的一个内角为 $70^\\circ$，则这个等腰三角形的顶角度数为（　　）",
    "options": [
      "$70^\\circ$",
      "$40^\\circ$",
      "$70^\\circ$ 或 $40^\\circ$",
      "$70^\\circ$ 或 $55^\\circ$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V04-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 10,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch15·尺规痕迹识别垂直平分线",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = 7$，$AC = 12$，分别以点 $B$、$C$ 为圆心，大于 $\\dfrac{1}{2}BC$ 的长为半径画弧，两弧交于两点，过这两点作直线交 $AC$ 于点 $D$，连接 $BD$，则 $\\triangle ABD$ 的周长为（　　）",
    "options": [
      "$14$",
      "$19$",
      "$24$",
      "$26$"
    ],
    "answer": "B",
    "figUrl": "./math-figs/V04_Q10.png"
  },
  {
    "id": "MATH-V04-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 11,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch16·知二求二公式变形",
    "prompt": "已知 $a - b = 5$，$ab = -6$，则 $a^2 + b^2$ 的值为（　　）",
    "options": [
      "$13$",
      "$25$",
      "$37$",
      "$19$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V04-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V04",
    "qNo": 12,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch18·分式方程去分母与验根(K22)",
    "prompt": "分式方程 $\\dfrac{2}{x - 3} = \\dfrac{1}{x - 5} + \\dfrac{1}{(x - 3)(x - 5)}$ 的解是（　　）",
    "options": [
      "$x = 8$",
      "$x = 5$",
      "$x = 3$",
      "原方程无解"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V04-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V04",
    "qNo": 13,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch18·负指数与零指数计算(L8)",
    "prompt": "计算：$(-3)^0 - \\left(\\dfrac{1}{3}\\right)^{-2} + (-2)^3 = $________．",
    "accepted": [
      "-16"
    ],
    "displayAnswer": "$-16$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V04-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V04",
    "qNo": 14,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch18·分式值为0双检(K10)",
    "prompt": "当 $x = $________时，分式 $\\dfrac{x^2 - 1}{x - 1}$ 的值为 $0$．",
    "accepted": [
      "-1"
    ],
    "displayAnswer": "$-1$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V04-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V04",
    "qNo": 15,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch17·分组分解(K07)",
    "prompt": "分解因式：$x^2 - y^2 - 2x + 2y = $________．",
    "accepted": [
      "(x+y-2)(x-y)",
      "(x-y)(x+y-2)"
    ],
    "displayAnswer": "$(x - y)(x + y - 2)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V04-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V04",
    "qNo": 16,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch16·完全平方式求尾常数(D15)",
    "prompt": "若 $x^2 + 12x + k$ 是一个完全平方式，则 $k = $________．",
    "accepted": [
      "36"
    ],
    "displayAnswer": "$36$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V04-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V04",
    "qNo": 17,
    "chapter": "V04 · 南开仿真卷（一）",
    "tag": "Ch15·直角三角形折叠导角",
    "prompt": "如图，在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle B = 32^\\circ$，将 $\\triangle ABC$ 折叠，使点 $B$ 与点 $A$ 重合，折痕为 $DE$（分别交 $AB$、$BC$ 于点 $D$、$E$），则 $\\angle CAE = $________度．",
    "accepted": [
      "26"
    ],
    "displayAnswer": "$26$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V04_Q17.png"
  },
  {
    "id": "MATH-V05-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 1,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch15·轴对称图形识别",
    "prompt": "下列四个大写英文字母中，**不是**轴对称图形的是（　　）",
    "options": [
      "A",
      "M",
      "H",
      "N"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V05-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 2,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·纳米科学记数法换算(L8)",
    "prompt": "已知 $1\\text{ nm} = 10^{-9}\\text{ m}$，某病毒直径约为 $120\\text{ nm}$，用科学记数法表示该直径（单位：$\\text{m}$）为（　　）",
    "options": [
      "$120 \\times 10^{-9}$",
      "$1.2 \\times 10^{-7}$",
      "$1.2 \\times 10^{-11}$",
      "$12 \\times 10^{-8}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V05-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 3,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·分式值为0双检(K10)",
    "prompt": "若分式 $\\dfrac{x - 3}{x^2 - 9}$ 的值为 $0$，则 $x$ 的情况是（　　）",
    "options": [
      "$x = 3$",
      "$x = -3$",
      "$x = \\pm 3$",
      "不存在这样的实数 $x$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V05-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 4,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch13·三角形稳定性的实际应用",
    "prompt": "木工师傅在钉好长方形门框后，常在角落斜钉一根木条来防止变形，这样做运用的几何原理是（　　）",
    "options": [
      "两点之间线段最短",
      "三角形具有稳定性",
      "垂线段最短",
      "三角形两边之和大于第三边"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V05-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 5,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch16/18·负指数与积的乘方(L8)",
    "prompt": "下列运算中，正确的是（　　）",
    "options": [
      "$3^{-2} = -6$",
      "$(a^{-2})^3 = a^{-6}$",
      "$x^3 + x^3 = x^6$",
      "$(-1)^0 = -1$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V05-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 6,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch15·坐标轴对称综合",
    "prompt": "点 $M(a - 1, 4)$ 与点 $N(2, b + 1)$ 关于 $x$ 轴对称，则 $a + b$ 的值为（　　）",
    "options": [
      "$-2$",
      "$2$",
      "$-4$",
      "$4$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V05-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 7,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·分式通分最简公分母(K13)",
    "prompt": "分式 $\\dfrac{1}{2x^2 - 2}$ 与 $\\dfrac{1}{3x + 3}$ 的最简公分母是（　　）",
    "options": [
      "$6(x + 1)$",
      "$6(x - 1)$",
      "$6(x + 1)(x - 1)$",
      "$6(x^2 - 1)(x + 1)$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V05-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 8,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·分式加减约分(K16)",
    "prompt": "化简 $\\dfrac{a^2 + 4}{a - 2} - \\dfrac{4a}{a - 2}$ 的结果是（　　）",
    "options": [
      "$a + 2$",
      "$a - 2$",
      "$(a - 2)^2$",
      "$\\dfrac{a^2 - 4a + 4}{a - 2}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V05-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 9,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch17·因式分解首负与公因式(L1)",
    "prompt": "将 $-4a^2b + 8ab^2 - 4ab$ 提取公因式 $-4ab$ 后，括号内的多项式是（　　）",
    "options": [
      "$a - 2b$",
      "$a - 2b + 1$",
      "$a + 2b - 1$",
      "$a - 2b - 1$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V05-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 10,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch13/15·等腰链条与外角递推",
    "prompt": "如图，点 $B$、$D$ 在射线 $AF$ 上，点 $C$ 在射线 $AE$ 上，已知 $AB = BC = CD$，且 $\\angle A = 25^\\circ$，则 $\\angle DCE$ 的度数为（　　）",
    "options": [
      "$50^\\circ$",
      "$65^\\circ$",
      "$75^\\circ$",
      "$80^\\circ$"
    ],
    "answer": "C",
    "figUrl": "./math-figs/V05_Q10.png"
  },
  {
    "id": "MATH-V05-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 11,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·分式扩倍变化辨析(L5·K11)",
    "prompt": "如果把分式 $\\dfrac{x^2}{x + y}$ 中的 $x$ 和 $y$ 都扩大到原来的 $2$ 倍，那么分式的值（　　）",
    "options": [
      "不变",
      "扩大到原来的 $2$ 倍",
      "扩大到原来的 $4$ 倍",
      "缩小到原来的 $\\dfrac{1}{2}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V05-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V05",
    "qNo": 12,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch16·平方差与完全平方综合压轴选择",
    "prompt": "已知 $x + \\dfrac{1}{x} = 3$，则 $x^2 + \\dfrac{1}{x^2}$ 的值为（　　）",
    "options": [
      "$9$",
      "$7$",
      "$11$",
      "$5$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V05-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V05",
    "qNo": 13,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·科学记数法大小比较(L8·K20)",
    "prompt": "比较大小：$3.2 \\times 10^{-5}$________$8.9 \\times 10^{-6}$（填“$>$”“$<$”或“$=$”）．",
    "accepted": [
      ">"
    ],
    "displayAnswer": "$>$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V05-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V05",
    "qNo": 14,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·分式乘除计算防漏约(K14)",
    "prompt": "计算：$\\dfrac{x^2}{4y^2} \\div \\dfrac{x^3}{4y} = $________．",
    "accepted": [
      "1/(xy)",
      "1/xy"
    ],
    "displayAnswer": "$\\dfrac{1}{xy}$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V05-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V05",
    "qNo": 15,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch17·完全平方因式分解",
    "prompt": "分解因式：$9m^2 - 6m + 1 = $________．",
    "accepted": [
      "(1-3m)^2",
      "(3m-1)^2"
    ],
    "displayAnswer": "$(3m - 1)^2$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V05-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V05",
    "qNo": 16,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch18·分式方程相反分母求解(K22)",
    "prompt": "分式方程 $\\dfrac{x + 1}{x - 4} + \\dfrac{3}{4 - x} = 2$ 的解为 $x = $________．",
    "accepted": [
      "6"
    ],
    "displayAnswer": "$6$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V05-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V05",
    "qNo": 17,
    "chapter": "V05 · 南开仿真卷（二）",
    "tag": "Ch14·角平分线双垂求面积(G2巩固)",
    "prompt": "如图，在 $\\triangle ABC$ 中，$BD$ 平分 $\\angle ABC$ 交 $AC$ 于点 $D$，$DE \\perp AB$ 于点 $E$．若 $DE = 4$，$BC = 9$，则 $\\triangle BCD$ 的面积为________．",
    "accepted": [
      "18"
    ],
    "displayAnswer": "$18$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V05_Q17.png"
  },
  {
    "id": "MATH-V06-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 1,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch15·轴对称实际应用",
    "prompt": "从平面镜里看到背后电子时钟的示数为 `12:05`，则此时的实际时间应为（　　）",
    "options": [
      "`12:05`",
      "`20:51`",
      "`15:02`",
      "`20:15`"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V06-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 2,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch18·科学记数法(L8)",
    "prompt": "某种新型碳纤维单丝的直径约为 $0.00000705\\text{ m}$，用科学记数法表示为（　　）",
    "options": [
      "$7.05 \\times 10^{-6}$",
      "$7.05 \\times 10^{-5}$",
      "$7.5 \\times 10^{-6}$",
      "$70.5 \\times 10^{-7}$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V06-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 3,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch18·分式有意义条件(L4)",
    "prompt": "若分式 $\\dfrac{2x + 1}{|x| - 3}$ 有意义，则 $x$ 的取值范围是（　　）",
    "options": [
      "$x \\ne 3$",
      "$x \\ne -3$",
      "$x \\ne \\pm 3$",
      "$x > 3$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V06-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 4,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch13·三角形三边化简绝对值",
    "prompt": "若 $a$、$b$、$c$ 是 $\\triangle ABC$ 的三边长，则化简 $|a + b - c| - |c - a - b|$ 的结果是（　　）",
    "options": [
      "$0$",
      "$2a + 2b - 2c$",
      "$2c$",
      "$2a + 2b$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V06-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 5,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch16·整式乘法与除法",
    "prompt": "计算 $(12a^3b^2 - 8a^2b + 4ab) \\div (4ab)$ 的结果是（　　）",
    "options": [
      "$3a^2b - 2a$",
      "$3a^2b - 2a + 1$",
      "$3a^2b - 2ab + 1$",
      "$3a^2b - 2a + 4ab$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V06-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 6,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch18·分式约分与最简分式(K12)",
    "prompt": "约分 $\\dfrac{x^2 - 6x + 9}{9 - x^2}$ 的结果是（　　）",
    "options": [
      "$\\dfrac{x - 3}{x + 3}$",
      "$-\\dfrac{x - 3}{x + 3}$",
      "$\\dfrac{x + 3}{x - 3}$",
      "$-\\dfrac{x + 3}{x - 3}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V06-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 7,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch17·因式分解完全平方",
    "prompt": "下列多项式中，能直接用完全平方公式分解因式的是（　　）",
    "options": [
      "$x^2 - 4x - 4$",
      "$x^2 + 2x + 4$",
      "$4x^2 - 4x + 1$",
      "$x^2 + y^2$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V06-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 8,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch18·整式加减分式单步(K17红灯)",
    "prompt": "化简 $a - 2 + \\dfrac{4}{a + 2}$ 的结果是（　　）",
    "options": [
      "$\\dfrac{a^2}{a + 2}$",
      "$\\dfrac{a^2 - 8}{a + 2}$",
      "$\\dfrac{a + 2}{a + 2}$",
      "$\\dfrac{a^2 + 4}{a + 2}$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V06-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 9,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch16·乘法公式简便运算",
    "prompt": "利用乘法公式计算 $2026^2 - 2025 \\times 2027$ 的结果是（　　）",
    "options": [
      "$1$",
      "$-1$",
      "$2026$",
      "$0$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V06-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 10,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch13·三角形内角平分线交角",
    "prompt": "如图，在 $\\triangle ABC$ 中，$\\angle A = 64^\\circ$，$BO$、$CO$ 分别是 $\\angle ABC$ 和 $\\angle ACB$ 的平分线，则 $\\angle BOC$ 的度数为（　　）",
    "options": [
      "$116^\\circ$",
      "$122^\\circ$",
      "$128^\\circ$",
      "$132^\\circ$"
    ],
    "answer": "B",
    "figUrl": "./math-figs/V06_Q10.png"
  },
  {
    "id": "MATH-V06-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 11,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch18·分式方程工程提效应用题",
    "prompt": "某工程队计划铺设一条长 $1200\\text{ m}$ 的管道，实际施工时每天铺设的长度比原计划多 $20\\%$，结果提前 $5$ 天完成任务．设原计划每天铺设管道 $x\\text{ m}$，则下列方程正确的是（　　）",
    "options": [
      "$\\dfrac{1200}{1.2x} - \\dfrac{1200}{x} = 5$",
      "$\\dfrac{1200}{x} - \\dfrac{1200}{1.2x} = 5$",
      "$\\dfrac{1200}{x} - \\dfrac{1200}{x + 20} = 5$",
      "$\\dfrac{1200}{x} + \\dfrac{1200}{1.2x} = 5$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V06-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V06",
    "qNo": 12,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch15·等腰三角形中线分周长多解",
    "prompt": "在等腰三角形 $ABC$ 中，$AB = AC$，一边上的中线 $BD$ 将这个三角形的周长分为 $15$ 和 $12$ 两部分，则这个等腰三角形的底边长为（　　）",
    "options": [
      "$7$",
      "$11$",
      "$7$ 或 $11$",
      "$7$ 或 $10$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V06-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V06",
    "qNo": 13,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch18·负指数计算(L8)",
    "prompt": "计算：$\\left(-\\dfrac{1}{2}\\right)^{-3} + (\\pi - 3)^0 = $________．",
    "accepted": [
      "-7"
    ],
    "displayAnswer": "$-7$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V06-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V06",
    "qNo": 14,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch18·分式基本性质约分(K12)",
    "prompt": "化简：$\\dfrac{3x^2 - 12}{x^2 - 4x + 4} = $________．",
    "accepted": [
      "(3(x+2))/(x-2)",
      "(3x+6)/(x-2)",
      "3(x+2)/(x-2)"
    ],
    "displayAnswer": "$\\dfrac{3(x + 2)}{x - 2}$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V06-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V06",
    "qNo": 15,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch17·分组分解(K07)",
    "prompt": "分解因式：$ax - ay + bx - by = $________．",
    "accepted": [
      "(a+b)(x-y)",
      "(x-y)(a+b)"
    ],
    "displayAnswer": "$(x - y)(a + b)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V06-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V06",
    "qNo": 16,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch16·添括号变式求值",
    "prompt": "已知 $a + b = 4$，则 $(a + b + 3)(a + b - 3) = $________．",
    "accepted": [
      "7"
    ],
    "displayAnswer": "$7$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V06-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V06",
    "qNo": 17,
    "chapter": "V06 · 南开仿真卷（三）",
    "tag": "Ch15·等边＋含30°直角三角形(M2盲盒)",
    "prompt": "如图，在等边三角形 $ABC$ 中，$AB = 8$，点 $D$ 在边 $AB$ 上且 $BD = 2$，过点 $D$ 作 $DE \\perp BC$ 于点 $E$，则 $EC = $________．",
    "accepted": [
      "7"
    ],
    "displayAnswer": "$7$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V06_Q17.png"
  },
  {
    "id": "MATH-V07-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 1,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch15·轴对称图形辨析",
    "prompt": "下列各组图形中，成轴对称且对称轴条数最多的是（　　）",
    "options": [
      "等腰三角形",
      "长方形",
      "等边三角形",
      "正方形"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V07-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 2,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch18·科学记数法(L8)",
    "prompt": "已知空气的单位体积质量为 $0.00129\\text{ g/cm}^3$，将 $0.00129$ 用科学记数法表示为（　　）",
    "options": [
      "$1.29 \\times 10^{-2}$",
      "$1.29 \\times 10^{-3}$",
      "$12.9 \\times 10^{-4}$",
      "$1.29 \\times 10^3$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V07-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 3,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch18·分式识别与性质(L4/L5)",
    "prompt": "若分式 $\\dfrac{x + 1}{2x - 4}$ 的值为 $0$，则 $x$ 的值为（　　）",
    "options": [
      "$x = -1$",
      "$x = 2$",
      "$x = 1$",
      "$x = -2$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V07-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 4,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch13·三角形角平分线与外角",
    "prompt": "在 $\\triangle ABC$ 中，$\\angle A = 40^\\circ$，$\\angle B = 75^\\circ$，则与 $\\angle C$ 相邻的外角度数为（　　）",
    "options": [
      "$65^\\circ$",
      "$105^\\circ$",
      "$115^\\circ$",
      "$140^\\circ$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V07-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 5,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch16/18·幂的混合运算",
    "prompt": "计算 $(-2x^3y)^2 \\div (2x^2y)$ 的结果是（　　）",
    "options": [
      "$-2x^4y$",
      "$2x^4y$",
      "$2x^3y$",
      "$-2x^3y$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V07-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 6,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch17·提公因式法(L1)",
    "prompt": "多项式 $6x^2y - 9xy^2$ 的公因式是（　　）",
    "options": [
      "$3xy$",
      "$6xy$",
      "$3x^2y^2$",
      "$9xy$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V07-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 7,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch18·分式乘除混合顺序(K15)",
    "prompt": "计算 $\\dfrac{x}{y} \\div x \\cdot \\dfrac{1}{x}$ 的结果是（　　）",
    "options": [
      "$\\dfrac{x}{y}$",
      "$\\dfrac{1}{xy}$",
      "$\\dfrac{1}{y}$",
      "$1$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V07-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 8,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch16·平方差与完全平方混合辨析",
    "prompt": "下列各式中，不能用平方差公式计算的是（　　）",
    "options": [
      "$(x - y)(-x - y)$",
      "$(-x + y)(x - y)$",
      "$(x + y)(y - x)$",
      "$(2a + 3b)(2a - 3b)$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V07-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 9,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch18·同/相反分母加减(K16)",
    "prompt": "计算 $\\dfrac{a^2}{a - 3} + \\dfrac{9}{3 - a}$ 的结果是（　　）",
    "options": [
      "$a + 3$",
      "$a - 3$",
      "$\\dfrac{a^2 + 9}{a - 3}$",
      "$-a - 3$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V07-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 10,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch14·旋转全等导角",
    "prompt": "如图，$\\triangle ABC \\cong \\triangle ADE$，若 $\\angle B = 30^\\circ$，$\\angle C = 75^\\circ$，$\\angle BAD = 20^\\circ$，则 $\\angle BAE$ 的度数为（　　）",
    "options": [
      "$75^\\circ$",
      "$85^\\circ$",
      "$95^\\circ$",
      "$105^\\circ$"
    ],
    "answer": "C",
    "figUrl": "./math-figs/V07_Q10.png"
  },
  {
    "id": "MATH-V07-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 11,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch15·等腰三角形三线合一与分类",
    "prompt": "在 $\\triangle ABC$ 中，$AB = AC$，若有一个外角等于 $110^\\circ$，则 $\\triangle ABC$ 的顶角度数为（　　）",
    "options": [
      "$70^\\circ$",
      "$40^\\circ$",
      "$70^\\circ$ 或 $40^\\circ$",
      "$70^\\circ$ 或 $55^\\circ$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V07-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V07",
    "qNo": 12,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch18·分式方程去分母与验根判无解",
    "prompt": "解分式方程 $\\dfrac{x}{x - 1} - \\dfrac{2}{x^2 - 1} = 1$，经去分母求解并检验后，原方程的结论是（　　）",
    "options": [
      "$x = 1$",
      "$x = -1$",
      "原方程无解",
      "$x = 0$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V07-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V07",
    "qNo": 13,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch18·负指数化简(L8)",
    "prompt": "计算：$(a^{-1}b^2)^{-2} = $________（结果不含负整数指数幂）．",
    "accepted": [
      "a^2/b^4"
    ],
    "displayAnswer": "$\\dfrac{a^2}{b^4}$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V07-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V07",
    "qNo": 14,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch18·分式值为0双检(K10)",
    "prompt": "若分式 $\\dfrac{|x| - 5}{x + 5}$ 的值为 $0$，则 $x = $________．",
    "accepted": [
      "5"
    ],
    "displayAnswer": "$5$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V07-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V07",
    "qNo": 15,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch17·两步因式分解防早停(L1)",
    "prompt": "分解因式：$5a^2 - 20b^2 = $________．",
    "accepted": [
      "5(a+2b)(a-2b)",
      "5(a-2b)(a+2b)"
    ],
    "displayAnswer": "$5(a + 2b)(a - 2b)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V07-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V07",
    "qNo": 16,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch16·完全平方式求中间项",
    "prompt": "若 $x^2 + (k - 1)x + 16$ 是一个完全平方式，则 $k$ 的值为________．",
    "accepted": [
      "-7,9",
      "-7或9",
      "9,-7",
      "9或-7"
    ],
    "displayAnswer": "$9$ 或 $-7$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V07-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V07",
    "qNo": 17,
    "chapter": "V07 · 南开仿真卷（四）",
    "tag": "Ch15·等腰周长＋垂直平分线",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = AC$，$BC = 6$，$\\triangle ABC$ 的周长为 $26$，$AB$ 的垂直平分线交 $AC$ 于点 $D$，连接 $BD$，则 $\\triangle BCD$ 的周长为________．",
    "accepted": [
      "16"
    ],
    "displayAnswer": "$16$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V07_Q17.png"
  },
  {
    "id": "MATH-V08-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 1,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch15·轴对称与对称轴",
    "prompt": "下列各图中，对称轴条数恰好为 $2$ 条的是（　　）",
    "options": [
      "等边三角形",
      "长方形",
      "正方形",
      "等腰梯形"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V08-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 2,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch18·科学记数法(L8)",
    "prompt": "生物学家测得一种细胞膜厚度为 $0.0000000075\\text{ m}$，用科学记数法表示为（　　）",
    "options": [
      "$7.5 \\times 10^{-8}$",
      "$7.5 \\times 10^{-9}$",
      "$7.5 \\times 10^{-10}$",
      "$75 \\times 10^{-10}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V08-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 3,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch18·分式识别与值为0(L4)",
    "prompt": "若分式 $\\dfrac{x^2 - 16}{x^2 - 4x}$ 的值为 $0$，则 $x$ 的值为（　　）",
    "options": [
      "$4$",
      "$-4$",
      "$\\pm 4$",
      "$0$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V08-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 4,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch13·三角形三边整数解计数",
    "prompt": "已知一个三角形的两边长分别为 $5$ 和 $8$，则第三边长取**整数**时，共有多少种不同取值？（　　）",
    "options": [
      "$7$ 种",
      "$8$ 种",
      "$9$ 种",
      "$10$ 种"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V08-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 5,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch16/18·负指数幂与零指数综合",
    "prompt": "下列运算结果等于 $1$ 的是（　　）",
    "options": [
      "$2^{-1} + 2^{-1}$",
      "$(-2)^0 - 1$",
      "$\\left(-\\dfrac{1}{2}\\right)^{-2} \\div 2^3$",
      "$3^{-1} \\times (-3)$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V08-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 6,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch15·坐标轴对称综合",
    "prompt": "将点 $P(-2, 3)$ 先关于 $x$ 轴对称得到点 $P_1$，再将点 $P_1$ 关于 $y$ 轴对称得到点 $P_2$，则点 $P_2$ 的坐标是（　　）",
    "options": [
      "$(2, 3)$",
      "$(-2, -3)$",
      "$(2, -3)$",
      "$(3, -2)$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V08-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 7,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch17·因式分解综合辨析",
    "prompt": "把多项式 $2a^2 - 4a + 2$ 分解因式的结果是（　　）",
    "options": [
      "$2(a^2 - 2a + 1)$",
      "$2(a - 1)^2$",
      "$2(a + 1)^2$",
      "$(2a - 2)^2$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V08-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 8,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch18·分式混合计算(K15)",
    "prompt": "计算 $\\dfrac{a^2 - b^2}{a} \\div \\left(a - \\dfrac{2ab - b^2}{a}\\right)$ 的结果是（　　）",
    "options": [
      "$\\dfrac{a + b}{a - b}$",
      "$\\dfrac{a - b}{a + b}$",
      "$a + b$",
      "$a - b$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V08-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 9,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch16·已知多项式相等求参",
    "prompt": "若 $(x - 2)(x + 5) = x^2 + ax + b$，则 $a + b$ 的值为（　　）",
    "options": [
      "$-7$",
      "$7$",
      "$-13$",
      "$13$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V08-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 10,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch15·120°等腰＋含30°直角三角形",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = AC$，$\\angle BAC = 120^\\circ$，$AD \\perp AC$ 交 $BC$ 于点 $D$．若 $AD = 4$，则 $BC$ 的长为（　　）",
    "options": [
      "$8$",
      "$10$",
      "$12$",
      "$16$"
    ],
    "answer": "C",
    "figUrl": "./math-figs/V08_Q10.png"
  },
  {
    "id": "MATH-V08-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 11,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch18·分式方程行程提速应用求解",
    "prompt": "甲、乙两地相距 $240\\text{ km}$，动车提速后的平均速度是原来普通列车的 $1.5$ 倍，行驶全程比普通列车少用 $1$ 小时．设原来普通列车的平均速度为 $x\\text{ km/h}$，则解出普通列车的平均速度为（　　）",
    "options": [
      "$60\\text{ km/h}$",
      "$80\\text{ km/h}$",
      "$100\\text{ km/h}$",
      "$120\\text{ km/h}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V08-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V08",
    "qNo": 12,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch14/15·等腰三角形与全等多结论选择",
    "prompt": "已知等腰三角形一腰上的高与底边所成的角为 $25^\\circ$，则这个等腰三角形的顶角度数为（　　）",
    "options": [
      "$25^\\circ$",
      "$50^\\circ$",
      "$65^\\circ$",
      "$50^\\circ$ 或 $130^\\circ$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V08-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V08",
    "qNo": 13,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch18·负指数与零指数计算",
    "prompt": "计算：$\\left(\\dfrac{1}{4}\\right)^{-1} - 2^0 + (-1)^{-2025} = $________．",
    "accepted": [
      "2"
    ],
    "displayAnswer": "$2$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V08-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V08",
    "qNo": 14,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch18·分式化简求值小巧题",
    "prompt": "已知 $\\dfrac{1}{a} + \\dfrac{1}{b} = 3$，则分式 $\\dfrac{2a + 2b - ab}{a + b + 2ab}$ 的值为________．",
    "accepted": [
      "1"
    ],
    "displayAnswer": "$1$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V08-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V08",
    "qNo": 15,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch17·综合因式分解(L1-L2)",
    "prompt": "分解因式：$-2x^3 + 8x = $________．",
    "accepted": [
      "-2x(x+2)(x-2)",
      "-2x(x-2)(x+2)",
      "2x(2-x)(x+2)",
      "2x(x+2)(2-x)"
    ],
    "displayAnswer": "$-2x(x + 2)(x - 2)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V08-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V08",
    "qNo": 16,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch16·知二求二综合",
    "prompt": "已知 $(x + y)^2 = 25$，$(x - y)^2 = 9$，则 $xy = $________．",
    "accepted": [
      "4"
    ],
    "displayAnswer": "$4$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V08-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V08",
    "qNo": 17,
    "chapter": "V08 · 考前全真冲刺卷（一）",
    "tag": "Ch15·双对称将军饮马周长定值",
    "prompt": "如图，$\\angle AOB = 30^\\circ$，点 $P$ 是 $\\angle AOB$ 内部一点，$OP = 6$，点 $M$、$N$ 分别是射线 $OA$、$OB$ 上的动点，则 $\\triangle PMN$ 周长的最小值为________．",
    "accepted": [
      "6"
    ],
    "displayAnswer": "$6$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V08_Q17.png"
  },
  {
    "id": "MATH-V09-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 1,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch15·轴对称图形辨析",
    "prompt": "下列汽车品牌几何抽象标志中，仅有一条对称轴的是（　　）",
    "options": [
      "正方形框",
      "等边三角形框",
      "等腰梯形框",
      "圆形框"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V09-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 2,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch18·科学记数法(L8)",
    "prompt": "我国新一代光刻测试线宽指标为 $14\\text{ nm}$（$1\\text{ nm} = 10^{-9}\\text{ m}$），用科学记数法表示 $14\\text{ nm}$ 为（　　）",
    "options": [
      "$14 \\times 10^{-9}\\text{ m}$",
      "$1.4 \\times 10^{-8}\\text{ m}$",
      "$1.4 \\times 10^{-10}\\text{ m}$",
      "$0.14 \\times 10^{-7}\\text{ m}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V09-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 3,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch18·分式无意义条件(L4)",
    "prompt": "当 $x = 2$ 时，下列分式中**无意义**的是（　　）",
    "options": [
      "$\\dfrac{x - 2}{x + 2}$",
      "$\\dfrac{x + 2}{x - 2}$",
      "$\\dfrac{2}{x^2 + 4}$",
      "$\\dfrac{x - 2}{x}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V09-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 4,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch13·三角形三边关系＋等腰",
    "prompt": "若一个等腰三角形的两边长分别为 $5$ 和 $6$，则它的周长是（　　）",
    "options": [
      "$16$",
      "$17$",
      "$16$ 或 $17$",
      "$11$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V09-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 5,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch16/18·幂运算综合",
    "prompt": "若 $3^x = 4$，$3^y = 2$，则 $3^{x - 2y}$ 的值为（　　）",
    "options": [
      "$1$",
      "$2$",
      "$0$",
      "$\\dfrac{1}{2}$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V09-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 6,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch18·分式基本性质约分(K12)",
    "prompt": "化简分式 $\\dfrac{4a - 4b}{b^2 - a^2}$ 的结果是（　　）",
    "options": [
      "$\\dfrac{4}{a + b}$",
      "$-\\dfrac{4}{a + b}$",
      "$\\dfrac{4}{b - a}$",
      "$-\\dfrac{4}{b - a}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V09-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 7,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch17·因式分解综合辨析",
    "prompt": "下列因式分解正确的是（　　）",
    "options": [
      "$a^2 + 4 = (a + 2)^2$",
      "$x^3 - x = x(x^2 - 1)$",
      "$4x^2 - y^2 = (2x + y)(2x - y)$",
      "$a^2 - 2a + 4 = (a - 2)^2$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V09-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 8,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch18·分式乘方与除法(K15)",
    "prompt": "计算 $\\left(\\dfrac{3a}{b^2}\\right)^2 \\div \\dfrac{3a^2}{b^3}$ 的结果是（　　）",
    "options": [
      "$\\dfrac{3}{b}$",
      "$\\dfrac{1}{b}$",
      "$\\dfrac{3}{b^2}$",
      "$3b$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V09-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 9,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch15·坐标轴对称点象限",
    "prompt": "若点 $P(a, b)$ 在第二象限，则点 $P$ 关于 $y$ 轴的对称点 $P'$ 在（　　）",
    "options": [
      "第一象限",
      "第二象限",
      "第三象限",
      "第四象限"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V09-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 10,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch15·双垂直平分线＋等腰导角",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = AC$，$\\angle BAC = 108^\\circ$，边 $AB$、$AC$ 的垂直平分线分别交 $BC$ 于点 $D$、$E$，连接 $AD$、$AE$，则 $\\angle DAE$ 的度数为（　　）",
    "options": [
      "$36^\\circ$",
      "$48^\\circ$",
      "$54^\\circ$",
      "$72^\\circ$"
    ],
    "answer": "A",
    "figUrl": "./math-figs/V09_Q10.png"
  },
  {
    "id": "MATH-V09-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 11,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch16·整式乘法含参求值",
    "prompt": "若 $(x^2 + ax + 2)(x - 3)$ 的展开式中不含 $x^2$ 项，则 $a$ 的值为（　　）",
    "options": [
      "$-3$",
      "$3$",
      "$2$",
      "$-2$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V09-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V09",
    "qNo": 12,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch18·分式方程去分母化简求解",
    "prompt": "分式方程 $\\dfrac{x}{x + 2} - \\dfrac{6}{x^2 - 4} = 1$ 的解是（　　）",
    "options": [
      "$x = 1$",
      "$x = 2$",
      "原方程无解",
      "$x = -1$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V09-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V09",
    "qNo": 13,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch18·负指数与零指数计算",
    "prompt": "计算：$(-2026)^0 + 2^{-3} \\times 16 - 3^2 = $________．",
    "accepted": [
      "-6"
    ],
    "displayAnswer": "$-6$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V09-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V09",
    "qNo": 14,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch18·分式值为0双检(K10)",
    "prompt": "若分式 $\\dfrac{x^2 - 25}{x^2 + 5x}$ 的值为 $0$，则 $x = $________．",
    "accepted": [
      "5"
    ],
    "displayAnswer": "$5$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V09-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V09",
    "qNo": 15,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch17·分组分解防漏留1(K07)",
    "prompt": "分解因式：$m^2 - n^2 - m - n = $________．",
    "accepted": [
      "(m+n)(m-n-1)",
      "(m-n-1)(m+n)"
    ],
    "displayAnswer": "$(m + n)(m - n - 1)$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V09-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V09",
    "qNo": 16,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch16·完全平方式求尾常数(D15)",
    "prompt": "若 $x^2 - 18x + c$ 是一个完全平方式，则 $c = $________．",
    "accepted": [
      "81"
    ],
    "displayAnswer": "$81$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V09-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V09",
    "qNo": 17,
    "chapter": "V09 · 考前全真冲刺卷（二）",
    "tag": "Ch15·长方形折叠出等腰",
    "prompt": "如图，把长方形纸片 $ABCD$ 沿对角线 $BD$ 折叠，使点 $C$ 落在点 $E$ 处，$BE$ 交 $AD$ 于点 $F$．若 $AD = 8$，$AF = 3$，则 $BF$ 的长为________．",
    "accepted": [
      "5"
    ],
    "displayAnswer": "$5$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V09_Q17.png"
  },
  {
    "id": "MATH-V10-Q01",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 1,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch15·轴对称图形识别",
    "prompt": "下列几何图形中，既是轴对称图形，且对称轴条数又为 $1$ 条的是（　　）",
    "options": [
      "线段",
      "等腰直角三角形",
      "等边三角形",
      "长方形"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V10-Q02",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 2,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch18·科学记数法(L8)",
    "prompt": "某超薄柔性屏幕保护层厚 $0.0000308\\text{ m}$，用科学记数法表示为（　　）",
    "options": [
      "$3.08 \\times 10^{-5}$",
      "$3.08 \\times 10^{-4}$",
      "$3.8 \\times 10^{-5}$",
      "$30.8 \\times 10^{-6}$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V10-Q03",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 3,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch18·分式有意义与值为0综合(L4)",
    "prompt": "若分式 $\\dfrac{x + 2}{x^2 - 4}$ 的值为 $0$，则 $x$ 的情况是（　　）",
    "options": [
      "$x = -2$",
      "$x = 2$",
      "$x = \\pm 2$",
      "不存在这样的实数 $x$"
    ],
    "answer": "D"
  },
  {
    "id": "MATH-V10-Q04",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 4,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch13/15·等腰三角形角度",
    "prompt": "若等腰三角形的一个内角为 $100^\\circ$，则它的底角度数为（　　）",
    "options": [
      "$100^\\circ$",
      "$40^\\circ$",
      "$100^\\circ$ 或 $40^\\circ$",
      "$50^\\circ$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V10-Q05",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 5,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch16/18·幂与负指数综合辨析",
    "prompt": "下列幂与整式运算中，正确的是（　　）",
    "options": [
      "$(-a^2)^3 = -a^6$",
      "$a^8 \\div a^2 = a^4$",
      "$5^{-1} = -5$",
      "$(a + b)^2 = a^2 + b^2$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V10-Q06",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 6,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch18·分式基本性质(L5)",
    "prompt": "不改变分式的值，把分式 $\\dfrac{\\frac{1}{2}a + \\frac{1}{3}b}{\\frac{1}{2}a - \\frac{1}{3}b}$ 的分子、分母中各项系数化为整数，结果为（　　）",
    "options": [
      "$\\dfrac{2a + 3b}{2a - 3b}$",
      "$\\dfrac{3a + 2b}{3a - 2b}$",
      "$\\dfrac{a + b}{a - b}$",
      "$\\dfrac{6a + 6b}{6a - 6b}$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V10-Q07",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 7,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch17·因式分解综合",
    "prompt": "分解因式 $a^3 - 4a^2 + 4a$ 的最终结果是（　　）",
    "options": [
      "$a(a^2 - 4a + 4)$",
      "$a(a + 2)(a - 2)$",
      "$a(a - 2)^2$",
      "$a(a + 2)^2$"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V10-Q08",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 8,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch18·分式乘除混合(K14/K15)",
    "prompt": "计算 $\\dfrac{x^2 - 1}{x} \\div \\left(x - \\dfrac{1}{x}\\right)$ 的结果是（　　）",
    "options": [
      "$1$",
      "$x$",
      "$\\dfrac{1}{x}$",
      "$x^2 - 1$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V10-Q09",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 9,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch15·坐标轴对称综合",
    "prompt": "已知点 $A(2, -3)$ 关于 $x$ 轴的对称点为 $B$，关于 $y$ 轴的对称点为 $C$，则点 $B$ 与点 $C$ 的坐标分别是（　　）",
    "options": [
      "$(2, 3)$，$(-2, -3)$",
      "$(-2, -3)$，$(2, 3)$",
      "$(2, 3)$，$(-2, 3)$",
      "$(-2, 3)$，$(2, -3)$"
    ],
    "answer": "A"
  },
  {
    "id": "MATH-V10-Q10",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 10,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch14/15·角平分线＋平行线构等腰求周长",
    "prompt": "如图，在 $\\triangle ABC$ 中，$AB = 9$，$AC = 11$，$\\angle ABC$ 与 $\\angle ACB$ 的平分线相交于点 $O$，过点 $O$ 作 $MN \\parallel BC$，分别交 $AB$、$AC$ 于点 $M$、$N$，则 $\\triangle AMN$ 的周长为（　　）",
    "options": [
      "$18$",
      "$20$",
      "$22$",
      "$24$"
    ],
    "answer": "B",
    "figUrl": "./math-figs/V10_Q10.png"
  },
  {
    "id": "MATH-V10-Q11",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 11,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch16·添括号乘法公式综合",
    "prompt": "已知 $a^2 + b^2 = 13$，$a - b = 1$，则 $(a + b)^2$ 的值为（　　）",
    "options": [
      "$14$",
      "$25$",
      "$12$",
      "$15$"
    ],
    "answer": "B"
  },
  {
    "id": "MATH-V10-Q12",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_mc",
    "paperCode": "V10",
    "qNo": 12,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch18·分式方程采购单价应用求解",
    "prompt": "某文具店用 $600$ 元购进一批笔记本，第二次进货时每本单价比第一次贵 $2$ 元，结果用 $720$ 元购进的数量与第一次相同．设第一次每本笔记本进价为 $x$ 元，则第一次每本笔记本的进价为（　　）",
    "options": [
      "$8$ 元",
      "$9$ 元",
      "$10$ 元",
      "$12$ 元"
    ],
    "answer": "C"
  },
  {
    "id": "MATH-V10-Q13",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V10",
    "qNo": 13,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch18·负指数与零指数混合(L8)",
    "prompt": "计算：$\\left(\\dfrac{1}{2}\\right)^{-3} + (-2026)^0 - 2^{-1} \\times 4 = $________．",
    "accepted": [
      "7"
    ],
    "displayAnswer": "$7$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V10-Q14",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V10",
    "qNo": 14,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch18·分式值为0双检(K10)",
    "prompt": "若分式 $\\dfrac{|x| - 2}{x - 2}$ 的值为 $0$，则 $x = $________．",
    "accepted": [
      "-2"
    ],
    "displayAnswer": "$-2$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V10-Q15",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V10",
    "qNo": 15,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch17·完全平方与平方差综合",
    "prompt": "分解因式：$(a - b)^2 - 10(a - b) + 25 = $________．",
    "accepted": [
      "(5+b-a)^2",
      "(a-b-5)^2",
      "(b+5-a)^2",
      "(b-a+5)^2"
    ],
    "displayAnswer": "$(a - b - 5)^2$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V10-Q16",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V10",
    "qNo": 16,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch15·等腰三角形一腰高双解(D08终极复检)",
    "prompt": "已知等腰三角形一腰上的高与另一腰的夹角为 $24^\\circ$，则它的顶角度数为________．",
    "accepted": [
      "114,66",
      "114°,66°",
      "114°或66°",
      "114或66",
      "66,114",
      "66°,114°",
      "66°或114°",
      "66或114"
    ],
    "displayAnswer": "$66^\\circ$ 或 $114^\\circ$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）"
  },
  {
    "id": "MATH-V10-Q17",
    "subject": "math",
    "blockId": "block3_math",
    "kind": "math_fill",
    "paperCode": "V10",
    "qNo": 17,
    "chapter": "V10 · 考前全真冲刺卷（三）",
    "tag": "Ch15·等边三角形＋连续两次30°直角(M2)",
    "prompt": "如图，在等边三角形 $ABC$ 中，$AB = 16$，点 $D$ 是边 $AB$ 的中点，过点 $D$ 作 $DE \\perp BC$ 于点 $E$，过点 $E$ 作 $EF \\perp AC$ 于点 $F$，则 $AF$ 的长为________．",
    "accepted": [
      "10"
    ],
    "displayAnswer": "$10$",
    "placeholder": "在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）",
    "figUrl": "./math-figs/V10_Q17.png"
  }
];
