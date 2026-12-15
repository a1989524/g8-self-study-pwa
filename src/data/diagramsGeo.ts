/**
 * Clean, high-contrast, myopia-friendly interactive vector SVG diagrams
 * for Grade 8A Geography (2025/2026 New PEP Curriculum + Tianjin Local Geography).
 *
 * Contract:
 * - Uniform viewBox="0 0 600 320" and warm paper background #FFFDF9
 * - Strictly ZERO answer spoiler inside any <text>...</text> element
 * - Numbered occlusion pills are overlaid dynamically at (xPct, yPct)
 */
export const GEO_OCCLUSION_SVGS: Record<string, string> = {
  geo_china_steps: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="中国地势三级阶梯剖面示意图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 我国地势三级阶梯剖面示意图（沿 36°N）</text>
    <!-- Sea level baseline -->
    <line x1="30" y1="265" x2="570" y2="265" stroke="#0284C7" stroke-width="3"/>
    <!-- Step 1: >4000m -->
    <polygon points="40,265 40,95 190,95 215,165 215,265" fill="#FDE68A" stroke="#92400E" stroke-width="3"/>
    <text x="115" y="132" text-anchor="middle" font-size="14" font-weight="700" fill="#92400E">海拔 4000米以上</text>
    <!-- Step 2: 1000-2000m -->
    <polygon points="215,265 215,165 365,165 390,225 390,265" fill="#FED7AA" stroke="#C2410C" stroke-width="3"/>
    <text x="290" y="192" text-anchor="middle" font-size="14" font-weight="700" fill="#9A3412">海拔 1000-2000米</text>
    <!-- Step 3: <500m -->
    <polygon points="390,265 390,225 495,225 510,265" fill="#BBF7D0" stroke="#15803D" stroke-width="3"/>
    <!-- Ocean -->
    <rect x="505" y="242" width="65" height="23" fill="#BAE6FD" stroke="#0284C7" stroke-width="2"/>
    <text x="538" y="258" text-anchor="middle" font-size="12" font-weight="700" fill="#0369A1">太平洋</text>
    <!-- West to East river arrow -->
    <path d="M 85 72 L 515 72" stroke="#0284C7" stroke-width="4" stroke-dasharray="8,5"/>
    <polygon points="525,72 508,64 508,80" fill="#0284C7"/>
    <text x="295" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#0369A1">大江大河自西向东奔流入海</text>
    <!-- Mountain boundary markers -->
    <polygon points="200,165 215,112 230,165" fill="#78350F"/>
    <polygon points="375,225 390,172 405,225" fill="#78350F"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：沿北纬 36° 线自西向东依次填写地形区与阶梯分界山脉</text>
  </svg>`,

  geo_qinling: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="秦岭淮河一线南北地理分界图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 秦岭—淮河一线南北农业对比图</text>
    <!-- North box -->
    <rect x="40" y="52" width="520" height="92" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="60" y="78" font-size="15" font-weight="700" fill="#92400E">北方地区（秦岭—淮河以北 · 1月均温 &lt; 0℃，年降水 &lt; 800mm）</text>
    <text x="68" y="122" font-size="14" font-weight="700" fill="#92400E">耕地类型：</text>
    <text x="315" y="122" font-size="14" font-weight="700" fill="#92400E">主要粮食作物：</text>
    <!-- Dividing line -->
    <line x1="30" y1="164" x2="570" y2="164" stroke="#DC2626" stroke-width="5" stroke-dasharray="10,6"/>
    <rect x="195" y="148" width="210" height="30" rx="15" fill="#DC2626"/>
    <text x="300" y="168" text-anchor="middle" font-size="14" font-weight="700" fill="#FFFFFF">秦岭 — 淮河一线</text>
    <!-- South box -->
    <rect x="40" y="186" width="520" height="92" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="60" y="212" font-size="15" font-weight="700" fill="#166534">南方地区（秦岭—淮河以南 · 1月均温 &gt; 0℃，年降水 &gt; 800mm）</text>
    <text x="68" y="254" font-size="14" font-weight="700" fill="#166534">耕地类型：</text>
    <text x="315" y="254" font-size="14" font-weight="700" fill="#166534">主要粮食作物：</text>
    <text x="20" y="304" font-size="13" fill="#64748B">看图回忆：对照南北水热条件，依次填入 ①–④ 对应的耕地类型与主粮</text>
  </svg>`,

  geo_contour: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="等高线五种地形部位判读图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">地理会考必考 · 等高线地形部位判读图（单位：米）</text>
    <!-- Outer 200m -->
    <path d="M 85 180 C 80 85, 230 65, 300 95 C 370 65, 520 85, 515 180 C 510 265, 375 268, 300 225 C 225 268, 90 265, 85 180 Z" fill="#ECFDF5" stroke="#059669" stroke-width="2.5"/>
    <text x="98" y="112" font-size="12" fill="#047857">200</text>
    <!-- 300m with clear ridge bulge (bottom-left) and valley indent (bottom-right) -->
    <path d="M 125 175 C 125 110, 230 100, 300 125 C 370 100, 475 110, 470 175 C 465 235, 385 230, 355 190 C 335 162, 315 195, 300 202 C 235 235, 160 250, 118 228 C 110 212, 125 198, 125 175 Z" fill="#D1FAE5" stroke="#047857" stroke-width="2.5"/>
    <text x="140" y="135" font-size="12" fill="#065F46">300</text>
    <!-- Ridge axis line (dashed brown) -->
    <line x1="178" y1="184" x2="112" y2="232" stroke="#B45309" stroke-width="3" stroke-dasharray="5,4"/>
    <!-- Left peak 558m -->
    <ellipse cx="205" cy="162" rx="46" ry="30" fill="#A7F3D0" stroke="#065F46" stroke-width="2.5"/>
    <polygon points="205,152 199,164 211,164" fill="#991B1B"/>
    <text x="205" y="178" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">甲558m</text>
    <!-- Right peak 516m -->
    <ellipse cx="405" cy="152" rx="44" ry="28" fill="#A7F3D0" stroke="#065F46" stroke-width="2.5"/>
    <polygon points="405,142 399,154 411,154" fill="#991B1B"/>
    <text x="405" y="168" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">乙516m</text>
    <!-- Cliff stacked lines on far right -->
    <path d="M 480 128 L 480 182" stroke="#DC2626" stroke-width="5"/>
    <line x1="480" y1="138" x2="492" y2="138" stroke="#DC2626" stroke-width="2.5"/>
    <line x1="480" y1="155" x2="492" y2="155" stroke="#DC2626" stroke-width="2.5"/>
    <line x1="480" y1="172" x2="492" y2="172" stroke="#DC2626" stroke-width="2.5"/>
    <!-- River inside valley -->
    <path d="M 355 190 Q 345 232 332 272" fill="none" stroke="#2563EB" stroke-width="3.5" stroke-dasharray="6,4"/>
    <text x="20" y="304" font-size="13" fill="#64748B">看图回忆：根据等高线弯曲方向（凸向高值/低值）及重合特征判读 ①–④</text>
  </svg>`,

  geo_compass_scale: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="旋转指向标与比例尺平面图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">地理防坑专训 · 旋转指向标与比例尺平面图</text>
    <!-- Map box -->
    <rect x="40" y="48" width="520" height="215" fill="#F8FAFC" stroke="#334155" stroke-width="3" rx="8"/>
    <!-- Rotated North Arrow pointing RIGHT -->
    <line x1="455" y1="84" x2="530" y2="84" stroke="#DC2626" stroke-width="4.5"/>
    <polygon points="540,84 522,74 522,94" fill="#DC2626"/>
    <text x="495" y="70" text-anchor="middle" font-size="16" font-weight="700" fill="#DC2626">北(N)</text>
    <!-- Village A & Station B horizontally aligned -->
    <circle cx="150" cy="170" r="10" fill="#0F766E"/>
    <text x="150" y="198" text-anchor="middle" font-size="15" font-weight="700" fill="#0F766E">甲村</text>
    <circle cx="360" cy="170" r="10" fill="#1D4ED8"/>
    <text x="360" y="198" text-anchor="middle" font-size="15" font-weight="700" fill="#1D4ED8">高铁站乙</text>
    <line x1="160" y1="170" x2="350" y2="170" stroke="#475569" stroke-width="2.5" stroke-dasharray="6,4"/>
    <text x="255" y="160" text-anchor="middle" font-size="14" font-weight="700" fill="#334155">图上距离 3 cm</text>
    <!-- River flowing from bottom-left to top-right -->
    <path d="M 90 245 Q 200 185 330 90" fill="none" stroke="#0284C7" stroke-width="5"/>
    <polygon points="336,85 318,90 328,103" fill="#0284C7"/>
    <text x="245" y="112" font-size="14" font-weight="700" fill="#0369A1">清河流向</text>
    <!-- Scale bar -->
    <line x1="65" y1="242" x2="185" y2="242" stroke="#1E293B" stroke-width="4"/>
    <line x1="65" y1="234" x2="65" y2="246" stroke="#1E293B" stroke-width="3"/>
    <line x1="125" y1="234" x2="125" y2="246" stroke="#1E293B" stroke-width="3"/>
    <line x1="185" y1="234" x2="185" y2="246" stroke="#1E293B" stroke-width="3"/>
    <text x="65" y="228" text-anchor="middle" font-size="12" fill="#1E293B">0</text>
    <text x="125" y="228" text-anchor="middle" font-size="12" fill="#1E293B">2</text>
    <text x="185" y="228" text-anchor="middle" font-size="12" fill="#1E293B">4 km (1cm=2km)</text>
    <text x="20" y="302" font-size="13" fill="#64748B">先看右上角红箭头定准东南西北，再判读方向并按比例尺计算实地距离</text>
  </svg>`,

  geo_jjt: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="环渤海核心工业基地区位与港口图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 环渤海核心工业基地与深水海港区位图</text>
    <!-- Land vs Bohai Sea -->
    <rect x="35" y="48" width="530" height="220" fill="#FEFCE8" stroke="#334155" stroke-width="2.5" rx="8"/>
    <path d="M 352 48 C 338 118, 362 178, 322 268 L 565 268 L 565 48 Z" fill="#BAE6FD" stroke="#0284C7" stroke-width="2.5"/>
    <text x="488" y="198" text-anchor="middle" font-size="18" font-weight="700" fill="#0369A1">渤 海</text>
    <!-- Cities -->
    <circle cx="185" cy="108" r="11" fill="#DC2626"/>
    <circle cx="252" cy="172" r="10" fill="#0F766E"/>
    <circle cx="335" cy="96" r="9" fill="#475569"/>
    <text x="335" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">唐山(煤/铁)</text>
    <!-- Railway (Jing-Hu trunk heading south) -->
    <line x1="185" y1="108" x2="252" y2="172" stroke="#1E293B" stroke-width="4"/>
    <line x1="252" y1="172" x2="274" y2="262" stroke="#1E293B" stroke-width="4" stroke-dasharray="8,4"/>
    <polygon points="276,266 266,252 280,250" fill="#1E293B"/>
    <text x="292" y="256" font-size="11" font-weight="700" fill="#334155">南下干线</text>
    <!-- River -->
    <path d="M 110 185 Q 192 186 252 172 Q 304 176 348 184" fill="none" stroke="#2563EB" stroke-width="4.5"/>
    <!-- Deep-water Port Anchor marker (East of coastal city) -->
    <rect x="342" y="140" width="26" height="24" rx="5" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2"/>
    <circle cx="355" cy="146" r="2.2" fill="none" stroke="#FFFFFF" stroke-width="1.8"/>
    <line x1="355" y1="148.2" x2="355" y2="159" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="350" y1="151.5" x2="360" y2="151.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M 349 156 Q 355 162 361 156" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="368" y1="150" x2="416" y2="144" stroke="#1D4ED8" stroke-width="2.5" stroke-dasharray="4,3"/>
    <!-- Salt Field Star -->
    <polygon points="375,214 377.5,220.6 384.5,220.9 379,225.3 380.9,232.1 375,228.2 369.1,232.1 371,225.3 365.5,220.9 372.5,220.6" fill="#D97706"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：依次填写 ①首都、②直辖市、③海盐基地、④蓝线河流、⑤北方大港</text>
  </svg>`,

  geo_china_border: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="中国疆域四至与濒临海域示意图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 我国疆域四至与濒临海域示意图</text>
    <!-- Ocean canvas -->
    <rect x="30" y="46" width="540" height="232" rx="10" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
    <!-- Schematic China Mainland silhouette -->
    <path d="M 78 138 L 125 95 L 222 108 L 312 88 L 372 56 L 444 68 L 456 96 L 410 120 L 385 112 L 374 134 L 402 142 L 388 156 L 418 188 L 392 224 L 336 234 L 284 226 L 236 244 L 185 212 L 108 186 Z" fill="#FEF9C3" stroke="#92400E" stroke-width="2.5"/>
    <!-- North & East extreme hints (non-hotspot) -->
    <circle cx="386" cy="59" r="4.5" fill="#475569"/>
    <text x="386" y="54" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">最北:漠河以北</text>
    <circle cx="452" cy="80" r="4.5" fill="#475569"/>
    <text x="462" y="84" font-size="11" font-weight="700" fill="#334155">最东:黑乌交汇</text>
    <!-- West extreme point (#1) -->
    <circle cx="78" cy="138" r="7" fill="#DC2626"/>
    <line x1="78" y1="138" x2="102" y2="108" stroke="#DC2626" stroke-width="2.5"/>
    <text x="48" y="160" font-size="11" font-weight="700" fill="#991B1B">最西(73°E)</text>
    <!-- Enclosed northern inland sea (#3) -->
    <ellipse cx="388" cy="128" rx="16" ry="12" fill="#7DD3FC" stroke="#0369A1" stroke-width="2"/>
    <line x1="402" y1="124" x2="438" y2="116" stroke="#0369A1" stroke-width="2.5"/>
    <text x="444" y="156" font-size="12" font-weight="700" fill="#0369A1">黄海</text>
    <text x="448" y="174" font-size="12" font-weight="700" fill="#0369A1">东海</text>
    <text x="484" y="250" font-size="12" font-weight="700" fill="#0369A1">南海</text>
    <!-- Largest Island (#5) -->
    <ellipse cx="426" cy="212" rx="10" ry="22" transform="rotate(14 426 212)" fill="#BBF7D0" stroke="#15803D" stroke-width="2.5"/>
    <line x1="436" y1="208" x2="482" y2="196" stroke="#15803D" stroke-width="2.5"/>
    <!-- Hainan Island & southern inland strait (#4) -->
    <ellipse cx="330" cy="256" rx="15" ry="10" fill="#FEF08A" stroke="#92400E" stroke-width="2"/>
    <text x="330" y="260" text-anchor="middle" font-size="10" font-weight="700" fill="#78350F">海南岛</text>
    <line x1="316" y1="241" x2="344" y2="241" stroke="#DC2626" stroke-width="3.5"/>
    <line x1="316" y1="241" x2="235" y2="244" stroke="#DC2626" stroke-width="2.5"/>
    <!-- Southernmost tip (#2) -->
    <circle cx="378" cy="268" r="6" fill="#DC2626"/>
    <text x="314" y="274" font-size="11" font-weight="700" fill="#991B1B">最南(4°N)</text>
    <line x1="384" y1="268" x2="404" y2="268" stroke="#DC2626" stroke-width="2"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：依次填写 ①最西端、②最南端、③北方内海、④南方内海、⑤我国最大岛屿</text>
  </svg>`,

  geo_mountains_basins: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="我国主要山脉骨架与典型地形区示意">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 我国主要山脉骨架与典型地形区示意</text>
    <rect x="26" y="46" width="548" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Left Column: Xinjiang Basin System -->
    <rect x="44" y="58" width="176" height="34" rx="8" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5" stroke-dasharray="4,3"/>
    <text x="132" y="79" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">新疆北部盆地（准噶尔）</text>
    <!-- Mountain #1 (E-W ridge across Xinjiang) -->
    <path d="M 54 114 L 74 96 L 94 114 L 114 96 L 134 114 L 154 96 L 174 114 L 194 96 L 210 114" fill="none" stroke="#78350F" stroke-width="4" stroke-linejoin="round"/>
    <!-- Basin #2 (Largest inland desert basin) -->
    <ellipse cx="132" cy="176" rx="82" ry="44" fill="#FDE68A" stroke="#B45309" stroke-width="2.5"/>
    <text x="132" y="210" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">内有我国最大沙漠</text>
    <!-- Kunlun baseline -->
    <path d="M 52 246 L 76 230 L 100 246 L 124 230 L 148 246 L 172 230 L 204 246" fill="none" stroke="#78350F" stroke-width="3"/>
    <text x="132" y="264" text-anchor="middle" font-size="12" font-weight="700" fill="#78350F">昆仑山脉</text>
    <!-- Center Column: Plateau #3 (north of Qinling) & Basin #4 (south of Qinling) -->
    <rect x="246" y="64" width="132" height="84" rx="10" fill="#FED7AA" stroke="#C2410C" stroke-width="2.5"/>
    <line x1="264" y1="130" x2="274" y2="142" stroke="#C2410C" stroke-width="2"/>
    <line x1="292" y1="130" x2="302" y2="142" stroke="#C2410C" stroke-width="2"/>
    <line x1="322" y1="130" x2="332" y2="142" stroke="#C2410C" stroke-width="2"/>
    <text x="312" y="84" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">千沟万壑 · 支离破碎</text>
    <!-- Taihang Mtn (east of #3) -->
    <path d="M 392 66 L 404 86 L 392 106 L 404 126 L 392 146" fill="none" stroke="#78350F" stroke-width="3.5"/>
    <text x="416" y="110" font-size="12" font-weight="700" fill="#78350F">太行山</text>
    <!-- Qinling Mtn (between #3 and #4) -->
    <path d="M 244 166 L 266 156 L 288 166 L 310 156 L 332 166 L 354 156 L 378 166" fill="none" stroke="#DC2626" stroke-width="3.5"/>
    <text x="312" y="179" text-anchor="middle" font-size="12" font-weight="700" fill="#B91C1C">秦 岭</text>
    <!-- Basin #4 (Purple basin south of Qinling) -->
    <ellipse cx="298" cy="226" rx="64" ry="38" fill="#F3E8FF" stroke="#7C3AED" stroke-width="2.5"/>
    <text x="298" y="256" text-anchor="middle" font-size="11" font-weight="700" fill="#6D28D9">天府之国 · 紫色盆地</text>
    <!-- Wushan Mtn (between #4 and #5) -->
    <path d="M 378 192 L 390 212 L 378 232 L 390 252" fill="none" stroke="#78350F" stroke-width="3.5"/>
    <text x="384" y="268" text-anchor="middle" font-size="12" font-weight="700" fill="#78350F">巫山</text>
    <!-- East Plain #5 (East of Wushan) -->
    <rect x="408" y="182" width="152" height="82" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <path d="M 412 246 Q 456 236 496 248 T 556 242" fill="none" stroke="#0284C7" stroke-width="3"/>
    <text x="484" y="200" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">地势低平 · 鱼米之乡</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：填 ①东西向山脉、②最大盆地、③千沟万壑高原、④紫色盆地、⑤鱼米之乡平原</text>
  </svg>`,

  geo_climate_monsoon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="我国三地气候特征图与冬夏盛行风向示意">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 我国三地气候特征图与冬夏盛行风向示意</text>
    <!-- Climograph A: Tianjin (Jan < 0C, Summer heavy rain) -->
    <rect x="20" y="48" width="122" height="224" rx="8" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/>
    <text x="81" y="66" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">甲地(华北沿海)</text>
    <line x1="30" y1="138" x2="134" y2="138" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="3,3"/>
    <text x="32" y="134" font-size="9" fill="#64748B">0℃</text>
    <rect x="44" y="176" width="8" height="10" fill="#38BDF8"/>
    <rect x="64" y="156" width="8" height="30" fill="#38BDF8"/>
    <rect x="76" y="114" width="12" height="72" fill="#0284C7"/>
    <rect x="92" y="124" width="12" height="62" fill="#0284C7"/>
    <rect x="112" y="174" width="8" height="12" fill="#38BDF8"/>
    <path d="M 36 154 Q 82 74 128 152" fill="none" stroke="#DC2626" stroke-width="3"/>
    <text x="81" y="202" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">冬&lt;0℃ · 夏高温多雨</text>
    <!-- Climograph B: South of Qinling (Jan > 0C, abundant rain) -->
    <rect x="152" y="48" width="122" height="224" rx="8" fill="#F0FDF4" stroke="#15803D" stroke-width="2"/>
    <text x="213" y="66" text-anchor="middle" font-size="12" font-weight="700" fill="#166534">乙地(秦淮以南)</text>
    <line x1="162" y1="138" x2="266" y2="138" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="3,3"/>
    <text x="164" y="134" font-size="9" fill="#64748B">0℃</text>
    <rect x="172" y="162" width="10" height="24" fill="#38BDF8"/>
    <rect x="188" y="132" width="10" height="54" fill="#0284C7"/>
    <rect x="204" y="106" width="12" height="80" fill="#0369A1"/>
    <rect x="220" y="118" width="12" height="68" fill="#0284C7"/>
    <rect x="240" y="154" width="10" height="32" fill="#38BDF8"/>
    <path d="M 168 124 Q 214 70 260 122" fill="none" stroke="#DC2626" stroke-width="3"/>
    <text x="213" y="202" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">冬&gt;0℃ · 雨季长</text>
    <!-- Climograph C: Northwest inland (Large temp swing, very dry) -->
    <rect x="284" y="48" width="122" height="224" rx="8" fill="#FEF2F2" stroke="#B45309" stroke-width="2"/>
    <text x="345" y="66" text-anchor="middle" font-size="12" font-weight="700" fill="#9A3412">丙地(西北内陆)</text>
    <line x1="294" y1="138" x2="398" y2="138" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="3,3"/>
    <text x="296" y="134" font-size="9" fill="#64748B">0℃</text>
    <rect x="308" y="182" width="8" height="4" fill="#38BDF8"/>
    <rect x="338" y="170" width="10" height="16" fill="#0284C7"/>
    <rect x="354" y="174" width="10" height="12" fill="#38BDF8"/>
    <rect x="378" y="182" width="8" height="4" fill="#38BDF8"/>
    <path d="M 300 170 Q 346 78 392 168" fill="none" stroke="#DC2626" stroke-width="3"/>
    <text x="345" y="202" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">全年少雨 · 温差大</text>
    <!-- Right Panel: Winter vs Summer Monsoon Wind Arrows -->
    <rect x="418" y="48" width="162" height="224" rx="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
    <path d="M 418 48 L 535 48 L 510 155 L 478 215 L 418 215 Z" fill="#FEF9C3" stroke="#92400E" stroke-width="2"/>
    <text x="454" y="68" font-size="11" font-weight="700" fill="#78350F">亚欧内陆</text>
    <text x="560" y="269" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">太平洋</text>
    <!-- Winter Wind Arrow (from NW to SE) -->
    <path d="M 434 86 L 516 144" stroke="#1D4ED8" stroke-width="5" stroke-linecap="round"/>
    <polygon points="524,150 505,147 515,134" fill="#1D4ED8"/>
    <text x="530" y="80" text-anchor="middle" font-size="11" font-weight="700" fill="#1E40AF">冬季·寒冷干燥</text>
    <!-- Summer Wind Arrow (from SE to NW) -->
    <path d="M 552 240 L 472 184" stroke="#0F766E" stroke-width="5" stroke-linecap="round"/>
    <polygon points="464,178 483,181 473,194" fill="#0F766E"/>
    <text x="500" y="208" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">夏季·温暖湿润</text>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：判读甲乙丙三地气候类型（①–③），并填写右侧夏冬盛行风向（④–⑤）</text>
  </svg>`,

  geo_rivers_c_h: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="长江黄河流域与下游河床剖面组合图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 长江、黄河干流与下游河床剖面组合图</text>
    <!-- Left map box -->
    <rect x="24" y="46" width="388" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Middle reach sediment zone (Loess Plateau) -->
    <ellipse cx="264" cy="116" rx="52" ry="26" fill="#FED7AA" stroke="#C2410C" stroke-width="2" stroke-dasharray="4,3"/>
    <text x="264" y="136" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">水土流失剧烈区</text>
    <!-- Yellow River "几" curve -->
    <path d="M 78 112 Q 150 116 186 72 L 266 72 L 274 134 Q 326 140 378 106" fill="none" stroke="#D97706" stroke-width="5" stroke-linecap="round"/>
    <polygon points="78,100 68,118 88,118" fill="#78350F"/>
    <circle cx="266" cy="72" r="4.5" fill="#92400E"/>
    <text x="266" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#78350F">河口</text>
    <circle cx="312" cy="136" r="4.5" fill="#92400E"/>
    <text x="312" y="152" text-anchor="middle" font-size="10" font-weight="700" fill="#78350F">桃花峪</text>
    <text x="392" y="106" font-size="11" font-weight="700" fill="#0369A1">渤海</text>
    <!-- Yangtze River "V+W" curve -->
    <path d="M 74 202 Q 140 250 200 228 Q 252 198 294 214 Q 340 226 382 204" fill="none" stroke="#0284C7" stroke-width="5" stroke-linecap="round"/>
    <polygon points="74,190 64,208 84,208" fill="#78350F"/>
    <!-- Yichang / Three Gorges marker (#2) -->
    <rect x="282" y="204" width="14" height="18" rx="3" fill="#DC2626"/>
    <text x="290" y="198" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">上中游分界</text>
    <circle cx="342" cy="218" r="4.5" fill="#0369A1"/>
    <text x="350" y="213" font-size="10" font-weight="700" fill="#0369A1">湖口</text>
    <text x="392" y="206" font-size="11" font-weight="700" fill="#0369A1">东海</text>
    <!-- Right inset: Yellow River lower reach raised-bed cross section -->
    <rect x="424" y="46" width="152" height="232" rx="10" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/>
    <text x="500" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">黄河下游断面示意</text>
    <!-- Lowlands on left & right -->
    <rect x="434" y="210" width="132" height="44" fill="#DCFCE7" stroke="#15803D" stroke-width="1.5"/>
    <text x="454" y="236" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">华北</text>
    <text x="546" y="236" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">平原</text>
    <!-- Raised levees & elevated river channel -->
    <polygon points="462,210 478,162 490,162 494,186 506,186 510,162 522,162 538,210" fill="#D97706" stroke="#78350F" stroke-width="2"/>
    <rect x="490" y="168" width="20" height="18" fill="#38BDF8"/>
    <text x="500" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">泥沙淤积·河床高于地面</text>
    <line x1="500" y1="166" x2="500" y2="148" stroke="#DC2626" stroke-width="2"/>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①长江源山脉、②上中游分界枢纽、③黄河源山脉、④产沙高原、⑤下游奇观</text>
  </svg>`,

  geo_water_transfer: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="南水北调三线与天津双水源工程示意">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 南水北调三线与天津双水源工程示意</text>
    <rect x="26" y="46" width="548" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Yellow River (middle horizontal) -->
    <path d="M 48 156 Q 170 132 290 156 T 456 142" fill="none" stroke="#D97706" stroke-width="4"/>
    <text x="128" y="138" font-size="12" font-weight="700" fill="#92400E">黄河流域（华北/西北缺水）</text>
    <!-- Yangtze River (bottom horizontal) -->
    <path d="M 48 242 Q 210 256 360 238 T 520 232" fill="none" stroke="#0284C7" stroke-width="5"/>
    <text x="255" y="266" font-size="12" font-weight="700" fill="#0369A1">长江流域（水资源丰沛）</text>
    <!-- North China / Beijing-Tianjin Target Hub -->
    <ellipse cx="388" cy="88" rx="58" ry="22" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="388" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">华北/京津受水区</text>
    <!-- West Line (#4) -->
    <path d="M 110 238 L 110 166" fill="none" stroke="#DC2626" stroke-width="4" stroke-dasharray="7,4"/>
    <polygon points="110,158 102,174 118,174" fill="#DC2626"/>
    <text x="110" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">补给西北上游</text>
    <!-- Han River Reservoir (#1) -->
    <polygon points="274,200 288,214 274,228 260,214" fill="#0284C7" stroke="#0F766E" stroke-width="2.5"/>
    <!-- Middle Line (#2) self-flow to Beijing-Tianjin -->
    <path d="M 284 206 Q 326 156 364 110" fill="none" stroke="#059669" stroke-width="5"/>
    <polygon points="370,104 354,109 365,120" fill="#059669"/>
    <text x="278" y="116" font-size="11" font-weight="700" fill="#047857">直抵京津·自流</text>
    <!-- East Line (#3) along Grand Canal to Shandong & Tianjin -->
    <path d="M 462 232 L 462 126 L 444 108" fill="none" stroke="#EA580C" stroke-width="4.5" stroke-dasharray="8,4"/>
    <polygon points="438,102 446,116 454,104" fill="#EA580C"/>
    <path d="M 462 150 L 494 146" fill="none" stroke="#EA580C" stroke-width="3.5" stroke-dasharray="5,3"/>
    <polygon points="500,145 489,140 490,151" fill="#EA580C"/>
    <text x="524" y="176" text-anchor="middle" font-size="10" font-weight="700" fill="#C2410C">借京杭运河(供鲁津)</text>
    <!-- Tianjin Luanhe Diversion (#5) -->
    <path d="M 544 68 Q 496 78 456 84" fill="none" stroke="#7C3AED" stroke-width="4.5"/>
    <polygon points="448,85 463,76 465,91" fill="#7C3AED"/>
    <circle cx="548" cy="66" r="6.5" fill="#7C3AED"/>
    <text x="514" y="57" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">潘家口水库→天津</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①起点水库、②自流京津线、③沿运河线、④补给西北线、⑤天津自有工程</text>
  </svg>`,

  geo_railways_ind: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="我国四大工业基地与铁路干线骨架图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 四大工业基地与我国铁路干线骨架图</text>
    <rect x="26" y="46" width="548" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Coastline accent -->
    <path d="M 510 56 Q 535 125 516 200 Q 495 256 430 274 L 570 274 L 570 56 Z" fill="#E0F2FE"/>
    <!-- Base #1: Northeast Heavy Industry -->
    <ellipse cx="478" cy="84" rx="48" ry="22" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="478" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">重工业基地</text>
    <!-- Reference Base: Jing-Jin-Tang -->
    <ellipse cx="384" cy="116" rx="34" ry="18" fill="#CCFBF1" stroke="#0F766E" stroke-width="2"/>
    <text x="384" y="120" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">京津唐</text>
    <!-- Base #2: Largest Comprehensive -->
    <ellipse cx="468" cy="202" rx="46" ry="22" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="468" y="234" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">最大综合性基地</text>
    <!-- Base #3: South Light Industry -->
    <ellipse cx="382" cy="256" rx="48" ry="18" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="252" y="260" font-size="10" font-weight="700" fill="#991B1B">轻工业为主 →</text>
    <!-- N-S Trunk (Jing-Guang reference) -->
    <line x1="362" y1="112" x2="362" y2="256" stroke="#64748B" stroke-width="3" stroke-dasharray="5,4"/>
    <text x="348" y="220" text-anchor="end" font-size="10" font-weight="700" fill="#475569">京广线</text>
    <!-- N-S Trunk #4 (Beijing -> Tianjin -> Shanghai) -->
    <path d="M 384 116 L 418 138 L 462 198" fill="none" stroke="#DC2626" stroke-width="4.5"/>
    <text x="442" y="136" font-size="10" font-weight="700" fill="#B91C1C">经天津赴上海</text>
    <!-- E-W Trunk #5 (Lianyungang -> Zhengzhou -> Lanzhou -> Urumqi) -->
    <path d="M 476 172 L 260 172 L 72 134" fill="none" stroke="#4338CA" stroke-width="4.5"/>
    <circle cx="362" cy="172" r="6" fill="#1E293B"/>
    <text x="352" y="188" text-anchor="end" font-size="11" font-weight="700" fill="#1E293B">郑州</text>
    <text x="72" y="122" font-size="11" font-weight="700" fill="#3730A3">乌鲁木齐</text>
    <text x="480" y="176" font-size="10" font-weight="700" fill="#3730A3">连云港</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①东北重工、②最大综合性、③华南轻工、④经天津干线、⑤东西铁路大动脉</text>
  </svg>`,

  geo_hazards_eco: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="我国主要灾害分布、避险与绿墙工程示意">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 我国主要灾害分布、避险与生态工程示意</text>
    <!-- Left panel: Schematic China map -->
    <rect x="24" y="46" width="374" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- North Green Belt (#5) -->
    <rect x="52" y="60" width="310" height="36" rx="16" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5" stroke-dasharray="6,3"/>
    <text x="308" y="83" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">西北·华北·东北防沙绿带</text>
    <!-- North China Spring Drought Zone (#1) -->
    <ellipse cx="298" cy="144" rx="58" ry="30" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="298" y="172" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">3–5月少雨蒸发旺</text>
    <!-- Southeast Typhoon Zone (#2) -->
    <circle cx="324" cy="236" r="32" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5" stroke-dasharray="5,3"/>
    <text x="324" y="218" text-anchor="middle" font-size="10" font-weight="700" fill="#1E40AF">夏秋热带气旋</text>
    <!-- Southwest Geological Hazard Zone (#3) -->
    <polygon points="74,258 134,186 198,258" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="134" y="252" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">西南多震多雨山区</text>
    <!-- Right panel: Valley escape diagram (#4) -->
    <rect x="410" y="46" width="166" height="232" rx="10" fill="#FFFBEB" stroke="#B45309" stroke-width="2"/>
    <text x="493" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">山区谷地应急避险</text>
    <!-- Valley contour lines (convex UPWARD toward higher elevation = 凸高为谷) -->
    <path d="M 418 124 L 436 118 Q 456 88 476 118 L 568 132" fill="none" stroke="#94A3B8" stroke-width="2"/>
    <text x="420" y="117" font-size="9" font-weight="700" fill="#64748B">500</text>
    <path d="M 418 172 L 436 166 Q 456 136 476 166 L 568 180" fill="none" stroke="#94A3B8" stroke-width="2"/>
    <text x="420" y="165" font-size="9" font-weight="700" fill="#64748B">400</text>
    <path d="M 418 220 L 436 214 Q 456 184 476 214 L 568 228" fill="none" stroke="#94A3B8" stroke-width="2"/>
    <text x="420" y="213" font-size="9" font-weight="700" fill="#64748B">300</text>
    <!-- Debris flow arrow down valley axis (high -> low) -->
    <line x1="456" y1="92" x2="456" y2="230" stroke="#92400E" stroke-width="5.5"/>
    <polygon points="456,244 447,226 465,226" fill="#92400E"/>
    <text x="493" y="264" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">碎屑流下泄（忌顺谷跑）</text>
    <!-- Correct escape arrow perpendicular uphill to right ridge -->
    <path d="M 456 178 L 542 134" fill="none" stroke="#15803D" stroke-width="5" stroke-linecap="round"/>
    <polygon points="550,130 532,131 540,144" fill="#15803D"/>
    <text x="526" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#15803D">正确方向</text>
    <polyline points="552,110 555,113 561,106" fill="none" stroke="#15803D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①华北春灾、②东南风暴、③西南地质灾、④右侧逃生方向、⑤北方绿色长城</text>
  </svg>`,

  geo_earth_latlon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="经纬网半球临界区与地球公转五带示意图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">会考前置 · 经纬网半球临界与地球公转五带示意</text>
    <!-- Left panel: Lat/Lon grid & Hemisphere critical boundaries -->
    <rect x="20" y="46" width="272" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <text x="156" y="64" text-anchor="middle" font-size="12" font-weight="700" fill="#0F766E">经纬网与半球临界区</text>
    <!-- Shaded hemisphere strips inside grid (x=34..284, y=90..264) -->
    <rect x="34" y="92" width="48" height="168" fill="#FEF3C7"/>
    <rect x="82" y="92" width="144" height="168" fill="#ECFDF5"/>
    <rect x="226" y="92" width="58" height="168" fill="#FEF3C7"/>
    <!-- Vertical meridians: 20W, 0, 160E -->
    <line x1="82" y1="90" x2="82" y2="262" stroke="#DC2626" stroke-width="3" stroke-dasharray="6,3"/>
    <line x1="154" y1="90" x2="154" y2="262" stroke="#64748B" stroke-width="1.8" stroke-dasharray="4,3"/>
    <line x1="226" y1="90" x2="226" y2="262" stroke="#DC2626" stroke-width="3" stroke-dasharray="6,3"/>
    <text x="82" y="84" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">20°W</text>
    <text x="154" y="84" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">0°</text>
    <text x="226" y="84" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">160°E</text>
    <!-- Horizontal parallels: 30N, 0 -->
    <line x1="34" y1="150" x2="284" y2="150" stroke="#94A3B8" stroke-width="1.5"/>
    <line x1="34" y1="216" x2="284" y2="216" stroke="#0284C7" stroke-width="2.5"/>
    <text x="48" y="145" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">30°N</text>
    <text x="48" y="211" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">0°</text>
    <!-- Point A (15W -> East hemisphere, #1) -->
    <circle cx="122" cy="128" r="6" fill="#0F766E"/>
    <text x="122" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">A(15°W)</text>
    <line x1="122" y1="134" x2="140" y2="170" stroke="#0F766E" stroke-width="2" stroke-dasharray="4,3"/>
    <!-- Point B (170E -> West hemisphere, #2) shifted clear of 160E dashed line -->
    <circle cx="260" cy="128" r="6" fill="#D97706"/>
    <text x="260" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">B(170°E)</text>
    <line x1="260" y1="134" x2="250" y2="224" stroke="#D97706" stroke-width="2" stroke-dasharray="4,3"/>
    <!-- Right panel: Revolution orbit & Five thermal zones -->
    <rect x="304" y="46" width="276" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <text x="442" y="64" text-anchor="middle" font-size="12" font-weight="700" fill="#0F766E">公转直射纬线与北半球热量带</text>
    <!-- Orbit ellipse & Sun -->
    <ellipse cx="442" cy="122" rx="92" ry="34" fill="none" stroke="#94A3B8" stroke-width="2" stroke-dasharray="5,4"/>
    <circle cx="442" cy="122" r="16" fill="#FDE047" stroke="#D97706" stroke-width="2.5"/>
    <text x="442" y="126" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">太阳</text>
    <!-- Summer solstice Earth (left, 6.22, #3) -->
    <circle cx="350" cy="122" r="11" fill="#BAE6FD" stroke="#0284C7" stroke-width="2"/>
    <line x1="343" y1="134" x2="357" y2="110" stroke="#334155" stroke-width="1.8"/>
    <text x="350" y="96" text-anchor="middle" font-size="11" font-weight="700" fill="#DC2626">夏至(6.22)</text>
    <line x1="350" y1="134" x2="358" y2="152" stroke="#DC2626" stroke-width="2"/>
    <!-- Winter solstice Earth (right, 12.22, #4) -->
    <circle cx="534" cy="122" r="11" fill="#BAE6FD" stroke="#0284C7" stroke-width="2"/>
    <line x1="527" y1="134" x2="541" y2="110" stroke="#334155" stroke-width="1.8"/>
    <text x="534" y="96" text-anchor="middle" font-size="11" font-weight="700" fill="#1D4ED8">冬至(12.22)</text>
    <line x1="534" y1="134" x2="520" y2="152" stroke="#1D4ED8" stroke-width="2"/>
    <!-- Northern hemisphere thermal zones strip (y=194..270) -->
    <rect x="318" y="196" width="248" height="20" rx="4" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="1.5"/>
    <text x="442" y="210" text-anchor="middle" font-size="10" font-weight="700" fill="#1E40AF">极圈以内（有极昼极夜）</text>
    <rect x="318" y="219" width="248" height="29" rx="4" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
    <text x="324" y="237" font-size="10" font-weight="700" fill="#166534">39°N(天津·四季分明)</text>
    <rect x="318" y="251" width="248" height="20" rx="4" fill="#FEE2E2" stroke="#DC2626" stroke-width="1.5"/>
    <text x="442" y="265" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">赤道两侧低纬（有直射）</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①②判A/B所在半球，③夏至直射纬线，④冬至直射纬线，⑤津城热量带</text>
  </svg>`,

  geo_provinces_neighbors: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="典型省区轮廓与陆海双邻国方位示意">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 典型省区轮廓定位与陆海双邻国示意</text>
    <!-- Canvas -->
    <rect x="24" y="46" width="552" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Eastern ocean strip -->
    <path d="M 468 50 Q 490 130 472 206 Q 450 258 386 276 L 574 276 L 574 50 Z" fill="#E0F2FE"/>
    <text x="524" y="82" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">隔海6国</text>
    <text x="524" y="96" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">日韩菲马文印</text>
    <!-- Province #1: NW largest ("bull head" silhouette) -->
    <path d="M 48 112 L 84 74 L 154 88 L 164 134 L 130 156 L 62 150 Z" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="106" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">面积最大·邻国最多</text>
    <!-- Province #2: NE northernmost & easternmost ("swan" silhouette) -->
    <path d="M 326 78 L 368 58 L 434 68 L 456 96 L 424 122 L 366 118 L 340 100 Z" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
    <text x="392" y="136" text-anchor="middle" font-size="10" font-weight="700" fill="#1E40AF">最北最东·天鹅轮廓</text>
    <!-- Province #3: Central ("kneeling warrior" silhouette) -->
    <path d="M 230 124 L 266 120 L 278 158 L 266 206 L 234 210 L 222 172 Z" fill="#FED7AA" stroke="#C2410C" stroke-width="2.5"/>
    <text x="252" y="114" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">跪射俑·双简称</text>
    <!-- Province #4: SW ("peacock" silhouette) -->
    <path d="M 74 202 L 136 188 L 178 214 L 166 258 L 106 266 L 78 242 Z" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="126" y="180" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">孔雀轮廓·民族最多</text>
    <!-- Tropic of Cancer reference line -->
    <line x1="60" y1="242" x2="452" y2="242" stroke="#DC2626" stroke-width="1.8" stroke-dasharray="6,4"/>
    <text x="314" y="236" text-anchor="middle" font-size="10" font-weight="700" fill="#B91C1C">23.5°N 穿四省区</text>
    <!-- Dual land+sea neighbors (#5): NE Korea & SW Vietnam (SE of Yunnan) -->
    <circle cx="478" cy="144" r="6" fill="#DC2626"/>
    <text x="526" y="148" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">东北陆海双邻</text>
    <circle cx="218" cy="260" r="6" fill="#DC2626"/>
    <text x="272" y="264" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">西南陆海双邻</text>
    <path d="M 478 152 Q 496 172 496 184" fill="none" stroke="#DC2626" stroke-width="2" stroke-dasharray="4,3"/>
    <path d="M 224 265 Q 350 278 462 244" fill="none" stroke="#DC2626" stroke-width="2" stroke-dasharray="4,3"/>
    <rect x="424" y="182" width="140" height="62" rx="8" fill="#FEE2E2" stroke="#DC2626" stroke-width="2"/>
    <text x="494" y="198" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">既陆邻又隔海(2国)</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：据轮廓与方位填 ①–④ 典型省区名（或简称），⑤ 填陆海双邻两国</text>
  </svg>`,

  geo_mountain_grid: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="我国四大走向山脉全景网格与丘陵分布图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 四大走向山脉全景网格与丘陵分布图</text>
    <rect x="24" y="46" width="552" height="232" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Compact direction legend -->
    <text x="36" y="63" font-size="10" font-weight="700" fill="#B45309">━ 东西向</text>
    <text x="108" y="63" font-size="10" font-weight="700" fill="#0F766E">━ 东北-西南向</text>
    <text x="208" y="63" font-size="10" font-weight="700" fill="#7C3AED">━ 西北-东南/南北向</text>
    <text x="336" y="63" font-size="10" font-weight="700" fill="#DC2626">◠ 弧形</text>
    <text x="394" y="63" font-size="10" font-weight="700" fill="#15803D">● 丘陵区</text>
    <!-- Reference E-W ranges -->
    <line x1="46" y1="104" x2="140" y2="104" stroke="#B45309" stroke-width="4" stroke-linecap="round"/>
    <text x="93" y="96" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">天山</text>
    <line x1="46" y1="170" x2="154" y2="170" stroke="#B45309" stroke-width="4" stroke-linecap="round"/>
    <text x="100" y="162" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">昆仑山</text>
    <line x1="274" y1="104" x2="354" y2="104" stroke="#B45309" stroke-width="4" stroke-linecap="round"/>
    <text x="314" y="96" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">阴山</text>
    <line x1="266" y1="176" x2="364" y2="176" stroke="#B45309" stroke-width="4" stroke-linecap="round"/>
    <text x="315" y="168" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">秦岭</text>
    <line x1="330" y1="256" x2="394" y2="256" stroke="#B45309" stroke-width="4" stroke-linecap="round"/>
    <text x="362" y="270" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">南岭</text>
    <!-- Reference NE-SW ranges -->
    <line x1="392" y1="122" x2="374" y2="164" stroke="#0F766E" stroke-width="3.5" stroke-linecap="round"/>
    <text x="368" y="146" text-anchor="end" font-size="9" font-weight="700" fill="#0F766E">太行(晋冀)</text>
    <line x1="370" y1="186" x2="356" y2="218" stroke="#0F766E" stroke-width="3.5" stroke-linecap="round"/>
    <text x="350" y="205" text-anchor="end" font-size="9" font-weight="700" fill="#0F766E">巫山(渝鄂)</text>
    <!-- Arc Himalayas -->
    <path d="M 48 222 Q 116 266 190 242" fill="none" stroke="#DC2626" stroke-width="4" stroke-linecap="round"/>
    <text x="118" y="270" text-anchor="middle" font-size="9" font-weight="700" fill="#B91C1C">喜马拉雅(珠峰8848.86m)</text>
    <!-- Target #1: NE-SW northern section (Daxing'anling) -->
    <line x1="484" y1="84" x2="444" y2="132" stroke="#0F766E" stroke-width="6" stroke-linecap="round"/>
    <text x="530" y="76" text-anchor="middle" font-size="10" font-weight="700" fill="#0F766E">东北平原西界</text>
    <!-- Target #2: NW-SE ridge (Qilian Mts) -->
    <line x1="176" y1="124" x2="246" y2="156" stroke="#7C3AED" stroke-width="6" stroke-linecap="round"/>
    <text x="212" y="114" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">甘青省界·一二级</text>
    <!-- Target #3: N-S parallel ridges (Hengduan Mts) -->
    <line x1="220" y1="196" x2="220" y2="254" stroke="#7C3AED" stroke-width="4" stroke-linecap="round"/>
    <line x1="232" y1="196" x2="232" y2="254" stroke="#7C3AED" stroke-width="4" stroke-linecap="round"/>
    <line x1="244" y1="196" x2="244" y2="254" stroke="#7C3AED" stroke-width="4" stroke-linecap="round"/>
    <text x="232" y="270" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">南北走向·山河相间</text>
    <!-- Target #4: NE-SW Jiangxi-Fujian border (Wuyi Mts, south of Qinling/Wushan, west of SE Hills) -->
    <line x1="450" y1="196" x2="426" y2="232" stroke="#0F766E" stroke-width="6" stroke-linecap="round"/>
    <text x="444" y="178" text-anchor="middle" font-size="10" font-weight="700" fill="#0F766E">赣闽省界</text>
    <!-- Target #5: Southern largest hills (Southeast Hills) -->
    <ellipse cx="514" cy="248" rx="54" ry="18" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5" stroke-dasharray="5,3"/>
    <text x="528" y="218" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">南方低缓丘陵</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①东北-西南北段、②西北-东南界、③南北向山脉、④赣闽山脉、⑤南方大丘陵</text>
  </svg>`,

  geo_climate_overlay: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="季风区分界与四干湿区空间叠合图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 季风区分界与四干湿区空间叠合图</text>
    <rect x="24" y="46" width="552" height="232" rx="10" fill="#FEF3C7" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Semi-arid band -->
    <polygon points="248,46 456,46 254,278 106,278" fill="#FEF9C3"/>
    <!-- Semi-humid band -->
    <polygon points="456,46 576,46 576,204 370,204 254,278" fill="#ECFDF5"/>
    <!-- Humid band -->
    <polygon points="370,204 576,204 576,278 254,278" fill="#DCFCE7"/>
    <!-- Zone labels (zero spoiler!) -->
    <text x="114" y="80" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">降水稀少·荒漠戈壁</text>
    <text x="228" y="90" text-anchor="middle" font-size="10" font-weight="700" fill="#854D0E">内蒙草原牧区</text>
    <text x="502" y="114" text-anchor="middle" font-size="10" font-weight="700" fill="#0F766E">华北/天津·旱地</text>
    <text x="488" y="246" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">南方多雨·森林水田</text>
    <!-- Isohyet 200mm (#3) -->
    <path d="M 248 48 Q 186 154 106 276" fill="none" stroke="#B45309" stroke-width="3" stroke-dasharray="6,4"/>
    <!-- Monsoon vs Non-Monsoon bold red divider (#1 at middle peak Helan) -->
    <path d="M 426 54 Q 344 106 286 154 Q 230 206 126 266" fill="none" stroke="#DC2626" stroke-width="4.5"/>
    <circle cx="412" cy="64" r="4" fill="#DC2626"/>
    <text x="384" y="64" text-anchor="end" font-size="10" font-weight="700" fill="#B91C1C">大兴安岭</text>
    <circle cx="344" cy="108" r="4" fill="#DC2626"/>
    <text x="334" y="102" text-anchor="end" font-size="10" font-weight="700" fill="#B91C1C">阴山</text>
    <polygon points="286,144 278,160 294,160" fill="#DC2626"/>
    <circle cx="222" cy="212" r="4" fill="#DC2626"/>
    <text x="234" y="232" font-size="10" font-weight="700" fill="#B91C1C">巴颜喀拉山</text>
    <circle cx="144" cy="256" r="4" fill="#DC2626"/>
    <text x="148" y="272" font-size="10" font-weight="700" fill="#B91C1C">冈底斯山</text>
    <!-- Isohyet 400mm (#2) -->
    <path d="M 456 48 Q 396 146 254 276" fill="none" stroke="#0F766E" stroke-width="3.5" stroke-dasharray="8,4"/>
    <text x="488" y="76" text-anchor="middle" font-size="10" font-weight="700" fill="#0F766E">东耕西牧降水界</text>
    <!-- Isohyet 800mm (reference) -->
    <line x1="366" y1="204" x2="574" y2="204" stroke="#0284C7" stroke-width="3" stroke-dasharray="6,4"/>
    <text x="488" y="198" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">秦淮线 800mm</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①季风界中段山脉、②东耕西牧降水线、③荒漠降水线、④天津干湿区、⑤西北干湿区</text>
  </svg>`,

  geo_mineral_ocean: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="我国矿产资源分布调配与海洋新能源盐场图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上地理 · 矿产跨区调配与海洋新能源、盐场图</text>
    <!-- Ocean backdrop -->
    <rect x="24" y="46" width="552" height="232" rx="10" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
    <!-- Schematic Mainland (wide NW/N margin so contour never cuts text) -->
    <path d="M 36 122 L 52 56 L 392 52 L 456 80 L 452 128 L 448 172 L 418 202 L 348 212 L 286 248 L 154 250 L 82 224 L 40 182 Z" fill="#FEFCE8" stroke="#92400E" stroke-width="2.5"/>
    <!-- Target #1: NW Gas source (Tarim Basin) -->
    <ellipse cx="122" cy="128" rx="52" ry="24" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5"/>
    <text x="122" y="88" text-anchor="middle" font-size="10" font-weight="700" fill="#C2410C">西北油气库(西气东输起点)</text>
    <!-- West-to-East Gas Pipeline arrow -->
    <path d="M 174 130 Q 306 146 432 164" fill="none" stroke="#EA580C" stroke-width="4" stroke-dasharray="8,4"/>
    <polygon points="440,166 424,158 422,171" fill="#EA580C"/>
    <text x="310" y="158" text-anchor="middle" font-size="10" font-weight="700" fill="#C2410C">西气东输管道</text>
    <!-- Target #2: Shanxi/Shaanxi/Inner Mongolia Coal -->
    <rect x="278" y="80" width="80" height="36" rx="8" fill="#E2E8F0" stroke="#334155" stroke-width="2.5"/>
    <text x="318" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="#1E293B">晋陕蒙能源基地</text>
    <!-- North-to-South Coal Transport arrow (cleanly inside land to Bohai port) -->
    <path d="M 358 100 L 442 100" fill="none" stroke="#334155" stroke-width="3.5"/>
    <polygon points="450,100 436,94 436,106" fill="#334155"/>
    <text x="404" y="118" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">大秦线→海运</text>
    <!-- Target #3: South non-ferrous metals & phosphorus -->
    <ellipse cx="210" cy="218" rx="58" ry="24" fill="#F3E8FF" stroke="#7C3AED" stroke-width="2.5"/>
    <text x="210" y="186" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">赣钨湘锑滇铜磷</text>
    <!-- Reference Coast Landmarks -->
    <text x="516" y="110" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">渤海长芦(春晴平滩)</text>
    <text x="516" y="152" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">东海舟山渔场</text>
    <!-- Target #4: Hainan Island fully exposed in open sea + callout leader to SW leeward salt field -->
    <ellipse cx="424" cy="224" rx="20" ry="12" fill="#FEF08A" stroke="#92400E" stroke-width="2"/>
    <text x="424" y="227" text-anchor="middle" font-size="9" font-weight="700" fill="#78350F">海南岛</text>
    <circle cx="408" cy="229" r="3.5" fill="#DC2626"/>
    <line x1="406" y1="232" x2="366" y2="254" stroke="#DC2626" stroke-width="2" stroke-dasharray="4,3"/>
    <text x="460" y="264" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">西南背风坡晒盐</text>
    <!-- Target #5: Deep South China Sea combustible ice -->
    <polygon points="516,208 532,226 516,244 500,226" fill="#38BDF8" stroke="#0369A1" stroke-width="2.5"/>
    <text x="516" y="194" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">南海深海洁净新能源</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①西气东输气源、②晋陕蒙主矿、③南方优势矿类、④海南背风盐场、⑤南海新能源</text>
  </svg>`,

  geo_tianjin_local: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="天津乡土地理与生态水利全景示意图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">天津乡土 · 地形水系、饮水源与湿地生态全景图</text>
    <!-- Frame -->
    <rect x="24" y="46" width="552" height="232" rx="10" fill="#FEFCE8" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Bohai Bay on East-South (northern Hebei Panjiakou above y=98 stays 100% inland) -->
    <path d="M 574 98 L 494 98 Q 486 154 472 214 Q 460 250 454 276 L 574 276 Z" fill="#BAE6FD" stroke="#0284C7" stroke-width="2"/>
    <text x="538" y="218" text-anchor="middle" font-size="13" font-weight="700" fill="#0369A1">渤海湾</text>
    <!-- North arrow -->
    <line x1="46" y1="86" x2="46" y2="62" stroke="#DC2626" stroke-width="2.5"/>
    <polygon points="46,54 41,65 51,65" fill="#DC2626"/>
    <text x="46" y="98" text-anchor="middle" font-size="10" font-weight="700" fill="#DC2626">北(N)</text>
    <!-- Northern Jizhou mountains (NW high -> SE low) -->
    <polygon points="104,88 122,58 140,88" fill="#A7F3D0" stroke="#15803D" stroke-width="2"/>
    <polygon points="134,88 156,54 178,88" fill="#A7F3D0" stroke="#15803D" stroke-width="2"/>
    <polygon points="170,88 192,60 214,88" fill="#A7F3D0" stroke="#15803D" stroke-width="2"/>
    <text x="158" y="102" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">蓟州燕山低山(盘山)</text>
    <!-- Target #1: Northern Reservoir (Yuqiao Reservoir) fed from inland Hebei Panjiakou -->
    <ellipse cx="318" cy="83" rx="44" ry="18" fill="#7DD3FC" stroke="#0284C7" stroke-width="2.5"/>
    <circle cx="446" cy="78" r="5" fill="#7C3AED"/>
    <path d="M 441 78 Q 402 78 366 82" fill="none" stroke="#7C3AED" stroke-width="3.5" stroke-dasharray="6,3"/>
    <polygon points="360,83 372,76 373,88" fill="#7C3AED"/>
    <text x="466" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#6D28D9">河北陆域·引滦调蓄库</text>
    <!-- West Suburban Agriculture reference -->
    <rect x="44" y="122" width="112" height="26" rx="6" fill="#ECFDF5" stroke="#059669" stroke-width="1.5"/>
    <text x="100" y="139" text-anchor="middle" font-size="10" font-weight="700" fill="#047857">武清/宝坻设施农业</text>
    <!-- Target #2: NE Wetland (Qilihai Wetland) with leader line -->
    <ellipse cx="372" cy="138" rx="46" ry="18" fill="#BBF7D0" stroke="#15803D" stroke-width="2.5" stroke-dasharray="5,3"/>
    <line x1="418" y1="134" x2="478" y2="124" stroke="#15803D" stroke-width="1.8" stroke-dasharray="4,3"/>
    <text x="524" y="124" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">京津绿肺·古海岸</text>
    <!-- Central Haihe fan tributaries & City center -->
    <path d="M 98 164 L 204 176" stroke="#2563EB" stroke-width="2.5"/>
    <path d="M 86 196 L 204 176" stroke="#2563EB" stroke-width="2.5"/>
    <path d="M 118 220 L 204 176" stroke="#2563EB" stroke-width="2.5"/>
    <path d="M 204 176 Q 312 182 474 192" fill="none" stroke="#0284C7" stroke-width="4"/>
    <circle cx="204" cy="176" r="8" fill="#DC2626"/>
    <text x="192" y="164" text-anchor="end" font-size="11" font-weight="700" fill="#991B1B">中心城区</text>
    <!-- Target #3: Artificial flood discharge channel (Duliujian / Yongding New River) -->
    <path d="M 206 184 Q 252 228 462 226" fill="none" stroke="#0284C7" stroke-width="4" stroke-dasharray="8,4"/>
    <polygon points="468,226 454,220 454,232" fill="#0284C7"/>
    <text x="116" y="254" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">人工分洪排涝新河</text>
    <!-- Target #4: Coastal New Area (Binhai New Area) hugging land coast + leader line -->
    <rect x="394" y="176" width="76" height="44" rx="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
    <line x1="470" y1="184" x2="496" y2="174" stroke="#1D4ED8" stroke-width="1.8" stroke-dasharray="4,3"/>
    <text x="524" y="168" text-anchor="middle" font-size="10" font-weight="700" fill="#1E40AF">高新制造·海港核心</text>
    <!-- Target #5: SE Migratory Bird Wetland (Beidagang Wetland) on land + leader line -->
    <ellipse cx="394" cy="253" rx="46" ry="18" fill="#BBF7D0" stroke="#15803D" stroke-width="2.5" stroke-dasharray="5,3"/>
    <line x1="440" y1="253" x2="490" y2="255" stroke="#15803D" stroke-width="1.8" stroke-dasharray="4,3"/>
    <text x="528" y="259" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">候鸟迁徙驿站</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图回忆：①蓟州饮水源库、②宁河京津绿肺、③海河分洪新河、④临海新区、⑤东南候鸟湿地</text>
  </svg>`,
};
