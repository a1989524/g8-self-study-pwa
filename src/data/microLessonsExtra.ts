import type {
  ChineseGuideCard,
  DrillQuestion,
  HistoryTimelineCard,
  MathFormulaTip,
  TwinContrastDeck,
} from '../core/types';

/**
 * 15 universal Grade 8A math method/formula cards (Ch13-Ch18).
 * STRICT CONTRACT: Uses ONLY tiny self-authored toy examples; NEVER contains any V01-V10
 * paper codes, question IDs, original exam numbers, or Grade 8B out-of-syllabus terms.
 */
export const MATH_FORMULA_TIPS: MathFormulaTip[] = [
  {
    id: 'math-tip-01',
    matchTags: ['三边', '外角', '稳定性', '高线', '中线', '内角平分线', '角平分线与外角'],
    title: '三角形三边关系与内外角',
    coreFormula: '两边之和 $>$ 第三边，两边之差 $<$ 第三边；三角形的外角 $=$ 不相邻两内角之和；中线平分面积。',
    toyExample: '已知两边长为 $6$ 和 $11$，第三边 $c$ 必满足 $11 - 6 < c < 11 + 6$，即 $5 < c < 17$。',
    firstStepHint: '先标出已知两边或已知角，把“外角”改写成两个不相邻内角的和，再列不等式或方程。',
    avoidTrap: '判断能否围成三角形时，只需检查“较短两边之和是否大于最长边”；求绝对值化简先定正负再脱号！',
  },
  {
    id: 'math-tip-02',
    matchTags: ['全等', 'HL', 'SSA', '角平分线'],
    title: '全等三角形五判定与角平分线性质',
    coreFormula: '一般三角形：$\\text{SSS},\\ \\text{SAS},\\ \\text{ASA},\\ \\text{AAS}$；直角三角形独有 $\\text{HL}$；角平分线上点到角两边距离相等。',
    toyExample: '已知 $\\text{Rt}\\triangle$ 中斜边相等且一组直角边相等，即可直接用 $\\text{HL}$ 证全等。',
    firstStepHint: '先在草稿纸画出简图，把公共边、对顶角、平行线内错角等隐含条件先标上再对号入座。',
    avoidTrap: '警惕 $\\text{SSA}$（边边角）和 $\\text{AAA}$（角角角）都不能判全等！看到角平分线优先想向两边作垂线。',
  },
  {
    id: 'math-tip-03',
    matchTags: ['等腰', '三线合一', '双解', '分类讨论', '中线分周长', '一腰高'],
    title: '等腰三角形三线合一与分类讨论',
    coreFormula: '等边对等角；顶角平分线、底边中线、底边高“三线合一”；未指明腰/底或顶/底角时必分两类。',
    toyExample: '若等腰三角形一个内角为 $80^\\circ$：① 作顶角时底角为 $50^\\circ$；② 作底角时顶角为 $20^\\circ$（均合法）。',
    firstStepHint: '题目没说“哪条是腰”或“哪个是顶角”时，立刻在草稿纸画左右两栏分别算！',
    avoidTrap: '分出两组解后，务必用“三边关系”和“内角和 $180^\\circ$”检验，把构不成三角形的伪解划掉！',
  },
  {
    id: 'math-tip-04',
    matchTags: ['等边', '30°', '120°'],
    title: '等边三角形与含 $30^\\circ$ 直角三角形',
    coreFormula: '等边三角形三边相等、三角均为 $60^\\circ$；直角三角形中 $30^\\circ$ 所对直角边 $= \\frac{1}{2}$ 斜边。',
    toyExample: '在 $\\text{Rt}\\triangle$ 中若 $\\angle A = 30^\\circ$ 且斜边长为 $10$，则 $30^\\circ$ 对边 $= 10 \\div 2 = 5$。',
    firstStepHint: '图里只要出现 $60^\\circ$、$120^\\circ$ 或高线垂直，立刻找隐藏的 $30^\\circ$ 直角三角形建立 $2$ 倍边长链！',
    avoidTrap: '一定看清是“$30^\\circ$ 角所对的直角边”等于斜边一半，别错当成邻边！',
  },
  {
    id: 'math-tip-05',
    matchTags: ['轴对称', '对称轴', '坐标对称', '坐标轴对称', '折叠'],
    title: '轴对称、坐标对称与折叠导角',
    coreFormula: '关于 $x$ 轴对称 $(x, y) \\to (x, -y)$；关于 $y$ 轴对称 $(x, y) \\to (-x, y)$；折叠前后对应边角全等。',
    toyExample: '点 $(2, -5)$ 关于 $x$ 轴对称得 $(2, 5)$（横不变纵变号），关于 $y$ 轴对称得 $(-2, -5)$。',
    firstStepHint: '口诀“关于谁对称，谁的坐标不变，另一个变相反数”；遇折叠题先标出折痕两侧相等的角。',
    avoidTrap: '对称轴是一条直线；沿这条直线对折看两侧图形能否完全重合，切忌把一般斜对角线错当成对称轴。',
  },
  {
    id: 'math-tip-06',
    matchTags: ['垂直平分线', '垂平', '将军饮马', '最短路径', '尺规'],
    title: '垂直平分线转化与将军饮马最短路径',
    coreFormula: '线段垂直平分线上任意点到两端距离相等（$PA = PB$）；求 $PA + PB$ 最短时作定点对称点再连直线。',
    toyExample: '点 $P$ 在直线 $l$ 上动，作 $A$ 关于 $l$ 的对称点 $A\'$，则 $PA + PB = PA\' + PB \\ge A\'B$。',
    firstStepHint: '先认准“动点在哪条直线上”，再把两定点之一关于这条动点直线做对称！',
    avoidTrap: '看清最后问的是“折线和 $PA + PB$”还是“三角形周长 $PA + PB + AB$”，问周长千万别漏加定边 $AB$！',
  },
  {
    id: 'math-tip-07',
    matchTags: ['幂', '整式乘', '多项式相等', '不含某次项'],
    title: '幂的运算与整式乘除',
    coreFormula: '$a^m \\cdot a^n = a^{m+n}$，$(a^m)^n = a^{mn}$，$(ab)^n = a^n b^n$，$a^m \\div a^n = a^{m-n}$。',
    toyExample: '$(3x^4)^2 = 3^2 \\cdot x^{4\\times 2} = 9x^8$；逆用 $a^{m+n} = a^m \\cdot a^n$ 可拆指数求值。',
    firstStepHint: '先定符号（偶正奇负），再分别算系数和字母指数；遇“不含 $x^2$ 项”先展开合并再令系数为 $0$。',
    avoidTrap: '系数也要乘方！$(3x^4)^2$ 切忌漏算 $3^2$ 写成 $3x^8$；合并同类项时指数绝不相加！',
  },
  {
    id: 'math-tip-08',
    matchTags: ['负指数', '零指数', '科学记数法', '微米', '纳米'],
    title: '零指数、负整数指数幂与科学记数法',
    coreFormula: '$a^0 = 1\\ (a \\neq 0)$；$a^{-p} = \\frac{1}{a^p}$；纯小数记作 $a \\times 10^{-n}\\ (1 \\le a < 10)$。',
    toyExample: '$0.00052 = 5.2 \\times 10^{-4}$（首位非零数字前共 $4$ 个 $0$）；$(\\frac{1}{5})^{-2} = 5^2 = 25$。',
    firstStepHint: '算负指数口诀“底数倒一倒，指数变正号”；写科学记数法直接数第一个非零数字前面有几个 $0$。',
    avoidTrap: '带单位换算（如 $1\\text{ 微米} = 10^{-6}\\text{ m}$、$1\\text{ 纳米} = 10^{-9}\\text{ m}$）先换米再调小数点到 $1 \\le a < 10$！',
  },
  {
    id: 'math-tip-09',
    matchTags: ['平方差', '乘法公式', '添括号'],
    title: '平方差公式与添括号变形',
    coreFormula: '$(a + b)(a - b) = a^2 - b^2$；多项相乘按“符号全同归一组、符号全反归一组”添括号。',
    toyExample: '$(x + y - 1)(x - y + 1) = [x + (y - 1)][x - (y - 1)] = x^2 - (y - 1)^2$。',
    firstStepHint: '先用铅笔圈出两括号里“完全一样的项”作 $a$，“恰好互为相反数的项”作 $b$。',
    avoidTrap: '平方差结果一定是“同号项平方 $-$ 异号项平方”，不是“前项减后项”；负号后添括号每项必变号！',
  },
  {
    id: 'math-tip-10',
    matchTags: ['完全平方', '知二求二', '中间项', '尾常数'],
    title: '完全平方公式与“知二求二”变形',
    coreFormula: '$(a \\pm b)^2 = a^2 \\pm 2ab + b^2$；$a^2 + b^2 = (a + b)^2 - 2ab = (a - b)^2 + 2ab$。',
    toyExample: '已知 $a + b = 5,\\ ab = 3$，则 $a^2 + b^2 = 5^2 - 2 \\times 3 = 19$；若 $x^2 + kx + 9$ 为完全平方式，则 $k = \\pm 6$。',
    firstStepHint: '看到 $a+b, a-b, ab, a^2+b^2$ 四兄弟中任意两个，立刻写完全平方展开式架桥梁！',
    avoidTrap: '求完全平方式中间项系数时必带 $\\pm$ 双解！尾常数则是（一次项系数一半）的平方。',
  },
  {
    id: 'math-tip-11',
    matchTags: ['因式分解', '提公因式', '分组分解', '双连拆', '换元'],
    title: '因式分解：一提二套三分组（查彻底）',
    coreFormula: '① 有负先提负、先提公因式（全提走须留 $1$）；② 二项套平方差、三项套完全平方；③ 四项分组凑公因式。',
    toyExample: '$3m^2 - 12 = 3(m^2 - 4) = 3(m + 2)(m - 2)$；$am + an + m + n = (a + 1)(m + n)$。',
    firstStepHint: '无论长什么样，第一眼永远先找公因式（数找最大公约数，字母取共同最低次幂）！',
    avoidTrap: '分解完必须二次检查每个括号内能不能再拆（防早停）；公因式本身被提走后必须“留 $1$ 占座”！',
  },
  {
    id: 'math-tip-12',
    matchTags: ['分式识别', '有意义', '无意义', '值为0', '恒有意义'],
    title: '分式判定、有意义与值为 $0$ 双检',
    coreFormula: '分母含字母才是分式（$\\pi$ 是常数！）；有意义 $\\Leftrightarrow$ 分母 $\\neq 0$；值为 $0$ $\\Leftrightarrow$ 分子 $= 0$ 且分母 $\\neq 0$。',
    toyExample: '若 $\\frac{x - 5}{x + 2} = 0$，由 $x - 5 = 0$ 得 $x = 5$，再验分母 $5 + 2 \\neq 0$，故 $x = 5$。',
    firstStepHint: '看到“分式值为 $0$”，先写两行条件：① 分子 $= 0$；② 分母 $\\neq 0$，缺一行都不算完！',
    avoidTrap: '切记 $\\pi$ 是圆周率常数不是字母！偶次幂加正数（如 $m^2 + 7$）或绝对值加正数恒大于 $0$，作分母时分式恒有意义。',
  },
  {
    id: 'math-tip-13',
    matchTags: ['基本性质', '最简分式', '约分', '扩倍', '变号', '分数系数'],
    title: '分式基本性质、变号法则与约分',
    coreFormula: '分子分母同乘/除同一非零整式值不变；分子、分母、分式本身三个符号“同时改两个，值不变”。',
    toyExample: '$\\frac{x^2 - 1}{x^2 + x} = \\frac{(x+1)(x-1)}{x(x+1)} = \\frac{x - 1}{x}$；$x, y$ 同时扩 $3$ 倍时逐项代 $3x, 3y$ 约分看倍数。',
    firstStepHint: '约分前先把分子、分母彻底因式分解成乘积形式，再划掉相同的整式因式！',
    avoidTrap: '严禁把加减法里的单项直接约掉！扩倍题把每个字母都换成 $k$ 倍代入算，别凭直觉猜。',
  },
  {
    id: 'math-tip-14',
    matchTags: ['乘除', '连除', '通分', '公分母', '加减', '异分母', '相减', '塌分母', '化简求值', '混合计算', '乘方与除法'],
    title: '分式乘除、通分与异分母加减',
    coreFormula: '乘除先变乘再分解约分（连除从左到右！）；最简公分母取各分母所有因式的最高次幂；加减运算必留分母。',
    toyExample: '$\\frac{1}{a} - \\frac{1}{b} = \\frac{b - a}{ab}$；$a \\div b \\div c = a \\cdot \\frac{1}{b} \\cdot \\frac{1}{c} = \\frac{a}{bc}$。',
    firstStepHint: '异分母相减时，把减号后面的整个分子用括号括起来再通分合并，最后检查能否约成最简！',
    avoidTrap: '分式化简计算不是解方程，绝不能“去分母”塌掉分母！连除题切忌擅自先算后面两个！',
  },
  {
    id: 'math-tip-15',
    matchTags: ['分式方程', '去分母', '增根', '无解', '解为正数'],
    title: '分式方程去分母、验增根与含参讨论',
    coreFormula: '两边同乘最简公分母化为整式方程（常数项也要乘！）；解后必验最简公分母 $\\neq 0$；含参无解分两类讨论。',
    toyExample: '解 $\\frac{2}{x - 1} = 1$：两边同乘 $(x - 1)$ 得 $2 = x - 1 \\Rightarrow x = 3$，验 $3 - 1 \\neq 0$，得解 $x = 3$。',
    firstStepHint: '先把能分解的分母因式分解找最简公分母，再每一项（含单独的 $1$ 或 $2$）都乘上去！',
    avoidTrap: '含参“无解”包含两种情况：① 整式方程本身无解（$0\\cdot x = c$）；② 整式方程有解但恰好是增根！“解为正数”也要排除增根！',
  },
];

/**
 * 6 chronological directory-positioning timeline cards for Grade 8A History (hp-hist-01..06).
 * Guides open-book navigation without spoiling exact quiz prompt answers.
 */
export const HISTORY_TIMELINE_CARDS: HistoryTimelineCard[] = [
  {
    unitKey: 'hp-hist-01',
    title: '第一单元 · 近代史开端与北方开埠（1840–1860）',
    events: [
      {
        year: '1840—1842',
        event: '鸦片战争（第 1 课）',
        takeaway: '翻到第一单元第 1 课，锁定中国近代史起点与首个不平等条约的核心条款。',
      },
      {
        year: '1856—1860',
        event: '第二次鸦片战争（第 2 课）',
        takeaway: '翻到第 2 课条约对比栏，注意增开商埠向北方沿海（含乡土考点）推进。',
      },
    ],
  },
  {
    unitKey: 'hp-hist-02',
    title: '第二单元（上）· 器物探索与海防警钟（1860s–1895）',
    events: [
      {
        year: '19世纪60—90年代',
        event: '洋务运动（第 4 课）',
        takeaway: '翻到第 4 课，区分前后期不同重点（军工→民用）及只学技术不改制度的局限。',
      },
      {
        year: '1894—1895',
        event: '甲午中日战争（第 5 课）',
        takeaway: '翻到第 5 课，聚焦黄海海战爱国将领与新条约中列强经济侵略方式的质变。',
      },
    ],
  },
  {
    unitKey: 'hp-hist-03',
    title: '第二单元（下）· 维新变法与深渊危机（1895–1901）',
    events: [
      {
        year: '1895 / 1898',
        event: '戊戌变法（第 6 课）',
        takeaway: '翻到第 6 课，把握从“学器物”升级到“学制度”的序幕事件与政治主张。',
      },
      {
        year: '1900—1901',
        event: '八国联军侵华（第 7 课）',
        takeaway: '翻到第 7 课，注意该条约如何使清政府彻底丧失自主性（无割地但赔款最重）。',
      },
    ],
  },
  {
    unitKey: 'hp-hist-04',
    title: '第三/四单元 · 共和初建与思想觉醒（1911–1915）',
    events: [
      {
        year: '1911—1912',
        event: '辛亥革命与民国创立（第 8–10 课）',
        takeaway: '翻到第三单元，区分推翻的精准制度名称、指导思想及首部宪法性质文件。',
      },
      {
        year: '1915',
        event: '新文化运动兴起（第 12 课）',
        takeaway: '翻到第 12 课，定位近代化第三层探索（思想文化）的创办阵地与两面大旗。',
      },
    ],
  },
  {
    unitKey: 'hp-hist-05',
    title: '第四/五单元 · 新阶段开端与长征转折（1919–1935）',
    events: [
      {
        year: '1919',
        event: '五四运动（第 13 课）',
        takeaway: '翻到第 13 课，抓住外交导火线、中心与主力转移，理解新旧民主主义分水岭。',
      },
      {
        year: '1927 / 1935',
        event: '农村根据地与长征（第 16–17 课）',
        takeaway: '翻到第五单元，定位中国特色革命道路起点以及挽救党和红军的关键会议。',
      },
    ],
  },
  {
    unitKey: 'hp-hist-06',
    title: '第六/七单元 · 抗日烽火与解放决胜（1931–1949）',
    events: [
      {
        year: '1931—1937',
        event: '局部抗战到全民族抗战（第 18–19 课）',
        takeaway: '翻到第六单元，精准区分“十四年抗战起点”与“全民族抗战开始”两个节点。',
      },
      {
        year: '1948—1949',
        event: '战略决战与渡江战役（第 23–24 课）',
        takeaway: '翻到第七单元末课，按时间顺序锁定三大战役格局与推翻南京国民党统治之战。',
      },
    ],
  },
];

/**
 * 4 concise pre-drill anti-trap cards for the 4 Chinese objective levels (ch-obj-01..04).
 */
export const CHINESE_GUIDE_CARDS: ChineseGuideCard[] = [
  {
    id: 'ch-obj-01',
    title: '偏旁辨形与多音字排雷名片',
    bullets: [
      '先看本义再定偏旁：草木茂盛用草字头（艹）、峭壁山峰用山字旁、小牛用牛字旁、行走徘徊用双人旁（彳）。',
      '多音字靠语境定读音：描写水色青绿与描写云雾虚幻读音完全不同，先想画面再定声调。',
      '做字形题把形近字拆成“偏旁＋声旁”，绝不靠第一眼眼熟瞎猜。',
    ],
    mnemonic: '义定偏旁、境定音，先想画面再落笔！',
  },
  {
    id: 'ch-obj-02',
    title: '标点规则与第三单元文言实词名片',
    bullets: [
      '选择问句（“是……还是……”）全句只用 1 个问号：前顿用逗号，句末放问号；陈述句带疑问词仍用句号。',
      '文言古今异义严防望文生义：遇到看似现代熟悉的单字，先回想课下注释再代入语境检验。',
      '名词/动词/形容词放在异常句法位置时，留意词类活用（如动词当名词、形容词当动词）和通假字。',
    ],
    mnemonic: '选择问句末一问，古今异义防望文！',
  },
  {
    id: 'ch-obj-03',
    title: '第六单元实词与《红星》人物名片（上）',
    bullets: [
      '《红星照耀中国》是纪实新闻采访作品，记牢作者国籍、姓名和曾用书名。',
      '人物题专抓“独家标签”：把外貌特征、成长故事、代表物件和人物一一配对，就不会串人。',
      '读《愚公移山》和《孟子》重点盯紧通假字、古代年龄称谓和使动用法。',
    ],
    mnemonic: '纪实采访抓标签，使动通假看注释！',
  },
  {
    id: 'ch-obj-04',
    title: '《红星》人物（下）与阅读术语名片',
    bullets: [
      '把主要红军领袖与少年战士群像的鲜明品质区分开，注意题干里的关键词提示。',
      '文学常识按“朝代 + 姓名 + 字号/称号”三件套记忆，严防唐代与东晋诗人串代。',
      '现代文段落作用先看位置：中间段才讲“承上启下”，结尾段铁律是“首尾呼应 + 总结全文 + 点明/深化主旨”！',
    ],
    mnemonic: '人物看细节、朝代防串台，段落作用先看位！',
  },
];

/**
 * 8 high-confusion Bio/Geo twin-contrast lightning sorting decks (6-8 short cards each).
 */
export const TWIN_CONTRAST_DECKS: TwinContrastDeck[] = [
  {
    id: 'twin-bio-eye',
    subject: 'bio',
    title: '闪电分拣 · 近视眼 vs 远视眼',
    leftLabel: '近视眼',
    rightLabel: '远视眼',
    items: [
      { id: 'eye-1', text: '眼球前后径过长', side: 'left', why: '前后径过长导致像落在视网膜前方，形成近视。' },
      { id: 'eye-2', text: '晶状体曲度过大、折光过强', side: 'left', why: '晶状体变凸、折光能力太强会提前聚焦在视网膜前。' },
      { id: 'eye-3', text: '物像落在视网膜前方', side: 'left', why: '近视是“像落膜前”，远处物体看不清。' },
      { id: 'eye-4', text: '配戴凹透镜（发散光线）矫正', side: 'left', why: '口诀“近凹远凸”：近视用凹透镜把焦点向后推回视网膜。' },
      { id: 'eye-5', text: '眼球前后径过短', side: 'right', why: '前后径过短导致物像落到视网膜后方，形成远视。' },
      { id: 'eye-6', text: '晶状体曲度过小、折光偏弱', side: 'right', why: '折光不足导致近处物体像落在视网膜后面。' },
      { id: 'eye-7', text: '物像落在视网膜后方', side: 'right', why: '远视是“像落膜后”，看近处容易模糊。' },
      { id: 'eye-8', text: '配戴凸透镜（会聚光线）矫正', side: 'right', why: '凸透镜增强折光，把像拉回到视网膜上。' },
    ],
  },
  {
    id: 'twin-bio-reflex',
    subject: 'bio',
    title: '闪电分拣 · 非条件反射 vs 条件反射',
    leftLabel: '非条件反射（天生）',
    rightLabel: '条件反射（后天）',
    items: [
      { id: 'ref-1', text: '生来就有、无需学习', side: 'left', why: '非条件反射是先天遗传的本能反射。' },
      { id: 'ref-2', text: '神经中枢位于脊髓或脑干', side: 'left', why: '不需要大脑皮层参与即可完成。' },
      { id: 'ref-3', text: '膝跳反射、缩手反射、吮吸反射', side: 'left', why: '这些都是保护或生存的先天反射。' },
      { id: 'ref-4', text: '吃梅子时自然分泌唾液', side: 'left', why: '酸味直接刺激味蕾引起的先天分泌。' },
      { id: 'ref-5', text: '后天生活经验逐步建立', side: 'right', why: '条件反射是在非条件反射基础上后天习得的。' },
      { id: 'ref-6', text: '必须有大脑皮层参与', side: 'right', why: '没有大脑皮层无法形成条件反射。' },
      { id: 'ref-7', text: '望梅止渴、听见铃声分泌唾液', side: 'right', why: '由视觉或听觉信号触发，属于后天条件反射。' },
      { id: 'ref-8', text: '谈虎色变、看红灯停车（语言文字类）', side: 'right', why: '对语言文字建立的条件反射是人类特有的高级条件反射！' },
    ],
  },
  {
    id: 'twin-bio-photo-resp',
    subject: 'bio',
    title: '闪电分拣 · 光合作用 vs 呼吸作用',
    leftLabel: '光合作用',
    rightLabel: '呼吸作用',
    items: [
      { id: 'pr-1', text: '场所：叶绿体（仅含叶绿体细胞）', side: 'left', why: '没有叶绿体的根细胞不能进行光合作用。' },
      { id: 'pr-2', text: '条件：必须在有光条件下进行', side: 'left', why: '夜晚无光时植物停止光合作用。' },
      { id: 'pr-3', text: '原料：二氧化碳 ＋ 水', side: 'left', why: '吸收二氧化碳和水合成有机物。' },
      { id: 'pr-4', text: '能量变化：储存能量（光能→化学能）', side: 'left', why: '把太阳能固定在有机物里并释放氧气。' },
      { id: 'pr-5', text: '场所：线粒体（所有活细胞）', side: 'right', why: '只要是活细胞（含根和种子）都能进行呼吸作用。' },
      { id: 'pr-6', text: '条件：有光无光昼夜不停', side: 'right', why: '呼吸作用 24 小时持续供能。' },
      { id: 'pr-7', text: '分解有机物、消耗氧气、放出 CO₂', side: 'right', why: '氧化分解有机物，产物是二氧化碳和水。' },
      { id: 'pr-8', text: '低温低氧储存粮食是为了抑制它', side: 'right', why: '减弱呼吸作用可减少粮食有机物消耗！' },
    ],
  },
  {
    id: 'twin-bio-immune',
    subject: 'bio',
    title: '闪电分拣 · 非特异性免疫 vs 特异性免疫',
    leftLabel: '非特异性免疫（先天）',
    rightLabel: '特异性免疫（后天）',
    items: [
      { id: 'imm-1', text: '人体第一道和第二道防线', side: 'left', why: '皮肤黏膜＋溶菌酶和吞噬细胞属于非特异性免疫。' },
      { id: 'imm-2', text: '生来就有，对多种病原体都有效', side: 'left', why: '不针对某一种特定病原体，是通用防线。' },
      { id: 'imm-3', text: '皮肤阻挡细菌、胃酸杀菌', side: 'left', why: '属于第一道防线（非特异性）。' },
      { id: 'imm-4', text: '白细胞吞噬病菌、泪液溶菌酶杀菌', side: 'left', why: '属于第二道防线（非特异性）。' },
      { id: 'imm-5', text: '人体第三道防线（免疫器官+免疫细胞）', side: 'right', why: '胸腺、淋巴结、脾脏与淋巴细胞构成第三道防线。' },
      { id: 'imm-6', text: '出生后接触抗原才产生，只认准特定病原体', side: 'right', why: '一种抗体只针对相应的那一种抗原。' },
      { id: 'imm-7', text: '接种疫苗获得对特定传染病的抵抗力', side: 'right', why: '疫苗作为抗原刺激淋巴细胞产生专属抗体。' },
      { id: 'imm-8', text: '得过水痘后体内留下持久免疫记忆', side: 'right', why: '再次遇到同种抗原时二次免疫更快、抗体更多。' },
    ],
  },
  {
    id: 'twin-bio-bleed',
    subject: 'bio',
    title: '闪电分拣 · 动脉出血 vs 静脉出血急救',
    leftLabel: '动脉出血急救',
    rightLabel: '静脉出血急救',
    items: [
      { id: 'bld-1', text: '血液鲜红色、呈喷射状或一股股涌出', side: 'left', why: '动脉含氧高呈鲜红，血压高所以喷射涌出。' },
      { id: 'bld-2', text: '血从心脏流向全身远端', side: 'left', why: '动脉负责“离心”输血。' },
      { id: 'bld-3', text: '必须在伤口的【近心端】压迫止血', side: 'left', why: '口诀“动近静远”：挡住来自心脏方向的高压血流！' },
      { id: 'bld-4', text: '血液暗红色、较缓慢连续不断流出', side: 'right', why: '静脉血含氧较少呈暗红，血流较缓。' },
      { id: 'bld-5', text: '血从全身流回心脏方向', side: 'right', why: '静脉负责“向心”回血。' },
      { id: 'bld-6', text: '必须在伤口的【远心端】压迫止血', side: 'right', why: '口诀“动近静远”：挡住从远端流回心脏的血！' },
    ],
  },
  {
    id: 'twin-geo-qinling',
    subject: 'geo',
    title: '闪电分拣 · 秦岭—淮河以北 vs 以南',
    leftLabel: '秦岭—淮河以北',
    rightLabel: '秦岭—淮河以南',
    items: [
      { id: 'ql-1', text: '1 月平均气温 < 0℃，河流冬季结冰', side: 'left', why: '秦淮线即 1 月 0℃ 等温线，以北冬季有结冰期。' },
      { id: 'ql-2', text: '年降水量 < 800mm，半湿润区为主', side: 'left', why: '秦淮线即 800mm 等降水量线。' },
      { id: 'ql-3', text: '耕地以旱地为主，主产小麦、玉米', side: 'left', why: '“南稻北麦，南水北旱”。' },
      { id: 'ql-4', text: '温带落叶阔叶林，传统民居屋顶坡度较平', side: 'left', why: '降水少且冬季保暖，屋顶坡度较小、墙体厚。' },
      { id: 'ql-5', text: '1 月平均气温 > 0℃，河流终年不结冰', side: 'right', why: '南方冬季温和，河流无结冰期、水量大。' },
      { id: 'ql-6', text: '年降水量 > 800mm，湿润区为主', side: 'right', why: '雨季长、降水丰沛。' },
      { id: 'ql-7', text: '耕地以水田为主，主产水稻、油菜', side: 'right', why: '水热充足，一年两熟到三熟。' },
      { id: 'ql-8', text: '亚热带常绿阔叶林，民居屋顶坡度大易排水', side: 'right', why: '南方多雨湿热，斜顶利于排水通风。' },
    ],
  },
  {
    id: 'twin-geo-rivers',
    subject: 'geo',
    title: '闪电分拣 · 长江 vs 黄河',
    leftLabel: '长江',
    rightLabel: '黄河',
    items: [
      { id: 'riv-1', text: '我国长度最长、水量最大、流域最广的河流', side: 'left', why: '长江全长 6300 余千米，名副其实中国第一大河。' },
      { id: 'riv-2', text: '水能宝库 ＋ 黄金水道（航运极发达）', side: 'left', why: '上游落差大水能丰富，中下游江阔水深宜航运。' },
      { id: 'riv-3', text: '上中下游分界：宜昌、湖口', side: 'left', why: '口诀“长宜湖”（湖北宜昌、江西湖口）。' },
      { id: 'riv-4', text: '发源唐古拉山，向东注入东海', side: 'left', why: '长江注入东海，三峡水利枢纽位于上游。' },
      { id: 'riv-5', text: '我国含沙量最大的河流（泥沙主要来自黄土高原）', side: 'right', why: '中游流经黄土高原水土流失严重。' },
      { id: 'riv-6', text: '下游泥沙淤积形成举世闻名的“地上河”', side: 'right', why: '治黄关键在“治沙”（中游水土保持＋小浪底调水调沙）。' },
      { id: 'riv-7', text: '上中下游分界：河口、桃花峪', side: 'right', why: '口诀“黄河桃”（内蒙古河口、河南桃花峪）。' },
      { id: 'riv-8', text: '发源巴颜喀拉山，注入渤海，有凌汛现象', side: 'right', why: '低纬流向高纬的结冰河段冬春易发凌汛！' },
    ],
  },
  {
    id: 'twin-geo-hazards',
    subject: 'geo',
    title: '闪电分拣 · 地质灾害 vs 气象灾害',
    leftLabel: '地质灾害',
    rightLabel: '气象灾害',
    items: [
      { id: 'haz-1', text: '地震（板块交界处多发，如西南、台湾）', side: 'left', why: '地壳板块运动引起的地下震动属地质灾害。' },
      { id: 'haz-2', text: '滑坡（山区坡体整块下滑）', side: 'left', why: '山地地形与岩土失稳造成，我国西南山区多发。' },
      { id: 'haz-3', text: '泥石流（暴雨诱发山谷泥沙石块倾泻）', side: 'left', why: '避险铁律：向垂直于泥石流流向的【两侧高坡】跑！' },
      { id: 'haz-4', text: '崩塌（陡崖岩石突然滚落）', side: 'left', why: '与地表岩体结构相关的典型地质灾害。' },
      { id: 'haz-5', text: '华北春旱（春季升温快、降水少、需水大）', side: 'right', why: '受季风气候降水时空不均影响的典型气象灾害。' },
      { id: 'haz-6', text: '洪涝（夏季风不稳定，南方与东部平原多发）', side: 'right', why: '强降水与天气系统直接引发的气象灾害。' },
      { id: 'haz-7', text: '台风（夏秋袭击东南沿海，狂风暴雨）', side: 'right', why: '热带洋面气旋带来的气象灾害（也能缓解伏旱）。' },
      { id: 'haz-8', text: '寒潮（冬半年强冷空气南下剧烈降温）', side: 'right', why: '大范围剧烈降温霜冻属于气象灾害。' },
    ],
  },
];

/**
 * Match the most relevant Grade 8A math formula/method tips for a batch of math questions.
 * Ranks tips by tag match frequency across `questions`; falls back gracefully if no tag matches.
 */
export function getMathTipForQuestions(questions: DrillQuestion[]): MathFormulaTip[] {
  if (questions.length === 0) return [];
  const scores = new Map<string, number>();

  for (const q of questions) {
    const tagLower = q.tag.toLowerCase();
    for (const tip of MATH_FORMULA_TIPS) {
      const hit = tip.matchTags.some((kw) => tagLower.includes(kw.toLowerCase()));
      if (hit) {
        scores.set(tip.id, (scores.get(tip.id) ?? 0) + 1);
      }
    }
  }

  const matched = MATH_FORMULA_TIPS.filter((tip) => (scores.get(tip.id) ?? 0) > 0).sort(
    (a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0)
  );

  if (matched.length > 0) {
    return matched.slice(0, 5);
  }
  return MATH_FORMULA_TIPS.slice(0, 2);
}

/** Look up the chronological directory-positioning card for a History quest level (e.g. hp-hist-01). */
export function getHistoryTimelineForLevel(levelId: string): HistoryTimelineCard | undefined {
  return HISTORY_TIMELINE_CARDS.find((card) => card.unitKey === levelId);
}

/** Look up the pre-drill anti-trap guide card for a Chinese objective quest level (e.g. ch-obj-01). */
export function getChineseGuideForLevel(levelId: string): ChineseGuideCard | undefined {
  return CHINESE_GUIDE_CARDS.find((card) => card.id === levelId);
}
