import type {
  ChoiceQuestion,
  DrillQuestion,
  ErrorTrapCategory,
  FillQuestion,
  QuestionLevel,
} from '../core/types';
import { MATH8A_KNOWLEDGE_POINTS } from './math8aKnowledge';

/**
 * Grade 8A Mathematics (PEP 2024/2025 New Edition — Chapters 13-18)
 * 405 Deep Layered Drill Questions (MATH-DEEP-001 ~ MATH-DEEP-405)
 * Covering all 45 sub-knowledge points (SX-K01 ~ SX-K45), 9 questions per KP:
 *   - 3 x L1 (breakthrough / red-green discrimination / basic recall)
 *   - 3 x L2 (standard consolidation / core calculation & application)
 *   - 3 x L3 (high-trap synthesis / case discussion / reverse thinking)
 *
 * STRICT SAFETY CONTRACT:
 * 1. ZERO `explanation` on every question (strictly omitted / undefined).
 * 2. `stepHints` provide 3-step method directions ONLY (never leak final answer,
 *    never eliminate all distractors, never use invalid congruence abbreviations).
 * 3. Strictly Grade 8A Ch13-Ch18 scope only; zero Emoji / pictographs.
 */

const KP_META: Record<string, { chapter: string; section: string }> = Object.fromEntries(
  MATH8A_KNOWLEDGE_POINTS.map((kp) => [kp.id, { chapter: kp.chapter, section: kp.section }])
);

const FILL_PH = '在草稿本算完后填最终结果（分数用 / 如 3/2，双解用“或”）';

function mc(
  id: string,
  kpId: string,
  level: QuestionLevel,
  errorCategory: ErrorTrapCategory,
  tag: string,
  prompt: string,
  options: [string, string, string, string],
  answer: 'A' | 'B' | 'C' | 'D',
  stepHints: [string, string, string]
): ChoiceQuestion {
  const meta = KP_META[kpId];
  if (!meta) throw new Error(`Unknown kpId: ${kpId}`);
  return {
    id,
    subject: 'math',
    blockId: 'block3_math',
    kind: 'math_mc',
    chapter: meta.chapter,
    section: meta.section,
    kpId,
    level,
    errorCategory,
    tag,
    prompt,
    options,
    answer,
    stepHints,
  };
}

function fill(
  id: string,
  kpId: string,
  level: QuestionLevel,
  errorCategory: ErrorTrapCategory,
  tag: string,
  prompt: string,
  accepted: string[],
  displayAnswer: string,
  stepHints: [string, string, string]
): FillQuestion {
  const meta = KP_META[kpId];
  if (!meta) throw new Error(`Unknown kpId: ${kpId}`);
  return {
    id,
    subject: 'math',
    blockId: 'block3_math',
    kind: 'math_fill',
    chapter: meta.chapter,
    section: meta.section,
    kpId,
    level,
    errorCategory,
    tag,
    prompt,
    accepted,
    displayAnswer,
    placeholder: FILL_PH,
    stepHints,
  };
}

export const MATH8A_DEEP_QUESTIONS: DrillQuestion[] = [
  /* ==================== 第十三章 三角形（54 题：MATH-DEEP-001 ~ MATH-DEEP-054） ==================== */

  /* --- SX-K01：三角形三边关系与两短边之和安检门（9 题） --- */
  mc('MATH-DEEP-001', 'SX-K01', 'L1', 'R', 'Ch13·三边关系红绿灯',
    '下列各组长度的线段中，**能**首尾顺次相接围成三角形的是（　　）',
    ['$2\\text{ cm},\\ 4\\text{ cm},\\ 6\\text{ cm}$', '$3\\text{ cm},\\ 4\\text{ cm},\\ 8\\text{ cm}$', '$4\\text{ cm},\\ 5\\text{ cm},\\ 8\\text{ cm}$', '$5\\text{ cm},\\ 5\\text{ cm},\\ 10\\text{ cm}$'],
    'C',
    ['用“两短边之和安检门”：只挑每组里最短的两条线段相加。', '把两短边之和与最长边比较，必须满足严格大于。', '注意：两短边之和恰好等于最长边时三条线段共线，不能围成三角形。']
  ),
  mc('MATH-DEEP-002', 'SX-K01', 'L1', 'R', 'Ch13·三边临界等于辨析',
    '判断用长为 $3\\text{ cm},\\ 5\\text{ cm},\\ 8\\text{ cm}$ 的三根吸管能否搭成三角形，下列说法**正确**的是（　　）',
    ['能搭成，因为两边之和等于第三边刚好接上', '无法判断，还要看角度大小', '能搭成，因为 $5 + 8 > 3$', '不能搭成，因为两短边之和等于最长边会压成一条直线'],
    'D',
    ['回忆三边关系的严格不等号要求：任意两边之和必须严格大于第三边。', '挑出最短的两根吸管相加，与最长吸管对比大小。', '思考只验最长边加短边为什么不能代替两短边检验。']
  ),
  mc('MATH-DEEP-003', 'SX-K01', 'L1', 'P', 'Ch13·三边取值范围',
    '一个三角形的两边长分别为 $4$ 和 $9$，则第三边长 $c$ 的取值范围是（　　）',
    ['$5 < c < 13$', '$5 \\le c \\le 13$', '$4 < c < 9$', '$4 < c < 13$'],
    'A',
    ['第三边取值范围公式：两边之差 $<$ 第三边 $<$ 两边之和。', '先分别算出已知两边的差与和作为左右端点。', '检查不等号是否应带等号，端点值能否围成三角形。']
  ),
  mc('MATH-DEEP-004', 'SX-K01', 'L2', 'R', 'Ch13·三边可选整数',
    '已知三角形的两条边长分别是 $6\\text{ cm}$ 和 $10\\text{ cm}$，下列长度中**可以**作为第三条边长的是（　　）',
    ['$3\\text{ cm}$', '$4\\text{ cm}$', '$16\\text{ cm}$', '$11\\text{ cm}$'],
    'D',
    ['先用差和公式写出第三边 $c$ 的严格开区间范围。', '把四个候选数值逐一放进开区间里检验。', '警惕恰好落在大数减或大数加边界上的临界数值。']
  ),
  mc('MATH-DEEP-005', 'SX-K01', 'L2', 'R', 'Ch13·三边奇数边长计数',
    '已知三角形的两边长为 $3$ 和 $7$，若第三边长是**奇数**，则第三边长共有多少种可能？（　　）',
    ['$2$ 种', '$3$ 种', '$4$ 种', '$5$ 种'],
    'B',
    ['第一步先求出第三边 $c$ 的严格取值范围。', '在开区间内把所有合法整数依次列在草稿纸上。', '再从中筛出满足“奇数”条件的个数即可。']
  ),
  fill('MATH-DEEP-006', 'SX-K01', 'L2', 'F', 'Ch13·三边最大整数',
    '已知一个三角形的两边长分别为 $5$ 和 $8$，且第三边长为整数，则第三边长的**最小**整数值是________．',
    ['4'], '$4$',
    ['先根据“两边之差 $<$ 第三边 $<$ 两边之和”写出范围。', '因为严格大于左端点，最小整数要从左端点往里加 $1$。', '把算出的数和已知两边放回“两短边之和 $>$ 最长边”复核。']
  ),
  mc('MATH-DEEP-007', 'SX-K01', 'L3', 'R', 'Ch13·三边与周长范围',
    '已知三角形的两边长为 $5$ 和 $11$，则该三角形周长 $L$ 的取值范围是（　　）',
    ['$6 < L < 16$', '$16 < L < 26$', '$22 < L < 32$', '$21 < L < 33$'],
    'C',
    ['先求出第三边 $c$ 的严格取值范围。', '三角形周长 $L$ 等于已知两边之和再加上第三边 $c$。', '把第三边范围的左右两端同时加上已知两边之和，即得周长范围。']
  ),
  mc('MATH-DEEP-008', 'SX-K01', 'L3', 'R', 'Ch13·三边绝对值化简',
    '若 $a, b, c$ 是 $\\triangle ABC$ 的三条边长，则化简 $|a + b - c| - |b - a - c|$ 的结果是（　　）',
    ['$2a$', '$2b$', '$2a - 2c$', '$2b - 2c$'],
    'D',
    ['利用三边关系判断每个绝对值符号里面式子的正负性。', '正数的绝对值等于它本身，负数的绝对值等于它的相反数。', '脱去绝对值时先给每个式子加括号，再去括号合并同类项。']
  ),
  fill('MATH-DEEP-009', 'SX-K01', 'L3', 'R', 'Ch13·三边围篱笆计数',
    '有长度分别为 $3\\text{ cm},\\ 5\\text{ cm},\\ 7\\text{ cm},\\ 10\\text{ cm}$ 的四根木条，任取其中三根首尾相接，一共能搭出________个不同的三角形．',
    ['2', '2个'], '$2$',
    ['从 $4$ 根木条中任选 $3$ 根，在草稿纸上不重不漏列出全部 $4$ 种组合。', '对每一种组合都用“两短边之和 $>$ 最长边”安检门逐一筛查。', '数出严格通过安检的组合个数。']
  ),

  /* --- SX-K02：三角形稳定性与四边形不稳定性辨析（9 题） --- */
  mc('MATH-DEEP-010', 'SX-K02', 'L1', 'P', 'Ch13·稳定性生活识别',
    '下列生活实例中，利用了“三角形具有稳定性”的是（　　）',
    ['学校门口的电动伸缩门', '折叠晾衣架的菱形活动格', '自行车的三角形车架', '可升降剪刀式工作台'],
    'C',
    ['分辨哪些设施追求“牢固不变形”，哪些设施需要“自由推拉伸缩”。', '三角形具有稳定性，四边形不具有稳定性。', '观察四个选项中哪一个的核心结构是三角形。']
  ),
  mc('MATH-DEEP-011', 'SX-K02', 'L1', 'R', 'Ch13·四边形不稳定性辨析',
    '活动衣帽架和电动伸缩拉门在推拉时能轻松改变宽窄，这种设计利用的数学性质是（　　）',
    ['三角形具有稳定性', '四边形具有不稳定性', '两点之间线段最短', '垂线段最短'],
    'B',
    ['观察伸缩拉门由哪一种基本平面图形拼成。', '拉门能自由推拉变形，说明该图形边长不变时形状可以改变。', '区分“稳定性”与“不稳定性”对应的图形类别。']
  ),
  mc('MATH-DEEP-012', 'SX-K02', 'L1', 'R', 'Ch13·稳定性加固判断',
    '工人师傅在安装长方形铝合金窗框时，常在角落斜着钉一根木条防止搬运变形，这样做的原理是（　　）',
    ['两点确定一条直线', '垂线段最短', '四边形具有稳定性', '三角形具有稳定性'],
    'D',
    ['斜木条把窗框的角落围成了什么基本图形？', '思考为什么长方形原本容易歪斜而加了斜木条就稳固。', '对应课本中加固结构的核心几何性质名称。']
  ),
  mc('MATH-DEEP-013', 'SX-K02', 'L2', 'R', 'Ch13·稳定性多边形框架加固',
    '要使一个用木条钉成的**五边形**木框不再发生变形，至少需要在框架上斜钉几根木条？（　　）',
    ['$1$ 根', '$2$ 根', '$3$ 根', '$4$ 根'],
    'B',
    ['要使整个框架不变形，必须把它完全切分成互相紧挨的三角形，不能残留任何四边形。', '在草稿纸上画一个五边形，从一个顶点向不相邻的顶点连斜木条试试看。', '检查连 $1$ 根时剩下什么图形，再确定最少根数。']
  ),
  mc('MATH-DEEP-014', 'SX-K02', 'L2', 'R', 'Ch13·图形稳定性红绿灯',
    '用木条钉成以下四种图形框架，其中用力按压顶点时**最不容易变形**的是（　　）',
    ['内部无斜撑的长方形', '内部无斜撑的六边形', '内部画一条对角线的五边形', '内部画一条对角线的长方形'],
    'D',
    ['逐个检查每个框架被斜撑切分后，是否全部变成了三角形。', '只要框架内部还残存四边形或五边形，按压时依然会晃动变形。', '只有全部切分为三角形的结构才完全稳定。']
  ),
  fill('MATH-DEEP-015', 'SX-K02', 'L2', 'F', 'Ch13·稳定性加固根数',
    '要使一个六边形木条框架完全稳固不变形，至少需要加钉________根斜木条．',
    ['3', '3根'], '$3$',
    ['在草稿纸上画一个六边形，从一个顶点出发向不相邻顶点连对角线。', '回忆把 $n$ 边形切分成全三角形至少需要 $(n - 3)$ 条对角线。', '验证切分后是不是全部变成三角形、没有残留四边形。']
  ),
  mc('MATH-DEEP-016', 'SX-K02', 'L3', 'R', 'Ch13·稳定性本质理解',
    '关于“三角形具有稳定性”，下列理解**最准确**的是（　　）',
    ['三角形的三条边无论怎么拉都不会断', '只要三条边的长度确定，三角形的形状和大小就唯一确定', '只有等边三角形才具有稳定性', '三角形的三个角确定后大小就唯一确定'],
    'B',
    ['思考数学上“稳定性”指的不是材料结实度，而是几何形状的唯一性。', '对比“三边确定”与“三角确定”哪一个能锁死图形大小。', '任意形状的三角形（锐角、直角、钝角）都具备这一性质。']
  ),
  mc('MATH-DEEP-017', 'SX-K02', 'L3', 'R', 'Ch13·稳定性多图形组合',
    '一个正七边形木框已经钉上了 $2$ 根不交叉的斜木条，要让整个木框彻底不变形，**至少还需再钉**几根斜木条？（　　）',
    ['$1$ 根', '$2$ 根', '$3$ 根', '$4$ 根'],
    'B',
    ['先算出七边形彻底切分成三角形一共至少需要几根斜木条。', '用所需总根数减去已经钉好的 $2$ 根。', '注意审题问的是“还需再钉”而不是“一共需要”。']
  ),
  fill('MATH-DEEP-018', 'SX-K02', 'L3', 'R', 'Ch13·稳定性切分三角形数',
    '给一个八边形木框从一个顶点钉上最少数量的斜木条使其完全稳定后，整个八边形被分割成了________个三角形．',
    ['6', '6个'], '$6$',
    ['画图找规律：四边形钉 $1$ 根分 $2$ 个，五边形钉 $2$ 根分 $3$ 个，六边形钉 $3$ 根分 $4$ 个。', '归纳 $n$ 边形最少切分出的三角形个数为 $(n - 2)$ 个。', '把 $n = 8$ 代入规律验算即可。']
  ),

  /* --- SX-K03：三角形的高线画法、落点位置与等面积法（9 题） --- */
  mc('MATH-DEEP-019', 'SX-K03', 'L1', 'P', 'Ch13·高线定义与类型',
    '关于三角形的高，下列说法**正确**的是（　　）',
    ['三角形的高是一条直线', '三角形的高是一条射线', '三角形的高是一条线段', '任意三角形只有一条高'],
    'C',
    ['三角形的高连接一个顶点和它在对边（或延长线）上的垂足。', '有两个明确端点的几何图形是直线、射线还是线段？', '回忆每个三角形共有几个顶点、几条高。']
  ),
  mc('MATH-DEEP-020', 'SX-K03', 'L1', 'R', 'Ch13·高线落点红绿灯',
    '如果一个三角形的三条高所在的直线交点恰好落在三角形的一个**顶点**上，那么这个三角形是（　　）',
    ['锐角三角形', '直角三角形', '钝角三角形', '等边三角形'],
    'B',
    ['分别在草稿纸上画锐角、直角、钝角三角形的三条高，观察交点位置。', '哪一种三角形有两条高刚好就是它自己的两条边？', '这两条边相交在哪个顶点上？']
  ),
  mc('MATH-DEEP-021', 'SX-K03', 'L1', 'R', 'Ch13·钝角三角形高线位置',
    '在钝角三角形中，落到三角形**外部**（边的延长线上）的高共有几条？（　　）',
    ['$0$ 条', '$1$ 条', '$2$ 条', '$3$ 条'],
    'C',
    ['在草稿纸上画一个扁扁的钝角三角形，分别从三个顶点向对边画垂线。', '观察钝角顶点向最长边画的高落在内部还是外部。', '再观察两个锐角顶点向夹钝角的短边画的高落点位置。']
  ),
  mc('MATH-DEEP-022', 'SX-K03', 'L2', 'R', 'Ch13·高线与三角形面积',
    '在 $\\triangle ABC$ 中，$BC = 9\\text{ cm}$，$BC$ 边上的高 $AD = 6\\text{ cm}$，则 $\\triangle ABC$ 的面积为（　　）',
    ['$54\\text{ cm}^2$', '$30\\text{ cm}^2$', '$15\\text{ cm}^2$', '$27\\text{ cm}^2$'],
    'D',
    ['回忆三角形面积公式：$S = \\frac{1}{2} \\times \\text{底} \\times \\text{高}$。', '确认 $AD$ 正好是底边 $BC$ 上对应的高。', '计算时切勿漏乘 $\\frac{1}{2}$。']
  ),
  mc('MATH-DEEP-023', 'SX-K03', 'L2', 'R', 'Ch13·高线等面积法求高',
    '在 $\\triangle ABC$ 中，$AB = 6\\text{ cm}$，$AC = 9\\text{ cm}$，$AC$ 边上的高 $BD = 4\\text{ cm}$，则 $AB$ 边上的高 $CE$ 的长为（　　）',
    ['$3\\text{ cm}$', '$5\\text{ cm}$', '$6\\text{ cm}$', '$8\\text{ cm}$'],
    'C',
    ['同一个三角形无论用哪条边当底，算出的面积完全相等。', '列出等面积等式：$\\text{底}_1 \\times \\text{高}_1 = \\text{底}_2 \\times \\text{高}_2$。', '代入已知两边和一条高解出另一条高，并用“短边配长高”复核。']
  ),
  fill('MATH-DEEP-024', 'SX-K03', 'L2', 'F', 'Ch13·高线等面积法填空',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，两直角边 $AC = 6\\text{ cm}$，$BC = 8\\text{ cm}$，斜边 $AB = 10\\text{ cm}$，则斜边 $AB$ 上的高 $CD$ 为________$\\text{cm}$．',
    ['4.8', '24/5', '4.8cm'], '$4.8$',
    ['直角三角形的面积既可以写成两直角边乘积的一半，也可以写成斜边乘斜边高的一半。', '列出等式：$AC \\times BC = AB \\times CD$。', '代入数据计算结果，可用小数或最简分数表示。']
  ),
  mc('MATH-DEEP-025', 'SX-K03', 'L3', 'R', 'Ch13·高线三高交点位置',
    '关于三角形三条高所在直线的交点位置，下列说法**错误**的是（　　）',
    ['锐角三角形三条高的交点在三角形内部', '直角三角形三条高的交点在直角顶点处', '钝角三角形三条高所在直线的交点在三角形外部', '所有三角形的三条高本身一定在三角形内部相交'],
    'D',
    ['回忆三种三角形高的位置分布：锐角全在内、直角两高为边、钝角两高在外。', '注意区分“高（线段）”本身与“高所在的直线”延长后的交点。', '逐一验证哪一项表述对钝角三角形不成立。']
  ),
  mc('MATH-DEEP-026', 'SX-K03', 'L3', 'R', 'Ch13·高线与边长比关系',
    '在 $\\triangle ABC$ 中，边 $AB$ 上的高与边 $AC$ 上的高之比为 $3 : 5$，若 $AB = 10\\text{ cm}$，则 $AC$ 的长为（　　）',
    ['$6\\text{ cm}$', '$8\\text{ cm}$', '$12\\text{ cm}$', '$15\\text{ cm}$'],
    'A',
    ['由等面积法可知，$AB \\times h_{AB} = AC \\times h_{AC}$。', '不妨设 $h_{AB} = 3k$，$h_{AC} = 5k$，代入等面积等式消去 $k$。', '检查规律：高越长，对应的底边反而越短（反比关系）。']
  ),
  fill('MATH-DEEP-027', 'SX-K03', 'L3', 'R', 'Ch13·高线面积反求底边',
    '已知 $\\triangle ABC$ 的面积为 $30\\text{ cm}^2$，边 $BC$ 上的高 $AD = 5\\text{ cm}$，点 $E$ 是边 $BC$ 的中点，则线段 $BE$ 的长为________$\\text{cm}$．',
    ['6', '6cm'], '$6$',
    ['第一步由面积公式 $S = \\frac{1}{2} \\times BC \\times AD$ 反求出整条底边 $BC$ 的长。', '第二步利用中点 $E$ 把 $BC$ 平均分成两段。', '仔细核对题目最后问的是整边 $BC$ 还是半边 $BE$。']
  ),

  /* --- SX-K04：三角形中线等底同高平分面积与连续切半链（9 题） --- */
  mc('MATH-DEEP-028', 'SX-K04', 'L1', 'P', 'Ch13·中线平分面积入门',
    '在 $\\triangle ABC$ 中，$AD$ 是 $BC$ 边上的中线，若 $\\triangle ABC$ 的面积是 $36\\text{ cm}^2$，则 $\\triangle ABD$ 的面积是（　　）',
    ['$9\\text{ cm}^2$', '$12\\text{ cm}^2$', '$18\\text{ cm}^2$', '$24\\text{ cm}^2$'],
    'C',
    ['中线把底边平分成两段等长的底，两个小三角形共用同一条高。', '等底同高的两个三角形面积相等，各占大三角形的一半。', '把总面积除以 $2$ 即可得到结果。']
  ),
  mc('MATH-DEEP-029', 'SX-K04', 'L1', 'R', 'Ch13·中线概念红绿灯',
    '下列关于一般三角形中线的说法，**正确**的是（　　）',
    ['三角形的一条中线把三角形分成面积相等的两部分', '三角形的中线一定垂直于它所对的边', '三角形的中线一定平分它出发的那个顶角', '三角形的三条中线可能交在三角形的外部'],
    'A',
    ['区分“一般三角形中线”与“等腰三角形底边中线”的性质边界。', '回忆三条中线的交点（重心）永远在三角形内部还是外部。', '中线恒成立的核心面积结论是什么？']
  ),
  mc('MATH-DEEP-030', 'SX-K04', 'L1', 'P', 'Ch13·中线分线段长',
    '在 $\\triangle ABC$ 中，$AE$ 是中线，若 $BE = 7\\text{ cm}$，则 $BC$ 的长为（　　）',
    ['$3.5\\text{ cm}$', '$7\\text{ cm}$', '$14\\text{ cm}$', '$21\\text{ cm}$'],
    'C',
    ['中线 $AE$ 的端点 $E$ 是边 $BC$ 的中点。', '中点把整条边分成相等的两半，整条边等于半段的 $2$ 倍。', '看清题干给的是半段 $BE$，求的是整边 $BC$。']
  ),
  mc('MATH-DEEP-031', 'SX-K04', 'L2', 'R', 'Ch13·中线二次切半链',
    '在 $\\triangle ABC$ 中，面积为 $32\\text{ cm}^2$，$D$ 是 $BC$ 的中点，$E$ 是 $AD$ 的中点，则 $\\triangle BDE$ 的面积是（　　）',
    ['$16\\text{ cm}^2$', '$12\\text{ cm}^2$', '$8\\text{ cm}^2$', '$4\\text{ cm}^2$'],
    'C',
    ['按中线切半链一步步走：先由 $D$ 是 $BC$ 中点算出 $\\triangle ABD$ 的面积。', '再由 $E$ 是 $AD$ 中点，把 $BE$ 看作 $\\triangle ABD$ 的中线，再砍一半。', '连续经过两次中线切半，相当于总面积除以 $2$ 再除以 $2$。']
  ),
  mc('MATH-DEEP-032', 'SX-K04', 'L2', 'R', 'Ch13·中线面积逆推大块',
    '在 $\\triangle ABC$ 中，$AD$ 是 $BC$ 边上的中线，$E$ 是 $AD$ 的中点。若 $\\triangle ABE$ 的面积为 $5\\text{ cm}^2$，则 $\\triangle ABC$ 的面积是（　　）',
    ['$10\\text{ cm}^2$', '$15\\text{ cm}^2$', '$20\\text{ cm}^2$', '$25\\text{ cm}^2$'],
    'C',
    ['从已知小块倒推：先由 $E$ 是 $AD$ 中点推出 $\\triangle ABD$ 是 $\\triangle ABE$ 面积的 $2$ 倍。', '再由 $D$ 是 $BC$ 中点推出大 $\\triangle ABC$ 是 $\\triangle ABD$ 面积的 $2$ 倍。', '每往回退一层中线，面积就乘以 $2$。']
  ),
  fill('MATH-DEEP-033', 'SX-K04', 'L2', 'F', 'Ch13·中线分周长差',
    '在 $\\triangle ABC$ 中，$AB = 9\\text{ cm}$，$AC = 6\\text{ cm}$，$AD$ 是 $BC$ 边上的中线，则 $\\triangle ABD$ 与 $\\triangle ACD$ 的周长之差为________$\\text{cm}$．',
    ['3', '3cm'], '$3$',
    ['分别写出 $\\triangle ABD$ 和 $\\triangle ACD$ 的三边周长表达式。', '因为 $D$ 是中点所以 $BD = CD$，且两三角形共用同一条边 $AD$。', '两周长相减后相等的边全部抵消，只剩哪两条边的差？']
  ),
  mc('MATH-DEEP-034', 'SX-K04', 'L3', 'R', 'Ch13·中线双半拼接面积',
    '在 $\\triangle ABC$ 中，总面积为 $40\\text{ cm}^2$，$D$ 是 $BC$ 的中点，$E$ 是 $AD$ 的中点，则阴影 $\\triangle BEC$ 的面积为（　　）',
    ['$10\\text{ cm}^2$', '$15\\text{ cm}^2$', '$20\\text{ cm}^2$', '$30\\text{ cm}^2$'],
    'C',
    ['把 $\\triangle BEC$ 沿着中线 $ED$ 拆成左半 $\\triangle BDE$ 和右半 $\\triangle CDE$ 两块。', '分别用两次切半法算出 $\\triangle BDE$ 和 $\\triangle CDE$ 各占总面积的几分之几。', '把左右两块面积相加即可得到 $\\triangle BEC$ 的面积。']
  ),
  mc('MATH-DEEP-035', 'SX-K04', 'L3', 'R', 'Ch13·中线三次切半链',
    '在 $\\triangle ABC$ 中，面积为 $48\\text{ cm}^2$，$D$ 是 $BC$ 中点，$E$ 是 $AD$ 中点，$F$ 是 $BE$ 中点，则 $\\triangle ABF$ 的面积是（　　）',
    ['$12\\text{ cm}^2$', '$8\\text{ cm}^2$', '$6\\text{ cm}^2$', '$4\\text{ cm}^2$'],
    'C',
    ['顺着中点顺序在草稿纸画出三次切半路线：$ABC \\to ABD \\to ABE \\to ABF$。', '每一步都通过中线把面积减半（除以 $2$）。', '核对一共经过了几次中点切半再连除。']
  ),
  fill('MATH-DEEP-036', 'SX-K04', 'L3', 'R', 'Ch13·中线周长差反求边',
    '在 $\\triangle ABC$ 中，$AD$ 是 $BC$ 边上的中线，已知 $AB = 11\\text{ cm}$，且 $\\triangle ABD$ 的周长比 $\\triangle ACD$ 的周长多 $4\\text{ cm}$，则 $AC$ 的长为________$\\text{cm}$．',
    ['7', '7cm'], '$7$',
    ['写出两周长之差：$C_{\\triangle ABD} - C_{\\triangle ACD} = AB - AC$。', '因为 $\\triangle ABD$ 周长更大，说明 $AB$ 比 $AC$ 长 $4\\text{ cm}$。', '用 $AB$ 减去周长差即可求出 $AC$。']
  ),

  /* --- SX-K05：三角形内角和 180° 与直角三角形两锐角互余（9 题） --- */
  mc('MATH-DEEP-037', 'SX-K05', 'L1', 'P', 'Ch13·外角与内角和基础计算',
    '在 $\\triangle ABC$ 中，$\\angle A = 46^\\circ$，$\\angle B = 68^\\circ$，则 $\\angle C$ 的度数是（　　）',
    ['$56^\\circ$', '$66^\\circ$', '$76^\\circ$', '$114^\\circ$'],
    'B',
    ['三角形三个内角的和恒等于 $180^\\circ$。', '先算出已知两个角的和，再用 $180^\\circ$ 减去这个和。', '做完把三个角加回来验证是否恰好等于 $180^\\circ$。']
  ),
  mc('MATH-DEEP-038', 'SX-K05', 'L1', 'R', 'Ch13·外角与直角三角形互余',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，若 $\\angle A = 37^\\circ$，则 $\\angle B$ 的度数是（　　）',
    ['$53^\\circ$', '$63^\\circ$', '$143^\\circ$', '$43^\\circ$'],
    'A',
    ['直角三角形的两个锐角互余，和等于 $90^\\circ$。', '用 $90^\\circ$ 减去已知锐角，注意退位计算。', '千万不要误用 $180^\\circ$ 直接减已知锐角。']
  ),
  mc('MATH-DEEP-039', 'SX-K05', 'L1', 'R', 'Ch13·三边与内角分类红绿灯',
    '在 $\\triangle ABC$ 中，已知 $\\angle A = 25^\\circ$，$\\angle B = 45^\\circ$，则 $\\triangle ABC$ 按角分类是（　　）',
    ['锐角三角形', '直角三角形', '钝角三角形', '无法确定'],
    'C',
    ['切忌看到两个已知角是锐角就直接判锐角三角形！', '先用 $180^\\circ$ 减去两已知角之和算出第三个角。', '根据最大角与 $90^\\circ$ 的大小关系确定类别。']
  ),
  mc('MATH-DEEP-040', 'SX-K05', 'L2', 'R', 'Ch13·外角与内角比例设元',
    '在 $\\triangle ABC$ 中，$\\angle A : \\angle B : \\angle C = 2 : 3 : 4$，则最大内角 $\\angle C$ 的度数为（　　）',
    ['$40^\\circ$', '$60^\\circ$', '$80^\\circ$', '$90^\\circ$'],
    'C',
    ['按比例设 $\\angle A = 2x$，$\\angle B = 3x$，$\\angle C = 4x$。', '代入内角和 $2x + 3x + 4x = 180^\\circ$ 求出每份 $x$ 的度数。', '审清题干求的是最大角，再乘对应的份数。']
  ),
  mc('MATH-DEEP-041', 'SX-K05', 'L2', 'R', 'Ch13·外角与互余判定直角三角形',
    '下列条件中，**不能**判定 $\\triangle ABC$ 是直角三角形的是（　　）',
    ['$\\angle A + \\angle B = \\angle C$', '$\\angle A = 90^\\circ - \\angle B$', '$\\angle A : \\angle B : \\angle C = 1 : 2 : 3$', '$\\angle A : \\angle B : \\angle C = 2 : 3 : 4$'],
    'D',
    ['回忆判定直角三角形的关键：看能否推出有一个内角等于 $90^\\circ$ 或两角互余。', '对每一项结合内角和 $180^\\circ$ 算出最大角。', '挑出最大角不等于 $90^\\circ$ 的那一项。']
  ),
  fill('MATH-DEEP-042', 'SX-K05', 'L2', 'F', 'Ch13·内角平分线导角填空',
    '在 $\\triangle ABC$ 中，$\\angle B = 44^\\circ$，$\\angle C = 76^\\circ$，$AD$ 是 $\\angle BAC$ 的平分线，则 $\\angle CAD$ 的度数是________$^\\circ$．',
    ['30', '30°'], '$30$',
    ['第一步先用 $180^\\circ$ 减去 $\\angle B$ 和 $\\angle C$，求出整角 $\\angle BAC$。', '第二步利用角平分线把整角平均分成两半。', '把算出的度数乘以 $2$ 再加上另外两角复核是否等于 $180^\\circ$。']
  ),
  mc('MATH-DEEP-043', 'SX-K05', 'L3', 'R', 'Ch13·内角平分线交角模型',
    '在 $\\triangle ABC$ 中，$\\angle A = 64^\\circ$，$BO$、$CO$ 分别平分 $\\angle ABC$ 和 $\\angle ACB$ 且交于点 $O$，则 $\\angle BOC$ 的度数为（　　）',
    ['$112^\\circ$', '$122^\\circ$', '$128^\\circ$', '$116^\\circ$'],
    'B',
    ['先用 $180^\\circ - \\angle A$ 整体求出 $\\angle ABC + \\angle ACB$ 的和，不必拆开求单个角。', '因为 $BO, CO$ 是角平分线，所以 $\\angle OBC + \\angle OCB$ 恰好是上面整和的一半。', '在 $\\triangle OBC$ 中用 $180^\\circ$ 减去这个半和即得 $\\angle BOC$（或直接验模型 $90^\\circ + \\frac{1}{2}\\angle A$）。']
  ),
  mc('MATH-DEEP-044', 'SX-K05', 'L3', 'R', 'Ch13·内角平分线与高夹角',
    '在 $\\triangle ABC$ 中，$\\angle B = 72^\\circ$，$\\angle C = 38^\\circ$，$AD$ 是 $BC$ 边上的高，$AE$ 是 $\\angle BAC$ 的平分线，则 $\\angle DAE$ 的度数为（　　）',
    ['$15^\\circ$', '$17^\\circ$', '$19^\\circ$', '$21^\\circ$'],
    'B',
    ['在草稿纸画简图：先求整角 $\\angle BAC$，再除以 $2$ 得角平分线半角 $\\angle BAE$。', '再在 $\\text{Rt}\\triangle ABD$ 中利用互余求出 $\\angle BAD = 90^\\circ - \\angle B$。', '两角相减 $|\\angle BAE - \\angle BAD|$ 即为夹角 $\\angle DAE$。']
  ),
  fill('MATH-DEEP-045', 'SX-K05', 'L3', 'R', 'Ch13·双内角平分线逆求顶角',
    '在 $\\triangle ABC$ 中，$BO$、$CO$ 分别平分 $\\angle ABC$ 和 $\\angle ACB$ 且交于点 $O$，若 $\\angle BOC = 115^\\circ$，则 $\\angle A$ 的度数是________$^\\circ$．',
    ['50', '50°'], '$50$',
    ['在 $\\triangle OBC$ 中先算出 $\\angle OBC + \\angle OCB = 180^\\circ - \\angle BOC$。', '把两半角之和乘以 $2$ 得到 $\\angle ABC + \\angle ACB$。', '再用 $180^\\circ$ 减去 $\\angle ABC + \\angle ACB$ 即可求得 $\\angle A$。']
  ),

  /* --- SX-K06：三角形外角定理与直角邻补角防串角（9 题） --- */
  mc('MATH-DEEP-046', 'SX-K06', 'L1', 'P', 'Ch13·外角定理直用',
    '在 $\\triangle ABC$ 中，延长 $BC$ 到点 $D$，若 $\\angle A = 54^\\circ$，$\\angle B = 63^\\circ$，则外角 $\\angle ACD$ 的度数是（　　）',
    ['$63^\\circ$', '$107^\\circ$', '$117^\\circ$', '$127^\\circ$'],
    'C',
    ['三角形的外角等于与它不相邻的两个内角的和。', '在简图上标出外角 $\\angle ACD$，确认 $\\angle A$ 和 $\\angle B$ 正好是不相邻两内角。', '直接把这两个内角相加，注意进位验算。']
  ),
  mc('MATH-DEEP-047', 'SX-K06', 'L1', 'R', 'Ch13·外角概念红绿灯',
    '关于三角形的外角，下列说法**正确**的是（　　）',
    ['三角形的一个外角一定大于它的任意一个内角', '三角形的一个外角等于它的两个内角之和', '三角形的一个外角大于与它不相邻的任意一个内角', '一个三角形共有 $3$ 个外角'],
    'C',
    ['死盯“不相邻”三个关键词：钝角旁边的锐外角比相邻钝内角还小。', '回忆外角定理的完整严密表述，不可漏关键限定词。', '每个顶点处有两个互为对顶角的外角，想想整个三角形共有几个外角。']
  ),
  mc('MATH-DEEP-048', 'SX-K06', 'L1', 'P', 'Ch13·外角反求内角',
    '已知 $\\triangle ABC$ 的外角 $\\angle ACD = 124^\\circ$，且 $\\angle A = 48^\\circ$，则 $\\angle B$ 的度数是（　　）',
    ['$56^\\circ$', '$66^\\circ$', '$76^\\circ$', '$86^\\circ$'],
    'C',
    ['写出外角等式：$\\angle ACD = \\angle A + \\angle B$。', '移项得 $\\angle B = \\angle ACD - \\angle A$，不必绕路先求 $\\angle ACB$。', '算完把 $\\angle A + \\angle B$ 加回验证是否等于 $124^\\circ$。']
  ),
  mc('MATH-DEEP-049', 'SX-K06', 'L2', 'R', 'Ch13·外角直角防串角',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle B = 28^\\circ$，点 $D$ 在 $AC$ 上，$DE \\perp AB$ 于点 $E$，则钝角 $\\angle CDE$ 的度数为（　　）',
    ['$118^\\circ$', '$128^\\circ$', '$142^\\circ$', '$152^\\circ$'],
    'D',
    ['先由 $\\text{Rt}\\triangle ABC$ 互余算出 $\\angle A$，再在 $\\text{Rt}\\triangle ADE$ 中算出 $\\angle ADE$。', '求邻补角 $\\angle CDE$ 首选平角直接减：$180^\\circ - \\angle ADE$。', '再用外角定理 $\\angle A + 90^\\circ$ 交叉复核，严防误算成 $90^\\circ + \\angle B$！']
  ),
  mc('MATH-DEEP-050', 'SX-K06', 'L2', 'R', 'Ch13·外角结合平行线导角',
    '将一副三角板如图叠放（含 $45^\\circ$ 与 $30^\\circ$ 角），若斜边互相平行，其中一个角是 $45^\\circ$、另一不相邻内角是 $30^\\circ$，则对应的外角度数为（　　）',
    ['$60^\\circ$', '$75^\\circ$', '$90^\\circ$', '$105^\\circ$'],
    'B',
    ['把三角板重叠处抽象成一个小三角形。', '识别出所求角正是该三角形的一个外角。', '直接把与它不相邻的两个已知内角相加即可。']
  ),
  fill('MATH-DEEP-051', 'SX-K06', 'L2', 'F', 'Ch13·外角直角防串角填空',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle B = 35^\\circ$，点 $D$ 在 $AC$ 上，$DE \\perp AB$ 于点 $E$，则 $\\angle CDE$ 的度数为________$^\\circ$．',
    ['145', '145°'], '$145$',
    ['先求出 $\\angle A = 90^\\circ - \\angle B$，再求出 $\\angle ADE$。', '用平角 $180^\\circ - \\angle ADE$ 算出 $\\angle CDE$。', '用外角 $\\angle A + \\angle AED$ 做二次验算，确保两法结果一致！']
  ),
  mc('MATH-DEEP-052', 'SX-K06', 'L3', 'R', 'Ch13·外角飞镖凹角模型',
    '在凹四边形（飞镖型）$ABCD$ 中，已知三个尖角分别为 $\\angle A = 38^\\circ$，$\\angle B = 27^\\circ$，$\\angle C = 35^\\circ$，则凹角 $\\angle BDC$ 的度数为（　　）',
    ['$90^\\circ$', '$100^\\circ$', '$110^\\circ$', '$80^\\circ$'],
    'B',
    ['延长 $BD$ 交 $AC$ 于点 $E$，把飞镖拆成上下两个普通三角形。', '先对上方三角形用外角定理，再对下方三角形用外角定理。', '归纳结论：飞镖凹角等于三个尖角之和。']
  ),
  mc('MATH-DEEP-053', 'SX-K06', 'L3', 'R', 'Ch13·外角与内角平分线综合',
    '在 $\\triangle ABC$ 中，$\\angle A = 50^\\circ$，$BD$ 平分 $\\angle ABC$，$CD$ 平分外角 $\\angle ACE$，两平分线交于点 $D$，则 $\\angle D$ 的度数为（　　）',
    ['$25^\\circ$', '$30^\\circ$', '$40^\\circ$', '$50^\\circ$'],
    'A',
    ['在 $\\triangle ABC$ 中写出外角关系：$\\angle ACE = \\angle A + \\angle ABC$。', '在 $\\triangle BCD$ 中写出外角关系：$\\angle DCE = \\angle D + \\angle DBC$。', '利用 $\\angle DCE = \\frac{1}{2}\\angle ACE$ 和 $\\angle DBC = \\frac{1}{2}\\angle ABC$ 两式消元，看 $\\angle D$ 与 $\\angle A$ 的倍数关系。']
  ),
  fill('MATH-DEEP-054', 'SX-K06', 'L3', 'R', 'Ch13·外角比值求内角',
    '已知 $\\triangle ABC$ 的三个外角之比为 $2 : 3 : 4$，则该三角形中**最大**的内角度数为________$^\\circ$．',
    ['100', '100°'], '$100$',
    ['三角形的三个外角（每个顶点取一个）之和恒等于 $360^\\circ$。', '先按 $2 : 3 : 4$ 求出最小的那个外角度数（因为外角越小，它相邻的内角就越大！）。', '用 $180^\\circ$ 减去最小外角即可得到最大内角。']
  ),

  /* ==================== 第十四章 全等三角形（54 题：MATH-DEEP-055 ~ MATH-DEEP-108） ==================== */

  /* --- SX-K07：全等图形、对应顶点顺序与对应边角相等（9 题） --- */
  mc('MATH-DEEP-055', 'SX-K07', 'L1', 'P', 'Ch14·全等图形概念红绿灯',
    '关于全等三角形，下列说法**正确**的是（　　）',
    ['面积相等的两个三角形一定全等', '周长相等的两个三角形一定全等', '能够完全重合的两个三角形全等', '形状相同的两个三角形一定全等'],
    'C',
    ['回忆课本中全等三角形的严格定义：形状和大小必须同时完全一样。', '思考“面积相等”或“形状相同（放大缩小）”是否一定能完全重合。', '对照定义筛出唯一严密的表述。']
  ),
  mc('MATH-DEEP-056', 'SX-K07', 'L1', 'F', 'Ch14·全等对应边字母顺位',
    '已知 $\\triangle ABC \\cong \\triangle FED$，则边 $BC$ 的对应边是（　　）',
    ['$ED$', '$FE$', '$FD$', '$DE$ 与 $FE$ 都可以'],
    'A',
    ['写有全等符号 $\\cong$ 时，字母顺序已经锁死了对应顶点。', '按位置 $1, 2, 3$ 逐位配对：第 $2$ 位和第 $3$ 位连成的边对应右边哪两个字母？', '严禁按字母表习惯随手乱配，必须严格对号入座。']
  ),
  mc('MATH-DEEP-057', 'SX-K07', 'L1', 'P', 'Ch14·全等对应角直读',
    '已知 $\\triangle ABC \\cong \\triangle DEF$，若 $\\angle A = 52^\\circ$，$\\angle B = 68^\\circ$，则 $\\angle F$ 的度数为（　　）',
    ['$52^\\circ$', '$68^\\circ$', '$70^\\circ$', '$60^\\circ$'],
    'D',
    ['先按全等字母顺序找出 $\\angle F$ 对应原三角形里的哪一个角。', '在 $\\triangle ABC$ 中用内角和 $180^\\circ$ 算出 $\\angle C$ 的度数。', '利用全等三角形对应角相等直接得出结论。']
  ),
  mc('MATH-DEEP-058', 'SX-K07', 'L2', 'R', 'Ch14·全等周长与边长计算',
    '已知 $\\triangle ABC \\cong \\triangle DEF$，且 $\\triangle ABC$ 的周长为 $26\\text{ cm}$，$AB = 7\\text{ cm}$，$EF = 11\\text{ cm}$，则边 $DF$ 的长为（　　）',
    ['$8\\text{ cm}$', '$9\\text{ cm}$', '$10\\text{ cm}$', '$11\\text{ cm}$'],
    'A',
    ['全等三角形的周长相等，且对应边 $DE = AB$。', '把已知的两条边统一搬到 $\\triangle DEF$ 中。', '用周长减去其中两条边长即可求出第三条边 $DF$。']
  ),
  mc('MATH-DEEP-059', 'SX-K07', 'L2', 'F', 'Ch14·全等平移重合求线段',
    '已知 $\\triangle ABC \\cong \\triangle DEF$，点 $B, E, C, F$ 在同一直线上，若 $BF = 13\\text{ cm}$，$EC = 5\\text{ cm}$，则 $BE$ 的长为（　　）',
    ['$3\\text{ cm}$', '$4\\text{ cm}$', '$5\\text{ cm}$', '$8\\text{ cm}$'],
    'B',
    ['由全等得 $BC = EF$，两边同时减去中间公共段 $EC$，可得 $BE = CF$。', '观察整条线段 $BF = BE + EC + CF$。', '用 $BF$ 减去 $EC$ 后再平均分成两段即可求得 $BE$。']
  ),
  fill('MATH-DEEP-060', 'SX-K07', 'L2', 'F', 'Ch14·全等对应角求角度',
    '已知 $\\triangle ABC \\cong \\triangle DEF$，$\\angle A = 48^\\circ$，$\\angle E = 73^\\circ$，则 $\\angle C$ 的度数是________$^\\circ$．',
    ['59', '59°'], '$59$',
    ['按字母顺位对应：$\\angle B$ 与 $\\angle E$ 是对应角，故 $\\angle B = \\angle E$。', '在 $\\triangle ABC$ 中利用三角形内角和 $180^\\circ$ 求出 $\\angle C$。', '把三个内角加回验证是否等于 $180^\\circ$。']
  ),
  mc('MATH-DEEP-061', 'SX-K07', 'L3', 'R', 'Ch14·全等无符号分类对应',
    '已知 $\\triangle ABC$ 的三边长为 $5, 7, 9$，若 $\\triangle DEF$ 与 $\\triangle ABC$ 全等，且 $DE = 5$，$EF = 2x - 1$，则 $x$ 的值可能是（　　）',
    ['仅 $4$', '仅 $5$', '$4$ 或 $5$', '$3$ 或 $4$'],
    'C',
    ['注意题干写的是汉字“全等”而没有用全等符号 $\\cong$，对应顶点顺序尚未锁死！', '已知 $DE = 5$ 已经对应边长 $5$，那么 $EF$ 可以对应剩下的哪两条边？', '分两种情况分别列一元一次方程求解 $x$。']
  ),
  mc('MATH-DEEP-062', 'SX-K07', 'L3', 'R', 'Ch14·全等旋转导角',
    '将 $\\triangle ABC$ 绕点 $A$ 旋转得到 $\\triangle ADE$（即 $\\triangle ABC \\cong \\triangle ADE$），若 $\\angle BAC = 55^\\circ$，$\\angle DAC = 20^\\circ$（点 $D$ 在 $\\angle BAC$ 内部），则 $\\angle BAE$ 的度数为（　　）',
    ['$75^\\circ$', '$110^\\circ$', '$95^\\circ$', '$90^\\circ$'],
    'D',
    ['在草稿纸画简图：旋转前后全等，故 $\\angle DAE = \\angle BAC$。', '看清点 $D$ 在 $\\angle BAC$ 内部时，公共重叠角是 $\\angle DAC$。', '整个大角 $\\angle BAE = \\angle BAC + \\angle DAE - \\angle DAC$。']
  ),
  fill('MATH-DEEP-063', 'SX-K07', 'L3', 'R', 'Ch14·全等折叠对应边求和',
    '已知 $\\triangle ABD \\cong \\triangle CBD$，若 $AB = 6\\text{ cm}$，$AD = 4\\text{ cm}$，则四边形 $ABCD$ 的周长为________$\\text{cm}$．',
    ['20', '20cm'], '$20$',
    ['由全等对应边相等可得 $CB = AB$ 且 $CD = AD$。', '注意公共边 $BD$ 在四边形内部，不算在四边形的外圈周长里！', '把外圈四条边 $AB + BC + CD + DA$ 相加即可。']
  ),

  /* --- SX-K08：全等判定 SSS 与 SAS 及边角边排坑规范（9 题） --- */
  mc('MATH-DEEP-064', 'SX-K08', 'L1', 'P', 'Ch14·全等SSS判定识别',
    '在四边形 $ABCD$ 中，已知 $AB = CD$，$AD = CB$，连接对角线 $AC$ 判定 $\\triangle ABC \\cong \\triangle CDA$ 的直接依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{AAS}$'],
    'A',
    ['除了题干明给的两组边相等，两三角形共用哪一条隐含公共边？', '数一数一共凑齐了哪三类相等条件（几组边、几组角）。', '对应写出全等判定定理简称。']
  ),
  mc('MATH-DEEP-065', 'SX-K08', 'L1', 'R', 'Ch14·全等SAS夹角红绿灯',
    '在 $\\triangle ABC$ 和 $\\triangle DEF$ 中，已知 $AB = DE$，$BC = EF$，要直接用 $\\text{SAS}$ 判定 $\\triangle ABC \\cong \\triangle DEF$，必须补充的条件是（　　）',
    ['$\\angle A = \\angle D$', '$\\angle C = \\angle F$', '$\\angle B = \\angle E$', '$AC = DF$'],
    'C',
    ['画简图标出相等的两边 $AB$ 与 $BC$。', '找出正好夹在这两条边正中间的顶点角是哪一个。', '确保补充的角位于两等边之间，而不是两边的对角。']
  ),
  mc('MATH-DEEP-066', 'SX-K08', 'L1', 'R', 'Ch14·全等SAS反例排雷',
    '在 $\\triangle ABC$ 和 $\\triangle DEF$ 中，已知 $AB = DE$，$AC = DF$，若补充下列一个条件，仍**不能**判定 $\\triangle ABC \\cong \\triangle DEF$ 的是（　　）',
    ['$BC = EF$', '$\\angle A = \\angle D$', '$\\angle B = \\angle E$', '$\\angle A = \\angle D = 90^\\circ$'],
    'C',
    ['先找出已知两边 $AB, AC$ 的夹角是哪一个顶点。', '逐项检查补充条件后分别构成哪种合法判定。', '挑出给出“两边及其中一边的对角”的那一个陷阱选项。']
  ),
  mc('MATH-DEEP-067', 'SX-K08', 'L2', 'R', 'Ch14·全等SAS对顶角模型',
    '线段 $AC$ 与 $BD$ 相交于点 $O$，若 $OA = OC$，$OB = OD$，则判定 $\\triangle AOB \\cong \\triangle COD$ 的依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{HL}$'],
    'B',
    ['两条相交线段在交点 $O$ 处天然形成一对相等的对顶角。', '检查这对对顶角是否正好夹在已知的两组相等线段之间。', '对号入座确定正确的判定依据。']
  ),
  mc('MATH-DEEP-068', 'SX-K08', 'L2', 'F', 'Ch14·全等SAS规范大括号',
    '在 $\\triangle ABE$ 和 $\\triangle ACD$ 中证明 $\\triangle ABE \\cong \\triangle ACD\\ (\\text{SAS})$，大括号里最规范的书写顺序是（　　）',
    ['$AB = AC,\\ AE = AD,\\ \\angle A = \\angle A$', '$\\angle A = \\angle A,\\ AB = AC,\\ AE = AD$', '$AB = AC,\\ \\angle A = \\angle A,\\ AE = AD$', '$AB = AD,\\ \\angle B = \\angle C,\\ AE = AC$'],
    'C',
    ['回忆 $\\text{SAS}$ 大括号的竖排规范：夹角应放在哪一行？', '检查对应边是否与 $\\triangle ABE$ 和 $\\triangle ACD$ 的字母顺位一致。', '按“边—夹角—边”选出最规范的写法。']
  ),
  fill('MATH-DEEP-069', 'SX-K08', 'L2', 'F', 'Ch14·全等SAS求对应角',
    '在 $\\triangle ABC$ 和 $\\triangle ADE$ 中，$AB = AD$，$AC = AE$，$\\angle BAC = \\angle DAE$，若 $\\angle B = 54^\\circ$，$\\angle C = 61^\\circ$，则 $\\angle D$ 的度数为________$^\\circ$．',
    ['54', '54°'], '$54$',
    ['先检验两边及其夹角是否对应相等，判断哪两个三角形全等。', '按全等顶点对应关系，找出与 $\\angle D$ 对应的角。', '直接读出对应角的度数即可，勿被多余角度干扰。']
  ),
  mc('MATH-DEEP-070', 'SX-K08', 'L3', 'R', 'Ch14·全等公共角加减SAS',
    '点 $D, E$ 分别在边外侧满足 $AB = AC$，$AD = AE$，且 $\\angle BAD = \\angle CAE$，连接 $BD, CE$，则判定 $\\triangle ABD \\cong \\triangle ACE$ 或加公共角后 $\\triangle ABE \\cong \\triangle ACD$ 的关键依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{AAS}$'],
    'B',
    ['核对已知条件中有几组边相等、几组角相等。', '通过等角同加或同减公共角，得到两边正中间的夹角相等。', '结合两边和夹角确定判定依据。']
  ),
  mc('MATH-DEEP-071', 'SX-K08', 'L3', 'R', 'Ch14·全等SSS尺规作角原理',
    '用尺规作一个角等于已知角（在已知角两边截取等长半径画弧，再量取弦长在另一侧画弧交于一点），该作图法保证两角相等的核心全等判定依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{HL}$'],
    'A',
    ['追踪圆规一共量取了几组相等的线段长度。', '第一弧保证两组半径边相等，第二弧保证第三条对边（弦长）相等。', '三组边分别相等对应哪一条判定定理？']
  ),
  fill('MATH-DEEP-072', 'SX-K08', 'L3', 'R', 'Ch14·全等SAS中点倍长求长',
    '在 $\\triangle ABC$ 中，$D$ 是 $BC$ 中点，延长 $AD$ 到点 $E$ 使 $DE = AD$，连接 $CE$。若 $AB = 9\\text{ cm}$，则 $CE$ 的长为________$\\text{cm}$．',
    ['9', '9cm'], '$9$',
    ['在草稿纸画图，标出 $BD = CD$、$AD = ED$ 以及交点 $D$ 处的对顶角。', '用两边及夹角证明 $\\triangle ABD \\cong \\triangle ECD$。', '利用全等三角形对应边相等得出 $CE$ 的长度。']
  ),

  /* --- SX-K09：全等判定 ASA 与 AAS 辨析及伪判定排雷（9 题） --- */
  mc('MATH-DEEP-073', 'SX-K09', 'L1', 'R', 'Ch14·全等ASA直认',
    '在 $\\triangle ABC$ 和 $\\triangle DEF$ 中，已知 $\\angle B = \\angle E$，$BC = EF$，$\\angle C = \\angle F$，则判定 $\\triangle ABC \\cong \\triangle DEF$ 的依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{AAS}$'],
    'C',
    ['在简图上给两个已知角涂色，再看已知边 $BC$ 的位置。', '观察边 $BC$ 是否正好连接并夹在 $\\angle B$ 和 $\\angle C$ 之间。', '夹边对应“角边角”，非夹边对应“角角边”。']
  ),
  mc('MATH-DEEP-074', 'SX-K09', 'L1', 'R', 'Ch14·全等AAS直认',
    '在 $\\triangle PQR$ 和 $\\triangle XYZ$ 中，已知 $\\angle P = \\angle X$，$\\angle Q = \\angle Y$，$PR = XZ$，则判定两三角形全等的依据是（　　）',
    ['$\\text{ASA}$', '$\\text{AAS}$', '$\\text{SAS}$', '$\\text{SSS}$'],
    'B',
    ['画简图标出 $\\angle P$ 和 $\\angle Q$，找出它们的夹边是哪一条线段。', '比较给定边 $PR$ 与夹边 $PQ$ 是否为同一条边。', '边不在两已知角中间而是其中一个角的对边，对应哪条判定？']
  ),
  mc('MATH-DEEP-075', 'SX-K09', 'L1', 'R', 'Ch14·全等伪判定红绿灯',
    '下列条件中，**不能**判定两个三角形全等的是（　　）',
    ['三边分别相等', '两边及其夹角分别相等', '两角及其夹边分别相等', '三个角分别相等'],
    'D',
    ['回忆全等三角形判定必须至少包含几组边相等来锁住图形大小。', '想象一下教室里的大三角板和手里的小三角板，它们的三个角有什么关系？', '挑出无法锁死大小的伪判定条件。']
  ),
  mc('MATH-DEEP-076', 'SX-K09', 'L2', 'R', 'Ch14·全等开放补条件',
    '在 $\\triangle ABC$ 和 $\\triangle DEF$ 中，已知 $\\angle A = \\angle D$，$\\angle B = \\angle E$，若要使判定依据恰好为 $\\text{ASA}$，应补充的条件是（　　）',
    ['$AB = DE$', '$BC = EF$', '$AC = DF$', '$\\angle C = \\angle F$'],
    'A',
    ['审清题目指定要求用“角边角”判定，而不是“角角边”。', '找出连接已知顶点 $A, B$ 的那条夹边。', '确认只补角无法判定全等，非夹边则对应另一种判定。']
  ),
  mc('MATH-DEEP-077', 'SX-K09', 'L2', 'R', 'Ch14·全等玻璃碎块还原',
    '小明不小心把一块三角形玻璃摔成三块，其中一块完整保留了两个角和它们所夹的那一条边，他带这一块去玻璃店就能配出完全一样的玻璃，依据的全等判定是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{HL}$'],
    'C',
    ['提炼题干关键信息：“两个角”以及“它们所夹的那一条边”。', '把文字条件翻译成字母顺序（角—边—角）。', '对应选出唯一的判定依据。']
  ),
  fill('MATH-DEEP-078', 'SX-K09', 'L2', 'F', 'Ch14·全等AAS公共边求长',
    '在四边形 $ABCD$ 中，已知 $\\angle B = \\angle D$，$\\angle BAC = \\angle DAC$，若 $BC = 7.5\\text{ cm}$，则 $DC$ 的长为________$\\text{cm}$．',
    ['7.5', '15/2', '7.5cm'], '$7.5$',
    ['在 $\\triangle ABC$ 和 $\\triangle ADC$ 中找出共用的一条隐含公共边 $AC$。', '结合已知的两组角和公共边，判断两三角形全等。', '由全等三角形对应边相等直接读出 $DC$ 的长度。']
  ),
  mc('MATH-DEEP-079', 'SX-K09', 'L3', 'R', 'Ch14·全等错位对边陷阱',
    '在 $\\triangle ABC$ 和 $\\triangle DEF$ 中，已知 $\\angle A = \\angle D = 40^\\circ$，$\\angle B = \\angle E = 65^\\circ$，补充下列哪一个条件**不能**保证 $\\triangle ABC \\cong \\triangle DEF$？（　　）',
    ['$AB = DE$', '$BC = EF$', '$AC = DF$', '$BC = DF$'],
    'D',
    ['注意“角角边”要求相等的边必须是“同一组等角”的对边！', '在 $\\triangle ABC$ 中 $BC$ 是 $\\angle A$ 的对边，在 $\\triangle DEF$ 中 $DF$ 是哪个角的对边？', '检查两个不同度数的角所对的边相等时，两三角形是否还能全等。']
  ),
  mc('MATH-DEEP-080', 'SX-K09', 'L3', 'R', 'Ch14·全等一线三垂直导角',
    '在 $\\triangle ABC$ 中，$\\angle ACB = 90^\\circ$，$AC = BC$，过点 $C$ 作直线 $l$，分别过 $A, B$ 向 $l$ 作垂线 $AD \\perp l$、$BE \\perp l$，垂足为 $D, E$。判定 $\\triangle ADC \\cong \\triangle CEB$ 的依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{AAS}$'],
    'D',
    ['由垂直得两个 $90^\\circ$ 直角，再由平角 $180^\\circ$ 减 $90^\\circ$ 推出同角的余角相等：$\\angle ACD = \\angle CBE$。', '数清已得到的条件：两组等角加上斜边 $AC = BC$（它是直角的对边）。', '两角及其中一角的对边对应相等，选出相应依据。']
  ),
  fill('MATH-DEEP-081', 'SX-K09', 'L3', 'R', 'Ch14·全等一线三垂直求段长',
    '承接一线三垂直模型：在 $\\triangle ABC$ 中，$\\angle ACB = 90^\\circ$，$AC = BC$，过 $C$ 在三角形外部作直线 $l$，$AD \\perp l$ 于 $D$，$BE \\perp l$ 于 $E$。若 $AD = 5\\text{ cm}$，$BE = 3\\text{ cm}$，则线段 $DE$ 的长为________$\\text{cm}$．',
    ['8', '8cm'], '$8$',
    ['先用同角的余角相等证出 $\\triangle ADC \\cong \\triangle CEB$。', '由全等搬运对应直角边：$CD = BE$，$CE = AD$。', '因为直线 $l$ 在三角形外部，点 $C$ 落在线段 $DE$ 之间，故 $DE = CD + CE$。']
  ),

  /* --- SX-K10：公共边角加减、平行线导角与直角三角形 HL（9 题） --- */
  mc('MATH-DEEP-082', 'SX-K10', 'L1', 'P', 'Ch14·全等HL直认',
    '在 $\\text{Rt}\\triangle ABC$ 和 $\\text{Rt}\\triangle DEF$ 中，$\\angle C = \\angle F = 90^\\circ$，已知斜边 $AB = DE$，直角边 $BC = EF$，判定两直角三角形全等的简捷依据是（　　）',
    ['$\\text{HL}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{SSS}$'],
    'A',
    ['先确认两个三角形都是直角三角形。', '核对给出的两条边分别是一组斜边（$90^\\circ$ 对边）和一组直角边。', '回忆直角三角形专属的双条件判定通道。']
  ),
  mc('MATH-DEEP-083', 'SX-K10', 'L1', 'R', 'Ch14·全等平行线导角红绿灯',
    '在证明两三角形全等时，题干给出条件 $AB \\parallel DE$，由此可以**直接**推出的结论是（　　）',
    ['$AB = DE$', '两三角形周长相等', '$AB \\perp DE$', '同位角或内错角相等'],
    'D',
    ['严禁把平行符号 $\\parallel$ 偷换成长度相等符号 $=$！', '平行线像两条铁轨，方向相同但长短可以不一样。', '回忆看见平行线立刻画“F 字”或“Z 字”能推出什么关系。']
  ),
  mc('MATH-DEEP-084', 'SX-K10', 'L1', 'R', 'Ch14·全等防伪HL辨析',
    '在 $\\text{Rt}\\triangle ABC$ 和 $\\text{Rt}\\triangle DEF$ 中，$\\angle C = \\angle F = 90^\\circ$，已知 $AC = DF$，$BC = EF$，则判定这两个直角三角形全等的正确依据是（　　）',
    ['$\\text{HL}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{AAS}$'],
    'B',
    ['先看清楚已知的 $AC, BC$ 是两条直角边还是含斜边。', '直角 $\\angle C = 90^\\circ$ 正好夹在两条直角边 $AC$ 和 $BC$ 中间。', '未用到斜边相等时，切忌机械套用直角专属判定！']
  ),
  mc('MATH-DEEP-085', 'SX-K10', 'L2', 'R', 'Ch14·全等加公共段证明',
    '点 $B, E, C, F$ 依次在同一直线上，已知 $BE = CF$，$AB = DE$，$AC = DF$，欲证 $\\triangle ABC \\cong \\triangle DEF$，在进大括号前必须先做的一步加工是（　　）',
    ['直接把 $BE = CF$ 写进大括号', '两边同加公共段 $EC$ 得到 $BC = EF$', '直接写出 $AB \\parallel DE$', '两边同减 $EC$ 得到 $BC = EF$'],
    'B',
    ['检查 $BE$ 和 $CF$ 是不是 $\\triangle ABC$ 和 $\\triangle DEF$ 的完整边。', '在直线上按 $B-E-C-F$ 标出四点顺序，看怎样把半截拼成整边 $BC$ 和 $EF$。', '写出规范的“等量加等量，和相等”加工步。']
  ),
  mc('MATH-DEEP-086', 'SX-K10', 'L2', 'R', 'Ch14·全等HL条件筛选',
    '在 $\\text{Rt}\\triangle ABC$ 和 $\\text{Rt}\\triangle DEF$ 中，$\\angle C = \\angle F = 90^\\circ$，若已有 $AC = DF$，再添加下列哪一个条件**不能**判定它们全等？（　　）',
    ['$AB = DE$', '$BC = EF$', '$\\angle B = \\angle E$', '$\\angle A + \\angle B = 90^\\circ$'],
    'D',
    ['把四个选项逐一代入直角三角形里检查分别构成哪种判定。', '思考在任意直角三角形中，两锐角之和等于 $90^\\circ$ 是不是本来就成立的废话条件？', '找出没有提供任何新尺寸信息的那一项。']
  ),
  fill('MATH-DEEP-087', 'SX-K10', 'L2', 'F', 'Ch14·全等公共斜边HL求角',
    '在四边形 $ABCD$ 中，$\\angle B = \\angle D = 90^\\circ$，$AB = AD$，若 $\\angle BAC = 34^\\circ$，则 $\\angle ACD$ 的度数为________$^\\circ$．',
    ['56', '56°'], '$56$',
    ['在 $\\text{Rt}\\triangle ABC$ 和 $\\text{Rt}\\triangle ADC$ 中找到公共斜边 $AC$ 和相等直角边 $AB = AD$。', '用 $\\text{HL}$ 证明两直角三角形全等，推出 $\\angle DAC = \\angle BAC$。', '在 $\\text{Rt}\\triangle ADC$ 中用两锐角互余求出 $\\angle ACD$。']
  ),
  mc('MATH-DEEP-088', 'SX-K10', 'L3', 'R', 'Ch14·全等减公共段配平行导角',
    '点 $A, E, F, D$ 依次在同一直线上，点 $B, C$ 在直线 $AD$ 两侧，已知 $AF = DE$，$AB \\parallel CD$，$\\angle B = \\angle C$，则加工出 $AE = DF$ 与 $\\angle A = \\angle D$ 后，判定 $\\triangle ABE \\cong \\triangle DCF$ 的依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{AAS}$'],
    'D',
    ['在草稿纸画出图形：由 $AF - EF = DE - EF$ 得 $AE = DF$，由平行内错角得 $\\angle A = \\angle D$。', '标出已凑齐的三项条件：$\\angle B = \\angle C$、$\\angle A = \\angle D$、$AE = DF$。', '看边 $AE$ 是否夹在 $\\angle A$ 和 $\\angle B$ 之间，从而区分夹边与对边。']
  ),
  mc('MATH-DEEP-089', 'SX-K10', 'L3', 'R', 'Ch14·全等直角双条件判定',
    '判定两个直角三角形全等的方法共有几种？（　　）',
    ['只有 $\\text{HL}$ 这 $1$ 种', '$3$ 种', '$4$ 种', '$5$ 种（$\\text{SSS},\\ \\text{SAS},\\ \\text{ASA},\\ \\text{AAS},\\ \\text{HL}$ 全部适用）'],
    'D',
    ['直角三角形首先是三角形，一般三角形能用的判定它能不能用？', '再加上直角三角形独有的斜边直角边判定，一共是几种？', '破除“直角三角形只能用 $\\text{HL}$”的常见误区。']
  ),
  fill('MATH-DEEP-090', 'SX-K10', 'L3', 'R', 'Ch14·全等减公共段求长度',
    '点 $A, D, C, F$ 依次在同一直线上，$AB \\parallel DE$，$\\angle B = \\angle E$，$AC = DF$，若 $AF = 14\\text{ cm}$，$CD = 4\\text{ cm}$，则 $AD$ 的长为________$\\text{cm}$．',
    ['5', '5cm'], '$5$',
    ['由 $AC = DF$ 两边同减中间公共段 $DC$，立得 $AD = CF$。', '观察整条直线段 $AF = AD + DC + CF$。', '用总长减去公共段 $CD$ 后除以 $2$ 即可求出 $AD$。']
  ),

  /* --- SX-K11：角平分线性质一键双垂与点到直线距离红绿灯（9 题） --- */
  mc('MATH-DEEP-091', 'SX-K11', 'L1', 'P', 'Ch14·角平分线距离红绿灯',
    '点 $P$ 在 $\\angle AOB$ 的平分线上，$PC \\perp OA$ 于点 $C$ 且 $PC = 5\\text{ cm}$，点 $D$ 在射线 $OB$ 上且 $OD = 8\\text{ cm}$，$PD = 6\\text{ cm}$（$PD$ 不垂直 $OB$），则点 $P$ 到射线 $OB$ 的距离是（　　）',
    ['$8\\text{ cm}$', '$6\\text{ cm}$', '$5\\text{ cm}$', '$4\\text{ cm}$'],
    'C',
    ['牢记点到直线的距离专指“垂线段的长度”，斜线段和射线上的底边都不是距离！', '回顾角平分线性质定理：角平分线上的点到角两边的距离相等。', '直接对照 $P$ 到 $OA$ 的垂线段长度得出结果。']
  ),
  mc('MATH-DEEP-092', 'SX-K11', 'L1', 'R', 'Ch14·角平分线性质前提辨析',
    '下列说法**正确**的是（　　）',
    ['角平分线上的点到角两边上任意两点的距离都相等', '角平分线上的点到角两边的垂线段长度相等', '三角形三条角平分线的交点到三个顶点的距离相等', '角平分线性质不需要垂直条件'],
    'B',
    ['区分“到角两边的距离（垂线段）”与“到角两边任意点的连线”。', '回忆角平分线交点（内心）管的是“到三边距离”，垂直平分线交点才管“到三顶点距离”。', '选出表述完全严密的那一项。']
  ),
  mc('MATH-DEEP-093', 'SX-K11', 'L1', 'P', 'Ch14·角平分线直接求垂段',
    '如图，$OP$ 平分 $\\angle MON$，$PA \\perp OM$ 于 $A$，$PB \\perp ON$ 于 $B$，若 $PA = 3x - 2$，$PB = x + 6$，则 $PA$ 的长为（　　）',
    ['$4$', '$8$', '$10$', '$12$'],
    'C',
    ['由角平分线性质双垂条件立得 $PA = PB$。', '列一元一次方程 $3x - 2 = x + 6$ 解出 $x$。', '注意审清最后问的是 $x$ 还是线段 $PA$ 的长度，别忘代回！']
  ),
  mc('MATH-DEEP-094', 'SX-K11', 'L2', 'R', 'Ch14·角平分线双垂求面积',
    '在 $\\triangle ABC$ 中，$AD$ 平分 $\\angle BAC$，$DE \\perp AB$ 于点 $E$ 且 $DE = 4\\text{ cm}$，若 $AC = 9\\text{ cm}$，则 $\\triangle ADC$ 的面积为（　　）',
    ['$36\\text{ cm}^2$', '$13\\text{ cm}^2$', '$24\\text{ cm}^2$', '$18\\text{ cm}^2$'],
    'D',
    ['触发“一键双垂”开关：过点 $D$ 向 $AC$ 作垂线 $DF \\perp AC$ 于 $F$。', '由角平分线性质得到 $\\triangle ADC$ 底边 $AC$ 上的高 $DF = DE$。', '套三角形面积公式 $S = \\frac{1}{2} \\times \\text{底} \\times \\text{高}$，严禁漏乘 $\\frac{1}{2}$。']
  ),
  mc('MATH-DEEP-095', 'SX-K11', 'L2', 'R', 'Ch14·角平分线直角三角形求面积',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$BD$ 平分 $\\angle ABC$ 交 $AC$ 于点 $D$。若 $CD = 3\\text{ cm}$，$AB = 10\\text{ cm}$，则 $\\triangle ABD$ 的面积是（　　）',
    ['$30\\text{ cm}^2$', '$15\\text{ cm}^2$', '$20\\text{ cm}^2$', '$12\\text{ cm}^2$'],
    'B',
    ['注意 $\\angle C = 90^\\circ$ 说明 $DC \\perp BC$，第一条垂线题目已经帮你画好了！', '过点 $D$ 作 $DE \\perp AB$ 于 $E$，由角平分线性质得 $DE = CD$。', '以 $AB$ 为底、$DE$ 为高代入三角形面积公式即可。']
  ),
  fill('MATH-DEEP-096', 'SX-K11', 'L2', 'F', 'Ch14·角平分线双垂求面积填空',
    '点 $P$ 在 $\\angle AOB$ 的平分线上，$PC \\perp OA$ 于 $C$ 且 $PC = 7\\text{ cm}$，点 $E$ 在射线 $OB$ 上且 $OE = 12\\text{ cm}$，则 $\\triangle POE$ 的面积为________$\\text{cm}^2$．',
    ['42', '42cm^2'], '$42$',
    ['过点 $P$ 作 $PF \\perp OB$ 于点 $F$，拿到等长的高 $PF = PC$。', '在 $\\triangle POE$ 中认准底边 $OE$ 和对应高 $PF$。', '按 $\\frac{1}{2} \\times OE \\times PF$ 计算结果。']
  ),
  mc('MATH-DEEP-097', 'SX-K11', 'L3', 'R', 'Ch14·角平分线内心面积公式',
    '在 $\\triangle ABC$ 中，三条内角平分线交于点 $O$，点 $O$ 到边 $AB$ 的距离为 $3\\text{ cm}$。若 $\\triangle ABC$ 的周长为 $22\\text{ cm}$，则 $\\triangle ABC$ 的面积是（　　）',
    ['$66\\text{ cm}^2$', '$33\\text{ cm}^2$', '$44\\text{ cm}^2$', '$22\\text{ cm}^2$'],
    'B',
    ['连接 $OA, OB, OC$，把大三角形分割成三个以三边为底的小三角形。', '由角平分线性质，点 $O$ 到三条边的垂线段高全都相等（均为 $3\\text{ cm}$）。', '合并三个小三角形面积：$S = \\frac{1}{2} \\times (AB + BC + AC) \\times h$。']
  ),
  mc('MATH-DEEP-098', 'SX-K11', 'L3', 'R', 'Ch14·角平分线两三角形面积比',
    '在 $\\triangle ABC$ 中，$AD$ 是 $\\angle BAC$ 的平分线，若 $AB = 6\\text{ cm}$，$AC = 10\\text{ cm}$，则 $S_{\\triangle ABD} : S_{\\triangle ACD}$ 等于（　　）',
    ['$3 : 5$', '$5 : 3$', '$9 : 25$', '$1 : 2$'],
    'A',
    ['分别过点 $D$ 向 $AB$ 和 $AC$ 作垂线，由角平分线性质可知这两条高相等。', '高相等的两个三角形，它们的面积之比等于对应底边之比。', '把 $AB : AC$ 化简为最简整数比即可。']
  ),
  fill('MATH-DEEP-099', 'SX-K11', 'L3', 'R', 'Ch14·角平分线大面积反求高',
    '在 $\\triangle ABC$ 中，$AD$ 平分 $\\angle BAC$，$DE \\perp AB$ 于点 $E$。已知 $AB = 8\\text{ cm}$，$AC = 6\\text{ cm}$，且 $\\triangle ABC$ 的总面积为 $28\\text{ cm}^2$，则 $DE$ 的长为________$\\text{cm}$．',
    ['4', '4cm'], '$4$',
    ['过点 $D$ 作 $DF \\perp AC$ 于 $F$，得 $DF = DE$。', '把总面积拆成 $S_{\\triangle ABD} + S_{\\triangle ACD} = \\frac{1}{2}(AB + AC) \\cdot DE$。', '代入已知两边和总面积解方程求 $DE$。']
  ),

  /* --- SX-K12：角平分线判定两步证明与截长补短镜像破冰（9 题） --- */
  mc('MATH-DEEP-100', 'SX-K12', 'L1', 'R', 'Ch14·角平分线判定条件辨析',
    '要依据角平分线的判定定理证明射线 $OP$ 平分 $\\angle AOB$，需要同时满足的条件是（　　）',
    ['点 $P$ 在 $\\angle AOB$ 内部，且 $PA = PB$', '点 $P$ 在 $\\angle AOB$ 内部，$PA \\perp OA,\\ PB \\perp OB$ 且 $PA = PB$', '只要 $OA = OB$ 且 $PA = PB$ 即可用三线合一', '任意点 $P$ 到两边距离相等都在角平分线上'],
    'B',
    ['回忆角平分线判定定理的三要素：“角的内部”、双垂、垂线段相等。', '注意不能漏掉“在角的内部”，也绝不能在一般三角形里乱喊三线合一。', '核对哪一个选项三要素齐全且严谨。']
  ),
  mc('MATH-DEEP-101', 'SX-K12', 'L1', 'P', 'Ch14·角平分线判定求角',
    '点 $P$ 在 $\\angle AOB$ 内部，$PA \\perp OA$ 于 $A$，$PB \\perp OB$ 于 $B$，且 $PA = PB$。若 $\\angle AOB = 68^\\circ$，则 $\\angle AOP$ 的度数为（　　）',
    ['$34^\\circ$', '$68^\\circ$', '$22^\\circ$', '$56^\\circ$'],
    'A',
    ['先由角的内部双垂且垂线段相等，判定 $OP$ 平分 $\\angle AOB$。', '角平分线把整角平均分成两半。', '用整角度数除以 $2$ 即可。']
  ),
  mc('MATH-DEEP-102', 'SX-K12', 'L1', 'R', 'Ch14·角平分线与平行线等腰',
    '在 $\\triangle ABC$ 中，$BD$ 平分 $\\angle ABC$，过点 $D$ 作 $DE \\parallel BC$ 交 $AB$ 于点 $E$。若 $BE = 5\\text{ cm}$，则 $DE$ 的长为（　　）',
    ['$2.5\\text{ cm}$', '无法确定', '$10\\text{ cm}$', '$5\\text{ cm}$'],
    'D',
    ['先由角平分线得 $\\angle EBD = \\angle CBD$。', '再由 $DE \\parallel BC$ 用内错角相等得 $\\angle EDB = \\angle CBD$。', '等量代换得两角相等，进而由等角对等边推出 $DE$ 与 $BE$ 的关系。']
  ),
  mc('MATH-DEEP-103', 'SX-K12', 'L2', 'R', 'Ch14·角平分线判定HL连用',
    '点 $D$ 是 $\\triangle ABC$ 边 $BC$ 的中点，$DE \\perp AB$ 于 $E$，$DF \\perp AC$ 于 $F$，且 $BE = CF$。先证 $\\text{Rt}\\triangle BDE \\cong \\text{Rt}\\triangle CDF$，再证 $AD$ 平分 $\\angle BAC$，这两步的依据依次是（　　）',
    ['$\\text{HL}$ 与三线合一', '$\\text{HL}$ 与角平分线判定定理', '$\\text{SAS}$ 与角平分线性质定理', '$\\text{ASA}$ 与角平分线判定定理'],
    'B',
    ['第一步：中点得斜边 $BD = CD$，配直角边 $BE = CF$，用的是哪条直角三角形判定？', '第二步：由全等得双垂线段 $DE = DF$，推 $AD$ 平分 $\\angle BAC$，应依据哪条定理？', '警惕误把“性质定理”或“三线合一”当成角平分线判定定理。']
  ),
  mc('MATH-DEEP-104', 'SX-K12', 'L2', 'R', 'Ch14·角平分线截长第一步',
    '在 $\\triangle ABC$ 中，$AD$ 平分 $\\angle BAC$，$\\angle B = 2\\angle C$，为了证明 $AC = AB + BD$，在长边 $AC$ 上截取 $AE = AB$ 并连接 $DE$，此时直接判定 $\\triangle ABD \\cong \\triangle AED$ 的依据是（　　）',
    ['$\\text{SSS}$', '$\\text{SAS}$', '$\\text{ASA}$', '$\\text{AAS}$'],
    'B',
    ['沿角平分线翻折镜像：标出截取的 $AE = AB$、角平分线给出的等角、以及公共边 $AD$。', '检查相等的角是否正好夹在两条相等边中间。', '按“边—夹角—边”确定第一步保底全等依据。']
  ),
  fill('MATH-DEEP-105', 'SX-K12', 'L2', 'F', 'Ch14·角平分线截长求长边',
    '在 $\\triangle ABC$ 中，$AD$ 平分 $\\angle BAC$，$\\angle B = 2\\angle C$，已知 $AB = 7\\text{ cm}$，$BD = 4\\text{ cm}$，利用截长镜像模型可得 $AC$ 的长为________$\\text{cm}$．',
    ['11', '11cm'], '$11$',
    ['在 $AC$ 上截取 $AE = AB$，连 $DE$，证 $\\triangle ABD \\cong \\triangle AED$ 得 $DE = BD$ 且 $\\angle AED = \\angle B = 2\\angle C$。', '对 $\\triangle EDC$ 用外角定理求出 $\\angle EDC = \\angle C$，得等腰 $EC = DE = BD$。', '拼成整边 $AC = AE + EC = AB + BD$ 代入计算。']
  ),
  mc('MATH-DEEP-106', 'SX-K12', 'L3', 'R', 'Ch14·角平分线外角交点判定',
    '在 $\\triangle ABC$ 中，外角 $\\angle CBD$ 与外角 $\\angle BCE$ 的平分线交于点 $P$，则射线 $AP$ 与内角 $\\angle BAC$ 的关系是（　　）',
    ['$AP$ 垂直于 $BC$', '$AP$ 一定平分 $\\angle BAC$', '$AP$ 是 $BC$ 边上的中线', '无法确定 $AP$ 是否平分 $\\angle BAC$'],
    'B',
    ['过点 $P$ 分别向直线 $AB, BC, AC$ 作三条垂线段。', '连续两次利用角平分线性质，把 $P$ 到 $AB$ 的距离和 $P$ 到 $AC$ 的距离都与 $P$ 到 $BC$ 的距离挂钩。', '等量代换后再用角平分线判定定理下结论。']
  ),
  mc('MATH-DEEP-107', 'SX-K12', 'L3', 'R', 'Ch14·角平分线截长求角度',
    '在 $\\triangle ABC$ 中，$AD$ 平分 $\\angle BAC$，$\\angle B = 2\\angle C$，在 $AC$ 上截取 $AE = AB$，连接 $DE$。若 $\\angle C = 29^\\circ$，则 $\\angle EDC$ 的度数为（　　）',
    ['$29^\\circ$', '$58^\\circ$', '$31^\\circ$', '$61^\\circ$'],
    'A',
    ['先由镜像全等 $\\triangle ABD \\cong \\triangle AED$ 把 $\\angle B = 2\\angle C$ 搬到 $\\angle AED$。', '再看 $\\angle AED$ 是 $\\triangle EDC$ 的外角，等于 $\\angle C + \\angle EDC$。', '两角相减立得 $\\angle EDC$ 与 $\\angle C$ 的关系。']
  ),
  fill('MATH-DEEP-108', 'SX-K12', 'L3', 'R', 'Ch14·角平分线截长反求短边',
    '在 $\\triangle ABC$ 中，$AD$ 平分 $\\angle BAC$，$\\angle B = 2\\angle C$，已知 $AC = 15\\text{ cm}$，$BD = 6\\text{ cm}$，则 $AB$ 的长为________$\\text{cm}$．',
    ['9', '9cm'], '$9$',
    ['由角平分线截长镜像模型可知核心数量关系为 $AC = AB + BD$。', '已知整长边 $AC$ 和底段 $BD$，移项相减即可反求 $AB$。', '验算两段相加是否恰好还原 $AC$。']
  ),

  /* ==================== 第十五章 轴对称（81 题：MATH-DEEP-109 ~ MATH-DEEP-189） ==================== */

  /* --- SX-K13：轴对称与轴对称图形、常见图形对称轴条数速记（9 题） --- */
  mc('MATH-DEEP-109', 'SX-K13', 'L1', 'P', 'Ch15·轴对称图形识别',
    '下列平面图形中，**不是**轴对称图形的是（　　）',
    ['等腰三角形', '长方形', '一般的平行四边形', '圆'],
    'C',
    ['在脑中尝试沿直线把每个图形对折，看折痕两侧能否完全重合。', '回忆必背对称轴速记表里哪一类图形的对称轴条数是 $0$。', '注意区分普通四边形与特殊的矩形、正方形之间的对称差异。']
  ),
  mc('MATH-DEEP-110', 'SX-K13', 'L1', 'R', 'Ch15·对称轴条数速记',
    '下列图形中，对称轴条数恰好为 **$4$ 条**的是（　　）',
    ['正方形', '长方形（非正方形）', '等边三角形', '等腰直角三角形'],
    'A',
    ['分别回想四个图形能沿哪几条直线对折重合。', '特别注意：非正方形长方形沿斜对角线对折不能重合，只有横竖 $2$ 条对称轴！', '逐一清点条数后选出恰好为 $4$ 条的图形。']
  ),
  mc('MATH-DEEP-111', 'SX-K13', 'L1', 'F', 'Ch15·对称轴直线红绿灯',
    '下列说法中，**正确**的是（　　）',
    ['角的对称轴是这个角的角平分线', '圆的对称轴是它的直径', '线段的对称轴有且只有它的垂直平分线 $1$ 条', '角的对称轴是这个角的角平分线所在的直线'],
    'D',
    ['牢记对称轴的几何类型：对称轴永远是一条无限伸展的“直线”。', '角平分线是射线、直径是线段，漏写“所在的直线”是否严谨？', '线段本身所在的直线也是它的一条对称轴，故线段共有 $2$ 条对称轴。']
  ),
  mc('MATH-DEEP-112', 'SX-K13', 'L2', 'R', 'Ch15·对称轴汉字与字母',
    '下列四个大写英文字母中，是轴对称图形且对称轴**不止 $1$ 条**的是（　　）',
    ['$\\text{A}$', '$\\text{M}$', '$\\text{H}$', '$\\text{T}$'],
    'C',
    ['对每个大写字母分别试着画竖直对称轴和水平对称轴。', '检查哪些字母只能竖着对折重合（仅 $1$ 条）。', '找出既能竖折又能横折重合的字母。']
  ),
  mc('MATH-DEEP-113', 'SX-K13', 'L2', 'R', 'Ch15·轴对称与全等关系',
    '关于“轴对称”与“全等”的关系，下列判断**正确**的是（　　）',
    ['成轴对称的两个三角形一定全等', '全等的两个三角形一定成轴对称', '面积相等的两个图形一定成轴对称', '轴对称图形最多只能有 $4$ 条对称轴'],
    'A',
    ['成轴对称意味着沿某直线翻折后完全重合，翻折改变大小吗？', '反过来思考：把一个三角形斜着平移一段距离，两三角形全等但未必关于某直线对称。', '圆的对称轴有多少条？据此检验末项。']
  ),
  fill('MATH-DEEP-114', 'SX-K13', 'L2', 'F', 'Ch15·对称轴条数求和',
    '等边三角形的对称轴条数记为 $a$，长方形（非正方形）的对称轴条数记为 $b$，一般平行四边形的对称轴条数记为 $c$，则 $a + b + c =$________．',
    ['5'], '$5$',
    ['分别写出三个常见图形的标准对称轴条数：$a, b, c$。', '警惕非正方形长方形不是 $4$ 条、一般平行四边形是 $0$ 条。', '把三个数字相加得到最终结果。']
  ),
  mc('MATH-DEEP-115', 'SX-K13', 'L3', 'R', 'Ch15·轴对称镜面时钟',
    '小明从平面镜中看到身后墙上挂钟的指针正指向 $3 : 20$，则此时的实际时间应是（　　）',
    ['$3 : 20$', '$8 : 20$', '$9 : 40$', '$8 : 40$'],
    'D',
    ['平面镜成像属于左右轴对称，表盘 $12$ 点与 $6$ 点连线是对称轴。', '速算秘诀：实际时间 $+$ 镜中时间 $= 12 : 00$（即 $11 : 60$）。', '用 $11 : 60$ 减去镜中显示的时间即可秒出实际时间。']
  ),
  mc('MATH-DEEP-116', 'SX-K13', 'L3', 'R', 'Ch15·对称轴性质应用',
    '如果 $\\triangle ABC$ 与 $\\triangle A\'B\'C\'$ 关于直线 $l$ 对称，且 $AA\'$ 交直线 $l$ 于点 $M$，则下列结论**不一定**成立的是（　　）',
    ['$AM = A\'M$', '$l \\perp AA\'$', '$BC = B\'C\'$', '$AB \\parallel A\'B\'$'],
    'D',
    ['回忆轴对称的核心性质：对称轴是任何一对对应点所连线段的垂直平分线。', '翻折全等保证了对应边和对应角相等。', '画一个斜对着直线 $l$ 的三角形和它的镜像，看看对应边 $AB$ 与 $A\'B\'$ 是否必然平行。']
  ),
  fill('MATH-DEEP-117', 'SX-K13', 'L3', 'R', 'Ch15·对称轴线段条数',
    '在下列图形中：① 线段；② 角；③ 等腰梯形；④ 正五边形；⑤ 圆。其中对称轴条数**恰好为 $2$ 条**的图形序号是________（只填数字序号）．',
    ['1', '①'], '$1$',
    ['逐个清点 $5$ 个图形的对称轴条数。', '特别牢记：线段有垂直平分线和自身所在直线共 $2$ 条对称轴。', '检查正五边形有 $5$ 条、等腰梯形有 $1$ 条、圆有无数条。']
  ),

  /* --- SX-K14：线段垂直平分线性质与折叠搬家替换求周长（9 题） --- */
  mc('MATH-DEEP-118', 'SX-K14', 'L1', 'P', 'Ch15·垂直平分线性质直用',
    '已知直线 $l$ 是线段 $AB$ 的垂直平分线，点 $P$ 在直线 $l$ 上，若 $PA = 7\\text{ cm}$，则 $PB$ 的长为（　　）',
    ['$3.5\\text{ cm}$', '$7\\text{ cm}$', '$14\\text{ cm}$', '无法确定'],
    'B',
    ['回忆垂直平分线性质定理：线段垂直平分线上的点到线段两端点的距离相等。', '点 $P$ 在 $AB$ 的垂直平分线上，它到 $A$ 和到 $B$ 的距离有什么关系？', '直接读出 $PB$ 的长度。']
  ),
  mc('MATH-DEEP-119', 'SX-K14', 'L1', 'R', 'Ch15·垂直平分线判定红绿灯',
    '若点 $P$ 满足 $PA = PB$，则关于过点 $P$ 的直线 $l$ 与线段 $AB$ 的关系，下列说法**正确**的是（　　）',
    ['直线 $l$ 一定是线段 $AB$ 的垂直平分线', '点 $P$ 一定在线段 $AB$ 的垂直平分线上', '直线 $l$ 一定垂直于 $AB$', '点 $P$ 一定是线段 $AB$ 的中点'],
    'B',
    ['一个点能确定整条直线的方向吗？', '两点确定一条直线：仅知道 $PA = PB$ 只能保证点 $P$ 站在垂直平分线上。', '只有同时找到两个到 $A, B$ 距离相等的点连成直线，才能判定它是垂直平分线。']
  ),
  mc('MATH-DEEP-120', 'SX-K14', 'L1', 'P', 'Ch15·垂直平分线搬家周长入门',
    '在 $\\triangle ABC$ 中，$AB$ 的垂直平分线 $DE$ 交 $AC$ 于点 $E$。若 $BC = 6\\text{ cm}$，$AC = 10\\text{ cm}$，则 $\\triangle BCE$ 的周长为（　　）',
    ['$16\\text{ cm}$', '$18\\text{ cm}$', '$22\\text{ cm}$', '$12\\text{ cm}$'],
    'A',
    ['先由垂直平分线性质得到 $EB = EA$。', '写出 $\\triangle BCE$ 的周长 $BC + CE + EB$，把斜边 $EB$ 原地“搬家”替换成 $EA$。', '合拼 $CE + EA$ 成整条已知边 $AC$，再加 $BC$ 即可。']
  ),
  mc('MATH-DEEP-121', 'SX-K14', 'L2', 'R', 'Ch15·折叠搬家求周长逆算',
    '将 $\\triangle ABC$ 折叠使点 $A$ 与点 $B$ 重合，折痕 $DE$ 交 $AC$ 于点 $E$。已知 $BC = 9\\text{ cm}$，$\\triangle BCE$ 的周长为 $23\\text{ cm}$，则 $AC$ 的长为（　　）',
    ['$12\\text{ cm}$', '$13\\text{ cm}$', '$14\\text{ cm}$', '$15\\text{ cm}$'],
    'C',
    ['点 $A$ 折到与点 $B$ 重合，说明折痕 $DE$ 就是 $AB$ 的垂直平分线，故 $EA = EB$。', '把 $\\triangle BCE$ 周长搬家转化成 $BC + AC$。', '用小三角形周长减去已知边 $BC$ 即可反求 $AC$。']
  ),
  mc('MATH-DEEP-122', 'SX-K14', 'L2', 'R', 'Ch15·折叠垂直平分线导角',
    '在 $\\triangle ABC$ 中，$\\angle A = 35^\\circ$，$\\angle C = 75^\\circ$，$AB$ 的垂直平分线 $DE$ 交 $AC$ 于点 $E$，连接 $BE$，则 $\\angle CBE$ 的度数为（　　）',
    ['$35^\\circ$', '$40^\\circ$', '$70^\\circ$', '$45^\\circ$'],
    'A',
    ['第一步在 $\\triangle ABC$ 中用内角和 $180^\\circ$ 算出大角 $\\angle ABC$。', '第二步由垂直平分线性质 $EA = EB$，再用等边对等角得到 $\\angle EBA = \\angle A$。', '第三步用大角 $\\angle ABC$ 减去 $\\angle EBA$ 即得 $\\angle CBE$。']
  ),
  fill('MATH-DEEP-123', 'SX-K14', 'L2', 'F', 'Ch15·折叠双问隔离求周长',
    '在 $\\triangle ABC$ 中，将点 $A$ 沿折痕 $DE$ 对折恰好与点 $B$ 重合（$E$ 在 $AC$ 上）。已知 $BC = 8\\text{ cm}$，$AC = 15\\text{ cm}$，$\\angle A = 32^\\circ$，则 $\\triangle BCE$ 的周长为________$\\text{cm}$．',
    ['23', '23cm'], '$23$',
    ['牢记“边角分家隔离法则”：求周长只看长度数字，完全屏蔽后面的角度条件！', '由折叠得 $EB = EA$，把 $BC + CE + EB$ 替换成 $BC + AC$。', '直接把两条已知边相加。']
  ),
  mc('MATH-DEEP-124', 'SX-K14', 'L3', 'R', 'Ch15·垂直平分线大周长换小周长',
    '在 $\\triangle ABC$ 中，$AB$ 的垂直平分线 $DE$ 交 $AB$ 于点 $D$，交 $AC$ 于点 $E$。若 $AD = 4\\text{ cm}$，$\\triangle BCE$ 的周长为 $17\\text{ cm}$，则 $\\triangle ABC$ 的周长为（　　）',
    ['$21\\text{ cm}$', '$25\\text{ cm}$', '$29\\text{ cm}$', '$19\\text{ cm}$'],
    'B',
    ['先由垂直平分线过中点 $D$，算出整条边 $AB = 2AD$。', '再由搬家替换知道 $BC + AC$ 恰好等于 $\\triangle BCE$ 的周长。', '把 $AB$ 加上 $(BC + AC)$ 即为 $\\triangle ABC$ 的总周长。']
  ),
  mc('MATH-DEEP-125', 'SX-K14', 'L3', 'R', 'Ch15·垂直平分线双垂平求周长',
    '在 $\\triangle ABC$ 中，$BC = 12\\text{ cm}$，$AB$ 与 $AC$ 的垂直平分线分别交 $BC$ 于点 $D, E$，则 $\\triangle ADE$ 的周长等于（　　）',
    ['$6\\text{ cm}$', '$10\\text{ cm}$', '$12\\text{ cm}$', '$24\\text{ cm}$'],
    'C',
    ['利用两条垂直平分线分别把两条斜边搬家：$DA = DB$ 且 $EA = EC$。', '写出 $\\triangle ADE$ 的周长 $DA + DE + EA$ 并做两次等量替换。', '观察替换后的三段正好拼成哪一条已知整边？']
  ),
  fill('MATH-DEEP-126', 'SX-K14', 'L3', 'R', 'Ch15·垂直平分线外心建站选址',
    '要在平面上三个不共线村庄 $A, B, C$ 之间建一座水站，使水站到三个村庄的距离相等，则水站应建在 $\\triangle ABC$ 三条边的________的交点处（填规范几何名称，五个字）．',
    ['垂直平分线'], '垂直平分线',
    ['区分“到三顶点距离相等”与“到三条边距离相等”分别对应哪一种重要线段。', '回忆口诀：哪一种线管“点”（到两端点等距），哪一种线管“边”？', '填写教材标准的五个汉字几何名称。']
  ),

  /* --- SX-K15：平面直角坐标系中关于坐标轴对称的符号法则（9 题） --- */
  mc('MATH-DEEP-127', 'SX-K15', 'L1', 'P', 'Ch15·坐标对称关于x轴',
    '在平面直角坐标系中，点 $P(-4, 7)$ 关于 $x$ 轴对称的点的坐标是（　　）',
    ['$(4, 7)$', '$(7, -4)$', '$(4, -7)$', '$(-4, -7)$'],
    'D',
    ['背诵口诀：“关于谁对称，谁的坐标不变，另一个变相反数”。', '关于 $x$ 轴对称，横坐标 $x$ 保持原样，纵坐标 $y$ 变相反数。', '核对正负号后选出正确坐标。']
  ),
  mc('MATH-DEEP-128', 'SX-K15', 'L1', 'P', 'Ch15·坐标对称关于y轴',
    '在平面直角坐标系中，点 $Q(5, -2)$ 关于 $y$ 轴对称的点的坐标是（　　）',
    ['$(-5, -2)$', '$(5, 2)$', '$(-5, 2)$', '$(-2, 5)$'],
    'A',
    ['关于 $y$ 轴对称：纵坐标 $y$ 不变，横坐标 $x$ 变相反数。', '先锁定纵坐标 $-2$ 不变，再把横坐标 $5$ 翻号。', '切忌把横纵坐标位置颠倒。']
  ),
  mc('MATH-DEEP-129', 'SX-K15', 'L1', 'R', 'Ch15·坐标对称象限红绿灯',
    '若点 $A$ 在第二象限，则点 $A$ 关于 $x$ 轴的对称点 $A\'$ 所在的象限是（　　）',
    ['第一象限', '第二象限', '第三象限', '第四象限'],
    'C',
    ['可以取一个具体数字点如 $(-2, 3)$ 当“照妖镜”试验。', '把 $(-2, 3)$ 关于 $x$ 轴对称，得到新坐标的正负号是 $(-, -)$。', '回忆横负纵负对应第几象限。']
  ),
  mc('MATH-DEEP-130', 'SX-K15', 'L2', 'R', 'Ch15·坐标对称求参数和',
    '已知点 $A(a, 3)$ 与点 $B(-5, b)$ 关于 $x$ 轴对称，则 $a + b$ 的值为（　　）',
    ['$-8$', '$-2$', '$2$', '$8$'],
    'A',
    ['关于 $x$ 轴对称：横坐标相等，纵坐标互为相反数（两纵坐标相加等于 $0$）。', '分别写出 $a$ 和 $b$ 的值，特别注意 $b$ 的负号。', '把 $a$ 与 $b$ 相加并检查异号/同号加法规则。']
  ),
  mc('MATH-DEEP-131', 'SX-K15', 'L2', 'R', 'Ch15·坐标对称关于y轴求参',
    '已知点 $M(m - 1, 4)$ 与点 $N(3, n + 2)$ 关于 $y$ 轴对称，则 $m - n$ 的值为（　　）',
    ['$-4$', '$-2$', '$0$', '$4$'],
    'A',
    ['关于 $y$ 轴对称：纵坐标相等，横坐标相加等于 $0$。', '分别列方程 $(m - 1) + 3 = 0$ 与 $n + 2 = 4$ 求解 $m, n$。', '代入计算 $m - n$，仔细核对负数减正数的符号。']
  ),
  fill('MATH-DEEP-132', 'SX-K15', 'L2', 'F', 'Ch15·坐标对称连续两次对称',
    '将点 $P(3, -6)$ 先关于 $x$ 轴对称得到点 $P_1$，再将点 $P_1$ 关于 $y$ 轴对称得到点 $P_2$，则点 $P_2$ 的横、纵坐标之和为________．',
    ['3'], '$3$',
    ['分两步写清坐标：第一步关于 $x$ 轴对称，横不变纵变号得 $P_1$。', '第二步把 $P_1$ 关于 $y$ 轴对称，纵不变横变号得 $P_2$。', '最后把 $P_2$ 的横坐标与纵坐标相加即可。']
  ),
  mc('MATH-DEEP-133', 'SX-K15', 'L3', 'R', 'Ch15·坐标对称关于直线x=m',
    '在平面直角坐标系中，点 $A(-1, 4)$ 关于竖直线 $x = 2$ 对称的点 $A\'$ 的坐标是（　　）',
    ['$(1, 4)$', '$(3, 4)$', '$(5, 4)$', '$(-1, 0)$'],
    'C',
    ['关于竖直线 $x = 2$ 左右对称，上下高度（纵坐标）保持不变。', '先数点 $A(-1, 4)$ 在直线 $x = 2$ 左边多远：$2 - (-1) = 3$ 格。', '往直线 $x = 2$ 右边同样跨 $3$ 格得到新横坐标（或用两横坐标之和 $= 2 \\times 2$ 验算）。']
  ),
  mc('MATH-DEEP-134', 'SX-K15', 'L3', 'R', 'Ch15·坐标对称关于直线y=n',
    '点 $B(3, 5)$ 关于水平线 $y = 1$ 对称的点 $B\'$ 的坐标是（　　）',
    ['$(-1, 5)$', '$(3, -5)$', '$(3, -3)$', '$(3, -1)$'],
    'C',
    ['关于水平线 $y = 1$ 上下对称，左右位置（横坐标）保持不变。', '计算点 $B$ 在直线 $y = 1$ 上方几格：$5 - 1 = 4$ 格。', '从 $y = 1$ 往下再走同样多的格数即得新纵坐标（验算两纵之和 $= 2 \\times 1$）。']
  ),
  fill('MATH-DEEP-135', 'SX-K15', 'L3', 'R', 'Ch15·坐标对称与等腰底边长',
    '在平面直角坐标系中，已知点 $A(-4, 3)$，点 $B$ 是点 $A$ 关于 $y$ 轴的对称点，则线段 $AB$ 的长为________．',
    ['8'], '$8$',
    ['先由关于 $y$ 轴对称算出点 $B$ 的坐标（纵坐标不变，横坐标变号）。', '因为两点纵坐标相同，线段 $AB$ 是水平线段。', '用右横坐标减去左横坐标即得线段长度。']
  ),

  /* --- SX-K16：坐标系框大减三小割补法求格点三角形面积（9 题） --- */
  mc('MATH-DEEP-136', 'SX-K16', 'L1', 'P', 'Ch15·坐标对称水平底求面积',
    '在平面直角坐标系中，已知 $A(1, 2)$，$B(7, 2)$，$C(4, 6)$，则 $\\triangle ABC$ 的面积是（　　）',
    ['$12$', '$24$', '$10$', '$18$'],
    'A',
    ['观察 $A, B$ 两点纵坐标相同，说明边 $AB$ 是一条现成的水平底边！', '底边 $AB$ 长为两横坐标之差，点 $C$ 到 $AB$ 的高为纵坐标之差。', '套用 $S = \\frac{1}{2} \\times \\text{底} \\times \\text{高}$，切勿漏乘 $\\frac{1}{2}$。']
  ),
  mc('MATH-DEEP-137', 'SX-K16', 'L1', 'P', 'Ch15·坐标对称竖直底求面积',
    '在平面直角坐标系中，已知 $A(-2, 1)$，$B(-2, 6)$，$C(2, 4)$，则 $\\triangle ABC$ 的面积是（　　）',
    ['$20$', '$10$', '$12$', '$8$'],
    'B',
    ['观察 $A, B$ 两点横坐标都是 $-2$，说明边 $AB$ 是一条竖直底边！', '算出竖直底 $AB = 6 - 1$，再算点 $C$ 到竖直线 $x = -2$ 的水平距离 $2 - (-2)$。', '代入三角形面积公式除以 $2$。']
  ),
  mc('MATH-DEEP-138', 'SX-K16', 'L1', 'R', 'Ch15·坐标对称割补外接框尺寸',
    '用“框大减三小”法求顶点为 $A(-1, 4)$、$B(-4, 2)$、$C(-2, 1)$ 的 $\\triangle ABC$ 面积时，最小外接长方形（正方形）的面积是（　　）',
    ['$6$', '$9$', '$12$', '$16$'],
    'B',
    ['分别找出三个顶点横坐标的最大值与最小值，相减得大框的宽。', '再找出三个顶点纵坐标的最大值与最小值，相减得大框的高。', '用宽乘以高算出外接大框面积（注意这只是第 1 步，不是最终三角形面积）。']
  ),
  mc('MATH-DEEP-139', 'SX-K16', 'L2', 'R', 'Ch15·坐标对称框大减三小标准',
    '在平面直角坐标系中，已知 $A(-1, 4)$，$B(-4, 2)$，$C(-2, 1)$，用割补法求得 $\\triangle ABC$ 的面积为（　　）',
    ['$9$', '$4.5$', '$3.5$', '$5.5$'],
    'C',
    ['第 1 步框大：宽 $(-1) - (-4) = 3$，高 $4 - 1 = 3$，大正方形面积为 $9$。', '第 2 步切三刀（每刀必乘 $\\frac{1}{2}$）：数出角落三个直角三角形的横竖格数 $(3,2)$、$(2,1)$、$(1,3)$。', '第 3 步大减小：用大正方形面积依次减去三块小直角三角形面积。']
  ),
  mc('MATH-DEEP-140', 'SX-K16', 'L2', 'R', 'Ch15·坐标对称割补防漏除二',
    '在方格网中，斜放 $\\triangle DEF$ 的外接正方形为 $4 \\times 4 = 16$，周围露出的三个贴边直角三角形的两直角边分别为 $(4, 2)$、$(3, 2)$、$(1, 4)$，则 $S_{\\triangle DEF}$ 等于（　　）',
    ['$7$', '$9$', '$10$', '$6$'],
    'A',
    ['分别计算三块空白直角三角形的面积，每一块都千万别漏乘 $\\frac{1}{2}$！', '把三块小面积加总算出需要剪掉的总空白面积。', '用外接大正方形面积减去空白总面积即可。']
  ),
  fill('MATH-DEEP-141', 'SX-K16', 'L2', 'F', 'Ch15·坐标对称割补面积填空',
    '在网格中（小正方形边长为 $1$），已知格点 $M(0, 3)$，$N(3, 2)$，$P(1, 0)$，则 $\\triangle MNP$ 的面积为________．',
    ['4'], '$4$',
    ['先框出外接正方形：横坐标 $0 \\to 3$，纵坐标 $0 \\to 3$，面积 $3 \\times 3 = 9$。', '再算出周围三个贴边直角三角形：上方 $(3,1)$、右下 $(2,2)$、左下 $(1,3)$，各自乘 $\\frac{1}{2}$。', '用 $9$ 减去三块小面积即可。']
  ),
  mc('MATH-DEEP-142', 'SX-K16', 'L3', 'R', 'Ch15·坐标对称原点三角形面积',
    '在平面直角坐标系中，$O(0, 0)$，$A(4, 1)$，$B(2, 5)$，则 $\\triangle OAB$ 的面积是（　　）',
    ['$8$', '$9$', '$10$', '$11$'],
    'B',
    ['画图框出 $4 \\times 5$ 的外接大长方形（面积 $20$）。', '找出大长方形角落露出的三个直角三角形，直角边分别是 $(4, 1)$、$(2, 4)$、$(2, 5)$。', '把三块小面积相加后再从 $20$ 中减去。']
  ),
  mc('MATH-DEEP-143', 'SX-K16', 'L3', 'R', 'Ch15·坐标对称后面积不变性',
    '已知 $\\triangle ABC$ 的顶点坐标为 $A(1, 0)$、$B(5, 2)$、$C(3, 4)$，作 $\\triangle ABC$ 关于 $y$ 轴对称的 $\\triangle A_1B_1C_1$，则 $S_{\\triangle A_1B_1C_1}$ 等于（　　）',
    ['$5$', '$8$', '$7$', '$6$'],
    'D',
    ['轴对称变换前后两个图形全等，所以面积完全相等，直接算原 $\\triangle ABC$ 的面积即可！', '框出 $4 \\times 4$ 外接正方形（面积 $16$），减周围 $(4,2)$、$(2,2)$、$(2,4)$ 三块直角三角形。', '核对每块都乘了 $\\frac{1}{2}$ 后再相减。']
  ),
  fill('MATH-DEEP-144', 'SX-K16', 'L3', 'R', 'Ch15·坐标对称格点面积反求坐标',
    '在平面直角坐标系中，点 $A(0, 0)$，$B(6, 0)$，点 $C$ 在 $y$ 轴正半轴上，若 $\\triangle ABC$ 的面积为 $15$，则点 $C$ 的纵坐标为________．',
    ['5'], '$5$',
    ['底边 $AB$ 在 $x$ 轴上，长度为 $6$。', '点 $C$ 在 $y$ 轴正半轴上，它的纵坐标 $y_C$ 正好就是底边 $AB$ 上的高。', '由 $\\frac{1}{2} \\times 6 \\times y_C = 15$ 解出 $y_C$ 即可。']
  ),

  /* --- SX-K17：垂直平分线隐蔽将军饮马与折线周长最小值（9 题） --- */
  mc('MATH-DEEP-145', 'SX-K17', 'L1', 'P', 'Ch15·最短路径原理辨析',
    '在“将军饮马”问题中，点 $A, B$ 在直线 $l$ 同侧，作 $A$ 关于 $l$ 的对称点 $A\'$，连 $A\'B$ 交 $l$ 于 $P$，说明 $PA + PB$ 最短依据的基本事实是（　　）',
    ['两点确定一条直线', '两点之间，线段最短', '垂线段最短', '三角形具有稳定性'],
    'B',
    ['对称之后 $PA + PB$ 转化为连接两定点 $A\'$ 与 $B$ 的折线 $PA\' + PB$。', '连接两个定点之间什么线最短？', '注意区分“两点之间线段最短”和“点到直线垂线段最短”。']
  ),
  mc('MATH-DEEP-146', 'SX-K17', 'L1', 'R', 'Ch15·将军饮马选对称轴红绿灯',
    '直线 $l$ 上有一动点 $P$，直线同侧有两定点 $A, B$，求 $PA + PB$ 最小值时，第一步正确的作图是（　　）',
    ['作点 $A$ 关于直线 $l$ 的对称点 $A\'$', '作点 $P$ 关于直线 $AB$ 的对称点', '直接连接 $AB$ 取中点', '过点 $A$ 向直线 $l$ 作垂线并取垂足为 $P$'],
    'A',
    ['口诀：“动点在哪条直线上，就关于哪条直线作定点的对称点”。', '点 $P$ 在直线 $l$ 上运动，故对称轴必须是直线 $l$。', '选出正确对称操作的那一项。']
  ),
  mc('MATH-DEEP-147', 'SX-K17', 'L1', 'P', 'Ch15·垂直平分线隐蔽饮马直求',
    '在 $\\triangle ABC$ 中，$AC = 12\\text{ cm}$，$AB = 7\\text{ cm}$，$BC = 10\\text{ cm}$，直线 $l$ 是 $BC$ 的垂直平分线，动点 $P$ 在 $l$ 上运动，则 $PA + PB$ 的最小值为（　　）',
    ['$7\\text{ cm}$', '$10\\text{ cm}$', '$12\\text{ cm}$', '$19\\text{ cm}$'],
    'C',
    ['直线 $l$ 是 $BC$ 的垂直平分线，说明 $PB$ 永远等于 $PC$！', '把 $PA + PB$ 拆换成 $PA + PC$，化折为直连定点 $A$ 和 $C$。', '注意审题只问折线和 $PA + PB$，不是问周长。']
  ),
  mc('MATH-DEEP-148', 'SX-K17', 'L2', 'R', 'Ch15·将军饮马问周长防漏定边',
    '承接垂平隐蔽饮马：在 $\\triangle ABC$ 中，$AC = 11\\text{ cm}$，$AB = 6\\text{ cm}$，$BC = 9\\text{ cm}$，直线 $l$ 是 $BC$ 的垂直平分线，动点 $P$ 在 $l$ 上，则 $\\triangle PAB$ 周长的最小值为（　　）',
    ['$11\\text{ cm}$', '$15\\text{ cm}$', '$17\\text{ cm}$', '$20\\text{ cm}$'],
    'C',
    ['先用 $PB = PC$ 把两动边之和 $PA + PB$ 的最小值转化为线段 $AC$。', '审清题目问的是 $\\triangle PAB$ 的“周长”，别忘加上固定不变的第三边 $AB$！', '把 $AC$ 与 $AB$ 相加即可。']
  ),
  mc('MATH-DEEP-149', 'SX-K17', 'L2', 'R', 'Ch15·将军饮马反求边长',
    '在 $\\triangle ABC$ 中，$MN$ 是边 $AC$ 的垂直平分线，动点 $P$ 在 $MN$ 上运动。已知 $BC = 5\\text{ cm}$，且 $\\triangle PBC$ 周长的最小值为 $14\\text{ cm}$，则 $AB$ 的长为（　　）',
    ['$7\\text{ cm}$', '$8\\text{ cm}$', '$9\\text{ cm}$', '$10\\text{ cm}$'],
    'C',
    ['由 $MN$ 垂直平分 $AC$ 得 $PC = PA$，故 $PB + PC$ 最小值为 $AB$。', '$\\triangle PBC$ 周长的最小值 $= AB + BC$。', '用最小周长减去定边 $BC$ 即可反求 $AB$。']
  ),
  fill('MATH-DEEP-150', 'SX-K17', 'L2', 'F', 'Ch15·等腰高线将军饮马',
    '在等腰 $\\triangle ABC$ 中，$AB = AC = 10\\text{ cm}$，$BC = 12\\text{ cm}$，$AD$ 是底边 $BC$ 上的高，点 $E$ 是 $AB$ 边上一定点且 $CE = 11\\text{ cm}$，动点 $P$ 在 $AD$ 上运动，则 $PB + PE$ 的最小值为________$\\text{cm}$．',
    ['11', '11cm'], '$11$',
    ['由等腰三角形三线合一可知，底边高 $AD$ 正是底边 $BC$ 的垂直平分线！', '因此动点 $P$ 在 $AD$ 上时恒有 $PB = PC$。', '把 $PB + PE$ 转化为 $PC + PE$，拉直即等于定线段 $CE$。']
  ),
  mc('MATH-DEEP-151', 'SX-K17', 'L3', 'R', 'Ch15·将军饮马坐标系找动点',
    '在平面直角坐标系中，定点 $A(1, 2)$，$B(5, 4)$，点 $P$ 在 $x$ 轴上运动。为使 $PA + PB$ 最小，作点 $A$ 关于 $x$ 轴的对称点 $A\'$，则点 $A\'$ 的坐标是（　　）',
    ['$(1, -2)$', '$(-1, 2)$', '$(-1, -2)$', '$(5, -4)$'],
    'A',
    ['动点 $P$ 在 $x$ 轴上，故对称轴就是 $x$ 轴。', '套用关于 $x$ 轴对称口诀：横坐标不变，纵坐标变相反数。', '写出点 $A(1, 2)$ 对应的对称点坐标即可。']
  ),
  mc('MATH-DEEP-152', 'SX-K17', 'L3', 'R', 'Ch15·将军饮马等腰高线转化',
    '在等腰 $\\triangle ABC$ 中（$AB = AC$，且 $AB \\neq BC$），$AD$ 是底边 $BC$ 上的高，点 $E$ 是腰 $AB$ 上一定点，动点 $P$ 在高线 $AD$ 上运动，则 $PB + PE$ 的最小值等于哪条线段的长？（　　）',
    ['$AB$', '$CE$', '$AD$', '$BC$'],
    'B',
    ['由等腰三角形三线合一，底边高 $AD$ 是 $BC$ 的垂直平分线，故 $B$ 与 $C$ 关于 $AD$ 对称。', '因为 $B$ 与 $E$ 在对称轴 $AD$ 同侧，先用对称性质把 $PB$ 拆换成 $PC$。', '把 $PC + PE$ 拉直连接两定点，看它恰好等于哪条定线段。']
  ),
  fill('MATH-DEEP-153', 'SX-K17', 'L3', 'R', 'Ch15·将军饮马等边高线求最小周长',
    '在 $\\triangle ABC$ 中，$AB = 14\\text{ cm}$，$BC = 9\\text{ cm}$，$AC = 11\\text{ cm}$，直线 $l$ 是边 $AC$ 的垂直平分线，动点 $P$ 在直线 $l$ 上运动，则 $\\triangle PBC$ 周长的最小值为________$\\text{cm}$．',
    ['23', '23cm'], '$23$',
    ['由 $l$ 垂直平分 $AC$ 得 $PC = PA$。', '把 $PB + PC$ 转化为 $PB + PA$，拉直后的最小值为边 $AB$ 的长。', '别忘加上定边 $BC$ 得到 $\\triangle PBC$ 的最小周长！']
  ),

  /* --- SX-K18：等腰三角形等边对等角与三线合一买一送二（9 题） --- */
  mc('MATH-DEEP-154', 'SX-K18', 'L1', 'P', 'Ch15·等腰已知顶角求底角',
    '在等腰 $\\triangle ABC$ 中，$AB = AC$，若顶角 $\\angle A = 50^\\circ$，则底角 $\\angle B$ 的度数是（　　）',
    ['$50^\\circ$', '$65^\\circ$', '$80^\\circ$', '$130^\\circ$'],
    'B',
    ['由等边对等角可知两底角相等：$\\angle B = \\angle C$。', '用 $180^\\circ$ 减去顶角，再除以 $2$ 即得每个底角。', '验算：顶角 $+ 2 \\times$ 底角是否等于 $180^\\circ$。']
  ),
  mc('MATH-DEEP-155', 'SX-K18', 'L1', 'P', 'Ch15·等腰已知底角求顶角',
    '在等腰 $\\triangle ABC$ 中，$AB = AC$，若底角 $\\angle C = 72^\\circ$，则顶角 $\\angle A$ 的度数是（　　）',
    ['$36^\\circ$', '$54^\\circ$', '$72^\\circ$', '$108^\\circ$'],
    'A',
    ['两底角相等，故 $\\angle B = \\angle C = 72^\\circ$。', '用 $180^\\circ$ 减去两个底角之和即可算出顶角。', '检查结果是否小于 $180^\\circ$ 且三内角和吻合。']
  ),
  mc('MATH-DEEP-156', 'SX-K18', 'L1', 'R', 'Ch15·三线合一红绿灯',
    '关于等腰三角形“三线合一”性质，下列说法**正确**的是（　　）',
    ['等腰三角形任意一条边上的中线、高和角平分线都互相重合', '只有等边三角形才有三线合一性质', '等腰三角形底角的平分线一定垂直于腰', '等腰三角形顶角的平分线、底边上的中线和底边上的高互相重合'],
    'D',
    ['牢记三线合一的严格适用对象：只针对“顶角”和“底边”！', '思考一般等腰三角形腰上的高与腰上的中线重合吗？', '选出限定词最完整严密的一项。']
  ),
  mc('MATH-DEEP-157', 'SX-K18', 'L2', 'R', 'Ch15·三线合一买一送二应用',
    '在 $\\triangle ABC$ 中，$AB = AC$，$AD \\perp BC$ 于点 $D$。若 $BC = 10\\text{ cm}$，$\\angle BAD = 26^\\circ$，则 $BD$ 的长和 $\\angle BAC$ 的度数分别为（　　）',
    ['$5\\text{ cm},\\ 26^\\circ$', '$5\\text{ cm},\\ 52^\\circ$', '$10\\text{ cm},\\ 52^\\circ$', '$4\\text{ cm},\\ 64^\\circ$'],
    'B',
    ['先确认前提：$AB = AC$ 且 $AD$ 是底边 $BC$ 上的高。', '触发三线合一买一送二：$AD$ 同时也是底边中线（平分 $BC$）和顶角平分线（平分 $\\angle BAC$）。', '分别算出半底 $BD$ 和整顶角 $\\angle BAC$。']
  ),
  mc('MATH-DEEP-158', 'SX-K18', 'L2', 'R', 'Ch15·等角对等边判定等腰',
    '在 $\\triangle ABC$ 中，$\\angle A = 36^\\circ$，$\\angle B = 72^\\circ$，若 $AC = 8\\text{ cm}$，则 $BC$ 的长为（　　）',
    ['$4\\text{ cm}$', '$6\\text{ cm}$', '$8\\text{ cm}$', '$10\\text{ cm}$'],
    'C',
    ['先用内角和 $180^\\circ$ 算出第三个角 $\\angle C$ 的度数。', '比较三个内角，发现哪两个角相等？', '由“等角对等边”找出相等的两条边即可。']
  ),
  fill('MATH-DEEP-159', 'SX-K18', 'L2', 'F', 'Ch15·三线合一求底角填空',
    '在 $\\triangle ABC$ 中，$AB = AC$，$D$ 是 $BC$ 中点，若 $\\angle CAD = 31^\\circ$，则 $\\angle B$ 的度数是________$^\\circ$．',
    ['59', '59°'], '$59$',
    ['由 $AB = AC$ 与 $D$ 为底边中点，触发三线合一得 $AD \\perp BC$ 且 $AD$ 平分 $\\angle BAC$。', '在 $\\text{Rt}\\triangle ADC$ 中用互余直接算出 $\\angle C = 90^\\circ - \\angle CAD$。', '再由等边对等角得 $\\angle B = \\angle C$。']
  ),
  mc('MATH-DEEP-160', 'SX-K18', 'L3', 'R', 'Ch15·等腰外角结合双等腰导角',
    '在 $\\triangle ABC$ 中，$AB = AC$，点 $D$ 在 $BC$ 上且 $AD = BD$，$AC = CD$，设 $\\angle B = x$，则由等腰与外角关系可列方程求得 $\\angle B$ 等于（　　）',
    ['$30^\\circ$', '$36^\\circ$', '$40^\\circ$', '$45^\\circ$'],
    'B',
    ['用字母 $x$ 顺次标角：$AD = BD \\Rightarrow \\angle BAD = x$，外角 $\\angle ADC = 2x$。', '再由 $AC = CD$ 得 $\\angle CAD = \\angle ADC = 2x$，由 $AB = AC$ 得 $\\angle C = \\angle B = x$。', '在 $\\triangle ACD$ 中用内角和 $2x + 2x + x = 180^\\circ$ 即可解出 $x$！']
  ),
  mc('MATH-DEEP-161', 'SX-K18', 'L3', 'R', 'Ch15·等腰黄金三角形平分线',
    '在 $\\triangle ABC$ 中，$AB = AC$，$\\angle A = 36^\\circ$，$BD$ 平分 $\\angle ABC$ 交 $AC$ 于点 $D$，则图中共有几个等腰三角形？（　　）',
    ['$1$ 个', '$2$ 个', '$3$ 个', '$4$ 个'],
    'C',
    ['先算出 $\\angle ABC = \\angle C = 72^\\circ$，再由角平分线得 $\\angle ABD = \\angle DBC = 36^\\circ$。', '算出 $\\angle BDC = 180^\\circ - 36^\\circ - 72^\\circ = 72^\\circ$。', '逐个检查大三角形和两个小三角形各有几个角相等，不重不漏数出个数。']
  ),
  fill('MATH-DEEP-162', 'SX-K18', 'L3', 'R', 'Ch15·等腰钝角只能作顶角',
    '若等腰三角形的一个内角为 $104^\\circ$，则它的一个底角的度数是________$^\\circ$．',
    ['38', '38°'], '$38$',
    ['先判断 $104^\\circ$ 能不能作底角（两个钝角相加超过 $180^\\circ$，绝不可能！）。', '锁定 $104^\\circ$ 只能是顶角，唯一解。', '用 $(180^\\circ - 104^\\circ) \\div 2$ 算出底角。']
  ),

  /* --- SX-K19：等腰周长强制三边安检与无图一腰高双草图（9 题） --- */
  mc('MATH-DEEP-163', 'SX-K19', 'L1', 'R', 'Ch15·等腰周长三边安检舍一解',
    '已知等腰三角形的两边长分别为 $3\\text{ cm}$ 和 $8\\text{ cm}$，则它的周长是（　　）',
    ['$14\\text{ cm}$', '$19\\text{ cm}$', '$14\\text{ cm}$ 或 $19\\text{ cm}$', '$17\\text{ cm}$'],
    'B',
    ['先分两类列出三边组合：$3, 3, 8$ 或 $8, 8, 3$。', '强制过“两短边之和 $>$ 最长边”安检门，把不合法的组合划掉！', '只计算通过安检的那一组周长。']
  ),
  mc('MATH-DEEP-164', 'SX-K19', 'L1', 'R', 'Ch15·等腰周长临界等于安检',
    '已知等腰三角形的两边长分别为 $4\\text{ cm}$ 和 $8\\text{ cm}$，则它的周长是（　　）',
    ['$16\\text{ cm}$', '$18\\text{ cm}$', '$16\\text{ cm}$ 或 $20\\text{ cm}$', '$20\\text{ cm}$'],
    'D',
    ['写出两类三边：$4, 4, 8$ 与 $8, 8, 4$。', '警惕临界陷阱：$4 + 4 = 8$ 恰好等于第三边，也不能围成三角形，必须舍去！', '留下唯一合法组合求周长。']
  ),
  mc('MATH-DEEP-165', 'SX-K19', 'L1', 'R', 'Ch15·等腰周长双解全留',
    '已知等腰三角形的两边长分别为 $5\\text{ cm}$ 和 $8\\text{ cm}$，则它的周长是（　　）',
    ['$18\\text{ cm}$', '$21\\text{ cm}$', '$18\\text{ cm}$ 或 $21\\text{ cm}$', '$19\\text{ cm}$'],
    'C',
    ['分别检验 $5, 5, 8$ 和 $8, 8, 5$ 是否都满足“两短边之和 $>$ 最长边”。', '当两组都严格通过安检时，必须保留双解，绝不能机械只留大的！', '算出两个周长并用“或”连接。']
  ),
  mc('MATH-DEEP-166', 'SX-K19', 'L2', 'R', 'Ch15·等腰无图内角双解',
    '已知等腰三角形的一个内角为 $70^\\circ$，则它的顶角度数是（　　）',
    ['$70^\\circ$', '$40^\\circ$', '$70^\\circ$ 或 $40^\\circ$', '$70^\\circ$ 或 $55^\\circ$'],
    'C',
    ['$70^\\circ$ 是锐角（$< 90^\\circ$），所以既可以当顶角，也可以当底角！', '情况一：作顶角时，顶角直接是 $70^\\circ$。', '情况二：作底角时，顶角 $= 180^\\circ - 2 \\times 70^\\circ$，两解均合法须全留。']
  ),
  mc('MATH-DEEP-167', 'SX-K19', 'L2', 'R', 'Ch15·一腰高无图双草图',
    '等腰三角形一腰上的高与另一腰的夹角为 $30^\\circ$，则该等腰三角形的顶角度数为（　　）',
    ['$60^\\circ$', '$120^\\circ$', '$60^\\circ$ 或 $120^\\circ$', '$30^\\circ$ 或 $150^\\circ$'],
    'C',
    ['看见“无图 + 等腰 + 一腰高”，立刻画“尖顶锐角（高在内）”和“扁顶钝角（高在外延长线）”两张草图！', '尖顶情形顶角 $= 90^\\circ - 30^\\circ$，扁顶情形顶角 $= 90^\\circ + 30^\\circ$。', '用速检口诀核对：两个顶角加起来是否恰好等于 $180^\\circ$？']
  ),
  fill('MATH-DEEP-168', 'SX-K19', 'L2', 'F', 'Ch15·一腰高双解互补填空',
    '等腰三角形一腰上的高与另一腰的夹角为 $18^\\circ$，则这个等腰三角形顶角的度数为________（若有两解用“或”连接，不写度数符号也可）．',
    ['72或108', '108或72', '72°或108°', '108°或72°', '72,108', '108,72'], '$72^\\circ$ 或 $108^\\circ$',
    ['画尖顶锐角与扁顶钝角双草图：分别算 $90^\\circ - \\alpha$ 与 $90^\\circ + \\alpha$。', '检查两个结果相加是否恰好等于 $180^\\circ$。', '双解缺一不可，用“或”连接填写。']
  ),
  mc('MATH-DEEP-169', 'SX-K19', 'L3', 'R', 'Ch15·等腰中线分周长分类讨论',
    '等腰 $\\triangle ABC$（$AB = AC$）一腰上的中线 $BD$ 把原三角形周长分成 $12\\text{ cm}$ 和 $15\\text{ cm}$ 两部分，则底边 $BC$ 的长为（　　）',
    ['$7\\text{ cm}$', '$11\\text{ cm}$', '$7\\text{ cm}$ 或 $11\\text{ cm}$', '$8\\text{ cm}$ 或 $10\\text{ cm}$'],
    'C',
    ['设腰长 $AB = AC = 2x$，则被中线切分的两段周长不含中线部分分别是 $3x$（腰 $+$ 半腰）和 $x + BC$（半腰 $+$ 底）。', '因为没说明哪一部分是 $12$、哪一部分是 $15$，分 $3x = 12$ 和 $3x = 15$ 两类分别解出三边。', '算出两组三边后，务必各过一次“两短边之和 $>$ 最长边”安检！']
  ),
  mc('MATH-DEEP-170', 'SX-K19', 'L3', 'R', 'Ch15·等腰外角分类讨论',
    '已知等腰三角形的一个外角为 $110^\\circ$，则这个等腰三角形的底角度数是（　　）',
    ['$70^\\circ$', '$55^\\circ$', '$70^\\circ$ 或 $55^\\circ$', '$70^\\circ$ 或 $40^\\circ$'],
    'C',
    ['先由外角 $110^\\circ$ 算出与它相邻的内角为 $180^\\circ - 110^\\circ = 70^\\circ$。', '因为 $70^\\circ$ 是锐角，分两种情况：① $70^\\circ$ 是底角；② $70^\\circ$ 是顶角（此时底角为 $(180^\\circ - 70^\\circ) \\div 2$）。', '注意审清最后问的是“底角”而不是“顶角”！']
  ),
  fill('MATH-DEEP-171', 'SX-K19', 'L3', 'R', 'Ch15·等腰周长已知一边分类',
    '已知一个等腰三角形的周长为 $20\\text{ cm}$，其中一条边长为 $6\\text{ cm}$，则它的底边长为________$\\text{cm}$（若有两解用“或”连接）．',
    ['6或8', '8或6', '6,8', '8,6', '6cm或8cm', '8cm或6cm'], '$6$ 或 $8$',
    ['分两类讨论：① $6\\text{ cm}$ 作底边，算出腰长 $(20 - 6) \\div 2$；② $6\\text{ cm}$ 作腰长，算出底边 $20 - 2 \\times 6$。', '把两组三边都过一遍“两短边之和 $>$ 最长边”安检。', '审清最后问的是“底边长”而不是腰长！']
  ),

  /* --- SX-K20：等边三角形性质判定与含 30° 角的直角三角形（9 题） --- */
  mc('MATH-DEEP-172', 'SX-K20', 'L1', 'P', 'Ch15·30°直角知斜求对',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle A = 30^\\circ$，斜边 $AB = 14\\text{ cm}$，则直角边 $BC$ 的长为（　　）',
    ['$7\\text{ cm}$', '$14\\text{ cm}$', '$28\\text{ cm}$', '$6\\text{ cm}$'],
    'A',
    ['先确认直角对边是斜边 $AB$，$30^\\circ$ 角 $\\angle A$ 的对边正是 $BC$。', '套性质：直角三角形中 $30^\\circ$ 所对的直角边等于斜边的一半。', '知斜求对直接除以 $2$。']
  ),
  mc('MATH-DEEP-173', 'SX-K20', 'L1', 'P', 'Ch15·30°直角知对求斜',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle B = 30^\\circ$，$AC = 6\\text{ cm}$，则斜边 $AB$ 的长为（　　）',
    ['$3\\text{ cm}$', '$6\\text{ cm}$', '$12\\text{ cm}$', '$18\\text{ cm}$'],
    'C',
    ['看清 $AC$ 正好是 $30^\\circ$ 角 $\\angle B$ 所对的短直角边。', '斜边是 $30^\\circ$ 对边的 $2$ 倍。', '知对求斜乘以 $2$，别除反了！']
  ),
  mc('MATH-DEEP-174', 'SX-K20', 'L1', 'R', 'Ch15·等边三角形判定红绿灯',
    '下列条件中，**不能**判定 $\\triangle ABC$ 是等边三角形的是（　　）',
    ['$AB = BC = AC$', '$\\angle A = \\angle B = \\angle C$', '$AB = AC$ 且 $\\angle B = 60^\\circ$', '$\\angle A = 60^\\circ$ 且 $\\angle B = 30^\\circ$'],
    'D',
    ['回忆等边三角形的三条快捷判定：三边等、三角等、等腰加一个 $60^\\circ$ 角。', '算出第四项的第三个内角，看它是什么形状的三角形。', '切记光有 $60^\\circ$ 没有“等腰”前提不能判等边！']
  ),
  mc('MATH-DEEP-175', 'SX-K20', 'L2', 'R', 'Ch15·30°给60°先转30°',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle B = 60^\\circ$，斜边 $AB = 18\\text{ cm}$，则 $BC$ 的长为（　　）',
    ['$6\\text{ cm}$', '$9\\text{ cm}$', '$12\\text{ cm}$', '$36\\text{ cm}$'],
    'B',
    ['先用直角三角形两锐角互余算出 $\\angle A = 90^\\circ - 60^\\circ = 30^\\circ$。', '标出 $30^\\circ$ 角 $\\angle A$ 的对边正是要求解的 $BC$。', '由对边等于斜边一半求出 $BC$。']
  ),
  mc('MATH-DEEP-176', 'SX-K20', 'L2', 'R', 'Ch15·等边中点作垂分段',
    '已知等边 $\\triangle ABC$ 的边长为 $12\\text{ cm}$，点 $D$ 是 $BC$ 中点，过 $D$ 作 $DE \\perp AB$ 于点 $E$，则 $AE$ 的长为（　　）',
    ['$3\\text{ cm}$', '$6\\text{ cm}$', '$9\\text{ cm}$', '$10\\text{ cm}$'],
    'C',
    ['第 1 步由中点 $D$ 得 $BD = \\frac{1}{2}BC$。', '第 2 步在 $\\text{Rt}\\triangle BDE$ 中由 $\\angle B = 60^\\circ$ 推出 $\\angle BDE = 30^\\circ$，得短段 $BE = \\frac{1}{2}BD$。', '第 3 步审清题目问的是长段 $AE = AB - BE$，别填成短段 $BE$！']
  ),
  fill('MATH-DEEP-177', 'SX-K20', 'L2', 'F', 'Ch15·30°和倍求斜边',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle C = 90^\\circ$，$\\angle A = 30^\\circ$，已知 $AB + BC = 21\\text{ cm}$，则斜边 $AB$ 的长为________$\\text{cm}$．',
    ['14', '14cm'], '$14$',
    ['设短边 $BC = x$，由 $30^\\circ$ 性质得斜边 $AB = 2x$。', '列方程 $2x + x = 21$ 求出 $x$。', '看清最后问的是斜边 $AB$（即 $2x$）而不是 $BC$！']
  ),
  mc('MATH-DEEP-178', 'SX-K20', 'L3', 'R', 'Ch15·30°双直角连锁减半',
    '在 $\\text{Rt}\\triangle ABC$ 中，$\\angle ACB = 90^\\circ$，$\\angle A = 30^\\circ$，斜边 $AB = 16\\text{ cm}$，过 $C$ 作 $CD \\perp AB$ 于点 $D$，则线段 $BD$ 的长为（　　）',
    ['$2\\text{ cm}$', '$4\\text{ cm}$', '$6\\text{ cm}$', '$8\\text{ cm}$'],
    'B',
    ['第一轮：在大 $\\text{Rt}\\triangle ABC$ 中由 $\\angle A = 30^\\circ$ 算出 $BC = \\frac{1}{2}AB$。', '第二轮：算出 $\\angle B = 60^\\circ$，进小 $\\text{Rt}\\triangle BCD$ 得 $\\angle BCD = 30^\\circ$。', '在小直角三角形里再用一次 $30^\\circ$ 对边等于斜边一半：$BD = \\frac{1}{2}BC$。']
  ),
  mc('MATH-DEEP-179', 'SX-K20', 'L3', 'R', 'Ch15·等边双垂线连环减半',
    '等边 $\\triangle ABC$ 边长为 $20\\text{ cm}$，$D$ 为 $BC$ 中点，$DE \\perp AB$ 于 $E$，$EF \\perp BC$ 于 $F$，则 $BF$ 的长为（　　）',
    ['$2.5\\text{ cm}$', '$5\\text{ cm}$', '$7.5\\text{ cm}$', '$10\\text{ cm}$'],
    'A',
    ['顺着中点和两次 $60^\\circ/30^\\circ$ 垂线连续减半：先算 $BD = \\frac{1}{2}BC$。', '再在 $\\text{Rt}\\triangle BDE$ 中算 $BE = \\frac{1}{2}BD$。', '最后在 $\\text{Rt}\\triangle BFE$ 中由 $\\angle B = 60^\\circ \\Rightarrow \\angle BEF = 30^\\circ$，算 $BF = \\frac{1}{2}BE$。']
  ),
  fill('MATH-DEEP-180', 'SX-K20', 'L3', 'R', 'Ch15·等边反推边长',
    '在等边 $\\triangle ABC$ 中，$D$ 为 $BC$ 中点，$DE \\perp AB$ 于点 $E$。若测得短段 $BE = 3.5\\text{ cm}$，则等边 $\\triangle ABC$ 的周长为________$\\text{cm}$．',
    ['42', '42cm'], '$42$',
    ['由 $\\angle BDE = 30^\\circ$ 逆推 $BD = 2BE$。', '再由 $D$ 是 $BC$ 中点逆推边长 $BC = 2BD$。', '最后别忘题目问的是等边三角形的“周长”，把边长乘以 $3$！']
  ),

  /* --- SX-K21：网格跳格数段、横几竖几判等腰与对角线找中点（9 题） --- */
  mc('MATH-DEEP-181', 'SX-K21', 'L1', 'P', 'Ch15·尺规网格跳格数段',
    '在边长为 $1$ 的正方形网格中，点 $A(1, 2)$ 与点 $B(1, 6)$ 位于同一条竖直格线上，则线段 $AB$ 的长度是（　　）',
    ['$3$', '$4$', '$5$', '$2$'],
    'B',
    ['跳格数段铁律：笔尖点在起点 $A$ 喊 $0$，每向上跨过 $1$ 小格才喊 $1, 2, \\dots$。', '也可以直接用大纵坐标减去小纵坐标计算段数。', '切忌把起点的格点也数成 $1$ 导致多算 $1$ 格。']
  ),
  mc('MATH-DEEP-182', 'SX-K21', 'L1', 'R', 'Ch15·等腰横几竖几判法',
    '在边长为 $1$ 的正方形网格中，斜线段 $AB$ 水平跨 $2$ 格、竖直跨 $4$ 格；斜线段 $AC$ 水平跨 $4$ 格、竖直跨 $2$ 格。由此可以直接判定 $AB = AC$ 的几何依据是（　　）',
    ['两斜边所在网格直角三角形满足 $\\text{SAS}$ 全等', '两点之间线段最短', '三角形具有稳定性', '目测长度差不多'],
    'A',
    ['画出两条斜边各自对应的网格直角三角形，标出两直角边长度和夹角 $90^\\circ$。', '比较两个直角三角形的两条直角边是否都是 $2$ 和 $4$。', '由全等三角形对应斜边相等即可严格推出 $AB = AC$。']
  ),
  mc('MATH-DEEP-183', 'SX-K21', 'L1', 'P', 'Ch15·三线合一网格找水平中点',
    '网格中格点 $A(1, 1)$、$B(5, 1)$、$C(3, 5)$ 组成等腰三角形（$CA = CB$），仅用无刻度直尺作 $\\angle ACB$ 的平分线，只需连接点 $C$ 与线段 $AB$ 上哪一个格点？（　　）',
    ['$(2, 1)$', '$(3, 2)$', '$(4, 1)$', '$(3, 1)$'],
    'D',
    ['由等腰三角形三线合一，顶角 $\\angle ACB$ 的平分线就是底边 $AB$ 的中线。', '先数出水平底边 $AB$ 的总格数，从点 $A$ 向右跳一半格即得中点格点。', '可用中点横坐标 $(1 + 5) \\div 2$ 核对结果。']
  ),
  mc('MATH-DEEP-184', 'SX-K21', 'L2', 'R', 'Ch15·尺规斜线段框长方形找中点',
    '在正方形网格中，格点 $D(1, 1)$ 与 $E(5, 3)$ 连成一条斜线段。以 $DE$ 为对角线框出网格长方形，连接另一条对角线，两对角线交点（即 $DE$ 的精确中点 $M$）的坐标是（　　）',
    ['$(2, 2)$', '$(3, 2)$', '$(3, 3)$', '$(4, 2)$'],
    'B',
    ['框出 $D(1, 1)$ 与 $E(5, 3)$ 构成的 $4 \\times 2$ 网格长方形，另两顶点为 $(1, 3)$ 和 $(5, 1)$。', '长方形两条对角线互相平分，交点正好在水平和竖直方向的各一半处。', '用首尾坐标相加除以 $2$ 快速验算：$x_M = \\frac{1+5}{2},\\ y_M = \\frac{1+3}{2}$。']
  ),
  mc('MATH-DEEP-185', 'SX-K21', 'L2', 'R', 'Ch15·等腰网格判等腰三线合一',
    '在边长为 $1$ 的网格中，格点 $O(0, 1)$、$P(2, 5)$、$Q(4, 3)$，下列说法**正确**的是（　　）',
    ['$OP$ 与 $OQ$ 长度不相等', '$OP = OQ$，且 $PQ$ 中点格点为 $(3, 4)$', '$PQ$ 中点不是格点', '连接 $O$ 与 $(3, 4)$ 只能作中线不能平分 $\\angle POQ$'],
    'B',
    ['先用“横几竖几”检查 $OP$（横 $2$ 竖 $4$）与 $OQ$（横 $4$ 竖 $2$）是否等长。', '再框 $PQ$ 所在的 $2 \\times 2$ 网格正方形找对角线交点坐标。', '确认等腰三角形连底边中点能否触发三线合一。']
  ),
  fill('MATH-DEEP-186', 'SX-K21', 'L2', 'F', 'Ch15·三线合一网格斜边中点坐标和',
    '在正方形网格中，格点 $P(1, 2)$、$Q(5, 6)$ 连成一条斜线段，框出 $4 \\times 4$ 网格正方形连另一条对角线交 $PQ$ 于中点格点 $M$，则点 $M$ 的横、纵坐标之和为________．',
    ['7'], '$7$',
    ['先用长方形对角线交点（或中点公式）算出点 $M$ 的横坐标与纵坐标。', '检查 $M$ 的横坐标是不是 $1$ 和 $5$ 的中间数，纵坐标是不是 $2$ 和 $6$ 的中间数。', '把算出的横、纵坐标相加即可。']
  ),
  mc('MATH-DEEP-187', 'SX-K21', 'L3', 'R', 'Ch15·尺规网格作图规范简述',
    '在中考网格无刻度直尺作图题中，已知 $AB = AC$ 且 $B(3, 1),\\ C(5, 3)$，要作出 $\\angle BAC$ 的平分线，下列简述最规范满分的是（　　）',
    ['目测取 $BC$ 中间一点 $M$，连接 $AM$', '用直尺量出 $BC$ 一半标出 $M$，连接 $AM$', '取 $BC$ 所在 $2 \\times 2$ 网格正方形另一条对角线与 $BC$ 的交点格点 $M(4, 2)$，连接 $AM$，由等腰三线合一得 $AM$ 即为所求', '随便连一条从 $A$ 穿过 $BC$ 的直线即可'],
    'C',
    ['无刻度直尺严禁测量长度，也严禁凭肉眼目测取点。', '必须通过连接明确格点相交来精确锁定中点 $M$。', '写出交点找法并点明“等腰三角形三线合一”即满分。']
  ),
  mc('MATH-DEEP-188', 'SX-K21', 'L3', 'R', 'Ch15·等腰网格综合找格点',
    '在网格中，点 $A(1, 1)$、$B(5, 3)$，若要找一个格点 $C$ 使 $\\triangle ABC$ 满足 $CA = CB$，则点 $C$ 一定满足的几何特征是（　　）',
    ['点 $C$ 在 $AB$ 的垂直平分线上', '点 $C$ 一定在 $x$ 轴上', '点 $C$ 到 $A$ 的横格数等于 $4$', '这样的格点 $C$ 全网格只有 $1$ 个'],
    'A',
    ['回忆垂直平分线判定定理：到线段两端点 $A, B$ 距离相等的点都在哪条直线上？', '过 $AB$ 中点 $(3, 2)$ 垂直于 $AB$ 的直线上可以穿过多个格点（如 $(2, 4)$、$(4, 0)$ 等）。', '据此选出必然成立的几何特征。']
  ),
  fill('MATH-DEEP-189', 'SX-K21', 'L3', 'R', 'Ch15·三线合一网格等腰面积',
    '在边长为 $1$ 的正方形网格中，格点 $A(0, 0)$、$B(4, 0)$、$C(2, 5)$ 构成等腰三角形，连 $C$ 与 $AB$ 中点 $P$ 得底边上的高 $CP$，则 $\\triangle ABC$ 的面积为________．',
    ['10'], '$10$',
    ['跳格数出水平底边 $AB$ 的格数。', '由三线合一可知竖直线段 $CP$ 正是底边 $AB$ 上的高，数出点 $C$ 到 $AB$ 的竖直格数。', '代入 $\\frac{1}{2} \\times \\text{底} \\times \\text{高}$ 计算面积。']
  ),

  /* ==================== 第十六章 整式的乘法（72 题：MATH-DEEP-190 ~ MATH-DEEP-261） ==================== */

  /* --- SX-K22：幂的四大法则对比与合并同类项防混红绿灯（9 题） --- */
  mc('MATH-DEEP-190', 'SX-K22', 'L1', 'P', 'Ch16·幂同底数相乘基础',
    '计算 $x^3 \\cdot x^4$ 的正确结果是（　　）',
    ['$x^7$', '$x^{12}$', '$2x^7$', '$x^1$'],
    'A',
    ['同底数幂相乘：底数不变，指数相加。', '忘了公式就拆开看：$3$ 个 $x$ 乘 $4$ 个 $x$，一共几个 $x$ 相乘？', '严禁把同底数幂相乘的指数拿去相乘。']
  ),
  mc('MATH-DEEP-191', 'SX-K22', 'L1', 'R', 'Ch16·幂的乘方基础',
    '计算 $(a^3)^2$ 的正确结果是（　　）',
    ['$a^5$', '$2a^3$', '$a^9$', '$a^6$'],
    'D',
    ['幂的乘方：底数不变，指数相乘。', '拆开看：$(a^3)^2$ 表示把 $a^3$ 自己乘自己 $2$ 遍，即 $a^3 \\cdot a^3$。', '看到两个指数隔着括号贴在一起，立刻做乘法而不是加法！']
  ),
  mc('MATH-DEEP-192', 'SX-K22', 'L1', 'R', 'Ch16·幂与合并同类项红绿灯',
    '下列四个运算式子中，**正确**的是（　　）',
    ['$a^2 + a^3 = a^5$', '$a^3 + a^3 = a^6$', '$a^8 \\div a^2 = a^4$', '$a^8 \\div a^2 = a^6$'],
    'D',
    ['区分“加法合并同类项（只加系数、指数不动）”与“幂的乘除（指数加减）”。', '同底数幂相除：底数不变，指数相减，绝不是把指数直接相除！', '拿不准时用“$1$ 秒代数字照妖镜”令 $a = 2$ 代入两边验真。']
  ),
  mc('MATH-DEEP-193', 'SX-K22', 'L2', 'R', 'Ch16·幂四大法则综合辨析',
    '下列运算中结果**正确**的是（　　）',
    ['$m^2 \\cdot m^5 = m^{10}$', '$(m^4)^3 = m^7$', '$m^9 \\div m^3 = m^3$', '$m^4 + m^4 = 2m^4$'],
    'D',
    ['逐项核对运算类型：同底乘加、幂乘方乘、同底除减、同类项相加只加系数。', '把前三项的正确结果都在草稿纸上改出来。', '挑出唯一完全符合运算法则的那一项。']
  ),
  mc('MATH-DEEP-194', 'SX-K22', 'L2', 'F', 'Ch16·幂隐含指数1防漏',
    '计算 $x \\cdot x^2 \\cdot x^4$ 的结果是（　　）',
    ['$x^6$', '$x^7$', '$x^8$', '$3x^6$'],
    'B',
    ['光杆字母 $x$ 头顶藏着一个隐形指数 $1$，即 $x = x^1$。', '同底数幂连乘，底数不变，把所有指数全部相加。', '千万别把第一个 $x$ 的指数当成 $0$ 而漏加 $1$！']
  ),
  fill('MATH-DEEP-195', 'SX-K22', 'L2', 'F', 'Ch16·幂连乘与乘方混合填空',
    '计算：$(a^2)^4 \\cdot a^3 =$________（写成 $a$ 的幂的形式，如 a^5）．',
    ['a^11'], '$a^{11}$',
    ['先算幂的乘方 $(a^2)^4$，指数相乘。', '再做同底数幂相乘，指数相加。', '检查两步分别用的是“乘”还是“加”，勿混用。']
  ),
  mc('MATH-DEEP-196', 'SX-K22', 'L3', 'R', 'Ch16·幂负底数同底相乘',
    '计算 $(-x)^2 \\cdot (-x)^3$ 的结果是（　　）',
    ['$-x^6$', '$x^5$', '$-x^5$', '$x^6$'],
    'C',
    ['把 $(-x)$ 看作同一个底数，先用同底数幂相乘指数相加得到 $(-x)^5$。', '再根据负数的奇次方为负、偶次方为正化去括号。', '也可以先各自定号化简为 $x^2 \\cdot (-x^3)$ 再相乘验算。']
  ),
  mc('MATH-DEEP-197', 'SX-K22', 'L3', 'R', 'Ch16·幂相反底数化同底',
    '计算 $(a - b)^2 \\cdot (b - a)^3$ 的结果是（　　）',
    ['$(a - b)^5$', '$-(a - b)^6$', '$(a - b)^6$', '$-(a - b)^5$'],
    'D',
    ['先统一底数：回忆反号括号规律，$(b - a)^3$ 是奇次方，翻成 $(a - b)$ 要不要提负号？', '把 $(b - a)^3$ 改写成 $-(a - b)^3$ 后，再把 $(a - b)$ 当作同底数相乘。', '同底数幂相乘指数相加，别忘保留最前面的负号。']
  ),
  fill('MATH-DEEP-198', 'SX-K22', 'L3', 'R', 'Ch16·幂等式求未知指数',
    '若 $a^m \\cdot (a^2)^3 = a^{11}$（$a \\neq 0, \\pm 1$），则正整数 $m =$________．',
    ['5'], '$5$',
    ['先把左边化简成单一的 $a$ 的幂：先算 $(a^2)^3$，再做同底数幂相乘。', '底数相同且相等时，左右两边的指数必须相等。', '列出关于 $m$ 的一元一次方程求解。']
  ),

  /* --- SX-K23：积的乘方系数加括号、负底数与幂四则混合（9 题） --- */
  mc('MATH-DEEP-199', 'SX-K23', 'L1', 'P', 'Ch16·幂负底数有括号辨析',
    '计算 $-3^2$ 与 $(-3)^2$ 的结果依次为（　　）',
    ['$-9,\\ 9$', '$9,\\ -9$', '$-9,\\ -9$', '$9,\\ 9$'],
    'A',
    ['乘方符号红线看括号：无括号时负号在外面，先算 $3^2$ 再添负号。', '有括号时负号包在底数里，偶次方得正。', '注意两者的先后顺序切勿写反。']
  ),
  mc('MATH-DEEP-200', 'SX-K23', 'L1', 'R', 'Ch16·幂积的乘方系数加括号',
    '计算 $(-2a^2)^3$ 的正确结果是（　　）',
    ['$-6a^6$', '$8a^6$', '$-8a^5$', '$-8a^6$'],
    'D',
    ['积的乘方三步走：先定号（奇次为负）、再算数字系数立方 $(-2)^3$、最后算字母 $(a^2)^3$。', '警惕高频错因：$(-2)^3$ 是 $(-2)\\times(-2)\\times(-2)$，绝不是 $-2 \\times 3$！', '幂的乘方指数相乘，绝不是 $2 + 3$！']
  ),
  mc('MATH-DEEP-201', 'SX-K23', 'L1', 'R', 'Ch16·幂积的乘方偶次方',
    '计算 $(-3xy^2)^2$ 的正确结果是（　　）',
    ['$-9x^2y^4$', '$9x^2y^4$', '$6x^2y^4$', '$9xy^4$'],
    'B',
    ['括号里有三个零件：$-3$、$x$、$y^2$，每一个都要各自平方！', '负数的偶次方变正，系数 $3$ 要平方，光杆字母 $x$ 也要平方。', '逐个零件核对后再选答案。']
  ),
  mc('MATH-DEEP-202', 'SX-K23', 'L2', 'R', 'Ch16·幂外减号配偶次乘方雷区',
    '计算 $-(-2p^2)^2 + p^3 \\cdot p$ 的结果是（　　）',
    ['$5p^4$', '$-3p^4$', '$3p^4$', '$-5p^4$'],
    'B',
    ['死规则：先算所有乘方，绝不能看到外减号和括号内负号就抢先“负负得正”！', '第一项先算 $(-2p^2)^2 = 4p^4$，再把最外面的减号原样戴回去。', '算完第二项同底相乘后，最后再合并同类项。']
  ),
  mc('MATH-DEEP-203', 'SX-K23', 'L2', 'R', 'Ch16·幂减号配奇次乘方',
    '计算 $(-2a^3)^2 - (-a^2)^3$ 的结果是（　　）',
    ['$3a^6$', '$5a^6$', '$-3a^6$', '$5a^5$'],
    'B',
    ['先各自算完两个乘方，中间的减号原封不动照抄在草稿纸上。', '第一项偶次方变正；第二项奇次方括号内保持负号。', '最后减去一个负数等于加上它的相反数，再合并同类项。']
  ),
  fill('MATH-DEEP-204', 'SX-K23', 'L2', 'F', 'Ch16·幂四则混合三项计算',
    '计算：$x^3 \\cdot x^5 + (-2x^4)^2 - x^{10} \\div x^2 =$________（写成最简单项式，如 3x^8）．',
    ['4x^8'], '$4x^8$',
    ['按运算顺序分别算出三项：第一项同底乘、第二项积的乘方、第三项同底除。', '确认三项化简后字母和指数完全相同（均为同类项）。', '把三项的系数加减合并，字母指数保持不动。']
  ),
  mc('MATH-DEEP-205', 'SX-K23', 'L3', 'R', 'Ch16·幂三项混合高危符号',
    '计算 $(-3m^2)^3 + m^5 \\cdot m - (-2m^3)^2$ 的结果是（　　）',
    ['$-30m^6$', '$-22m^6$', '$-12m^6$', '$-32m^6$'],
    'A',
    ['分三块单独算净，保留原加减号：第一块 $(-3)^3$ 注意是奇次方。', '第三块先算 $(-2m^3)^2$ 为正，再戴上前面的外减号变成负项！', '把三个系数加在一起算出总系数。']
  ),
  mc('MATH-DEEP-206', 'SX-K23', 'L3', 'R', 'Ch16·幂分数系数积的乘方',
    '计算 $\\left(-\\dfrac{1}{2}a^2b\\right)^3 \\cdot (-4ab^2)$ 的结果是（　　）',
    ['$\\dfrac{1}{2}a^7b^5$', '$-\\dfrac{1}{2}a^7b^5$', '$\\dfrac{1}{2}a^6b^5$', '$-2a^7b^5$'],
    'A',
    ['先算前面括号的积的乘方：$(-\\frac{1}{2})^3 = -\\frac{1}{8}$，字母指数各自乘以 $3$。', '再做单项式乘单项式：负负得正，系数 $\\frac{1}{8} \\times 4$ 约分。', '把同底字母 $a$ 和 $b$ 的指数分别相加。']
  ),
  fill('MATH-DEEP-207', 'SX-K23', 'L3', 'R', 'Ch16·幂积的乘方反求指数和',
    '若 $(-2a^m b^3)^2 = 4a^8 b^n$，则 $m + n =$________．',
    ['10'], '$10$',
    ['先把左边用积的乘方展开：系数平方，每个字母的指数都乘以 $2$。', '对比左右两边 $a$ 的指数得出 $2m = 8$，对比 $b$ 的指数得出 $n$。', '解出 $m$ 和 $n$ 后求和即可。']
  ),

  /* --- SX-K24：幂运算法则逆用拆指数与凑 1 简便巧算（9 题） --- */
  mc('MATH-DEEP-208', 'SX-K24', 'L1', 'P', 'Ch16·幂逆用指数加拆乘',
    '已知 $a^m = 4$，$a^n = 3$，则 $a^{m+n}$ 的值是（　　）',
    ['$7$', '$81$', '$64$', '$12$'],
    'D',
    ['把同底数幂相乘公式倒着看：$a^{m+n} = a^m \\cdot a^n$。', '指数上是加法，拆开后幂值之间是乘法（绝不是 $4 + 3$！）。', '直接代入两个已知数值相乘即可。']
  ),
  mc('MATH-DEEP-209', 'SX-K24', 'L1', 'R', 'Ch16·幂逆用指数倍数拆乘方',
    '已知 $a^m = 5$，则 $a^{2m}$ 的值是（　　）',
    ['$10$', '$25$', '$7$', '$32$'],
    'B',
    ['逆用幂的乘方公式：$a^{2m} = (a^m)^2$。', '倍数 $2$ 变成外面的平方，绝不是 $2 \\times 5$！', '把已知数值平方即可。']
  ),
  mc('MATH-DEEP-210', 'SX-K24', 'L1', 'P', 'Ch16·幂逆用指数减拆除',
    '已知 $x^a = 12$，$x^b = 4$，则 $x^{a-b}$ 的值是（　　）',
    ['$8$', '$3$', '$48$', '$\\dfrac{1}{3}$'],
    'B',
    ['逆用同底数幂相除公式：$x^{a-b} = x^a \\div x^b$。', '指数相减对应幂值相除，绝不是 $12 - 4$。', '代入两已知数相除即得结果。']
  ),
  mc('MATH-DEEP-211', 'SX-K24', 'L2', 'R', 'Ch16·幂逆用组合求值',
    '已知 $3^x = 2$，$3^y = 5$，则 $3^{2x+y}$ 的值是（　　）',
    ['$9$', '$14$', '$20$', '$10$'],
    'C',
    ['分两步反拆：先按加号拆成 $3^{2x} \\cdot 3^y$。', '再把 $3^{2x}$ 按幂的乘方拆成 $(3^x)^2$。', '代入数值先算平方再相乘。']
  ),
  mc('MATH-DEEP-212', 'SX-K24', 'L2', 'R', 'Ch16·幂拆指数凑1巧算',
    '计算 $0.25^{2025} \\times 4^{2026}$ 的结果是（　　）',
    ['$1$', '$0.25$', '$4$', '$16$'],
    'C',
    ['先看两个底数：$0.25 \\times 4 = 1$，它们正好互为倒数！', '把大一点的指数 $4^{2026}$ 拆成 $4^{2025} \\times 4$。', '逆用积的乘方打包 $(0.25 \\times 4)^{2025} \\times 4$ 秒算结果。']
  ),
  fill('MATH-DEEP-213', 'SX-K24', 'L2', 'F', 'Ch16·幂逆用分数求值填空',
    '已知 $7^a = 2$，$7^b = 3$，则 $7^{2a-b}$ 的值为________（用最简分数表示，如 5/2）．',
    ['4/3'], '$\\dfrac{4}{3}$',
    ['先按减号拆成除法 $\\frac{7^{2a}}{7^b}$，再把分子拆成 $(7^a)^2$。', '把 $7^a = 2$ 和 $7^b = 3$ 分别代入分子和分母。', '写成最简分数即可。']
  ),
  mc('MATH-DEEP-214', 'SX-K24', 'L3', 'R', 'Ch16·幂带负号凑1巧算',
    '计算 $\\left(-\\dfrac{1}{3}\\right)^{2026} \\times 3^{2027}$ 的结果是（　　）',
    ['$-3$', '$3$', '$-1$', '$1$'],
    'B',
    ['把 $3^{2027}$ 拆成 $3^{2026} \\times 3$，再逆用积的乘方打包成 $(-\\frac{1}{3} \\times 3)^{2026} \\times 3$。', '括号内算出 $-1$，紧盯外面的指数 $2026$ 是偶数还是奇数！', '负数的偶次方得 $+1$，再乘多出来的 $3$。']
  ),
  mc('MATH-DEEP-215', 'SX-K24', 'L3', 'R', 'Ch16·幂换底统一逆用',
    '已知 $2^x = 3$，则 $8^x$ 的值是（　　）',
    ['$9$', '$12$', '$24$', '$27$'],
    'D',
    ['观察底数 $8$ 和 $2$ 的关系：把 $8$ 改写成 $2$ 的几次幂？', '将 $8^x = (2^3)^x$ 交换内外指数写成 $(2^x)^3$。', '把 $2^x = 3$ 整体代入求立方即可。']
  ),
  fill('MATH-DEEP-216', 'SX-K24', 'L3', 'R', 'Ch16·幂换底指数方程求值',
    '若 $2^m \\cdot 4^m = 2^9$，则正整数 $m =$________．',
    ['3'], '$3$',
    ['把 $4^m$ 换底成以 $2$ 为底的幂：$(2^2)^m = 2^{2m}$。', '左边同底相乘合并指数得到 $2^{m + 2m}$。', '令左右两边指数相等解出 $m$。']
  ),

  /* --- SX-K25：单项式与多项式乘法双箭头握手及不含某次项求参（9 题） --- */
  mc('MATH-DEEP-217', 'SX-K25', 'L1', 'P', 'Ch16·整式乘单项式乘多项式',
    '计算 $-3x(2x - 5y)$ 的正确结果是（　　）',
    ['$-6x^2 - 15xy$', '$-6x + 15xy$', '$6x^2 - 15xy$', '$-6x^2 + 15xy$'],
    'D',
    ['用外面的 $-3x$ 带着负号和括号里两项各自握一次手。', '盯紧第二握：负乘负得正！', '检查括号里原来 $2$ 项，展开后必须还是 $2$ 项。']
  ),
  mc('MATH-DEEP-218', 'SX-K25', 'L1', 'R', 'Ch16·整式乘分配律防漏乘',
    '计算 $b(6 - b)$ 的正确结果是（　　）',
    ['$6 - b^2$', '$6b - b$', '$6b - b^2$', '$6 - 2b$'],
    'C',
    ['括号外面的 $b$ 必须同时和里面的 $6$ 以及 $-b$ 握手，绝不能跳过第一项！', '检查 $b \\cdot (-b)$ 是 $-b^2$ 而不是 $-2b$。', '数一数展开后保留完整两项。']
  ),
  mc('MATH-DEEP-219', 'SX-K25', 'L1', 'P', 'Ch16·整式乘多项式四次握手',
    '计算 $(x - 4)(x + 2)$ 的正确结果是（　　）',
    ['$x^2 - 2x - 8$', '$x^2 + 2x - 8$', '$x^2 - 6x - 8$', '$x^2 - 8$'],
    'A',
    ['用双箭头逐项边握边算，展开前必须数出 $4$ 项：$x^2 + 2x - 4x - 8$。', '把中间两项一次项 $+2x$ 与 $-4x$ 合并系数。', '绝不能直接扒掉括号或漏掉中间项！']
  ),
  mc('MATH-DEEP-220', 'SX-K25', 'L2', 'R', 'Ch16·整式乘双负号防变号错',
    '计算 $(2a - 3)(3a - 4)$ 的正确结果是（　　）',
    ['$6a^2 - 17a - 12$', '$6a^2 - 17a + 12$', '$6a^2 - a + 12$', '$6a^2 + 17a + 12$'],
    'B',
    ['四次握手边握边算：$2a\\cdot 3a$、$2a\\cdot(-4)$、$(-3)\\cdot 3a$、$(-3)\\cdot(-4)$。', '重盯第四握：$(-3)\\times(-4)$ 负负得正！', '把中间两个负一次项合并系数（同号相加取负号）。']
  ),
  mc('MATH-DEEP-221', 'SX-K25', 'L2', 'R', 'Ch16·不含某次项基础求参',
    '已知 $(x + a)(x - 5)$ 展开合并后不含 $x$ 的一次项，则常数 $a$ 的值是（　　）',
    ['$-5$', '$0$', '$5$', '$25$'],
    'C',
    ['先用双箭头展开：得到 $x^2 - 5x + ax - 5a$。', '合并一次项并提出系数：$x^2 + (a - 5)x - 5a$。', '“不含 $x$ 的一次项”意味着 $x$ 的系数等于 $0$，解方程即可。']
  ),
  fill('MATH-DEEP-222', 'SX-K25', 'L2', 'F', 'Ch16·不含某次项带系数求参',
    '已知 $(2x + m)(x - 3)$ 展开合并后不含 $x$ 的一次项，则 $m =$________．',
    ['6'], '$6$',
    ['展开四项并把带 $x$ 的两项合并成一个整体系数 $(m - 6)x$。', '令一次项整体系数等于 $0$。', '把算出的 $m$ 代回检查展开式是不是恰好只剩 $2x^2$ 和常数项。']
  ),
  mc('MATH-DEEP-223', 'SX-K25', 'L3', 'R', 'Ch16·多项式相等对应系数',
    '若 $(x + 3)(x - 7) = x^2 + px + q$ 对任意 $x$ 恒成立，则 $p$ 与 $q$ 的值分别是（　　）',
    ['$p = 4,\\ q = -21$', '$p = -4,\\ q = -21$', '$p = -4,\\ q = 21$', '$p = -10,\\ q = -21$'],
    'B',
    ['把等号左边按多项式乘法彻底展开合并同类项。', '把左边展开后的 $x$ 系数与右边 $p$ 对齐，常数项与右边 $q$ 对齐。', '注意把数字前面的正负号连同一起抄下来！']
  ),
  mc('MATH-DEEP-224', 'SX-K25', 'L3', 'R', 'Ch16·不含某次项二次项求参',
    '若 $(x + 2)(x^2 - kx + 3)$ 的展开式中不含 $x^2$ 项，则常数 $k$ 的值为（　　）',
    ['$-2$', '$0$', '$2$', '$3$'],
    'C',
    ['不必六项全算完，只需精准挑出能乘出 $x^2$ 的那两对握手！', '第一对：$x \\cdot (-kx)$；第二对：$2 \\cdot x^2$。', '把两对系数合并成 $(2 - k)x^2$，令系数为 $0$ 秒解 $k$。']
  ),
  fill('MATH-DEEP-225', 'SX-K25', 'L3', 'R', 'Ch16·整式乘先化简再整体代入',
    '若 $x^2 - 3x = 5$，则代数式 $(x - 1)(x - 2)$ 的值为________．',
    ['7'], '$7$',
    ['先把目标式子 $(x - 1)(x - 2)$ 按双箭头展开合并。', '观察展开式里是不是正好完整出现了已知整体 $x^2 - 3x$？', '把整体 $5$ 直接代入加上常数项即可，完全不必解出 $x$！']
  ),

  /* --- SX-K26：零指数幂与整式除法防漏符号和尾巴 +1（9 题） --- */
  mc('MATH-DEEP-226', 'SX-K26', 'L1', 'P', 'Ch16·零指数幂基础计算',
    '计算 $(2026 - \\pi)^0$ 的正确结果是（　　）',
    ['$0$', '$1$', '$2026 - \\pi$', '$-1$'],
    'B',
    ['先检查括号里的底数 $2026 - \\pi$ 是否等于 $0$。', '回忆零指数幂铁律：任何非零数的 $0$ 次幂都恒等于 $1$。', '绝不要照抄底数，也绝不要写成 $0$！']
  ),
  mc('MATH-DEEP-227', 'SX-K26', 'L1', 'R', 'Ch16·零指数底数不为0条件',
    '若等式 $(x - 4)^0 = 1$ 成立，则 $x$ 必须满足的条件是（　　）',
    ['$x = 4$', '$x > 4$', '$x \\neq 4$', '$x$ 可以是任意实数'],
    'C',
    ['回想唯一不能取 $0$ 次方的底数是哪个数？', '因为 $0^0$ 无意义，所以必须要求底数 $x - 4 \\neq 0$。', '解不等式得出 $x$ 的限制条件。']
  ),
  mc('MATH-DEEP-228', 'SX-K26', 'L1', 'R', 'Ch16·整式乘单除单先定符号',
    '计算 $-15x^5y^3 \\div (5x^2y)$ 的正确结果是（　　）',
    ['$3x^3y^2$', '$-10x^3y^2$', '$-3x^3y^3$', '$-3x^3y^2$'],
    'D',
    ['单项式除以单项式第一步：先定正负号（负除以正得负），把负号先写纸上！', '第二步系数相除 $15 \\div 5$。', '第三步同底字母指数相减，注意分母光杆 $y$ 的隐形指数是 $1$。']
  ),
  mc('MATH-DEEP-229', 'SX-K26', 'L2', 'R', 'Ch16·整式乘多除单防漏+1',
    '计算 $(8a^3b - 4a^2b^2 + 4ab) \\div (4ab)$ 的正确结果是（　　）',
    ['$2a^2 - ab$', '$2a^2 - ab + 1$', '$2a^2 - 4ab + 1$', '$2a^2 - b + 1$'],
    'B',
    ['把括号里 $3$ 项分别除以 $4ab$。', '防漏尾巴口令：原被除多项式有 $3$ 项，除完的商也必须正好是 $3$ 项！', '同体相除 $4ab \\div 4ab = +1$，绝不能消成 $0$！']
  ),
  mc('MATH-DEEP-230', 'SX-K26', 'L2', 'R', 'Ch16·整式乘负除负照抄多余字母',
    '计算 $(-24a^4b^2c) \\div (-6a^2b^2)$ 的正确结果是（　　）',
    ['$-4a^2c$', '$4a^2c$', '$4a^2bc$', '$4a^2$'],
    'B',
    ['第一步定号：负除以负得正！', '第二步算 $a$ 和 $b$：$b^2 \\div b^2 = 1$ 恰好约净。', '第三步：只在被除式里出现的字母 $c$ 必须原样照抄！']
  ),
  fill('MATH-DEEP-231', 'SX-K26', 'L2', 'F', 'Ch16·零指数与乘方混合填空',
    '计算：$(\pi - 3.14)^0 + (-2)^3 =$________．',
    ['-7'], '$-7$',
    ['先确认 $\\pi \\approx 3.14159 \\neq 3.14$，故第一项零指数幂等于 $1$。', '第二项 $(-2)^3$ 是负数的奇次方，算出具体负整数。', '把两项相加，注意异号加法取绝对值较大数的符号。']
  ),
  mc('MATH-DEEP-232', 'SX-K26', 'L3', 'R', 'Ch16·整式乘多除负单全变号',
    '计算 $(12x^3y^2 - 6x^2y + 6xy) \\div (-6xy)$ 的正确结果是（　　）',
    ['$-2x^2y - x + 1$', '$-2x^2y + x - 1$', '$-2x^2y + x$', '$2x^2y - x + 1$'],
    'B',
    ['除以负单项式 $-6xy$，括号里三项的正负号要全部翻面（正变负、负变正）！', '先定出三项符号依次为：负、正、负。', '再逐项除系数和字母，盯死末项 $6xy \\div (-6xy) = -1$ 绝不能丢！']
  ),
  mc('MATH-DEEP-233', 'SX-K26', 'L3', 'R', 'Ch16·整式乘先乘方再除法',
    '计算 $(2a^2b)^3 \\div (-4a^4b^2)$ 的正确结果是（　　）',
    ['$-2a^2b$', '$2a^2b$', '$-\\dfrac{1}{2}a^2b$', '$-2ab$'],
    'A',
    ['严格按顺序先算积的乘方：$(2a^2b)^3 = 8a^6b^3$（别把 $2^3$ 算成 $6$！）。', '再做单项式除以单项式：正除以负得负。', '系数相除，同底字母指数相减。']
  ),
  fill('MATH-DEEP-234', 'SX-K26', 'L3', 'R', 'Ch16·整式乘除法反求未知被除式',
    '已知某多项式除以 $3x$ 所得的商是 $2x - 1$，则这个多项式是________（如 6x^2-3x）．',
    ['6x^2-3x', '-3x+6x^2'], '$6x^2 - 3x$',
    ['回忆除法与乘法的互逆关系：被除式 $=$ 除式 $\\times$ 商。', '把 $3x$ 与 $(2x - 1)$ 做单项式乘多项式。', '检查展开后是不是两项且符号无误。']
  ),

  /* --- SX-K27：平方差与完全平方红绿灯二选一及面积拼图（9 题） --- */
  mc('MATH-DEEP-235', 'SX-K27', 'L1', 'P', 'Ch16·平方差绿灯系数加括号',
    '计算 $(3x + 4)(3x - 4)$ 的正确结果是（　　）',
    ['$3x^2 - 16$', '$9x^2 - 24x + 16$', '$9x^2 + 16$', '$9x^2 - 16$'],
    'D',
    ['先判红绿灯：两个括号前同后反 $\\to$ 绿灯平方差公式！', '相同项是整个 $3x$，必须加括号整体平方 $(3x)^2 - 4^2$。', '检查结果只剩 $2$ 项且中间是减号。']
  ),
  mc('MATH-DEEP-236', 'SX-K27', 'L1', 'R', 'Ch16·完全平方红灯防漏中间项',
    '计算 $(2m - 5)^2$ 的正确结果是（　　）',
    ['$4m^2 - 25$', '$4m^2 - 10m + 25$', '$4m^2 - 20m + 25$', '$4m^2 - 20m - 25$'],
    'C',
    ['先判红绿灯：一个括号头顶平方 $\\to$ 红灯完全平方公式！', '口诀“首平方，尾平方，积的 $2$ 倍放中央”——别忘乘 $2$，也别写丢中间项！', '写完必数满 $3$ 项，且首尾两项平方永远是加号。']
  ),
  mc('MATH-DEEP-237', 'SX-K27', 'L1', 'R', 'Ch16·平方差负相同项识别',
    '计算 $(-a + 5)(-a - 5)$ 的正确结果是（　　）',
    ['$-a^2 - 25$', '$a^2 - 25$', '$25 - a^2$', '$a^2 + 25$'],
    'B',
    ['圈出两个括号里“完全一样的项”作相同项，圈出“互为相反数的项”作相反项。', '相同项是 $-a$，相反项是 $+5$ 与 $-5$。', '套公式（相同项）$^2 -$（相反项）$^2$，注意 $(-a)^2 = +a^2$！']
  ),
  mc('MATH-DEEP-238', 'SX-K27', 'L2', 'R', 'Ch16·平方差真假识别红绿灯',
    '下列乘法算式中，**不能**直接运用平方差公式计算的是（　　）',
    ['$(x + 2y)(x - 2y)$', '$(-m + n)(-m - n)$', '$(a - b)(-a - b)$', '$(a - b)(b - a)$'],
    'D',
    ['用平方差公式必须满足两括号中“有一项完全相同、另一项互为相反数”。', '逐一检查四个选项里的两项符号关系。', '找出两项全部互为相反数（没有相同项）的那一个式子！']
  ),
  mc('MATH-DEEP-239', 'SX-K27', 'L2', 'R', 'Ch16·完全平方双字母展开',
    '计算 $(3x - 2y)^2$ 的正确结果是（　　）',
    ['$9x^2 - 6xy + 4y^2$', '$9x^2 - 12xy + 4y^2$', '$9x^2 - 12xy - 4y^2$', '$3x^2 - 12xy + 2y^2$'],
    'B',
    ['圈出红积木 $3x$ 和蓝积木 $2y$，套 $(红)^2 - 2\\cdot(红)\\cdot(蓝) + (蓝)^2$。', '分别核对首项系数 $3^2$、中间项系数 $2 \\times 3 \\times 2$、尾项系数 $2^2$。', '确认尾项 $+4y^2$ 一定是正号。']
  ),
  fill('MATH-DEEP-240', 'SX-K27', 'L2', 'F', 'Ch16·平方差大数巧算',
    '运用平方差公式简便计算：$98 \\times 102 =$________．',
    ['9996'], '$9996$',
    ['把 $98$ 和 $102$ 都改写成与整百数 $100$ 相关的和与差。', '套平方差公式 $(100 - 2)(100 + 2) = 100^2 - 2^2$。', '口算一万减四即可，绝不硬列竖式。']
  ),
  mc('MATH-DEEP-241', 'SX-K27', 'L3', 'R', 'Ch16·完全平方面积拼图几何意义',
    '把边长为 $a + b$ 的大正方形按横竖各切一刀分成 $4$ 块（边长 $a$ 的正方形、边长 $b$ 的正方形和两块长 $a$ 宽 $b$ 的长方形），这一面积拼图直观说明的代数公式是（　　）',
    ['$(a + b)(a - b) = a^2 - b^2$', '$(a + b)^2 = a^2 + 2ab + b^2$', '$(a - b)^2 = a^2 - 2ab + b^2$', '$(a + b)^2 = a^2 + b^2$'],
    'B',
    ['大正方形整体边长是 $a + b$，总面积表示为 $(a + b)^2$。', '把切出的 $4$ 块小面积逐个写出来再相加。', '对照等号左右两边的面积表达式即得恒等式。']
  ),
  mc('MATH-DEEP-242', 'SX-K27', 'L3', 'R', 'Ch16·平方差连续嵌套计算',
    '计算 $(x + 1)(x - 1)(x^2 + 1)$ 的结果是（　　）',
    ['$x^4 - 1$', '$x^4 + 1$', '$x^4 - 2x^2 + 1$', '$x^2 - 1$'],
    'A',
    ['先把前两个括号用平方差公式合并成 $(x^2 - 1)$。', '再把得到的 $(x^2 - 1)$ 和后面的 $(x^2 + 1)$ 再套一次平方差公式！', '计算 $(x^2)^2 - 1^2$ 得最终结果。']
  ),
  fill('MATH-DEEP-243', 'SX-K27', 'L3', 'R', 'Ch16·平方差整体代换求值',
    '已知 $m + n = 8$，$m - n = 3$，则 $m^2 - n^2 =$________．',
    ['24'], '$24$',
    ['不必分别解出 $m$ 和 $n$ 的值！', '把平方差公式倒过来写：$m^2 - n^2 = (m + n)(m - n)$。', '把已知的和与差直接相乘即可秒出答案。']
  ),

  /* --- SX-K28：减号后乘法公式三步保命括号法与添括号分组（9 题） --- */
  mc('MATH-DEEP-244', 'SX-K28', 'L1', 'R', 'Ch16·添括号负号全变号红绿灯',
    '在等式 $a - b + c = a - (\\quad)$ 的括号内，应填入的正确式子是（　　）',
    ['$b + c$', '$-b - c$', '$-b + c$', '$b - c$'],
    'D',
    ['添括号法则：括号前面是负号时，括进括号里的每一项都要变号！', '原来是 $-b + c$，关进负号括号后两项各变成什么？', '验真秘诀：把选出的括号再拆回去，必须变回原式 $a - b + c$！']
  ),
  mc('MATH-DEEP-245', 'SX-K28', 'L1', 'R', 'Ch16·添括号正号不变号',
    '下列添括号变形中，**正确**的是（　　）',
    ['$x - y - 5 = x - (y - 5)$', '$x - y - 5 = x + (y - 5)$', '$x - y - 5 = x - (y + 5)$', '$x - y + 5 = x - (y + 5)$'],
    'C',
    ['用“拆回去验真法”把四个选项右边的括号逐一去掉。', '记住：负号后去括号全变号，正号后去括号全不变号。', '找到拆回后与左边丝毫不差的那一项。']
  ),
  mc('MATH-DEEP-246', 'SX-K28', 'L1', 'R', 'Ch16·乘法公式减号保命括号',
    '化简 $(x + 3)^2 - (x - 2)^2$ 的正确结果是（　　）',
    ['$2x + 5$', '$10x + 5$', '$10x + 13$', '$2x + 13$'],
    'B',
    ['第一步筑括号墙：$(x^2 + 6x + 9) - (x^2 - 4x + 4)$，绝不同步变号！', '第二步拆墙全员翻面：后括号内三项正变负、负变正。', '第三步合并同类项，检查 $x^2$ 项正好抵消。']
  ),
  mc('MATH-DEEP-247', 'SX-K28', 'L2', 'R', 'Ch16·乘法公式平方差减完全平方',
    '化简 $(a + 2b)(a - 2b) - (a - 2b)^2 + 8b^2$ 的结果是（　　）',
    ['$4ab$', '$-4ab$', '$4ab + 8b^2$', '$0$'],
    'A',
    ['先各自展开装进括号墙：$(a^2 - 4b^2) - (a^2 - 4ab + 4b^2) + 8b^2$。', '去掉中间减号后的括号时，括号里三项全翻面！', '分别合并 $a^2$、$b^2$ 和 $ab$ 同类项。']
  ),
  mc('MATH-DEEP-248', 'SX-K28', 'L2', 'R', 'Ch16·添括号三项套平方差',
    '运用乘法公式计算 $(a + b + 3)(a + b - 3)$ 的结果是（　　）',
    ['$a^2 + b^2 - 9$', '$a^2 + 2ab + b^2 - 9$', '$a^2 - 2ab + b^2 - 9$', '$a^2 + 2ab + b^2 + 9$'],
    'B',
    ['先站队分组：$(a + b)$ 在两括号里完全同号，$+3$ 与 $-3$ 互为相反数。', '添括号打包成 $[(a + b) + 3][(a + b) - 3] = (a + b)^2 - 3^2$。', '再把 $(a + b)^2$ 按完全平方展开成三项，勿漏中间项 $+2ab$！']
  ),
  fill('MATH-DEEP-249', 'SX-K28', 'L2', 'F', 'Ch16·乘法公式减号化简求值',
    '化简 $(3x + y)(3x - y) - (3x - y)^2 + 2y^2$ 后，当 $x = -2,\\ y = 1$ 时，原式的值为________．',
    ['-12'], '$-12$',
    ['先用三步保命括号法展开：$(9x^2 - y^2) - (9x^2 - 6xy + y^2) + 2y^2$。', '拆墙变号并合并同类项，你会发现 $x^2$ 和 $y^2$ 全部抵消干净！', '最后把 $x = -2, y = 1$ 代入极简结果算数值，注意负数符号。']
  ),
  mc('MATH-DEEP-250', 'SX-K28', 'L3', 'R', 'Ch16·添括号一同一反套平方差',
    '运用乘法公式计算 $(x + y - 1)(x - y + 1)$ 的正确结果是（　　）',
    ['$x^2 - y^2 - 2y - 1$', '$x^2 - y^2 + 2y - 1$', '$x^2 - y^2 - 1$', '$x^2 - y^2 + 2y + 1$'],
    'B',
    ['按符号站队：$x$ 是同号组，$+y - 1$ 与 $-y + 1$ 是反号组。', '添括号打包为 $[x + (y - 1)][x - (y - 1)] = x^2 - (y - 1)^2$。', '筑保命括号墙展开 $(y - 1)^2$，再去负号括号全员翻面！']
  ),
  mc('MATH-DEEP-251', 'SX-K28', 'L3', 'R', 'Ch16·乘法公式配系数减号化简',
    '化简 $(2x + 3y)^2 - 2(2x + y)(2x - y)$ 的结果是（　　）',
    ['$-4x^2 + 12xy + 11y^2$', '$-4x^2 + 12xy + 7y^2$', '$4x^2 + 12xy + 11y^2$', '$-4x^2 + 6xy + 11y^2$'],
    'A',
    ['分别展开两块并保留括号：$(4x^2 + 12xy + 9y^2) - 2(4x^2 - y^2)$。', '把 $-2$ 带着负号乘进后括号两项，盯死 $(-2)\\times(-y^2) = +2y^2$！', '按 $x^2, xy, y^2$ 顺序合并同类项。']
  ),
  fill('MATH-DEEP-252', 'SX-K28', 'L3', 'R', 'Ch16·乘法公式多项式减完全平方求值',
    '先化简 $(2m + 1)(m - 3) - (m - 2)^2$，再求当 $m = -1$ 时的值为________．',
    ['-5'], '$-5$',
    ['先分两块展开进括号：$(2m^2 - 5m - 3) - (m^2 - 4m + 4)$。', '去括号全变号合并成最简二次三项式。', '代入 $m = -1$ 时给负数穿括号：$(-1)^2 = 1$、$-(-1) = +1$！']
  ),

  /* --- SX-K29：完全平方知二求二和差互化与完全平方式求参双解（9 题） --- */
  mc('MATH-DEEP-253', 'SX-K29', 'L1', 'P', 'Ch16·知二求二和式求平方和',
    '已知 $a + b = 6$，$ab = 5$，则 $a^2 + b^2$ 的值是（　　）',
    ['$26$', '$31$', '$46$', '$36$'],
    'A',
    ['牢记内外反号口诀：已知括号里是“$+$”，求平方和外面就“$-2ab$”。', '写出桥梁公式：$a^2 + b^2 = (a + b)^2 - 2ab$。', '直接整体代入 $6$ 和 $5$ 计算，无需解出 $a, b$。']
  ),
  mc('MATH-DEEP-254', 'SX-K29', 'L1', 'R', 'Ch16·知二求二差式求平方和',
    '已知 $m - n = 4$，$mn = 2$，则 $m^2 + n^2$ 的值是（　　）',
    ['$12$', '$18$', '$20$', '$24$'],
    'C',
    ['警惕高频反号坑！括号里是减号，展开是 $m^2 - 2mn + n^2$。', '要还原 $m^2 + n^2$，外面必须补上 $+2mn$（内外反号！）。', '整体代入 $4^2 + 2 \\times 2$ 算出结果。']
  ),
  mc('MATH-DEEP-255', 'SX-K29', 'L1', 'R', 'Ch16·完全平方中间项双解红绿灯',
    '若多项式 $x^2 + kx + 36$ 是一个完全平方式，则常数 $k$ 的值是（　　）',
    ['$12$', '$-12$', '$\\pm 12$', '$\\pm 6$'],
    'C',
    ['认头 $x^2$（头为 $x$），认尾 $36 = 6^2$（尾为 $6$）。', '完全平方式有和平方与差平方两个分身，中间项必为 $\\pm 2 \\times 头 \\times 尾$！', '严防漏掉负号只写正解！']
  ),
  mc('MATH-DEEP-256', 'SX-K29', 'L2', 'R', 'Ch16·知二求二和差平方直通桥',
    '已知 $x - y = 6$，$xy = 2$，则 $(x + y)^2$ 的值是（　　）',
    ['$28$', '$40$', '$44$', '$32$'],
    'C',
    ['和平方与差平方之间正好相差一整倍的 $4xy$！', '写出直通桥：$(x + y)^2 = (x - y)^2 + 4xy$（也可先求 $x^2 + y^2$ 再加 $2xy$）。', '整体代入 $6$ 和 $2$ 计算即可。']
  ),
  mc('MATH-DEEP-257', 'SX-K29', 'L2', 'R', 'Ch16·完全平方首项带系数求中参',
    '若多项式 $4a^2 + ma + 9$ 是一个完全平方式，则常数 $m$ 的值是（　　）',
    ['$\\pm 6$', '$\\pm 36$', '$12$', '$\\pm 12$'],
    'D',
    ['先把首项写成整块平方：$4a^2 = (2a)^2$（头为 $2a$），尾项 $9 = 3^2$（尾为 $3$）。', '套 $\\pm 2 \\times 头 \\times 尾$，别忘了把头里的系数 $2$ 乘进去！', '检查正负双解是否完整。']
  ),
  fill('MATH-DEEP-258', 'SX-K29', 'L2', 'F', 'Ch16·完全平方尾常数单解填空',
    '若多项式 $y^2 - 14y + c$ 是一个完全平方式，则常数 $c =$________．',
    ['49'], '$49$',
    ['求尾常数只需把一次项系数的一半拿去平方。', '先算 $14 \\div 2 = 7$，再算 $7^2$。', '尾项是平方项恒为正数，只有一个正解。']
  ),
  mc('MATH-DEEP-259', 'SX-K29', 'L3', 'R', 'Ch16·完全平方括号含参双解',
    '若多项式 $x^2 + (k - 1)x + 16$ 是一个完全平方式，则常数 $k$ 的值为（　　）',
    ['$\\pm 9$', '$9$ 或 $-7$', '$7$ 或 $-9$', '$9$ 或 $-9$'],
    'B',
    ['认头认尾后，确定中间项的整体系数 $(k - 1)$ 应满足正负双值。', '严禁草率在结果前直接加 $\\pm$！必须把 $(k - 1)$ 拆成两个独立的一元一次方程分别求解。', '将算出的两个值代回原式检验是否均为完全平方式。']
  ),
  mc('MATH-DEEP-260', 'SX-K29', 'L3', 'R', 'Ch16·知二求二已知和与平方和求积',
    '已知 $x + y = 5$，$x^2 + y^2 = 19$，则 $xy$ 的值为（　　）',
    ['$3$', '$6$', '$-3$', '$12$'],
    'A',
    ['写出完全平方展开式：$(x + y)^2 = x^2 + y^2 + 2xy$。', '移项得 $2xy = (x + y)^2 - (x^2 + y^2)$，算出 $2xy$ 的值。', '最后别忘除以 $2$ 求出 $xy$！']
  ),
  fill('MATH-DEEP-261', 'SX-K29', 'L3', 'R', 'Ch16·知二求二倒数型平方和',
    '已知 $a + \\dfrac{1}{a} = 4$，则 $a^2 + \\dfrac{1}{a^2} =$________．',
    ['14'], '$14$',
    ['把 $a$ 和 $\\frac{1}{a}$ 看作完全平方的两项，它们的乘积 $a \\cdot \\frac{1}{a} = 1$ 是隐含已知条件！', '套内外反号公式：$a^2 + \\frac{1}{a^2} = (a + \\frac{1}{a})^2 - 2 \\cdot a \\cdot \\frac{1}{a}$。', '代入 $4^2 - 2$ 即可秒出结果。']
  ),

  /* ==================== 第十七章 因式分解（54 题：MATH-DEEP-262 ~ MATH-DEEP-315） ==================== */

  /* --- SX-K30：因式分解定义辨析、提公因式三找与留 1 占座（9 题） --- */
  mc('MATH-DEEP-262', 'SX-K30', 'L1', 'P', 'Ch17·因式分解定义红绿灯',
    '下列从左到右的变形中，**属于**因式分解的是（　　）',
    ['$(x + 2)(x - 2) = x^2 - 4$', '$x^2 - 4 + 3x = (x + 2)(x - 2) + 3x$', '$x^2 - 4x = x(x - 4)$', '$x^2 + 1 = x\\left(x + \\dfrac{1}{x}\\right)$'],
    'C',
    ['因式分解三道安检：① 左边是多项式；② 右边最外层是乘积无加减尾巴；③ 右边因式全为整式。', '区分“整式乘法（展开成加减）”与“因式分解（打包成乘积）”。', '检查末项括号里是否混入了分式。']
  ),
  mc('MATH-DEEP-263', 'SX-K30', 'L1', 'R', 'Ch17·提公因式三找确定',
    '多项式 $6a^2b - 9ab^2$ 各项的公因式是（　　）',
    ['$6ab$', '$3a^2b^2$', '$3ab$', '$ab$'],
    'C',
    ['按三找口诀逐项找：系数 $6$ 和 $9$ 的最大公约数是多少？', '找出两项共同含有的字母 $a$ 和 $b$。', '对相同字母各取“最低次幂”而不是最高次幂！']
  ),
  mc('MATH-DEEP-264', 'SX-K30', 'L1', 'R', 'Ch17·提公因式留1占座红绿灯',
    '把多项式 $5a^2 + 5a$ 分解因式，正确的结果是（　　）',
    ['$5a(a)$', '$5(a^2 + a)$', '$a(5a + 5)$', '$5a(a + 1)$'],
    'D',
    ['先确认最大公因式是数字与字母的组合 $5a$。', '当整项 $5a$ 被完全提走后，原位必须留 $+1$ 占座！', '把结果乘回去检验是否还原成 $5a^2 + 5a$。']
  ),
  mc('MATH-DEEP-265', 'SX-K30', 'L2', 'R', 'Ch17·提公因式全提净检查',
    '分解因式 $8x^2y - 12xy^2$ 的彻底结果是（　　）',
    ['$4xy(2x - 3y)$', '$2xy(4x - 6y)$', '$4x(2xy - 3y^2)$', '$4xy(2x + 3y)$'],
    'A',
    ['三找公因式：系数 $8$ 和 $12$ 的最大公约数是 $4$，共同字母最低次是 $xy$。', '提完后瞄一眼括号里还能不能再提公约数或共同字母。', '核对括号内两项的符号保持原样。']
  ),
  mc('MATH-DEEP-266', 'SX-K30', 'L2', 'R', 'Ch17·提公因式三项留-1占座',
    '分解因式 $6x^3 - 9x^2 - 3x$ 的正确结果是（　　）',
    ['$3x(2x^2 - 3x)$', '$3x(2x^2 - 3x + 1)$', '$3x(2x^2 - 3x - 3)$', '$3x(2x^2 - 3x - 1)$'],
    'D',
    ['公因式为 $3x$，原式共有 $3$ 项，提完公因式括号里也必须保留 $3$ 项！', '盯死最后一项 $-3x \\div 3x = -1$，绝不能漏掉，也别写成 $+1$！', '用乘法展开括号检验三项是否分毫不差。']
  ),
  fill('MATH-DEEP-267', 'SX-K30', 'L2', 'F', 'Ch17·提公因式多项式填空',
    '分解因式：$4m^2n + 4mn =$________（写成整式乘积形式，如 2a(b+1)）．',
    ['4mn(m+1)', '4mn(1+m)'], '$4mn(m + 1)$',
    ['三找公因式：数字 $4$、共同字母 $m$ 和 $n$ 的最低次幂。', '第二项与公因式完全相同，提走后原地留 $1$ 占座。', '乘回验证 $4mn \\cdot m + 4mn \\cdot 1$ 是否等于原式。']
  ),
  mc('MATH-DEEP-268', 'SX-K30', 'L3', 'R', 'Ch17·因式分解局部提尾巴排雷',
    '小明把 $a^2 - 10a + 25$ 写成 $a(a - 10) + 25$，老师判错的原因是（　　）',
    ['最后结果最外层仍是加法，不是几个整式的积，且三项并无共同公因式', '提公因式时漏掉了常数 $1$', '数字计算错误', '应当先把式子改写成方程 $a^2 = 10a - 25$'],
    'A',
    ['按加减号切块看 $a^2 \\mid -10a \\mid +25$：第 $3$ 块里有没有字母 $a$？', '回忆因式分解结果最外层必须是乘号，绝不能拖着 $+25$ 的尾巴。', '记住因式分解永远不是解方程。']
  ),
  mc('MATH-DEEP-269', 'SX-K30', 'L3', 'R', 'Ch17·提公因式整体代入求值',
    '已知 $a + b = 5$，$ab = 3$，利用提公因式法求 $a^2b + ab^2$ 的值是（　　）',
    ['$8$', '$12$', '$15$', '$25$'],
    'C',
    ['先对所求多项式 $a^2b + ab^2$ 提取公因式 $ab$。', '观察提完公因式后变成 $ab(a + b)$，恰好全由已知整体组成！', '直接把 $ab = 3$ 与 $a + b = 5$ 代入相乘即可。']
  ),
  fill('MATH-DEEP-270', 'SX-K30', 'L3', 'R', 'Ch17·提公因式简便计算',
    '利用因式分解简便计算：$7.6 \\times 199 + 7.6 =$________．',
    ['1520'], '$1520$',
    ['把末尾孤零零的 $+ 7.6$ 看成 $+ 7.6 \\times 1$。', '提取公因式 $7.6$ 得 $7.6 \\times (199 + 1)$，别忘留 $1$ 占座！', '口算 $7.6 \\times 200$ 即可秒出结果。']
  ),

  /* --- SX-K31：平方差与完全平方逆用看块数二选一分解（9 题） --- */
  mc('MATH-DEEP-271', 'SX-K31', 'L1', 'P', 'Ch17·因式分解纯平方差入门',
    '分解因式 $m^2 - 25$ 的正确结果是（　　）',
    ['$(m + 5)(m - 5)$', '$(m - 5)^2$', '$(m + 25)(m - 25)$', '$(m + 5)^2$'],
    'A',
    ['先数块数：$2$ 项、无公因式、中间减号 $\\to$ 绿灯倒放平方差！', '把 $25$ 写成 $5^2$，套 $a^2 - b^2 = (a + b)(a - b)$。', '切忌把平方差错收成完全平方 $(m - 5)^2$！']
  ),
  mc('MATH-DEEP-272', 'SX-K31', 'L1', 'R', 'Ch17·因式分解平方和红绿灯',
    '下列四个二项式中，在有理数范围内**不能**用平方差公式分解因式的是（　　）',
    ['$x^2 - 9$', '$4a^2 - b^2$', '$-y^2 + 16$', '$x^2 + 9$'],
    'D',
    ['能套平方差必须满足“两项符号一正一负（减法）且都是平方”。', '注意 $-y^2 + 16$ 可以调换顺序写成 $16 - y^2 = 4^2 - y^2$，是平方差！', '挑出两项都是正平方且中间为加号的“平方和”红灯项。']
  ),
  mc('MATH-DEEP-273', 'SX-K31', 'L1', 'P', 'Ch17·因式分解纯完全平方入门',
    '分解因式 $x^2 - 6x + 9$ 的正确结果是（　　）',
    ['$(x + 3)^2$', '$(x + 3)(x - 3)$', '$(x - 9)^2$', '$(x - 3)^2$'],
    'D',
    ['数块数：$3$ 项、头 $x^2$、尾 $3^2$，验中间 $2 \\cdot x \\cdot 3 = 6x$ 恰好吻合！', '中间是减号 $-6x$，收成减号完全平方。', '展开检验是否还原成 $x^2 - 6x + 9$。']
  ),
  mc('MATH-DEEP-274', 'SX-K31', 'L2', 'R', 'Ch17·因式分解带系数平方差',
    '分解因式 $4x^2 - 25y^2$ 的正确结果是（　　）',
    ['$(2x + 5y)(2x - 5y)$', '$(4x + 5y)(4x - 5y)$', '$(2x - 5y)^2$', '$(4x + 25y)(4x - 25y)$'],
    'A',
    ['动笔先把每一项改写成“(整块)$^2$”的模样：$4x^2 = (2x)^2$，$25y^2 = (5y)^2$。', '千万别忘了把系数 $4$ 和 $25$ 开方变成 $2$ 和 $5$！', '套平方差公式展开成一加一减两括号。']
  ),
  mc('MATH-DEEP-275', 'SX-K31', 'L2', 'R', 'Ch17·因式分解真假完全平方辨析',
    '下列三项式中，**能**直接用完全平方公式分解因式的是（　　）',
    ['$x^2 + 3x + 9$', '$x^2 - 4x - 4$', '$4a^2 - 4a + 1$', '$a^2 + 2ab - b^2$'],
    'C',
    ['完全平方式三大安检：① 首尾两项都是正平方；② 中间项严格等于 $\\pm 2 \\times 首底 \\times 尾底$。', '逐项划掉尾项是负号的式子和中间项缺 $2$ 倍积的式子。', '核对唯一通过全部安检的那一项。']
  ),
  fill('MATH-DEEP-276', 'SX-K31', 'L2', 'F', 'Ch17·因式分解带系数完全平方填空',
    '分解因式：$9a^2 - 12ab + 4b^2 =$________（写成平方形式，如 (a-b)^2）．',
    ['(3a-2b)^2', '(2b-3a)^2'], '$(3a - 2b)^2$',
    ['先写显式平方：头 $(3a)^2$，尾 $(2b)^2$。', '验中间项：$2 \\times 3a \\times 2b = 12ab$，且前面是负号。', '收成完全平方形式，不要停在两个相同括号相乘！']
  ),
  mc('MATH-DEEP-277', 'SX-K31', 'L3', 'R', 'Ch17·因式分解首常尾字平方差',
    '分解因式 $36 - 49m^2$ 的正确结果是（　　）',
    ['$(6 + 7m)(6 - 7m)$', '$(7m + 6)(7m - 6)$', '$(6 - 7m)^2$', '$(36 + 7m)(36 - 7m)$'],
    'A',
    ['平方差谁在减号前面谁就排在前面：$36 = 6^2$ 在前，$49m^2 = (7m)^2$ 在后。', '注意 $(7m + 6)(7m - 6) = 49m^2 - 36$，与原式正好差一个负号！', '按 $a^2 - b^2 = (a + b)(a - b)$ 准确写出。']
  ),
  mc('MATH-DEEP-278', 'SX-K31', 'L3', 'R', 'Ch17·因式分解分数系数完全平方',
    '分解因式 $\\dfrac{1}{4}x^2 + xy + y^2$ 的正确结果是（　　）',
    ['$\\left(\\dfrac{1}{4}x + y\\right)^2$', '$\\left(\\dfrac{1}{2}x + y\\right)^2$', '$\\left(\\dfrac{1}{2}x - y\\right)^2$', '$\\left(\\dfrac{1}{2}x + y\\right)\\left(\\dfrac{1}{2}x - y\\right)$'],
    'B',
    ['把首项 $\\frac{1}{4}x^2$ 改写成整块平方 $(\\frac{1}{2}x)^2$。', '验证中间项：$2 \\times \\frac{1}{2}x \\times y = xy$，正好完全吻合！', '收拢成加号完全平方即可。']
  ),
  fill('MATH-DEEP-279', 'SX-K31', 'L3', 'R', 'Ch17·因式分解平方差简算小数',
    '利用平方差公式简便计算：$6.5^2 - 3.5^2 =$________．',
    ['30'], '$30$',
    ['套平方差公式逆用：$6.5^2 - 3.5^2 = (6.5 + 3.5)(6.5 - 3.5)$。', '分别口算括号里的和与差。', '两数相乘秒得整数答案！']
  ),

  /* --- SX-K32：一提二套三查防早停、首负必提与大数简算（9 题） --- */
  mc('MATH-DEEP-280', 'SX-K32', 'L1', 'R', 'Ch17·因式分解一提二套防早停',
    '把多项式 $2x^2 - 18$ 彻底分解因式，正确的结果是（　　）',
    ['$2(x^2 - 9)$', '$(2x + 6)(x - 3)$', '$2(x - 3)^2$', '$2(x + 3)(x - 3)$'],
    'D',
    ['第一步“一提”：提取数字公因式 $2$ 得 $2(x^2 - 9)$。', '第二步强制停 $2$ 秒盯括号：$x^2 - 9 = x^2 - 3^2$ 还能继续套平方差，绝不能早停！', '拆彻底后再检查每个括号已是一次式不能再分。']
  ),
  mc('MATH-DEEP-281', 'SX-K32', 'L1', 'R', 'Ch17·因式分解何时准停手红绿灯',
    '把多项式 $5t^3 + 20t$ 彻底分解因式，正确的结果是（　　）',
    ['$5t(t^2 + 4)$', '$5t(t + 2)(t - 2)$', '$5t(t + 2)^2$', '$5(t^3 + 4t)$'],
    'A',
    ['第一步把数字最大公约数和共同字母公因式一次提净。', '停 $2$ 秒盯括号：观察括号里剩下的两项中间是加号还是减号？', '牢记实数范围内“两项正平方相加（平方和）”无法继续分解。']
  ),
  mc('MATH-DEEP-282', 'SX-K32', 'L1', 'R', 'Ch17·因式分解首负必提入门',
    '分解因式 $-x^2 + 16$ 的正确结果是（　　）',
    ['$-(x - 4)^2$', '$-(x + 4)(x - 4)$', '$-(x + 4)^2$', '$(x + 4)(x - 4)$'],
    'B',
    ['打头带负号，先提负号把括号里两项全翻面：$-(x^2 - 16)$。', '再对括号里的 $x^2 - 16$ 套平方差公式。', '注意最前面的负号必须一路保留到最终结果！']
  ),
  mc('MATH-DEEP-283', 'SX-K32', 'L2', 'R', 'Ch17·因式分解首负两步完全平方',
    '把 $-2a^2 + 4a - 2$ 彻底分解因式，正确的结果是（　　）',
    ['$-2(a^2 - 2a + 1)$', '$-2(a + 1)^2$', '$-2(a - 1)^2$', '$2(a - 1)^2$'],
    'C',
    ['第一步首负必提：把 $-2$ 提到括号外，括号内三项全员变号得 $-2(a^2 - 2a + 1)$。', '第二步停 $2$ 秒盯括号：发现 $a^2 - 2a + 1$ 正好是完全平方式！', '收拢成完全平方并确认外面的 $-2$ 未丢。']
  ),
  mc('MATH-DEEP-284', 'SX-K32', 'L2', 'R', 'Ch17·因式分解提字母加套公式',
    '彻底分解因式 $a^3 - 4a$ 的结果是（　　）',
    ['$a(a + 2)(a - 2)$', '$a(a^2 - 4)$', '$a(a - 2)^2$', '$(a^2 + 2a)(a - 2)$'],
    'A',
    ['第一步提共同字母公因式 $a$ 得 $a(a^2 - 4)$。', '停 $2$ 秒防早停：继续把括号里的 $a^2 - 4$ 套平方差拆净。', '检查三个因式都是最简一次式。']
  ),
  fill('MATH-DEEP-285', 'SX-K32', 'L2', 'F', 'Ch17·因式分解双字母两步填空',
    '彻底分解因式：$2xy^2 - 8x =$________（如 2x(y+1)(y-1)）．',
    ['2x(y+2)(y-2)', '2x(y-2)(y+2)'], '$2x(y + 2)(y - 2)$',
    ['一提：数字 $2$ 和共同字母 $x$ 一次提净，得 $2x(y^2 - 4)$。', '二套：把括号内的 $y^2 - 4$ 用平方差继续拆彻底。', '三查：确认没有漏掉外面的 $2x$。']
  ),
  mc('MATH-DEEP-286', 'SX-K32', 'L3', 'R', 'Ch17·因式分解三项提字母套完全平方',
    '彻底分解因式 $2k^3 + 8k^2 + 8k$ 的结果是（　　）',
    ['$2k(k^2 + 4k + 4)$', '$2k(k + 2)(k - 2)$', '$2(k + 2)^2$', '$2k(k + 2)^2$'],
    'D',
    ['一提：同时提出系数最大公约数 $2$ 和最低次共同字母 $k$。', '二套：盯住括号里的 $k^2 + 4k + 4$，验证首尾平方与中间 $2$ 倍积。', '三查：收成完全平方并保留前面的 $2k$。']
  ),
  mc('MATH-DEEP-287', 'SX-K32', 'L3', 'R', 'Ch17·因式分解年份大数简算',
    '利用因式分解计算 $2026^2 - 2026 \\times 2025$ 的结果是（　　）',
    ['$1$', '$2025$', '$2026$', '$4051$'],
    'C',
    ['严禁硬算大数乘法！观察两项都含有共同数字公因式 $2026$。', '提取公因式 $2026$ 得 $2026 \\times (2026 - 2025)$。', '括号里算出 $1$，一秒口算得最终结果！']
  ),
  fill('MATH-DEEP-288', 'SX-K32', 'L3', 'R', 'Ch17·因式分解首负双字母两步填空',
    '彻底分解因式：$-3m^2n + 12n =$________（如 -3n(m+1)(m-1)）．',
    ['-3n(m+2)(m-2)', '-3n(m-2)(m+2)', '3n(2+m)(2-m)', '3n(2-m)(2+m)'], '$-3n(m + 2)(m - 2)$',
    ['一提首负与公因式：把 $-3n$ 整体提出来，括号内两项同时变号得 $-3n(m^2 - 4)$。', '二套：停 $2$ 秒把 $m^2 - 4$ 用平方差拆彻底。', '乘回验算 $-3n(m^2 - 4) = -3m^2n + 12n$ 无误。']
  ),

  /* --- SX-K33：反号括号翻面提整块与偶次方免变号（9 题） --- */
  mc('MATH-DEEP-289', 'SX-K33', 'L1', 'P', 'Ch17·提公因式反号括号翻面入门',
    '把 $2a(x - 1) + 3b(1 - x)$ 分解因式，正确的结果是（　　）',
    ['$(x - 1)(2a + 3b)$', '$(x + 1)(2a - 3b)$', '$(1 - x)(2a + 3b)$', '$(x - 1)(2a - 3b)$'],
    'D',
    ['千万别把括号拆开！观察 $(1 - x)$ 与 $(x - 1)$ 互为相反数。', '把 $(1 - x)$ 翻面写成 $-(x - 1)$，前面的 $+3b$ 立刻变成 $-3b$。', '整体提取公因式括号 $(x - 1)$ 即可。']
  ),
  mc('MATH-DEEP-290', 'SX-K33', 'L1', 'R', 'Ch17·提公因式反号减翻正红绿灯',
    '把 $5x(a - b) - 2y(b - a)$ 分解因式，正确的结果是（　　）',
    ['$(a - b)(5x - 2y)$', '$(b - a)(5x - 2y)$', '$(a - b)(5x + 2y)$', '$(a + b)(5x + 2y)$'],
    'C',
    ['把后面的反号括号 $(b - a)$ 翻面成 $-(a - b)$。', '盯死外面的减号：$-2y \\cdot [-(a - b)]$ 负负得正变成 $+2y(a - b)$！', '再整体提取 $(a - b)$ 合并剩下部分。']
  ),
  mc('MATH-DEEP-291', 'SX-K33', 'L1', 'R', 'Ch17·提公因式偶次反号免变号',
    '下列变形中，**正确**的是（　　）',
    ['$(b - a)^2 = -(a - b)^2$', '$(b - a)^2 = (a - b)^2$', '$(b - a)^3 = (a - b)^3$', '$b - a = a - b$'],
    'B',
    ['用纯数字照妖镜验真：设 $a = 7,\\ b = 3$，分别算 $(3 - 7)^2$ 与 $(7 - 3)^2$！', '记住：偶次方吃掉负号直接免变号，奇次方翻面必须提负号！', '选出唯一恒成立的等式。']
  ),
  mc('MATH-DEEP-292', 'SX-K33', 'L2', 'R', 'Ch17·提公因式反号留-1占座',
    '分解因式 $3m(x - 2) + (2 - x)$ 的正确结果是（　　）',
    ['$(x - 2)(3m + 1)$', '$3m(x - 2)$', '$(x - 2)(3m - 1)$', '$(2 - x)(3m - 1)$'],
    'C',
    ['先把反号括号翻面统一，注意括号外面的正负号同步变化。', '把整块括号看成大字母 $M$ 来提公因式，整块提走后原位必须留 $1$（带符号）占座！', '把结果乘回去验证是否与原式两项完全一致。']
  ),
  mc('MATH-DEEP-293', 'SX-K33', 'L2', 'R', 'Ch17·提公因式偶次反号提整块',
    '分解因式 $(a - b)^2 + 3(b - a)$ 的正确结果是（　　）',
    ['$(a - b)(a - b + 3)$', '$(a - b)(a - b - 3)$', '$(a - b)(a + b - 3)$', '$(a - b)(3 - a + b)$'],
    'B',
    ['把后面的一次反号括号 $+3(b - a)$ 翻面变成 $-3(a - b)$。', '提取整块公因式 $(a - b)$，前项剩下一只 $(a - b)$，后项剩下 $-3$。', '把剩余部分装进第二个括号即可。']
  ),
  fill('MATH-DEEP-294', 'SX-K33', 'L2', 'F', 'Ch17·提公因式反号括号填空',
    '分解因式：$4a(p - q) + 5b(q - p) =$________（如 (p-q)(a-b)）．',
    ['(p-q)(4a-5b)', '(4a-5b)(p-q)', '(q-p)(5b-4a)', '(5b-4a)(q-p)'], '$(p - q)(4a - 5b)$',
    ['把 $(q - p)$ 翻面成 $-(p - q)$，前面 $+5b$ 变 $-5b$。', '整体提取公因式括号 $(p - q)$。', '把剩下的两项装进第二个括号。']
  ),
  mc('MATH-DEEP-295', 'SX-K33', 'L3', 'R', 'Ch17·因式分解反号提完防早停',
    '彻底分解因式 $a^2(x - y) + 4(y - x)$ 的结果是（　　）',
    ['$(x - y)(a^2 - 4)$', '$(x - y)(a + 2)(a - 2)$', '$(x - y)(a^2 + 4)$', '$(x - y)(a - 2)^2$'],
    'B',
    ['先翻面统一括号：$a^2(x - y) - 4(x - y)$。', '提取整块公因式 $(x - y)$ 得 $(x - y)(a^2 - 4)$。', '强制停 $2$ 秒防早停：把第二个括号里的 $a^2 - 4$ 用平方差继续拆彻底！']
  ),
  mc('MATH-DEEP-296', 'SX-K33', 'L3', 'R', 'Ch17·提公因式偶次反号留1化简',
    '分解因式 $2(q - p)^2 + (p - q)$ 的最简结果是（　　）',
    ['$(p - q)(2p - 2q + 1)$', '$(p - q)(2p - 2q - 1)$', '$(p - q)(2p - 2q)$', '$(q - p)(2q - 2p + 1)$'],
    'A',
    ['利用偶次方免变号：把 $(q - p)^2$ 无痛换成 $(p - q)^2$。', '提取整块 $(p - q)$，后项提光必留 $+1$ 占座：$(p - q)[2(p - q) + 1]$。', '把中括号里展开化简成干净的一次多项式。']
  ),
  fill('MATH-DEEP-297', 'SX-K33', 'L3', 'R', 'Ch17·因式分解反号提整块防早停填空',
    '彻底分解因式：$m^2(x - y) - 9(x - y) =$________（如 (x-y)(m+1)(m-1)）．',
    ['(x-y)(m+3)(m-3)', '(x-y)(m-3)(m+3)', '(m+3)(m-3)(x-y)', '(m-3)(m+3)(x-y)'], '$(x - y)(m + 3)(m - 3)$',
    ['先整体提取公因式括号 $(x - y)$。', '停 $2$ 秒盯住剩下的 $(m^2 - 9)$，发现它是平方差！', '把平方差拆到底写成三个一次因式的乘积。']
  ),

  /* --- SX-K34：整体换元打包套公式、高次连拆与外挂尾巴先破后立（9 题） --- */
  mc('MATH-DEEP-298', 'SX-K34', 'L1', 'P', 'Ch17·换元整体平方差入门',
    '把 $(x - 1)^2 - 4$ 分解因式，正确的结果是（　　）',
    ['$(x + 1)(x - 3)$', '$(x - 1 + 2)(x - 1 - 2)$', '$(x + 3)(x - 5)$', '$(x - 3)^2$'],
    'A',
    ['把 $(x - 1)$ 打包看成大字母 $M$，原式就是 $M^2 - 2^2 = (M + 2)(M - 2)$。', '把 $M$ 换回 $(x - 1)$ 得 $(x - 1 + 2)(x - 1 - 2)$。', '务必把每个括号里的同类常数合并到底！']
  ),
  mc('MATH-DEEP-299', 'SX-K34', 'L1', 'P', 'Ch17·换元整体完全平方入门',
    '把 $(x + y)^2 - 8(x + y) + 16$ 分解因式，正确的结果是（　　）',
    ['$(x + y + 4)^2$', '$(x + y - 8)^2$', '$(x - y - 4)^2$', '$(x + y - 4)^2$'],
    'D',
    ['严禁展开炸成 $6$ 项！把整块 $(x + y)$ 捂住喊它大字母 $M$。', '原式秒变 $M^2 - 8M + 16$，一眼收成完全平方 $(M - 4)^2$。', '把 $M$ 换回 $(x + y)$ 即可。']
  ),
  mc('MATH-DEEP-300', 'SX-K34', 'L1', 'R', 'Ch17·双连拆高次防早停',
    '彻底分解因式 $x^4 - 1$ 的正确结果是（　　）',
    ['$(x^2 + 1)(x^2 - 1)$', '$(x + 1)^2(x - 1)^2$', '$(x^2 + 1)(x + 1)(x - 1)$', '$(x^2 - 1)^2$'],
    'C',
    ['第一次把 $x^4 - 1$ 看成 $(x^2)^2 - 1^2$，套平方差得 $(x^2 + 1)(x^2 - 1)$。', '停 $2$ 秒逐个括号扫雷：左边是加号停手，右边 $x^2 - 1$ 仍是平方差！', '把右边继续拆净才算分解彻底。']
  ),
  mc('MATH-DEEP-301', 'SX-K34', 'L2', 'R', 'Ch17·换元合并后再提公因式',
    '彻底分解因式 $(2k + 1)^2 - 9$ 的结果是（　　）',
    ['$(2k + 4)(2k - 2)$', '$2(k + 2)(2k - 2)$', '$4(k + 2)(k - 1)$', '$4(k - 2)(k + 1)$'],
    'C',
    ['先整体套平方差并合并常数得 $(2k + 4)(2k - 2)$。', '终极防扣分一瞥：检查两个括号里各自还能提出几？', '把两个括号各自提出来的 $2$ 乘成 $4$ 放到最前面！']
  ),
  mc('MATH-DEEP-302', 'SX-K34', 'L2', 'R', 'Ch17·因式分解先破后立标准',
    '把 $(x - 1)(x - 3) + 1$ 分解因式，正确的结果是（　　）',
    ['$(x - 1)(x - 3) + 1$ 不能分解', '$(x - 2)^2$', '$(x + 2)^2$', '$(x - 4)(x + 1)$'],
    'B',
    ['后面拖着 $+1$ 的加法尾巴且无公因式，立刻启动“先破后立”！', '先破：把前面两个括号彻底展开再合并末尾的 $+1$，得到 $x^2 - 4x + 4$。', '后立：对新三项式套完全平方公式打包。']
  ),
  fill('MATH-DEEP-303', 'SX-K34', 'L2', 'F', 'Ch17·双连拆高次四次方填空',
    '彻底分解因式：$16x^4 - 1 =$________（如 (2x^2+1)(x+1)(x-1)）．',
    ['(4x^2+1)(2x+1)(2x-1)', '(4x^2+1)(2x-1)(2x+1)', '(2x+1)(2x-1)(4x^2+1)', '(2x-1)(2x+1)(4x^2+1)'], '$(4x^2 + 1)(2x + 1)(2x - 1)$',
    ['先写成 $(4x^2)^2 - 1^2$，第一次拆平方差得 $(4x^2 + 1)(4x^2 - 1)$。', '绝不能早停！继续把第二括号 $(2x)^2 - 1^2$ 再拆一次平方差。', '核对第一括号是加号平方和，不能再拆。']
  ),
  mc('MATH-DEEP-304', 'SX-K34', 'L3', 'R', 'Ch17·换元双括号平方差防变号',
    '彻底分解因式 $(2a + b)^2 - (a - b)^2$ 的结果是（　　）',
    ['$3a(a + 2b)$', '$3a^2$', '$(3a + 2b)(a)$', '$3a(a - 2b)$'],
    'A',
    ['套整体平方差写中括号：$[(2a + b) + (a - b)][(2a + b) - (a - b)]$。', '盯死第二个中括号里的减号：$-(a - b) = -a + b$，绝不能漏变 $+b$！', '合并两个中括号内同类项并把单项式写在前头。']
  ),
  mc('MATH-DEEP-305', 'SX-K34', 'L3', 'R', 'Ch17·双连拆压轴完全平方',
    '彻底分解因式 $(x^2 + 1)^2 - 4x^2$ 的结果是（　　）',
    ['$(x^2 + 2x + 1)(x^2 - 2x + 1)$', '$(x + 1)^2(x - 1)^2$', '$(x^2 + 1 + 2x)(x - 1)^2$', '$(x^2 - 1)^2$'],
    'B',
    ['第一步把 $4x^2$ 看作 $(2x)^2$，整体套平方差得 $(x^2 + 1 + 2x)(x^2 + 1 - 2x)$。', '第二步停 $2$ 秒盯两个括号：按降幂排开，是不是两个标准的完全平方式？', '把两个括号同时收成平方形式才算彻底！']
  ),
  fill('MATH-DEEP-306', 'SX-K34', 'L3', 'R', 'Ch17·换元带系数整体完全平方',
    '分解因式：$4(m + n)^2 - 12(m + n) + 9 =$________（写成最简平方形式，如 (a+b-1)^2）．',
    ['(2m+2n-3)^2', '(3-2m-2n)^2'], '$(2m + 2n - 3)^2$',
    ['把 $2(m + n)$ 看作头、$3$ 看作尾，验中间 $2 \\times 2(m + n) \\times 3 = 12(m + n)$ 完全吻合！', '先收成 $[2(m + n) - 3]^2$。', '把里面的小括号展开合并成最简括号形式。']
  ),

  /* --- SX-K35：四项式 2+2 抱团提公因式与 3+1 凑平方差分解（9 题） --- */
  mc('MATH-DEEP-307', 'SX-K35', 'L1', 'P', 'Ch17·分组分解2+2全正入门',
    '用分组分解法把 $ab + 2a + 3b + 6$ 分解因式，正确的结果是（　　）',
    ['$(a + 6)(b + 1)$', '$(a + 2)(b + 3)$', '$(a + 3)(b + 2)$', '$a(b + 2) + 3(b + 2)$'],
    'C',
    ['4 项没有共同公因式，采用“$2 + 2$”抱团：前两项一组提 $a$，后两项一组提 $3$。', '观察两组提完后冒出了一模一样的整块括号 $(b + 2)$。', '再次整体提取 $(b + 2)$ 化成两个整式的乘积！']
  ),
  mc('MATH-DEEP-308', 'SX-K35', 'L1', 'P', 'Ch17·分组分解2+2含负号',
    '分解因式 $x^2 - 2x + xy - 2y$ 的正确结果是（　　）',
    ['$(x - 2)(x - y)$', '$(x + 2)(x + y)$', '$(x - 2)(x + y)$', '$(x + 2)(x - y)$'],
    'C',
    ['前两项一组 $(x^2 - 2x)$ 提 $x$，后两项一组 $(xy - 2y)$ 提 $y$。', '确认两组提完都剩下 $(x - 2)$。', '把公因式 $(x - 2)$ 提出来合并剩余的 $x + y$。']
  ),
  mc('MATH-DEEP-309', 'SX-K35', 'L1', 'P', 'Ch17·分组分解3+1标准入门',
    '分解因式 $x^2 + 4x + 4 - y^2$ 的正确结果是（　　）',
    ['$(x + 2 + y)(x + 2 - y)$', '$(x - 2 + y)(x - 2 - y)$', '$(x + 2)^2 - y^2$', '$(x + y + 2)^2$'],
    'A',
    ['扫一眼前三项 $x^2 + 4x + 4$，正好凑成一个完全平方式！', '按“$3 + 1$”抱团写成 $(x + 2)^2 - y^2$。', '再对整体套一次平方差公式，写成两个括号相乘。']
  ),
  mc('MATH-DEEP-310', 'SX-K35', 'L2', 'R', 'Ch17·分组分解2+2平方差配提公',
    '分解因式 $a^2 - b^2 + 2a + 2b$ 的正确结果是（　　）',
    ['$(a + b)(a - b + 2)$', '$(a - b)(a + b + 2)$', '$(a + b)(a - b - 2)$', '$(a + b)(a + b + 2)$'],
    'A',
    ['采用“$2 + 2$”抱团：前两项 $(a^2 - b^2)$ 套平方差，后两项 $(2a + 2b)$ 提公因式 $2$。', '写出 $(a + b)(a - b) + 2(a + b)$，发现共享公因式 $(a + b)$！', '整体提 $(a + b)$ 合并余项。']
  ),
  mc('MATH-DEEP-311', 'SX-K35', 'L2', 'R', 'Ch17·分组分解2+2提光留1',
    '分解因式 $m^2 - n^2 + m - n$ 的正确结果是（　　）',
    ['$(m - n)(m + n)$', '$(m - n)(m + n - 1)$', '$(m + n)(m - n + 1)$', '$(m - n)(m + n + 1)$'],
    'D',
    ['按“$2 + 2$”抱团：$(m + n)(m - n) + (m - n)$。', '提取整块公因式 $(m - n)$ 时，后半截整块提光必须留 $+1$ 占座！', '把乘积结果写完整，别丢掉 $+1$。']
  ),
  fill('MATH-DEEP-312', 'SX-K35', 'L2', 'F', 'Ch17·分组分解2+2负号添括填空',
    '分解因式：$ax - ay - bx + by =$________（如 (x-y)(a-b)）．',
    ['(x-y)(a-b)', '(a-b)(x-y)', '(y-x)(b-a)', '(b-a)(y-x)'], '$(x - y)(a - b)$',
    ['前两项提 $a$ 得 $a(x - y)$；后两项 $-bx + by$ 提 $-b$ 时括号内全变号得 $-b(x - y)$！', '确认两个括号都是 $(x - y)$ 后整块提出。', '乘回验算四项符号全部吻合。']
  ),
  mc('MATH-DEEP-313', 'SX-K35', 'L3', 'R', 'Ch17·分组分解首负3+1防变号',
    '彻底分解因式 $9 - a^2 + 2ab - b^2$ 的正确结果是（　　）',
    ['$(3 + a - b)(3 - a - b)$', '$(3 + a + b)(3 - a - b)$', '$(3 + a - b)(3 - a + b)$', '$(3 - a + b)^2$'],
    'C',
    ['按“$3 + 1$”抱团：后三项在负号后面添括号全变号得 $9 - (a^2 - 2ab + b^2)$！', '收成平方差 $3^2 - (a - b)^2 = [3 + (a - b)][3 - (a - b)]$。', '去第二个中括号内的小括号时，$3 - (a - b)$ 必须变成 $3 - a + b$！']
  ),
  mc('MATH-DEEP-314', 'SX-K35', 'L3', 'R', 'Ch17·分组分解判断分组方案',
    '分解四项式 $k^2 - 2k + 1 - t^2$ 时，最恰当的分组方式是（　　）',
    ['$(k^2 - 2k) + (1 - t^2)$', '$(k^2 - t^2) + (-2k + 1)$', '$(k^2 - 2k + 1) - t^2$', '$(k^2 + 1) - (2k + t^2)$'],
    'C',
    ['记住分组唯一标尺：分组分解后必须还能继续提公因式或套平方差！', '扫一眼前三项是否正好构成一个完全平方式？', '挑出能顺利化为“完全平方 $-$ 平方”的那一组。']
  ),
  fill('MATH-DEEP-315', 'SX-K35', 'L3', 'R', 'Ch17·分组分解3+1代入求值',
    '已知 $a - b = 5$，利用分组分解法化简并求值：$a^2 - 2ab + b^2 - 9 =$________．',
    ['16'], '$16$',
    ['把前三项 $a^2 - 2ab + b^2$ 打包收成完全平方 $(a - b)^2$。', '原式化为 $(a - b)^2 - 9$（也可再套平方差 $(a - b + 3)(a - b - 3)$）。', '把已知 $a - b = 5$ 直接整体代入计算即可！']
  ),

  /* ==================== 第十八章 分式（90 题：MATH-DEEP-316 ~ MATH-DEEP-405） ==================== */

  /* --- SX-K36：分式概念识别看原式防 π 陷阱与有意义无意义（9 题） --- */
  mc('MATH-DEEP-316', 'SX-K36', 'L1', 'P', 'Ch18·分式识别基础判断',
    '下列各式子中，**属于**分式的是（　　）',
    ['$\\dfrac{x + 2}{5}$', '$\\dfrac{3a}{\\pi}$', '$\\dfrac{2}{3}x - 1$', '$\\dfrac{7}{m + 2}$'],
    'D',
    ['分式只盯分母看：分母里必须含有字母，分子有没有字母无所谓！', '牢记 $\\pi$ 是圆周率数字常数，不是字母！', '逐个检查四个选项的分母，找出真含字母的那一个。']
  ),
  mc('MATH-DEEP-317', 'SX-K36', 'L1', 'R', 'Ch18·分式识别看原式与π陷阱',
    '在下列 $5$ 个式子：$\\dfrac{2}{3}x$，$\\dfrac{2x + 1}{y}$，$\\dfrac{x + y}{4}$，$\\dfrac{5}{\\pi}$，$\\dfrac{m^2 - 1}{m - 1}$ 中，分式的个数是（　　）',
    ['$1$ 个', '$2$ 个', '$3$ 个', '$4$ 个'],
    'B',
    ['把 $\\pi$ 当成 $3.14$ 看，先排除所有纯数字分母的整式。', '牢记“看原式长相，绝不许先约分再判”！', '检查最后一式原分母里有没有字母，再清点总个数。']
  ),
  mc('MATH-DEEP-318', 'SX-K36', 'L1', 'P', 'Ch18·分式有意义基础条件',
    '当 $x$ 取何值时，分式 $\\dfrac{x + 1}{2x - 4}$ **有意义**？（　　）',
    ['$x \\neq 2$', '$x = 2$', '$x \\neq -1$', '$x \\neq 4$'],
    'A',
    ['分式有意义只看分母（连分子都不用看！）：令分母 $\\neq 0$。', '解不等式 $2x - 4 \\neq 0$。', '注意审题问“有意义”用 $\\neq$，不要错看成“无意义”用 $=$！']
  ),
  mc('MATH-DEEP-319', 'SX-K36', 'L2', 'R', 'Ch18·分式无意义审题红绿灯',
    '当 $x$ 取何值时，分式 $\\dfrac{x - 5}{3x + 9}$ **无意义**？（　　）',
    ['$x = 5$', '$x \\neq -3$', '$x = 3$', '$x = -3$'],
    'D',
    ['圈出题干关键词“无意义”：分式无意义等价于分母等于 $0$！', '令分母 $3x + 9 = 0$ 并移项求解。', '不要被分子 $x - 5$ 干扰！']
  ),
  mc('MATH-DEEP-320', 'SX-K36', 'L2', 'R', 'Ch18·分式有意义双禁值且字红线',
    '分式 $\\dfrac{2x}{(x - 1)(x + 5)}$ 有意义的条件是（　　）',
    ['$x \\neq 1$ 且 $x \\neq -5$', '$x \\neq 1$ 或 $x \\neq -5$', '$x = 1$ 或 $x = -5$', '$x \\neq 0$'],
    'A',
    ['令乘积分母 $(x - 1)(x + 5) \\neq 0$，两个括号都不能等于 $0$！', '辨析“且”与“或”：必须同时避开两个雷区，应填哪一个连接词？', '思考若填“或”，取 $x = 1$ 时虽满足 $x \\neq -5$ 但分母已经变 $0$！']
  ),
  fill('MATH-DEEP-321', 'SX-K36', 'L2', 'F', 'Ch18·分式无意义填空',
    '当 $x =$________时，分式 $\\dfrac{x + 4}{2x - 6}$ 无意义．',
    ['3'], '$3$',
    ['分式无意义只须令分母等于 $0$。', '解一元一次方程 $2x - 6 = 0$。', '代入分母验算是否确实等于 $0$。']
  ),
  mc('MATH-DEEP-322', 'SX-K36', 'L3', 'R', 'Ch18·分式绝对值分母有意义',
    '当 $x$ 满足什么条件时，分式 $\\dfrac{3}{|x| - 2}$ 有意义？（　　）',
    ['$x \\neq 2$', '$x \\neq -2$', '$x \\neq 0$', '$x \\neq \\pm 2$'],
    'D',
    ['令分母 $|x| - 2 \\neq 0$，移项得 $|x| \\neq 2$。', '回忆绝对值等于 $2$ 的实数有几个（正负两个！）？', '因此必须把正负两个数同时排除！']
  ),
  mc('MATH-DEEP-323', 'SX-K36', 'L3', 'R', 'Ch18·分式识别实际列式',
    '已知长方形的面积为 $S$，宽为 $(a + 3)$，则长方形的长用代数式表示及式子类别判断均正确的是（　　）',
    ['$\\dfrac{S}{a + 3}$，是分式', '$\\dfrac{a + 3}{S}$，是整式', '$\\dfrac{S}{a + 3}$，是整式', '$S(a + 3)$，是分式'],
    'A',
    ['长方形的长等于面积除以宽，写出商的分式形式。', '检查分子和分母是不是整式，以及分母中是否含有字母。', '同时核对代数式和分类判断两项均无误。']
  ),
  fill('MATH-DEEP-324', 'SX-K36', 'L3', 'R', 'Ch18·分式双重无意义求解',
    '若分式 $\\dfrac{x + 1}{x^2 - 16}$ 无意义，则 $x$ 的值为________（若有两解用“或”连接）．',
    ['4或-4', '-4或4', '±4', '4,-4', '-4,4'], '$4$ 或 $-4$',
    ['分式无意义即分母 $x^2 - 16 = 0$。', '把分母因式分解为 $(x + 4)(x - 4) = 0$。', '写出使分母为 $0$ 的两个解并用“或”连接。']
  ),

  /* --- SX-K37：分式值为 0 双重安检门与恒有意义辨析（9 题） --- */
  mc('MATH-DEEP-325', 'SX-K37', 'L1', 'P', 'Ch18·值为0一次分子入门',
    '若分式 $\\dfrac{x + 5}{x - 1}$ 的值为 $0$，则 $x$ 的值是（　　）',
    ['$x = -5$', '$x = 1$', '$x = 5$', '$x = -1$'],
    'A',
    ['过双重安检门：① 分子 $x + 5 = 0$；② 分母 $x - 1 \\neq 0$。', '先解分子等于 $0$ 得到候选解。', '代入分母检验确实不为 $0$ 后确认答案。']
  ),
  mc('MATH-DEEP-326', 'SX-K37', 'L1', 'R', 'Ch18·恒有意义金钟罩红绿灯',
    '下列分式中，无论 $x$ 取何实数，**一定有意义**的是（　　）',
    ['$\\dfrac{1}{x - 1}$', '$\\dfrac{1}{x^2 - 1}$', '$\\dfrac{1}{|x|}$', '$\\dfrac{1}{x^2 + 4}$'],
    'D',
    ['恒有意义要求分母永远不可能等于 $0$！', '检查 $|x|$ 在 $x = 0$ 时会不会变 $0$？$x^2 - 1$ 在 $x = \\pm 1$ 时会不会变 $0$？', '回忆“偶次幂（或绝对值）$+$ 严格正数”恒大于 $0$ 的金钟罩规律！']
  ),
  mc('MATH-DEEP-327', 'SX-K37', 'L1', 'R', 'Ch18·值为0平方差枪毙假解',
    '若分式 $\\dfrac{x^2 - 4}{x - 2}$ 的值为 $0$，则 $x$ 的值是（　　）',
    ['$2$', '$-2$', '$\\pm 2$', '$0$'],
    'B',
    ['第一门（分子 $= 0$）：解 $x^2 - 4 = 0$ 得两个候选解 $2$ 和 $-2$。', '第二门（分母 $\\neq 0$）：由 $x - 2 \\neq 0$ 必须当场枪毙哪一个假解？', '留下唯一通过双重安检的合法解！']
  ),
  mc('MATH-DEEP-328', 'SX-K37', 'L2', 'R', 'Ch18·值为0绝对值枪毙假解',
    '若分式 $\\dfrac{|x| - 3}{x - 3}$ 的值为 $0$，则 $x$ 的值是（　　）',
    ['$3$', '$\\pm 3$', '$0$', '$-3$'],
    'D',
    ['第一门：由 $|x| - 3 = 0$ 得 $|x| = 3$，有正负两个候选值。', '第二门：由分母 $x - 3 \\neq 0$ 得 $x \\neq 3$，把 $3$ 划掉！', '严防漏验分母直接选 $\\pm 3$。']
  ),
  mc('MATH-DEEP-329', 'SX-K37', 'L2', 'R', 'Ch18·值为0乘积分子双解筛查',
    '若分式 $\\dfrac{(x - 1)(x + 2)}{x^2 - 1}$ 的值为 $0$，则 $x$ 的值是（　　）',
    ['$x = -2$', '$x = 1$', '$x = 1$ 或 $x = -2$', '$x = -1$'],
    'A',
    ['第一门：令分子 $(x - 1)(x + 2) = 0$，得两个候选解 $x = 1$ 或 $x = -2$。', '第二门：令分母 $x^2 - 1 \\neq 0$，即 $x \\neq \\pm 1$。', '剔除踩雷的候选解，保留唯一真解。']
  ),
  fill('MATH-DEEP-330', 'SX-K37', 'L2', 'F', 'Ch18·值为0双重安检填空',
    '若分式 $\\dfrac{x^2 - 9}{x + 3}$ 的值为 $0$，则 $x =$________．',
    ['3'], '$3$',
    ['第一门：由 $x^2 - 9 = 0$ 得 $x = 3$ 或 $x = -3$。', '第二门：由分母 $x + 3 \\neq 0$ 得 $x \\neq -3$，舍去 $-3$。', '把留下的解代回原式验算分子为 $0$ 且分母为 $6 \\neq 0$。']
  ),
  mc('MATH-DEEP-331', 'SX-K37', 'L3', 'R', 'Ch18·值为0隐藏无解陷阱',
    '使分式 $\\dfrac{x - 3}{x^2 - 9}$ 的值为 $0$ 的实数 $x$ 的取值情况是（　　）',
    ['$x = 3$', '$x = -3$', '$x = \\pm 3$', '不存在这样的实数 $x$'],
    'D',
    ['第一门：令分子 $x - 3 = 0$，只得到唯一的候选值 $x = 3$。', '第二门：把 $x = 3$ 代入分母 $x^2 - 9$，算出分母等于多少？', '当唯一候选值也被第二道安检门枪毙时，意味着什么？']
  ),
  mc('MATH-DEEP-332', 'SX-K37', 'L3', 'R', 'Ch18·恒有意义含参判断',
    '下列分式中，无论 $x$ 取何实数都**恒有意义**的是（　　）',
    ['$\\dfrac{x}{(x - 2)^2 + 1}$', '$\\dfrac{x}{(x - 2)^2}$', '$\\dfrac{x}{x^2 - 4x + 4}$', '$\\dfrac{x}{|x - 2|}$'],
    'A',
    ['检查哪一个分母能保证严格大于 $0$（永远取不到 $0$）！', '试代 $x = 2$ 到后三个分母里，看看它们会不会立刻变 $0$！', '只有“非负平方（或绝对值）$+$ 正数”才具备恒有意义金钟罩。']
  ),
  fill('MATH-DEEP-333', 'SX-K37', 'L3', 'R', 'Ch18·值为0含绝对值与平方差综合',
    '若分式 $\\dfrac{|x| - 4}{x^2 - 8x + 16}$ 的值为 $0$，则 $x =$________．',
    ['-4'], '$-4$',
    ['先将分母因式分解为完全平方 $(x - 4)^2$，故分母不为 $0$ 要求 $x \\neq 4$。', '再令分子 $|x| - 4 = 0$ 得 $x = 4$ 或 $x = -4$。', '剔除让分母为 $0$ 的假解即可。']
  ),

  /* --- SX-K38：分式基本性质、三处变号法则、扩倍与系数化整（9 题） --- */
  mc('MATH-DEEP-334', 'SX-K38', 'L1', 'R', 'Ch18·基本性质红绿灯辨析',
    '下列分式变形中，**一定成立**的是（　　）',
    ['$\\dfrac{a + 1}{b + 1} = \\dfrac{a}{b}$', '$\\dfrac{a}{b} = \\dfrac{a^2}{b^2}$', '$\\dfrac{a}{b} = \\dfrac{ac}{bc}$', '$\\dfrac{a}{b} = \\dfrac{a(c^2 + 1)}{b(c^2 + 1)}$'],
    'D',
    ['分式基本性质：分子分母必须同乘或同除“同一个不等于 $0$ 的整式”，绝不能同加或同平方！', '特别盯死第三项：如果 $c = 0$，同乘 $c$ 成立吗？', '检查第四项中 $c^2 + 1$ 是否恒不为 $0$！']
  ),
  mc('MATH-DEEP-335', 'SX-K38', 'L1', 'R', 'Ch18·变号三处改两处法则',
    '根据分式的变号法则，与分式 $-\\dfrac{a}{a - b}$ 相等的是（　　）',
    ['$\\dfrac{a}{b - a}$', '$\\dfrac{-a}{b - a}$', '$\\dfrac{a}{a + b}$', '$-\\dfrac{a}{b - a}$'],
    'A',
    ['记住“三处改两处，值不变”：分子符号、分母符号、分式前符号三处同时改两处！', '把原式的“分式前负号”去掉（改第 1 处），同时把分母 $(a - b)$ 翻成 $(b - a)$（改第 2 处）。', '核对修改后的式子与哪一个选项完全一致。']
  ),
  mc('MATH-DEEP-336', 'SX-K38', 'L1', 'R', 'Ch18·变号多项式全变号防漏',
    '不改变分式的值，使分式 $\\dfrac{-5a}{-a - b}$ 的分子、分母都不含负号，正确的结果是（　　）',
    ['$\\dfrac{5a}{a - b}$', '$-\\dfrac{5a}{a + b}$', '$\\dfrac{5a}{b - a}$', '$\\dfrac{5a}{a + b}$'],
    'D',
    ['分子分母同时乘以 $-1$（三处改两处，分式前符号不变）。', '分母 $-a - b$ 乘以 $-1$ 时，里面每一项都要变号成 $a + b$！', '严防漏变第二项 $-b$ 错写成 $a - b$。']
  ),
  mc('MATH-DEEP-337', 'SX-K38', 'L2', 'R', 'Ch18·扩倍代入实算法',
    '把分式 $\\dfrac{ab}{a + b}$ 中的 $a, b$ 同时扩大为原来的 $3$ 倍，那么分式的值将（　　）',
    ['扩大为原来的 $3$ 倍', '扩大为原来的 $9$ 倍', '保持不变', '缩小为原来的 $\\dfrac{1}{3}$'],
    'A',
    ['绝不凭直觉瞎猜！直接把每个 $a$ 换成 $3a$、每个 $b$ 换成 $3b$ 代入原式。', '分子变成 $(3a)(3b) = 9ab$，分母提公因式变成 $3(a + b)$。', '把数字 $9$ 与 $3$ 约分，看剩下的倍数系数是多少。']
  ),
  mc('MATH-DEEP-338', 'SX-K38', 'L2', 'R', 'Ch18·分数系数小数化整防漏乘',
    '不改变分式的值，把分式 $\\dfrac{0.2p + 0.5}{0.3p - 1}$ 的分子、分母各项系数都化为整数，结果是（　　）',
    ['$\\dfrac{2p + 5}{3p - 1}$', '$\\dfrac{2p + 5}{3p - 10}$', '$\\dfrac{2p + 50}{3p - 10}$', '$\\dfrac{20p + 5}{30p - 10}$'],
    'B',
    ['分子分母的“每一项”必须同时乘以 $10$！', '重盯分母里的整数项 $-1$：它也必须乘以 $10$ 变成 $-10$，绝不能漏乘！', '核对全部 $4$ 项都已同步乘 $10$。']
  ),
  fill('MATH-DEEP-339', 'SX-K38', 'L2', 'F', 'Ch18·基本性质补分子填空',
    '依据分式基本性质填空：$\\dfrac{3a}{a + b} = \\dfrac{(\\qquad)}{a^2 - b^2}$（$a \\neq b$），括号内应填的最简整式乘积或展开式为________（如 3a(a-b)）．',
    ['3a(a-b)', '3a^2-3ab', '(a-b)3a'], '$3a(a - b)$',
    ['先对右边分母因式分解：$a^2 - b^2 = (a + b)(a - b)$。', '看分母从 $(a + b)$ 变成 $(a + b)(a - b)$ 乘了哪一个因式？', '分子同步乘上同一个因式即可。']
  ),
  mc('MATH-DEEP-340', 'SX-K38', 'L3', 'R', 'Ch18·分数系数同乘最小公倍数',
    '不改变分式的值，把分式 $\\dfrac{\\frac{1}{2}a + \\frac{1}{3}b}{\\frac{1}{2}a - \\frac{1}{3}b}$ 的分子、分母各项系数化为整数，最简结果是（　　）',
    ['$\\dfrac{2a + 3b}{2a - 3b}$', '$\\dfrac{3a + 2b}{3a - 2b}$', '$\\dfrac{6a + 6b}{6a - 6b}$', '$\\dfrac{3a + b}{3a - b}$'],
    'B',
    ['先找出所有分数系数分母的最小公倍数。', '分子分母全部 $4$ 项同时乘以这个最小公倍数，各自约去小数分母。', '仔细核对各项约分后的新系数，切勿前后颠倒！']
  ),
  mc('MATH-DEEP-341', 'SX-K38', 'L3', 'R', 'Ch18·扩倍平方项易错检测',
    '把分式 $\\dfrac{x + y}{x^2 + y^2}$ 中的 $x, y$ 同时扩大为原来的 $2$ 倍，则分式的值（　　）',
    ['不变', '扩大为原来的 $2$ 倍', '扩大为原来的 $4$ 倍', '缩小为原来的 $\\dfrac{1}{2}$'],
    'D',
    ['把 $x$ 换成 $2x$、$y$ 换成 $2y$ 代入原式，盯死分母 $(2x)^2 + (2y)^2 = 4(x^2 + y^2)$！', '分子提 $2$ 得 $2(x + y)$，分母提 $4$ 得 $4(x^2 + y^2)$。', '把前面系数 $\\frac{2}{4}$ 约分即可看清变化倍数。']
  ),
  fill('MATH-DEEP-342', 'SX-K38', 'L3', 'R', 'Ch18·基本性质已知比值求分式值',
    '已知 $\\dfrac{x}{y} = 3$，则分式 $\\dfrac{x + y}{x - y}$ 的值为________．',
    ['2'], '$2$',
    ['由 $\\frac{x}{y} = 3$ 可设 $x = 3y$（$y \\neq 0$），也可直接分子分母同除以 $y$。', '把 $x = 3y$ 代入分子和分母分别合并同类项。', '上下约去非零字母 $y$ 即可算出具体数值！']
  ),

  /* --- SX-K39：分式约分本质：盲盒、封死快递箱与看箱外不看箱内（9 题） --- */
  mc('MATH-DEEP-343', 'SX-K39', 'L1', 'P', 'Ch18·约分同体相除得1破0幻觉',
    '对于非零实数 $a$ 与非零整式 $x - 1$，算式 $\\dfrac{a}{a} + \\dfrac{x - 1}{x - 1}$ 的结果是（　　）',
    ['$0$', '$1$', '$2$', '$a + x - 1$'],
    'C',
    ['破除“约没了变 $0$”幻觉！分数线就是除号 $\\div$，同款非零盲盒自己除以自己永远等于 $1$！', '同理，封死快递箱上下一字不差，整箱除以整箱也等于 $1$！', '把两个 $1$ 相加即可。']
  ),
  mc('MATH-DEEP-344', 'SX-K39', 'L1', 'R', 'Ch18·约分看箱外不看箱内红绿灯',
    '下面两个分式中：① $\\dfrac{(n + 1) + (n - 1)}{n - 1}$；② $\\dfrac{(n + 1)(n - 1)}{n - 1}$。关于能否约去 $(n - 1)$ 的判断**正确**的是（　　）',
    ['①② 都能约去 $(n - 1)$', '①② 都不能约去 $(n - 1)$，因为里面有加减号', '① 能约，② 不能约', '① 不能约（箱外是加号），② 能整箱约去得 $n + 1$（箱外是乘号）'],
    'D',
    ['牢记约分终极铁律：“看箱外，不看箱内”！', '观察①和②中两个括号箱子“外面”连着的是加号还是乘号。', '拿不准立刻用 $1$ 秒代数字照妖镜，令 $n = 5$ 分别算真值验证！']
  ),
  mc('MATH-DEEP-345', 'SX-K39', 'L1', 'R', 'Ch18·最简分式识别防乱约',
    '下列四个分式中，**是最简分式**（不能再约分）的是（　　）',
    ['$\\dfrac{2x}{x^2}$', '$\\dfrac{x^2 - 1}{x + 1}$', '$\\dfrac{x - y}{y - x}$', '$\\dfrac{x + 1}{x^2 + 1}$'],
    'D',
    ['逐个检查分子分母能否装箱（因式分解）后约分：前两项能约吗？', '第三项分子分母互为相反整箱，约分后等于 $-1$！', '第四项箱外无公因式且 $x^2 + 1$ 是加号平方和无法分解，据此判断。']
  ),
  mc('MATH-DEEP-346', 'SX-K39', 'L2', 'R', 'Ch18·约分分子留1占座红绿灯',
    '把分式 $\\dfrac{x + 2}{2(x + 2)^2}$ 约分，正确的结果是（　　）',
    ['$2(x + 2)$', '$\\dfrac{1}{2(x + 2)}$', '$\\dfrac{x + 2}{2}$', '$\\dfrac{1}{2}$'],
    'B',
    ['分子整箱 $(x + 2)$ 与分母一只箱子约掉后，分子必须留 $1$ 占座，绝不能把分母翻上天！', '分母原本有两只 $(x + 2)$ 箱子和系数 $2$，约掉一只还剩一只和系数 $2$。', '核对分子为 $1$ 且分母完整保留。']
  ),
  mc('MATH-DEEP-347', 'SX-K39', 'L2', 'R', 'Ch18·约分先装箱再整箱约',
    '把分式 $\\dfrac{x^2 - 9}{x^2 - 6x + 9}$ 约分成最简分式，结果是（　　）',
    ['$-\\dfrac{1}{6x}$', '$\\dfrac{x - 3}{x + 3}$', '$\\dfrac{x + 3}{x - 3}$', '$\\dfrac{3}{2x}$'],
    'C',
    ['绝不跨加减号乱划 $x^2$ 或 $9$！先各自因式分解装箱。', '分子套平方差 $(x + 3)(x - 3)$，分母套完全平方 $(x - 3)^2$。', '整箱划掉上下各一只 $(x - 3)$ 即可！']
  ),
  fill('MATH-DEEP-348', 'SX-K39', 'L2', 'F', 'Ch18·约分反号整箱出负号填空',
    '约分：$\\dfrac{3m - 3n}{n - m} =$________．',
    ['-3'], '$-3$',
    ['先对分子提公因式装箱：$3(m - n)$。', '发现分母 $(n - m)$ 与分子箱子 $(m - n)$ 互为相反数，翻面写成 $-(m - n)$。', '整箱约掉 $(m - n)$，盯死留下的负号！']
  ),
  mc('MATH-DEEP-349', 'SX-K39', 'L3', 'R', 'Ch18·约分红绿灯四选一',
    '下列分式约分结果**正确**的是（　　）',
    ['$\\dfrac{a + 1}{a} = 1$', '$\\dfrac{2m + 1}{2} = m + 1$', '$\\dfrac{x^2 + 1}{x} = x + 1$', '$\\dfrac{3x + 6}{x + 2} = 3$'],
    'D',
    ['用“先装箱、看箱外”加“代数字照妖镜（代 $a=5, m=5, x=5$）”逐一照妖！', '前三项分子都是加号焊死且提不出与分母匹配的公因式，一划就全假。', '把第四项分子先提公因式 $3$ 装箱再整箱约分！']
  ),
  mc('MATH-DEEP-350', 'SX-K39', 'L3', 'R', 'Ch18·约分提公因式防早停再约',
    '约分 $\\dfrac{3a^2 - 3}{a^2 + 2a + 1}$ 的最简结果是（　　）',
    ['$\\dfrac{3(a - 1)}{a + 1}$', '$\\dfrac{3(a^2 - 1)}{(a + 1)^2}$', '$\\dfrac{3(a + 1)}{a - 1}$', '$3(a - 1)$'],
    'A',
    ['分子先提 $3$ 得 $3(a^2 - 1)$，停 $2$ 秒防早停继续拆成 $3(a + 1)(a - 1)$！', '分母收成完全平方 $(a + 1)^2$。', '上下整箱约掉一只 $(a + 1)$ 得最简分式。']
  ),
  fill('MATH-DEEP-351', 'SX-K39', 'L3', 'R', 'Ch18·约分首负平方差约分填空',
    '约分：$\\dfrac{4 - x^2}{x^2 - 4x + 4} =$________（如 -(x+1)/(x-1) 或 (x+1)/(1-x)）．',
    ['-(x+2)/(x-2)', '(x+2)/(2-x)', '(-x-2)/(x-2)', '(2+x)/(2-x)'], '$-\\dfrac{x + 2}{x - 2}$',
    ['分子首负提负号翻面装箱：$-(x^2 - 4) = -(x + 2)(x - 2)$（或直接写成 $(2 + x)(2 - x)$）。', '分母收成完全平方 $(x - 2)^2$。', '上下整箱约掉一只 $(x - 2)$ 并保留负号！']
  ),

  /* --- SX-K40：找最简公分母三步法与异分母分式通分（9 题） --- */
  mc('MATH-DEEP-352', 'SX-K40', 'L1', 'P', 'Ch18·公分母单项式基础',
    '分式 $\\dfrac{1}{3ab^2}$ 与 $\\dfrac{2}{9a^2b}$ 的最简公分母是（　　）',
    ['$3ab$', '$9ab$', '$9a^2b^2$', '$27a^3b^3$'],
    'C',
    ['三步法找最简公分母：① 系数 $3$ 和 $9$ 的最小公倍数是 $9$。', '② 字母 $a, b$ 都要取齐。', '③ 相同字母取“最高次幂”（与公因式取最低次正好相反！）！']
  ),
  mc('MATH-DEEP-353', 'SX-K40', 'L1', 'R', 'Ch18·公分母括号高次幂红绿灯',
    '分式 $\\dfrac{1}{x(x + 2)}$ 与 $\\dfrac{3}{(x + 2)^2}$ 的最简公分母是（　　）',
    ['$x(x + 2)$', '$x(x + 2)^3$', '$(x + 2)^2$', '$x(x + 2)^2$'],
    'D',
    ['所有出现过的因式 $x$ 与 $(x + 2)$ 都要收入最简公分母。', '相同整箱因式 $(x + 2)$ 分别有 $1$ 次和 $2$ 次，应取最高次幂 $2$ 次！', '切忌把次数相加变成 $3$ 次，也别漏掉外面的单字母 $x$。']
  ),
  mc('MATH-DEEP-354', 'SX-K40', 'L1', 'P', 'Ch18·公分母相反分母先翻面',
    '分式 $\\dfrac{2}{a - 3}$ 与 $\\dfrac{5}{3 - a}$ 的最简公分母可以是（　　）',
    ['$a - 3$', '$(a - 3)(3 - a)$', '$(a - 3)^2$', '$a^2 - 9$'],
    'A',
    ['观察 $(3 - a) = -(a - 3)$，两分母恰好互为相反数！', '先把第二式翻面变成 $-\\frac{5}{a - 3}$，立刻变成同分母！', '绝不要傻傻把相反分母硬乘成二次式！']
  ),
  mc('MATH-DEEP-355', 'SX-K40', 'L2', 'R', 'Ch18·公分母多项式先分解',
    '分式 $\\dfrac{1}{2x^2 - 2}$ 与 $\\dfrac{1}{3x + 3}$ 的最简公分母是（　　）',
    ['$6(x + 1)(x - 1)$', '$6(x^2 - 1)(x + 1)$', '$(x + 1)(x - 1)$', '$6(x + 1)^2(x - 1)$'],
    'A',
    ['多项式分母先彻底因式分解：$2x^2 - 2 = 2(x + 1)(x - 1)$，$3x + 3 = 3(x + 1)$。', '系数 $2$ 和 $3$ 取最小公倍数 $6$。', '因式 $(x + 1)$ 与 $(x - 1)$ 最高次均为 $1$ 次，合起来即是最简公分母！']
  ),
  mc('MATH-DEEP-356', 'SX-K40', 'L2', 'R', 'Ch18·通分缺啥补啥辨析',
    '把分式 $\\dfrac{1}{4p^2q}$ 与 $\\dfrac{3}{10pq^3}$ 通分后，第二个分式化为（　　）',
    ['$\\dfrac{6p}{20p^2q^3}$', '$\\dfrac{3p}{20p^2q^3}$', '$\\dfrac{15q^2}{20p^2q^3}$', '$\\dfrac{6q}{20p^2q^3}$'],
    'A',
    ['先求最简公分母：系数 $4, 10$ 最小公倍数 $20$，字母最高次 $p^2q^3$，得 $20p^2q^3$。', '看第二个分母 $10pq^3$ 对比 $20p^2q^3$ 缺了哪两个零件？', '把第二个分式的分子 $3$ 和分母同步乘上缺少的零件 $2p$！']
  ),
  fill('MATH-DEEP-357', 'SX-K40', 'L2', 'F', 'Ch18·公分母三项单项式填空',
    '分式 $\\dfrac{1}{2a^2b}$、$\\dfrac{1}{3ab^3}$ 与 $\\dfrac{1}{6b^2}$ 的最简公分母是________（如 6a^2b^2）．',
    ['6a^2b^3'], '$6a^2b^3$',
    ['系数 $2, 3, 6$ 的最小公倍数是 $6$。', '字母 $a$ 出现的最高次是 $a^2$，字母 $b$ 出现的最高次是 $b^3$。', '按“系数 + 字母最高次幂”拼接写出。']
  ),
  mc('MATH-DEEP-358', 'SX-K40', 'L3', 'R', 'Ch18·公分母平方差配完全平方',
    '分式 $\\dfrac{1}{y^2 - 4}$ 与 $\\dfrac{y}{y^2 + 4y + 4}$ 的最简公分母是（　　）',
    ['$(y + 2)(y - 2)$', '$(y - 2)(y + 2)^2$', '$(y - 2)^2(y + 2)^2$', '$(y^2 - 4)(y + 2)^2$'],
    'B',
    ['先分解两个分母：$y^2 - 4 = (y + 2)(y - 2)$，$y^2 + 4y + 4 = (y + 2)^2$。', '不同因式 $(y - 2)$ 取 $1$ 次，公共因式 $(y + 2)$ 取最高次幂 $2$ 次！', '绝不要漏写 $(y + 2)$ 的平方，也别多乘成 $3$ 次！']
  ),
  mc('MATH-DEEP-359', 'SX-K40', 'L3', 'R', 'Ch18·通分三个分式综合找公分母',
    '分式 $\\dfrac{1}{x - 1}$、$\\dfrac{1}{x + 1}$ 与 $\\dfrac{x}{1 - x^2}$ 的最简公分母是（　　）',
    ['$(x + 1)(x - 1)$', '$(x + 1)(x - 1)^2$', '$(x^2 - 1)(1 - x^2)$', '$x^2 + 1$'],
    'A',
    ['把第三个分母先提负号翻面，再套平方差公式彻底因式分解。', '观察分解出来的两个一次因式与前两个分母之间的关系。', '按“各因式取最高次幂”确定三个分式的最简公分母。']
  ),
  fill('MATH-DEEP-360', 'SX-K40', 'L3', 'R', 'Ch18·通分分解后补缺因式填空',
    '将 $\\dfrac{1}{x^2 - 1}$ 与 $\\dfrac{2}{x + 1}$ 通分，以 $(x + 1)(x - 1)$ 为最简公分母时，第二个分式通分后的分子为________（如 2(x-1) 或 2x-2）．',
    ['2(x-1)', '2x-2', '(x-1)2'], '$2(x - 1)$',
    ['对比最简公分母与第二个原分母，找出分母缺少的那个一次因式。', '依据分式基本性质，分子也必须同步乘上这个缺少的因式。', '结果写成乘积形式或展开形式均可。']
  ),

  /* --- SX-K41：分式乘除除变乘倒数、分式乘方与从左到右连除（9 题） --- */
  mc('MATH-DEEP-361', 'SX-K41', 'L1', 'P', 'Ch18·乘除单项式乘法约分',
    '计算 $\\dfrac{5x}{2y^2} \\cdot \\dfrac{4y}{15x^2}$ 的最简结果是（　　）',
    ['$\\dfrac{2}{3xy}$', '$\\dfrac{20xy}{30x^2y^2}$', '$\\dfrac{3}{2xy}$', '$\\dfrac{2x}{3y}$'],
    'A',
    ['分式乘法绝不通分！直接上下斜着约分系数和字母。', '系数 $5$ 与 $15$ 约成 $1$ 和 $3$，$4$ 与 $2$ 约成 $2$ 和 $1$。', '字母 $x$ 与 $x^2$ 约剩分母 $x$，$y$ 与 $y^2$ 约剩分母 $y$。']
  ),
  mc('MATH-DEEP-362', 'SX-K41', 'L1', 'R', 'Ch18·乘方与除法偶次乘方',
    '计算 $\\left(-\\dfrac{3x}{y^2}\\right)^2$ 的正确结果是（　　）',
    ['$-\\dfrac{9x^2}{y^4}$', '$\\dfrac{3x^2}{y^4}$', '$\\dfrac{9x^2}{y^2}$', '$\\dfrac{9x^2}{y^4}$'],
    'D',
    ['分式乘方四员雨露均沾：负号、系数 $3$、分子 $x$、分母 $y^2$ 全都要平方！', '负数的偶次方变正，分母 $(y^2)^2$ 指数相乘得 $y^4$。', '逐项核对四个零件后选出正确答案。']
  ),
  mc('MATH-DEEP-363', 'SX-K41', 'L1', 'R', 'Ch18·连除从左到右红绿灯',
    '计算 $\\dfrac{x}{y} \\div x \\cdot \\dfrac{1}{x}$ 的正确结果是（　　）',
    ['$\\dfrac{x}{y}$', '$\\dfrac{1}{y}$', '$\\dfrac{1}{xy}$', '$\\dfrac{x^2}{y}$'],
    'C',
    ['头号红灯警报：同级乘除绝不能先算后面的 $x \\cdot \\frac{1}{x} = 1$！', '把除法立刻改写成乘倒数，统一连乘：$\\frac{x}{y} \\cdot \\frac{1}{x} \\cdot \\frac{1}{x}$。', '约掉一对 $x$ 后看分母还剩什么！']
  ),
  mc('MATH-DEEP-364', 'SX-K41', 'L2', 'R', 'Ch18·乘除多项式除变乘倒数',
    '计算 $\\dfrac{x^2 - 4}{x^2 - 2x} \\div \\dfrac{x + 2}{x}$ 的最简结果是（　　）',
    ['$1$', '$\\dfrac{x - 2}{x + 2}$', '$x - 2$', '$\\dfrac{1}{x}$'],
    'A',
    ['第 1 步除变乘，把除式的分子分母上下颠倒。', '第 2 步将所有多项式分子分母各自因式分解装箱。', '第 3 步上下斜着整箱约净，注意全部约光时结果等于 $1$ 而不是 $0$！']
  ),
  mc('MATH-DEEP-365', 'SX-K41', 'L2', 'R', 'Ch18·乘方与除法先乘方再除',
    '计算 $\\left(\\dfrac{2a}{b}\\right)^3 \\div \\dfrac{4a^2}{b^2}$ 的最简结果是（　　）',
    ['$\\dfrac{2a}{b}$', '$\\dfrac{a}{2b}$', '$\\dfrac{2a^2}{b}$', '$\\dfrac{8a}{b}$'],
    'A',
    ['先算乘方：$\\frac{8a^3}{b^3}$（别把 $2^3$ 错算成 $6$！）。', '再把除法改成乘倒数：$\\cdot \\frac{b^2}{4a^2}$。', '系数和同底字母约分到最简。']
  ),
  fill('MATH-DEEP-366', 'SX-K41', 'L2', 'F', 'Ch18·连除连续双除统一化乘',
    '计算：$\\dfrac{x^2}{y} \\div \\dfrac{x}{y^2} \\div \\dfrac{x}{y} =$________（写成最简整式，如 y^2）．',
    ['y^2'], '$y^2$',
    ['遇到连续两个除号，把后面两个除式全部颠倒变成统一连乘！', '写出 $\\frac{x^2}{y} \\cdot \\frac{y^2}{x} \\cdot \\frac{y}{x}$。', '分子分母分别合并幂再约净即可。']
  ),
  mc('MATH-DEEP-367', 'SX-K41', 'L3', 'R', 'Ch18·乘除反号翻面多项式乘法',
    '计算 $\\dfrac{x^2 - 6x + 9}{x^2 - 1} \\cdot \\dfrac{1 - x}{x - 3}$ 的最简结果是（　　）',
    ['$\\dfrac{x - 3}{x + 1}$', '$-\\dfrac{x - 3}{x + 1}$', '$\\dfrac{x + 3}{x + 1}$', '$-\\dfrac{x + 3}{x - 1}$'],
    'B',
    ['把能分解的全装箱：分子 $(x - 3)^2$，分母 $(x + 1)(x - 1)$。', '把反号整箱 $(1 - x)$ 翻面写成 $-(x - 1)$，别漏这个负号！', '整箱约去 $(x - 1)$ 与一只 $(x - 3)$，保留负号写出最简结果。']
  ),
  mc('MATH-DEEP-368', 'SX-K41', 'L3', 'R', 'Ch18·乘方与除法负奇次乘方',
    '计算 $\\left(-\\dfrac{2a}{b^2}\\right)^3$ 的结果是（　　）',
    ['$-\\dfrac{6a^3}{b^5}$', '$\\dfrac{8a^3}{b^6}$', '$-\\dfrac{8a^3}{b^5}$', '$-\\dfrac{8a^3}{b^6}$'],
    'D',
    ['先定正负号：负数的奇次方符号保持不变。', '分别对数字系数、分子字母、分母带幂字母各自做立方运算（注意幂的乘方指数相乘！）。', '检查四个部分全部算准后再选出答案。']
  ),
  fill('MATH-DEEP-369', 'SX-K41', 'L3', 'R', 'Ch18·乘除分式除以整式填空',
    '计算：$\\dfrac{a^2 - 9}{a + 3} \\div (a - 3) =$________．',
    ['1'], '$1$',
    ['把除数整式 $(a - 3)$ 补分母 $1$ 看成 $\\frac{a - 3}{1}$，除变乘翻倒为 $\\cdot \\frac{1}{a - 3}$。', '把分子 $a^2 - 9$ 装箱成 $(a + 3)(a - 3)$。', '上下两只箱子全约光，结果等于 $1$！']
  ),

  /* --- SX-K42：同分母与相反分母加减减号套括号加最后一刀约分（9 题） --- */
  mc('MATH-DEEP-370', 'SX-K42', 'L1', 'P', 'Ch18·加减同分母加最后一刀约分',
    '计算 $\\dfrac{2x + 3}{x + 1} + \\dfrac{x}{x + 1}$ 的最简结果是（　　）',
    ['$\\dfrac{3x + 3}{x + 1}$', '$3$', '$3x + 3$', '$\\dfrac{2x + 3}{x + 1}$'],
    'B',
    ['同分母相加：分母不变，分子合并得 $\\frac{3x + 3}{x + 1}$。', '千万别在此停笔！对分子提公因式装箱得 $3(x + 1)$。', '补上最后一刀整箱约去 $(x + 1)$ 得最简整式！']
  ),
  mc('MATH-DEEP-371', 'SX-K42', 'L1', 'R', 'Ch18·相减减号后分子套括号红绿灯',
    '计算 $\\dfrac{3a + 1}{a - 2} - \\dfrac{2a + 3}{a - 2}$ 的最简结果是（　　）',
    ['$\\dfrac{a + 4}{a - 2}$', '$a - 2$', '$0$', '$1$'],
    'D',
    ['减号后面的整个分子必须先戴小括号再合并到同一条分数线上！', '去括号全员变号后合并分子同类项。', '观察合并后的分子与分母整箱关系，别忘做最后一刀约分！']
  ),
  mc('MATH-DEEP-372', 'SX-K42', 'L1', 'R', 'Ch18·加减相反分母加翻减',
    '计算 $\\dfrac{x^2}{x - 1} + \\dfrac{1}{1 - x}$ 的最简结果是（　　）',
    ['$x + 1$', '$x - 1$', '$\\dfrac{x^2 + 1}{x - 1}$', '$1$'],
    'A',
    ['看见相反分母 $(x - 1)$ 与 $(1 - x)$，一键把中间加号翻成减号、分母统一成 $(x - 1)$！', '合并分子得 $\\frac{x^2 - 1}{x - 1}$。', '对分子套平方差装箱，再补最后一刀整箱约分！']
  ),
  mc('MATH-DEEP-373', 'SX-K42', 'L2', 'R', 'Ch18·相减相反分母减翻加防错',
    '计算 $\\dfrac{2x - 1}{x - 3} - \\dfrac{x - 8}{3 - x}$ 的最简结果是（　　）',
    ['$\\dfrac{x + 7}{x - 3}$', '$\\dfrac{3x - 7}{x - 3}$', '$\\dfrac{x - 9}{x - 3}$', '$3$'],
    'D',
    ['相反分母 $(3 - x)$ 翻成 $(x - 3)$，碰上前面的减号负负得正变成“$+$”，后面的分子 $(x - 8)$ 原样照抄绝不变号！', '分子相加合并得 $3x - 9$，再提公因式装箱 $3(x - 3)$。', '补最后一刀整箱约掉 $(x - 3)$ 得干净整数！']
  ),
  mc('MATH-DEEP-374', 'SX-K42', 'L2', 'R', 'Ch18·加减同分母完全平方约分',
    '计算 $\\dfrac{a^2 + 9}{a - 3} - \\dfrac{6a}{a - 3}$ 的最简结果是（　　）',
    ['$a + 3$', '$a - 3$', '$\\dfrac{a^2 - 6a + 9}{a - 3}$', '$3 - a$'],
    'B',
    ['同分母相减合并分子得 $a^2 - 6a + 9$。', '认出分子是标准完全平方式 $(a - 3)^2$！', '整箱约掉一只 $(a - 3)$，切忌停在未约分状态！']
  ),
  fill('MATH-DEEP-375', 'SX-K42', 'L2', 'F', 'Ch18·加减相反分母平方差约分填空',
    '计算：$\\dfrac{m^2}{m - 4} + \\dfrac{16}{4 - m} =$________（写成最简整式，如 m+1）．',
    ['m+4', '4+m'], '$m + 4$',
    ['把后面相反分母翻面同时中间加号翻成减号：$\\frac{m^2 - 16}{m - 4}$。', '对分子套平方差装箱 $(m + 4)(m - 4)$。', '整箱约去 $(m - 4)$ 得最简整式。']
  ),
  mc('MATH-DEEP-376', 'SX-K42', 'L3', 'R', 'Ch18·相减三项同分母与相反分母混合',
    '计算 $\\dfrac{3p + 2}{p - 1} - \\dfrac{p + 4}{p - 1}$ 的最简结果是（　　）',
    ['$2$', '$\\dfrac{2p + 6}{p - 1}$', '$\\dfrac{2p - 2}{p - 1}$', '$2p - 2$'],
    'A',
    ['减号后分子必须套括号再展开变号合并同类项。', '对合并后的分子提公因式装箱。', '补上最后一刀整箱约分，切忌停在未约分状态！']
  ),
  mc('MATH-DEEP-377', 'SX-K42', 'L3', 'R', 'Ch18·加减结果带负号反箱约分',
    '计算 $\\dfrac{5}{x - 2} - \\dfrac{2x + 1}{x - 2}$ 的最简结果是（　　）',
    ['$2$', '$-2$', '$\\dfrac{4 - 2x}{x - 2}$', '$\\dfrac{6 - 2x}{x - 2}$'],
    'B',
    ['减号后套括号合并分子：$5 - (2x + 1) = 4 - 2x$。', '对分子首负提 $-2$ 翻面装箱得 $-2(x - 2)$！', '与分母整箱约掉 $(x - 2)$，保留负号！']
  ),
  fill('MATH-DEEP-378', 'SX-K42', 'L3', 'R', 'Ch18·相减相反分母变号约分填空',
    '计算：$\\dfrac{3a - 1}{a - 2} - \\dfrac{a - 7}{2 - a} =$________．',
    ['4'], '$4$',
    ['分母 $(2 - a)$ 翻成 $(a - 2)$ 同时前面减号翻成加号，分子 $(a - 7)$ 原样不变！', '分子合并得 $4a - 8$，提公因式 $4(a - 2)$。', '整箱约掉 $(a - 2)$ 即得最终常数。']
  ),

  /* --- SX-K43：异分母加减、整式加减分式与化简求值三禁排雷（9 题） --- */
  mc('MATH-DEEP-379', 'SX-K43', 'L1', 'R', 'Ch18·塌分母通分防去分母红绿灯',
    '计算 $\\dfrac{3}{x - 2} - \\dfrac{2}{x + 2}$ 的正确结果是（　　）',
    ['$x + 10$', '$\\dfrac{x + 2}{(x - 2)(x + 2)}$', '$\\dfrac{x - 10}{(x - 2)(x + 2)}$', '$\\dfrac{x + 10}{(x - 2)(x + 2)}$'],
    'D',
    ['没有等号的计算题只能通分保留分母，绝不能像解方程那样把分母扔掉（防塌分母）！', '通分合并分子：$3(x + 2) - 2(x - 2)$，特别盯防 $-2 \\times (-2) = +4$！', '合并分子同类项并完整保留最简公分母。']
  ),
  mc('MATH-DEEP-380', 'SX-K43', 'L1', 'P', 'Ch18·异分母单项式加法通分',
    '计算 $\\dfrac{1}{2a} + \\dfrac{1}{3b}$ 的正确结果是（　　）',
    ['$\\dfrac{3b + 2a}{6ab}$', '$\\dfrac{2}{2a + 3b}$', '$\\dfrac{a + b}{6ab}$', '$\\dfrac{2b + 3a}{6ab}$'],
    'A',
    ['先找最简公分母 $6ab$，绝不能把分子分母各自直接相加！', '第 1 式上下同乘 $3b$，第 2 式上下同乘 $2a$。', '同分母相加保留分母 $6ab$。']
  ),
  mc('MATH-DEEP-381', 'SX-K43', 'L1', 'R', 'Ch18·异分母整式减分式通分',
    '计算 $a + 1 - \\dfrac{a^2}{a - 1}$ 的最简结果是（　　）',
    ['$\\dfrac{1}{a - 1}$', '$-\\dfrac{1}{a - 1}$', '$-1$', '$\\dfrac{2a^2 - 1}{a - 1}$'],
    'B',
    ['把整式 $(a + 1)$ 整体打包看成分母为 $1$ 的分式 $\\frac{a + 1}{1}$。', '上下同乘 $(a - 1)$ 通分：分子出现平方差 $(a + 1)(a - 1) - a^2$！', '展开合并分子并保留分母 $(a - 1)$！']
  ),
  mc('MATH-DEEP-382', 'SX-K43', 'L2', 'R', 'Ch18·异分母分解分母反号约简',
    '计算 $\\dfrac{4}{x^2 - 4} + \\dfrac{1}{2 - x}$ 的最简结果是（　　）',
    ['$-\\dfrac{1}{x + 2}$', '$\\dfrac{1}{x + 2}$', '$\\dfrac{x + 6}{x^2 - 4}$', '$\\dfrac{2 - x}{x^2 - 4}$'],
    'A',
    ['先把第二式相反分母翻面变 $-\\frac{1}{x - 2}$，最简公分母就是 $(x + 2)(x - 2)$。', '通分合并分子：$4 - (x + 2) = 2 - x$，切记减号后套括号！', '把分子 $(2 - x)$ 翻面成 $-(x - 2)$，与分母补上最后一刀约分！']
  ),
  mc('MATH-DEEP-383', 'SX-K43', 'L2', 'R', 'Ch18·化简求值三禁排雷选数',
    '先化简 $\\left(1 - \\dfrac{1}{p}\\right) \\div \\dfrac{p^2 - 2p + 1}{p}$，再从 $0,\\ 1,\\ 2$ 中选择一个合适的数代入求值。以下选数与求值均**正确**的是（　　）',
    ['选 $p = 0$，结果为 $-1$', '选 $p = 1$，结果为 $0$', '三个数都不能选', '只能选 $p = 2$，结果为 $1$'],
    'D',
    ['先算括号内通分，再除变乘倒数、分解约净得到最简分式。', '必须回到最原始题干做“三禁排雷”：原分母 $\\neq 0$、除式分母 $\\neq 0$、除式分子 $\\neq 0$！', '排除全部踩雷值后，把唯一安全值代入化简式计算。']
  ),
  fill('MATH-DEEP-384', 'SX-K43', 'L2', 'F', 'Ch18·混合计算括号加除法填空',
    '化简：$\\left(1 + \\dfrac{2}{a - 1}\\right) \\div \\dfrac{a + 1}{a^2 - 1} =$________（写成最简整式，如 a+1）．',
    ['a+1', '1+a'], '$a + 1$',
    ['先算括号内通分：$1 + \\frac{2}{a - 1} = \\frac{(a - 1) + 2}{a - 1} = \\frac{a + 1}{a - 1}$。', '再除变乘倒数并把 $a^2 - 1$ 装箱成 $(a + 1)(a - 1)$。', '上下斜着整箱约净即得最简整式。']
  ),
  mc('MATH-DEEP-385', 'SX-K43', 'L3', 'R', 'Ch18·化简求值多雷区三禁排雷',
    '化简 $\\left(\\dfrac{m + 1}{m - 1} - 1\\right) \\div \\dfrac{2m}{m^2 - 1}$ 后，从 $-1,\\ 0,\\ 1,\\ 2$ 中选一个合法的数代入求值，结果是（　　）',
    ['$-1$', '$0$', '$\\dfrac{1}{2}$', '$\\dfrac{3}{2}$'],
    'D',
    ['先对括号内通分相减（减号后套括号），再除变乘倒数并分解约净。', '回到原始题干执行“三禁排雷”：原分母、除式分母与除式分子均不能为 $0$！', '将避开全部禁值的那个数代入化简式求出结果。']
  ),
  mc('MATH-DEEP-386', 'SX-K43', 'L3', 'R', 'Ch18·化简求值四雷区压轴排雷',
    '对于分式混合式 $\\dfrac{a^2 - 4a + 4}{a^2 - 1} \\div \\left(a - 1 - \\dfrac{3}{a + 1}\\right)$，为保证原式每一步运算都有意义，下列哪一个 $a$ 的取值是**唯一合法**的？（　　）',
    ['$a = -2$', '$a = -1$', '$a = 2$', '$a = 3$'],
    'D',
    ['先通分算出括号里的除式：$\\frac{(a - 1)(a + 1) - 3}{a + 1} = \\frac{a^2 - 4}{a + 1}$。', '做三禁排雷：前面分母 $a^2 - 1 \\neq 0$，除式分母 $a + 1 \\neq 0$，除式分子 $a^2 - 4 \\neq 0$！', '列出全部禁值 $\\pm 1,\\ \\pm 2$，选出唯一避开全部地雷的数字！']
  ),
  fill('MATH-DEEP-387', 'SX-K43', 'L3', 'R', 'Ch18·异分母平方差消元填空',
    '计算 $\\dfrac{x + 2}{x^2 - 1} - \\dfrac{1}{x + 1}$ 后，若分子化简为一个常数，则这个常数是________．',
    ['3'], '$3$',
    ['最简公分母是 $(x + 1)(x - 1)$，把第二式上下同乘 $(x - 1)$ 通分。', '合并分子时减号后套括号：$(x + 2) - (x - 1)$！', '去括号合并同类项，注意 $-(-1) = +1$！']
  ),

  /* --- SX-K44：负整数指数幂、幂法则延拓与小于 1 正数科学记数法（9 题） --- */
  mc('MATH-DEEP-388', 'SX-K44', 'L1', 'P', 'Ch18·负指数整数底数入门',
    '计算 $3^{-2}$ 的正确结果是（　　）',
    ['$-9$', '$-6$', '$-\\dfrac{1}{9}$', '$\\dfrac{1}{9}$'],
    'D',
    ['牢记：指数上的负号绝不是负数符号，而是“倒数搬家指令”！', '套公式 $a^{-n} = \\frac{1}{a^n}$，把 $3^2$ 搬到分母去。', '正数的任何整数次幂结果恒为正数！']
  ),
  mc('MATH-DEEP-389', 'SX-K44', 'L1', 'R', 'Ch18·负指数分数底数翻身',
    '计算 $\\left(\\dfrac{2}{3}\\right)^{-2}$ 的正确结果是（　　）',
    ['$\\dfrac{9}{4}$', '$-\\dfrac{4}{9}$', '$\\dfrac{4}{9}$', '$-\\dfrac{9}{4}$'],
    'A',
    ['口诀“底数倒一倒，负指数变正号”！', '把分数 $\\frac{2}{3}$ 上下颠倒变成 $\\frac{3}{2}$，负指数 $-2$ 变成 $+2$。', '分子分母各自平方即可。']
  ),
  mc('MATH-DEEP-390', 'SX-K44', 'L1', 'P', 'Ch18·科学记数法数前零入门',
    '把纯小数 $0.000043$ 用科学记数法表示为（　　）',
    ['$4.3 \\times 10^{-4}$', '$43 \\times 10^{-6}$', '$0.43 \\times 10^{-4}$', '$4.3 \\times 10^{-5}$'],
    'D',
    ['第一步定 $a$：小数点落到第一个非零数字 $4$ 后面，确保 $1 \\le a < 10$。', '第二步数 $0$ 定负指数：数 $4$ 前面（算上小数点前面那个 $0$！）一共有几个 $0$。', '有几个 $0$ 指数就是负几！']
  ),
  mc('MATH-DEEP-391', 'SX-K44', 'L2', 'R', 'Ch18·负指数负底数奇次方',
    '计算 $(-2)^{-3}$ 的正确结果是（　　）',
    ['$-\\dfrac{1}{8}$', '$\\dfrac{1}{8}$', '$-8$', '$-\\dfrac{1}{6}$'],
    'A',
    ['先用负指数倒数令写成 $\\frac{1}{(-2)^3}$。', '再算分母：负数的奇次方仍为负，$(-2)^3 = -8$。', '把负号写到分数线前面并算到最简数字分母！']
  ),
  mc('MATH-DEEP-392', 'SX-K44', 'L2', 'R', 'Ch18·科学记数法中间带0防丢位',
    '用科学记数法表示 $0.000409$，结果正确的是（　　）',
    ['$4.9 \\times 10^{-4}$', '$4.09 \\times 10^{-3}$', '$40.9 \\times 10^{-5}$', '$4.09 \\times 10^{-4}$'],
    'D',
    ['小数点移到首位非零数字 $4$ 后面，后面有效数字 $09$ 必须原样保留，绝不能把中间的 $0$ 删掉！', '数清 $4$ 前面（含小数点前那个 $0$）共有几个 $0$。', '核对系数满足 $1 \\le a < 10$ 且指数无误。']
  ),
  fill('MATH-DEEP-393', 'SX-K44', 'L2', 'F', 'Ch18·负指数与零指数混合计算',
    '计算：$(2025 - \\pi)^0 + 2^{-2} - \\left(\\dfrac{1}{4}\\right)^{-1} =$________（用最简分数或小数表示，如 -5/2）．',
    ['-11/4', '-2.75'], '$-\\dfrac{11}{4}$',
    ['分三块各自算出数值：非零数的 $0$ 次幂、负指数倒数、分数负指数翻身。', '按原算式加减号把三个数连起来运算。', '把结果化为最简分数或准确小数。']
  ),
  mc('MATH-DEEP-394', 'SX-K44', 'L3', 'R', 'Ch18·微米纳米科学记数法防超10',
    '某种花粉的直径为 $35\\text{ 微米}$（已知 $1\\text{ 微米} = 10^{-6}\\text{ m}$），用科学记数法表示该花粉直径（单位：$\\text{m}$）为（　　）',
    ['$35 \\times 10^{-6}\\text{ m}$', '$3.5 \\times 10^{-7}\\text{ m}$', '$0.35 \\times 10^{-4}\\text{ m}$', '$3.5 \\times 10^{-5}\\text{ m}$'],
    'D',
    ['先按单位进率换算成米，检查前面的系数是否满足 $1 \\le a < 10$。', '把大于 $10$ 的系数改写成“$a \\times 10^1$”的形式，再与原来的 $10$ 的负次幂做同底数幂相乘。', '细心做正负数指数相加，严防符号加减反方向！']
  ),
  mc('MATH-DEEP-395', 'SX-K44', 'L3', 'R', 'Ch18·负指数幂法则延拓化正分式',
    '化简 $(2a^{-2}b)^3 \\cdot a^4b^{-5}$（结果不含负整数指数幂）的正确结果是（　　）',
    ['$\\dfrac{8}{a^2b^2}$', '$8a^{-2}b^{-2}$', '$\\dfrac{6}{a^2b^2}$', '$\\dfrac{8b^2}{a^2}$'],
    'A',
    ['先用积的乘方展开前面括号（数字系数也要立方！）。', '再与后面做同底数幂相乘，把同底字母的整数指数分别相加。', '最后把含负整数指数的字母全部搬到分母化为正指数分式！']
  ),
  fill('MATH-DEEP-396', 'SX-K44', 'L3', 'R', 'Ch18·科学记数法还原普通小数',
    '将科学记数法表示的数 $5.12 \\times 10^{-5}$ 还原为普通小数是________．',
    ['0.0000512'], '$0.0000512$',
    ['指数是 $-5$，就在首位数字 $5$ 前面一共摆 $5$ 个 $0$。', '在第 $1$ 个 $0$ 后面点上小数点，再照抄 $512$。', '写完再倒着用“数前 $0$ 法”查一遍是不是正好 $5$ 个 $0$！']
  ),

  /* --- SX-K45：常规解分式方程去分母、验根判增根与三栏列表应用题（9 题） --- */
  mc('MATH-DEEP-397', 'SX-K45', 'L1', 'P', 'Ch18·分式方程基础交叉去分母',
    '分式方程 $\\dfrac{3}{x + 1} = \\dfrac{2}{x}$ 的解是（　　）',
    ['$x = 2$', '$x = -2$', '$x = 1$', '原方程无解'],
    'A',
    ['最简公分母是 $x(x + 1)$，两边同乘得整式方程 $3x = 2(x + 1)$。', '展开移项解出 $x$。', '把解代入最简公分母 $x(x + 1)$ 检验不为 $0$，即为真解！']
  ),
  mc('MATH-DEEP-398', 'SX-K45', 'L1', 'R', 'Ch18·去分母防漏乘常数项红绿灯',
    '解分式方程 $\\dfrac{3}{x - 2} - 1 = \\dfrac{1}{2 - x}$ 时，去分母（两边同乘 $x - 2$）后得到的正确整式方程是（　　）',
    ['$3 - 1 = -1$', '$3 - (x - 2) = 1$', '$3 - x - 2 = -1$', '$3 - (x - 2) = -1$'],
    'D',
    ['第一步先把右边相反分母变号：$\\frac{1}{2 - x} = -\\frac{1}{x - 2}$。', '第二步两边每一项同乘 $(x - 2)$，孤零零的常数项 $-1$ 绝不能漏乘！', '乘完务必保留括号写成 $-(x - 2)$，防止去括号变错号！']
  ),
  mc('MATH-DEEP-399', 'SX-K45', 'L1', 'R', 'Ch18·分式方程常规增根无解',
    '解分式方程 $\\dfrac{x}{x - 3} + 1 = \\dfrac{3}{x - 3}$，最终结论**正确**的是（　　）',
    ['$x = 3$ 是原方程的解', '$x = 0$ 是原方程的解', '$x = 3$ 是增根，原分式方程无解', '$x = -3$ 是原方程的解'],
    'C',
    ['两边同乘最简公分母（孤零零的常数项绝不能漏乘！）化为一元一次整式方程并求解。', '务必执行第 4 步“检验”：把算出的解代入最简公分母看是否等于 $0$！', '根据最简公分母是否为 $0$ 判断它是真解还是增根。']
  ),
  mc('MATH-DEEP-400', 'SX-K45', 'L2', 'R', 'Ch18·分式方程平方差去分母求解',
    '分式方程 $\\dfrac{1}{x - 1} + \\dfrac{2}{x + 1} = \\dfrac{8}{x^2 - 1}$ 的解是（　　）',
    ['$x = 1$', '$x = 3$', '$x = -3$', '原方程无解'],
    'B',
    ['先分解 $x^2 - 1 = (x + 1)(x - 1)$，确定最简公分母为 $(x + 1)(x - 1)$。', '两边同乘最简公分母得 $(x + 1) + 2(x - 1) = 8$，解一元一次方程。', '把解代入 $x^2 - 1$ 检验不为 $0$ 才算真解！']
  ),
  mc('MATH-DEEP-401', 'SX-K45', 'L2', 'R', 'Ch18·分式方程工程应用列式',
    '甲、乙两人加工零件，甲每小时比乙多加工 $6$ 个；甲加工 $90$ 个零件所用时间与乙加工 $60$ 个零件所用时间相同。设乙每小时加工 $x$ 个，则列出的正确分式方程是（　　）',
    ['$\\dfrac{90}{x + 6} = \\dfrac{60}{x}$', '$\\dfrac{90}{x} = \\dfrac{60}{x + 6}$', '$\\dfrac{90}{x - 6} = \\dfrac{60}{x}$', '$90(x + 6) = 60x$'],
    'A',
    ['画 2 行 3 栏列表（总量、效率、时间）：乙效率 $x$、总量 $60$，甲效率 $x + 6$、总量 $90$。', '第三栏套公式 $\\text{时间} = \\frac{\\text{工作总量}}{\\text{工作效率}}$ 自动写出两个分式。', '抓关键词“所用时间相同”画等号连接！']
  ),
  fill('MATH-DEEP-402', 'SX-K45', 'L2', 'F', 'Ch18·分式方程含常数求解填空',
    '分式方程 $\\dfrac{x + 1}{x - 3} - 2 = \\dfrac{5}{x - 3}$ 的解为 $x =$________．',
    ['2'], '$2$',
    ['两边同乘最简公分母 $(x - 3)$，盯死常数项 $-2$ 也要乘 $(x - 3)$！', '去括号解整式方程：$(x + 1) - 2(x - 3) = 5$。', '解出后务必代入分母 $x - 3$ 检验不为 $0$！']
  ),
  mc('MATH-DEEP-403', 'SX-K45', 'L3', 'R', 'Ch18·分式方程行程慢减快应用',
    'A、B 两地相距 $180\\text{ km}$，快车速度是慢车速度的 $1.5$ 倍，从 A 地到 B 地快车比慢车少用 $1$ 小时。设慢车速度为 $x\\text{ km/h}$，则列方程并求解可得慢车速度为（　　）',
    ['$40\\text{ km/h}$', '$50\\text{ km/h}$', '$80\\text{ km/h}$', '$60\\text{ km/h}$'],
    'D',
    ['三栏列表：慢车时间 $\\frac{180}{x}$，快车时间 $\\frac{180}{1.5x} = \\frac{120}{x}$。', '抓“少用 $1$ 小时”列“慢时间 $-$ 快时间 $= 1$”，绝不能写反！', '解得 $x$ 后执行“双检验”（不为增根且为正数符合题意）。']
  ),
  mc('MATH-DEEP-404', 'SX-K45', 'L3', 'R', 'Ch18·分式方程真假验根防盲猜',
    '解分式方程 $\\dfrac{x}{x + 1} = \\dfrac{2x}{3x + 3} + 1$，经去分母并检验后，正确的结论是（　　）',
    ['原方程无解', '$x = -1$ 是原方程的解', '$x = \\dfrac{3}{2}$ 是原方程的解', '$x = -\\dfrac{3}{2}$ 是原方程的解'],
    'D',
    ['切忌看题复杂就盲猜无解！先把 $3x + 3$ 分解为 $3(x + 1)$ 定最简公分母。', '两边同乘 $3(x + 1)$（莫漏乘 $+1$！）得 $3x = 2x + 3(x + 1)$。', '解出 $x$ 后代入最简公分母 $3(x + 1)$ 验证是否不等于 $0$！']
  ),
  fill('MATH-DEEP-405', 'SX-K45', 'L3', 'R', 'Ch18·分式方程采购三栏列表应用',
    '某校用 $1200$ 元购买甲种跳绳，用 $1500$ 元购买乙种跳绳，所购数量相同。已知乙种跳绳每根比甲种贵 $5$ 元，则甲种跳绳的单价为________元．',
    ['20', '20元'], '$20$',
    ['设甲种单价为 $x$ 元，则乙种单价为 $(x + 5)$ 元；由 $\\text{数量} = \\frac{\\text{总价}}{\\text{单价}}$ 列方程 $\\frac{1200}{x} = \\frac{1500}{x + 5}$。', '两边先同除以 $300$ 化简数字，再交叉去分母解出 $x$。', '双检验：分母均不为 $0$ 且单价为正数符合题意！']
  ),
];
