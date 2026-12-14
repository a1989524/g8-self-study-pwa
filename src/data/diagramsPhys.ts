/**
 * Clean, high-contrast, myopia-friendly interactive vector SVG diagrams
 * for Grade 8A Physics (2024/2025/2026 PEP New Edition — 6 Chapters, 28 Sections).
 *
 * Strict invariants:
 * - Uniform viewBox="0 0 600 320" and eye-friendly warm paper background #FFFDF9
 * - Bottom instruction hint uses font-size="12", estimated text right edge <= 575px
 * - Strictly ZERO answer spoiler inside any <text>...</text> element
 * - Numbered occlusion pills are overlaid dynamically at (xPct, yPct) with zero collisions
 */
export const PHYSICS_OCCLUSION_SVGS: Record<string, string> = {
  phys_ruler_st_vt: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="刻度尺估读与s-t和v-t双图像对比图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 刻度尺测量（左）与 s-t / v-t 图像对比（右）</text>

    <!-- Left Panel: Millimeter Ruler & Wooden Block -->
    <rect x="20" y="46" width="260" height="236" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <text x="34" y="66" font-size="13" font-weight="700" fill="#334155">毫米刻度尺测木块（分度值 1 mm）</text>

    <!-- Perpendicular sightline eye icon at x=202 -->
    <ellipse cx="202" cy="88" rx="14" ry="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.2"/>
    <circle cx="202" cy="88" r="4" fill="#0369A1"/>
    <text x="222" y="92" font-size="11" font-weight="700" fill="#0369A1">视线垂直</text>
    <line x1="202" y1="98" x2="202" y2="162" stroke="#0284C7" stroke-width="2" stroke-dasharray="4,3"/>

    <!-- Wooden block from 0 cm (x=52) to 2.35 cm (x=202.4) -->
    <rect x="52" y="128" width="150.4" height="34" rx="3" fill="#FDE68A" stroke="#B45309" stroke-width="2.8"/>
    <text x="127" y="150" text-anchor="middle" font-size="13" font-weight="700" fill="#92400E">待测木块</text>

    <!-- Ruler body -->
    <rect x="36" y="162" width="232" height="46" rx="4" fill="#FFFFFF" stroke="#334155" stroke-width="2.5"/>
    <!-- Major & minor cm/mm ticks: 0 at x=52, 1cm=64px (1mm=6.4px) -->
    <line x1="52" y1="162" x2="52" y2="186" stroke="#DC2626" stroke-width="3"/>
    <line x1="58.4" y1="162" x2="58.4" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="64.8" y1="162" x2="64.8" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="71.2" y1="162" x2="71.2" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="77.6" y1="162" x2="77.6" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="84" y1="162" x2="84" y2="179" stroke="#334155" stroke-width="2"/>
    <line x1="90.4" y1="162" x2="90.4" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="96.8" y1="162" x2="96.8" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="103.2" y1="162" x2="103.2" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="109.6" y1="162" x2="109.6" y2="173" stroke="#64748B" stroke-width="1.4"/>

    <line x1="116" y1="162" x2="116" y2="186" stroke="#1E293B" stroke-width="2.6"/>
    <line x1="122.4" y1="162" x2="122.4" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="128.8" y1="162" x2="128.8" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="135.2" y1="162" x2="135.2" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="141.6" y1="162" x2="141.6" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="148" y1="162" x2="148" y2="179" stroke="#334155" stroke-width="2"/>
    <line x1="154.4" y1="162" x2="154.4" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="160.8" y1="162" x2="160.8" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="167.2" y1="162" x2="167.2" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="173.6" y1="162" x2="173.6" y2="173" stroke="#64748B" stroke-width="1.4"/>

    <line x1="180" y1="162" x2="180" y2="186" stroke="#1E293B" stroke-width="2.6"/>
    <line x1="186.4" y1="162" x2="186.4" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="192.8" y1="162" x2="192.8" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="199.2" y1="162" x2="199.2" y2="176" stroke="#DC2626" stroke-width="2"/>
    <line x1="205.6" y1="162" x2="205.6" y2="176" stroke="#DC2626" stroke-width="2"/>
    <line x1="212" y1="162" x2="212" y2="179" stroke="#334155" stroke-width="2"/>
    <line x1="218.4" y1="162" x2="218.4" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="224.8" y1="162" x2="224.8" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="231.2" y1="162" x2="231.2" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="237.6" y1="162" x2="237.6" y2="173" stroke="#64748B" stroke-width="1.4"/>
    <line x1="244" y1="162" x2="244" y2="186" stroke="#1E293B" stroke-width="2.6"/>

    <text x="52" y="201" text-anchor="middle" font-size="12" font-weight="700" fill="#DC2626">0</text>
    <text x="116" y="201" text-anchor="middle" font-size="12" font-weight="700" fill="#1E293B">1</text>
    <text x="180" y="201" text-anchor="middle" font-size="12" font-weight="700" fill="#1E293B">2</text>
    <text x="244" y="201" text-anchor="middle" font-size="12" font-weight="700" fill="#1E293B">3</text>
    <text x="258" y="201" font-size="11" font-weight="700" fill="#475569">cm</text>

    <!-- Leader lines for #1 (zero mark alignment) and #2 (2.3? cm estimation) -->
    <line x1="52" y1="126" x2="94" y2="104" stroke="#DC2626" stroke-width="2"/>
    <circle cx="52" cy="162" r="4" fill="#DC2626"/>
    <line x1="202" y1="176" x2="174" y2="236" stroke="#0369A1" stroke-width="2"/>
    <text x="210" y="242" font-size="12" font-weight="700" fill="#B45309">2.3? cm</text>

    <!-- Divider -->
    <line x1="292" y1="46" x2="292" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>

    <!-- Right Top: s-t Graph -->
    <rect x="306" y="46" width="274" height="114" rx="10" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="2"/>
    <text x="318" y="64" font-size="13" font-weight="700" fill="#0369A1">s-t 图像（先看纵轴 s）</text>
    <line x1="336" y1="146" x2="564" y2="146" stroke="#1E293B" stroke-width="2.5"/>
    <polygon points="568,146 558,141 558,151" fill="#1E293B"/>
    <line x1="336" y1="146" x2="336" y2="72" stroke="#1E293B" stroke-width="2.5"/>
    <polygon points="336,68 331,78 341,78" fill="#1E293B"/>
    <text x="322" y="80" font-size="13" font-weight="700" fill="#DC2626">s</text>
    <text x="556" y="158" font-size="12" font-weight="700" fill="#1E293B">t</text>
    <text x="322" y="156" font-size="11" fill="#475569">O</text>
    <!-- Slanted segment OA and flat segment AB -->
    <line x1="336" y1="146" x2="444" y2="86" stroke="#0F766E" stroke-width="4"/>
    <line x1="444" y1="86" x2="554" y2="86" stroke="#DC2626" stroke-width="4"/>
    <circle cx="444" cy="86" r="4" fill="#1E293B"/>

    <!-- Right Bottom: v-t Graph -->
    <rect x="306" y="168" width="274" height="114" rx="10" fill="#FFFBEB" stroke="#FDE68A" stroke-width="2"/>
    <text x="318" y="186" font-size="13" font-weight="700" fill="#B45309">v-t 图像（纵轴为速度 v）</text>
    <line x1="336" y1="268" x2="564" y2="268" stroke="#1E293B" stroke-width="2.5"/>
    <polygon points="568,268 558,263 558,273" fill="#1E293B"/>
    <line x1="336" y1="268" x2="336" y2="194" stroke="#1E293B" stroke-width="2.5"/>
    <polygon points="336,190 331,200 341,200" fill="#1E293B"/>
    <text x="322" y="202" font-size="13" font-weight="700" fill="#B45309">v</text>
    <text x="556" y="280" font-size="12" font-weight="700" fill="#1E293B">t</text>
    <text x="322" y="278" font-size="11" fill="#475569">O</text>
    <!-- Horizontal constant-velocity line -->
    <line x1="336" y1="216" x2="554" y2="216" stroke="#2563EB" stroke-width="4"/>
    <text x="344" y="210" font-size="11" font-weight="700" fill="#1D4ED8">v ≠ 0 恒定</text>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：左图填刻度尺操作规范，右图判别 s-t 与 v-t 线段对应的运动状态</text>
  </svg>`,

  phys_sound_wave: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="示波器三组声波波形对比图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 示波器声波三特性对比（高矮 / 疏密 / 形状）</text>

    <!-- Screen A: Baseline wave (2 cycles, medium amp) -->
    <rect x="24" y="46" width="264" height="110" rx="10" fill="#0F172A" stroke="#334155" stroke-width="2.5"/>
    <text x="36" y="64" font-size="12" font-weight="700" fill="#38BDF8">甲：基准音叉波（对照标准）</text>
    <line x1="36" y1="112" x2="276" y2="112" stroke="#475569" stroke-width="1.2" stroke-dasharray="4,4"/>
    <path d="M 38 112 Q 66 76, 94 112 T 150 112 T 206 112 T 262 112" fill="none" stroke="#38BDF8" stroke-width="3.5"/>

    <!-- Screen B: High Amplitude (2 cycles, tall peaks) -->
    <rect x="312" y="46" width="264" height="110" rx="10" fill="#0F172A" stroke="#334155" stroke-width="2.5"/>
    <text x="324" y="64" font-size="12" font-weight="700" fill="#FB923C">乙：波峰明显变高（同疏密）</text>
    <line x1="324" y1="106" x2="564" y2="106" stroke="#475569" stroke-width="1.2" stroke-dasharray="4,4"/>
    <path d="M 326 106 Q 354 44, 382 106 T 438 106 T 494 106 T 550 106" fill="none" stroke="#FB923C" stroke-width="3.5"/>
    <!-- Vertical peak height arrow -->
    <line x1="354" y1="74" x2="354" y2="106" stroke="#FDE047" stroke-width="2.2"/>

    <!-- Screen C: High Frequency (4 cycles, dense waves) -->
    <rect x="24" y="168" width="264" height="114" rx="10" fill="#0F172A" stroke="#334155" stroke-width="2.5"/>
    <text x="36" y="186" font-size="12" font-weight="700" fill="#4ADE80">丙：相同时间波变密（同高矮）</text>
    <line x1="36" y1="216" x2="276" y2="216" stroke="#475569" stroke-width="1.2" stroke-dasharray="4,4"/>
    <path d="M 38 216 Q 52 186, 66 216 T 94 216 T 122 216 T 150 216 T 178 216 T 206 216 T 234 216 T 262 216" fill="none" stroke="#4ADE80" stroke-width="3.2"/>

    <!-- Screen D: Different Timbre (harmonic jagged waveform, same 2 cycles & amp) -->
    <rect x="312" y="168" width="264" height="114" rx="10" fill="#0F172A" stroke="#334155" stroke-width="2.5"/>
    <text x="324" y="186" font-size="12" font-weight="700" fill="#C084FC">丁：同高同密但锯齿形状不同</text>
    <line x1="324" y1="216" x2="564" y2="216" stroke="#475569" stroke-width="1.2" stroke-dasharray="4,4"/>
    <path d="M 326 216 L 342 192 L 354 205 L 368 188 L 382 216 L 398 238 L 410 226 L 424 242 L 438 216 L 454 192 L 466 205 L 480 188 L 494 216 L 510 238 L 522 226 L 536 242 L 550 216" fill="none" stroke="#C084FC" stroke-width="3.2" stroke-linejoin="round"/>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：对照甲图基准波，依次填写乙丙丁对应的物理量变化与声音三特性</text>
  </svg>`,

  phys_phase_curve: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="晶体受热曲线与水加热翻滚曲线及气泡变化对比图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 晶体受热曲线（左）与水加热及气泡图（右）</text>

    <!-- Left Panel: Crystal Heating Curve (Hypo / 48C) -->
    <rect x="20" y="46" width="268" height="236" rx="10" fill="#FFF7ED" stroke="#FED7AA" stroke-width="2"/>
    <text x="34" y="66" font-size="13" font-weight="700" fill="#9A3412">海波（晶体）温度—时间曲线</text>
    <!-- Axes -->
    <line x1="50" y1="258" x2="274" y2="258" stroke="#1E293B" stroke-width="2.5"/>
    <polygon points="278,258 268,253 268,263" fill="#1E293B"/>
    <line x1="50" y1="258" x2="50" y2="80" stroke="#1E293B" stroke-width="2.5"/>
    <polygon points="50,76 45,86 55,86" fill="#1E293B"/>
    <text x="28" y="88" font-size="11" font-weight="700" fill="#1E293B">T/℃</text>
    <text x="242" y="274" font-size="11" font-weight="700" fill="#1E293B">t/min</text>
    <!-- 48C horizontal reference -->
    <line x1="50" y1="154" x2="262" y2="154" stroke="#FB923C" stroke-width="1.6" stroke-dasharray="5,4"/>
    <text x="30" y="158" font-size="12" font-weight="700" fill="#C2410C">48</text>
    <!-- Curve ABCD -->
    <polyline points="56,242 110,154 202,154 256,88" fill="none" stroke="#EA580C" stroke-width="4" stroke-linejoin="round"/>
    <line x1="110" y1="154" x2="202" y2="154" stroke="#DC2626" stroke-width="5"/>
    <circle cx="56" cy="242" r="3.5" fill="#1E293B"/>
    <circle cx="110" cy="154" r="4" fill="#DC2626"/>
    <circle cx="202" cy="154" r="4" fill="#DC2626"/>
    <circle cx="256" cy="88" r="3.5" fill="#1E293B"/>
    <text x="60" y="252" font-size="11" font-weight="700" fill="#334155">A</text>
    <text x="102" y="146" font-size="11" font-weight="700" fill="#DC2626">B</text>
    <text x="206" y="146" font-size="11" font-weight="700" fill="#DC2626">C</text>
    <text x="260" y="92" font-size="11" font-weight="700" fill="#334155">D</text>
    <!-- Leader for #3 (BC rule) -->
    <line x1="168" y1="158" x2="188" y2="190" stroke="#DC2626" stroke-width="2" stroke-dasharray="3,2"/>

    <!-- Divider -->
    <line x1="298" y1="46" x2="298" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>

    <!-- Right Top: Water Heating Curve -->
    <rect x="310" y="46" width="270" height="114" rx="10" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="2"/>
    <text x="322" y="64" font-size="13" font-weight="700" fill="#0369A1">标准大气压下水的加热曲线</text>
    <line x1="340" y1="148" x2="564" y2="148" stroke="#1E293B" stroke-width="2.2"/>
    <line x1="340" y1="148" x2="340" y2="74" stroke="#1E293B" stroke-width="2.2"/>
    <line x1="340" y1="90" x2="554" y2="90" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="4,4"/>
    <text x="314" y="94" font-size="11" font-weight="700" fill="#0369A1">100</text>
    <polyline points="344,142 430,90 554,90" fill="none" stroke="#0284C7" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="430" cy="90" r="4" fill="#0369A1"/>
    <line x1="486" y1="94" x2="486" y2="112" stroke="#0369A1" stroke-width="2"/>

    <!-- Right Bottom: Two Beakers with Bubble Comparison -->
    <rect x="310" y="168" width="270" height="114" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Beaker A: Big at bottom, small at top -->
    <rect x="330" y="182" width="94" height="60" rx="4" fill="#E0F2FE" stroke="#334155" stroke-width="2.4"/>
    <text x="377" y="178" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">图甲（上小下大）</text>
    <circle cx="362" cy="230" r="6.5" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.8"/>
    <circle cx="377" cy="212" r="4.2" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.8"/>
    <circle cx="390" cy="195" r="2.2" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.6"/>
    <!-- Beaker B: Small at bottom, big at top -->
    <rect x="464" y="182" width="94" height="60" rx="4" fill="#DBEAFE" stroke="#334155" stroke-width="2.4"/>
    <text x="511" y="178" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">图乙（上大下小）</text>
    <circle cx="496" cy="233" r="2.4" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.6"/>
    <circle cx="511" cy="215" r="4.8" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.8"/>
    <circle cx="525" cy="195" r="7.2" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="2"/>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：左图填写各阶段状态与平台规律，右图辨认恒温温度名与气泡阶段</text>
  </svg>`,

  phys_phase_cycle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="固液气三态六种物态变化吸放热循环与白气陷阱图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 三态吸放热循环（红吸 / 蓝放）与“白气”陷阱</text>

    <!-- Legend -->
    <rect x="24" y="46" width="112" height="22" rx="6" fill="#FEE2E2" stroke="#DC2626" stroke-width="1.5"/>
    <text x="80" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">红箭 ＝ 吸热</text>
    <rect x="272" y="46" width="112" height="22" rx="6" fill="#DBEAFE" stroke="#2563EB" stroke-width="1.5"/>
    <text x="328" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#1D4ED8">蓝箭 ＝ 放热</text>

    <!-- Three State Nodes -->
    <rect x="168" y="54" width="76" height="34" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
    <text x="206" y="76" text-anchor="middle" font-size="15" font-weight="700" fill="#92400E">固态</text>

    <rect x="34" y="220" width="76" height="34" rx="10" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
    <text x="72" y="242" text-anchor="middle" font-size="15" font-weight="700" fill="#0369A1">液态</text>

    <rect x="302" y="220" width="76" height="34" rx="10" fill="#F3E8FF" stroke="#7C3AED" stroke-width="3"/>
    <text x="340" y="242" text-anchor="middle" font-size="15" font-weight="700" fill="#6D28D9">气态</text>

    <!-- Outer Left RED arrow: Solid -> Liquid (#1) -->
    <path d="M 166 78 C 110 100, 74 150, 62 214" fill="none" stroke="#DC2626" stroke-width="4"/>
    <polygon points="60,219 55,204 69,207" fill="#DC2626"/>

    <!-- Inner Left BLUE arrow: Liquid -> Solid (#2) -->
    <path d="M 96 218 C 120 176, 152 132, 184 94" fill="none" stroke="#2563EB" stroke-width="4"/>
    <polygon points="188,89 175,95 185,104" fill="#2563EB"/>

    <!-- Bottom RED arrow: Liquid -> Gas (#3) -->
    <line x1="112" y1="246" x2="294" y2="246" stroke="#DC2626" stroke-width="4"/>
    <polygon points="300,246 286,239 286,253" fill="#DC2626"/>

    <!-- Upper Bottom BLUE arrow: Gas -> Liquid (linked to #6) -->
    <line x1="300" y1="228" x2="118" y2="228" stroke="#2563EB" stroke-width="4"/>
    <polygon points="112,228 126,221 126,235" fill="#2563EB"/>

    <!-- Outer Right RED arrow: Solid -> Gas (#4) -->
    <path d="M 246 78 C 302 100, 338 150, 350 214" fill="none" stroke="#DC2626" stroke-width="4"/>
    <polygon points="352,219 343,207 357,204" fill="#DC2626"/>

    <!-- Inner Right BLUE arrow: Gas -> Solid (#5) -->
    <path d="M 316 218 C 292 176, 260 132, 228 94" fill="none" stroke="#2563EB" stroke-width="4"/>
    <polygon points="224,89 227,104 237,95" fill="#2563EB"/>

    <!-- Dashed link from Gas->Liquid blue arrow to Right Kettle Panel -->
    <path d="M 378 234 L 414 234" fill="none" stroke="#2563EB" stroke-width="2.5" stroke-dasharray="5,4"/>

    <!-- Right Panel: Boiling Kettle "White Mist" Trap (#6) -->
    <rect x="414" y="48" width="166" height="232" rx="10" fill="#F0F9FF" stroke="#0284C7" stroke-width="2.4"/>
    <text x="497" y="70" text-anchor="middle" font-size="13" font-weight="700" fill="#0369A1">高危陷阱：壶口“白气”</text>
    <!-- Kettle silhouette -->
    <path d="M 434 156 L 444 124 L 486 124 L 494 156 Z" fill="#CBD5E1" stroke="#334155" stroke-width="2.2"/>
    <path d="M 488 134 L 512 114 L 516 120 L 492 144 Z" fill="#94A3B8" stroke="#334155" stroke-width="2"/>
    <!-- Transparent gap near spout -->
    <line x1="516" y1="112" x2="532" y2="100" stroke="#94A3B8" stroke-width="1.8" stroke-dasharray="3,2"/>
    <text x="466" y="102" text-anchor="middle" font-size="11" font-weight="700" fill="#64748B">透明水蒸气</text>
    <!-- White cloud further out -->
    <ellipse cx="546" cy="96" rx="22" ry="13" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2"/>
    <ellipse cx="556" cy="86" rx="14" ry="9" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2"/>
    <text x="497" y="180" text-anchor="middle" font-size="12" font-weight="700" fill="#B91C1C">遇冷空气放热变可见</text>
    <text x="497" y="198" text-anchor="middle" font-size="12" font-weight="700" fill="#0369A1">同属 气态 → 液态</text>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：按红吸蓝放箭头填六种变化专名，并在右框点破壶口“白气”本质</text>
  </svg>`,

  phys_light_reflect_mirror: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="光的反射定律光路与平面镜玻璃板对称成像图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 光的反射定律（左）与平面镜对称成像（右）</text>

    <!-- Left Panel: Law of Reflection -->
    <rect x="20" y="46" width="268" height="236" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <text x="34" y="65" font-size="13" font-weight="700" fill="#334155">三线共面 · 两角相等</text>
    <!-- Mirror surface -->
    <line x1="40" y1="234" x2="270" y2="234" stroke="#1E293B" stroke-width="4"/>
    <line x1="50" y1="234" x2="40" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="74" y1="234" x2="64" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="98" y1="234" x2="88" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="122" y1="234" x2="112" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="146" y1="234" x2="136" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="170" y1="234" x2="160" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="194" y1="234" x2="184" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="218" y1="234" x2="208" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="242" y1="234" x2="232" y2="246" stroke="#64748B" stroke-width="1.8"/>
    <line x1="266" y1="234" x2="256" y2="246" stroke="#64748B" stroke-width="1.8"/>

    <!-- Vertical Dashed Normal at x=155 -->
    <line x1="155" y1="98" x2="155" y2="234" stroke="#475569" stroke-width="2.5" stroke-dasharray="6,4"/>
    <rect x="155" y="220" width="12" height="14" fill="none" stroke="#475569" stroke-width="1.8"/>

    <!-- Incident ray (top-left -> O) -->
    <line x1="60" y1="108" x2="155" y2="234" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="116,182 102,175 112,167" fill="#DC2626"/>
    <!-- Reflected ray (O -> top-right) -->
    <line x1="155" y1="234" x2="250" y2="108" stroke="#0284C7" stroke-width="3.5"/>
    <polygon points="212,158 198,165 208,173" fill="#0284C7"/>
    <!-- Angle arcs -->
    <path d="M 131 202 A 40 40 0 0 1 155 194" fill="none" stroke="#DC2626" stroke-width="2.5"/>
    <path d="M 155 194 A 40 40 0 0 1 179 202" fill="none" stroke="#0284C7" stroke-width="2.5"/>
    <text x="155" y="266" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">入射点 O（先画垂直虚线！）</text>

    <!-- Divider -->
    <line x1="298" y1="46" x2="298" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>

    <!-- Right Panel: Plane Mirror Symmetry Experiment -->
    <rect x="310" y="46" width="270" height="236" rx="10" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="2"/>
    <!-- Tabletop baseline -->
    <line x1="324" y1="234" x2="566" y2="234" stroke="#64748B" stroke-width="2"/>
    <!-- Vertical Thin Glass Plate at x=444 -->
    <rect x="440" y="96" width="8" height="142" fill="#BAE6FD" stroke="#0284C7" stroke-width="2.2"/>
    <!-- Real Candle A on left (x=364) -->
    <rect x="357" y="164" width="14" height="70" rx="2" fill="#FDE68A" stroke="#B45309" stroke-width="2"/>
    <path d="M 364 140 Q 372 154, 364 164 Q 356 154, 364 140 Z" fill="#F97316" stroke="#C2410C" stroke-width="1.5"/>
    <text x="364" y="132" text-anchor="middle" font-size="12" font-weight="700" fill="#9A3412">点燃蜡烛 A</text>
    <!-- Virtual Image Candle A' on right (x=524, dashed!) -->
    <rect x="517" y="164" width="14" height="70" rx="2" fill="#FFFFFF" fill-opacity="0.7" stroke="#7C3AED" stroke-width="2" stroke-dasharray="4,3"/>
    <path d="M 524 140 Q 532 154, 524 164 Q 516 154, 524 140 Z" fill="#EDE9FE" stroke="#7C3AED" stroke-width="1.6" stroke-dasharray="3,2"/>
    <text x="524" y="132" text-anchor="middle" font-size="12" font-weight="700" fill="#6D28D9">镜后 A'</text>
    <!-- Perpendicular dashed connector -->
    <line x1="364" y1="154" x2="524" y2="154" stroke="#64748B" stroke-width="1.8" stroke-dasharray="4,4"/>
    <rect x="432" y="154" width="8" height="8" fill="none" stroke="#475569" stroke-width="1.5"/>
    <!-- Distance indicators -->
    <line x1="364" y1="244" x2="440" y2="244" stroke="#0F766E" stroke-width="2.2"/>
    <text x="402" y="260" text-anchor="middle" font-size="12" font-weight="700" fill="#0F766E">距离 u</text>
    <line x1="448" y1="244" x2="524" y2="244" stroke="#7C3AED" stroke-width="2.2" stroke-dasharray="4,3"/>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：左图填竖直虚线与两夹角名，右图填实验透明器材与镜后成像特征</text>
  </svg>`,

  phys_light_refract: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="光从空气斜射入水与岸上看鱼变浅光路图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 光斜射入水规律（左）与池底变浅光路（右）</text>

    <!-- Left Panel: Air -> Water refraction + vertical normal incidence -->
    <rect x="20" y="46" width="276" height="114" fill="#FFFDF9" stroke="#CBD5E1" stroke-width="2"/>
    <rect x="20" y="160" width="276" height="122" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
    <text x="32" y="66" font-size="13" font-weight="700" fill="#475569">空气（快车道）</text>
    <text x="32" y="182" font-size="13" font-weight="700" fill="#0369A1">水 / 玻璃（慢车道）</text>
    <!-- Water interface -->
    <line x1="20" y1="160" x2="296" y2="160" stroke="#0284C7" stroke-width="3"/>
    <!-- Normal at x=144 -->
    <line x1="144" y1="60" x2="144" y2="270" stroke="#475569" stroke-width="2.2" stroke-dasharray="6,4"/>
    <!-- Incident ray from (66, 82) to (144, 160) -->
    <line x1="66" y1="82" x2="144" y2="160" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="112,128 98,123 107,114" fill="#DC2626"/>
    <!-- Original straight-line dashed guide -->
    <line x1="144" y1="160" x2="218" y2="234" stroke="#94A3B8" stroke-width="1.6" stroke-dasharray="4,4"/>
    <!-- Refracted ray bent toward normal: (144,160) -> (188,266) -->
    <line x1="144" y1="160" x2="188" y2="266" stroke="#EA580C" stroke-width="3.5"/>
    <polygon points="170,222 159,212 172,208" fill="#EA580C"/>
    <!-- Angle arcs -->
    <path d="M 118 134 A 36 36 0 0 1 144 124" fill="none" stroke="#DC2626" stroke-width="2.6"/>
    <path d="M 144 198 A 38 38 0 0 0 158 195" fill="none" stroke="#EA580C" stroke-width="2.6"/>
    <!-- Vertical 0-deg incidence ray at x=256 -->
    <line x1="256" y1="74" x2="256" y2="262" stroke="#16A34A" stroke-width="3"/>
    <polygon points="256,128 250,114 262,114" fill="#16A34A"/>
    <polygon points="256,238 250,224 262,224" fill="#16A34A"/>
    <text x="256" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#15803D">垂直射入</text>

    <!-- Divider -->
    <line x1="306" y1="46" x2="306" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>

    <!-- Right Panel: Looking at Fish in Water (Apparent depth shallower) -->
    <rect x="316" y="46" width="264" height="106" fill="#FFFDF9" stroke="#CBD5E1" stroke-width="2"/>
    <rect x="316" y="152" width="264" height="130" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
    <line x1="316" y1="152" x2="580" y2="152" stroke="#0284C7" stroke-width="3"/>
    <text x="328" y="66" font-size="13" font-weight="700" fill="#334155">岸上看水中鱼（叉鱼对准下方！）</text>

    <!-- Observer eye at (530, 88) -->
    <ellipse cx="530" cy="88" rx="16" ry="9" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.4"/>
    <circle cx="526" cy="88" r="4.5" fill="#0369A1"/>
    <text x="530" y="110" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">人眼</text>

    <!-- Real fish S at (368, 250) -->
    <ellipse cx="368" cy="250" rx="18" ry="9" fill="#F97316" stroke="#C2410C" stroke-width="2"/>
    <polygon points="350,250 338,242 338,258" fill="#F97316" stroke="#C2410C" stroke-width="1.5"/>
    <text x="368" y="274" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">真鱼 S</text>

    <!-- Apparent shallow image S' at (368, 192) -->
    <ellipse cx="368" cy="192" rx="17" ry="8" fill="#FFFFFF" fill-opacity="0.7" stroke="#7C3AED" stroke-width="2" stroke-dasharray="4,3"/>
    <polygon points="351,192 340,185 340,199" fill="#EDE9FE" stroke="#7C3AED" stroke-width="1.5" stroke-dasharray="3,2"/>
    <text x="368" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#6D28D9">像 S'</text>

    <!-- Light rays from real fish S -> surface -> eye (bending away from normal in air) -->
    <line x1="368" y1="242" x2="432" y2="152" stroke="#EA580C" stroke-width="2.8"/>
    <line x1="432" y1="152" x2="516" y2="92" stroke="#EA580C" stroke-width="2.8"/>
    <polygon points="484,115 470,117 478,127" fill="#EA580C"/>
    <!-- Backward dashed extension from surface (432,152) back to S'(368,192) -->
    <line x1="432" y1="152" x2="376" y2="190" stroke="#7C3AED" stroke-width="2.2" stroke-dasharray="5,3"/>

    <!-- Leader lines for #4 and #5 -->
    <line x1="388" y1="192" x2="430" y2="192" stroke="#7C3AED" stroke-width="2"/>
    <line x1="388" y1="250" x2="430" y2="250" stroke="#C2410C" stroke-width="2"/>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：左图判断斜射大小角与特例，右图区分水中鱼的真实深浅与视像</text>
  </svg>`,

  phys_convex_lens_zones: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="凸透镜主光轴五区标尺与动态成像规律图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 凸透镜五区标尺与成像规律总图（头号核心）</text>

    <!-- Colored Object-Distance Zones left of lens (O=390, f=88: 2F=214, F=302) -->
    <rect x="26" y="48" width="186" height="122" rx="6" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1.5"/>
    <text x="96" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="#047857">u &gt; 2f（照相机）</text>

    <rect x="216" y="48" width="84" height="122" rx="6" fill="#FFF7ED" stroke="#FED7AA" stroke-width="1.5"/>
    <text x="258" y="164" text-anchor="middle" font-size="12" font-weight="700" fill="#C2410C">f &lt; u &lt; 2f</text>

    <rect x="304" y="48" width="76" height="122" rx="6" fill="#F5F3FF" stroke="#DDD6FE" stroke-width="1.5"/>
    <text x="342" y="164" text-anchor="middle" font-size="12" font-weight="700" fill="#6D28D9">u &lt; f</text>
    <line x1="342" y1="115" x2="380" y2="115" stroke="#7C3AED" stroke-width="2" stroke-dasharray="4,3"/>

    <!-- Principal Optical Axis at y=172 -->
    <line x1="24" y1="172" x2="578" y2="172" stroke="#1E293B" stroke-width="2.5"/>
    <polygon points="582,172 572,167 572,177" fill="#1E293B"/>
    <text x="540" y="164" font-size="11" font-weight="700" fill="#475569">主光轴</text>

    <!-- Convex Lens at O (x=390, y=172) -->
    <path d="M 390 78 Q 412 172, 390 266 Q 368 172, 390 78 Z" fill="#BAE6FD" fill-opacity="0.82" stroke="#0284C7" stroke-width="3"/>
    <line x1="390" y1="74" x2="390" y2="270" stroke="#0369A1" stroke-width="1.4" stroke-dasharray="4,3"/>

    <!-- Two Key Boundary Lines: 2F (x=214) and F (x=302) -->
    <line x1="214" y1="48" x2="214" y2="218" stroke="#D97706" stroke-width="2.4" stroke-dasharray="5,3"/>
    <line x1="302" y1="48" x2="302" y2="218" stroke="#DC2626" stroke-width="2.4" stroke-dasharray="5,3"/>

    <!-- Scale points on axis: 2F=214, F=302, O=390, F'=478, 2F'=566 -->
    <circle cx="214" cy="172" r="5" fill="#D97706"/>
    <circle cx="302" cy="172" r="5" fill="#DC2626"/>
    <circle cx="390" cy="172" r="4.5" fill="#0369A1"/>
    <circle cx="478" cy="172" r="5" fill="#DC2626"/>
    <circle cx="566" cy="172" r="5" fill="#D97706"/>

    <text x="214" y="192" text-anchor="middle" font-size="13" font-weight="700" fill="#B45309">2F</text>
    <text x="302" y="192" text-anchor="middle" font-size="13" font-weight="700" fill="#DC2626">F</text>
    <text x="390" y="192" text-anchor="middle" font-size="13" font-weight="700" fill="#0369A1">O</text>
    <text x="478" y="192" text-anchor="middle" font-size="13" font-weight="700" fill="#DC2626">F</text>
    <text x="566" y="192" text-anchor="middle" font-size="13" font-weight="700" fill="#B45309">2F</text>

    <!-- Representative Principal Rays (parallel -> F', through O straight) -->
    <line x1="112" y1="126" x2="390" y2="126" stroke="#0F766E" stroke-width="2" stroke-dasharray="5,3"/>
    <line x1="390" y1="126" x2="518" y2="193" stroke="#0F766E" stroke-width="2.2"/>
    <line x1="112" y1="126" x2="518" y2="193" stroke="#0284C7" stroke-width="2"/>

    <!-- Leader arrows for boundary points #4 (2F) and #5 (F) -->
    <line x1="214" y1="198" x2="152" y2="234" stroke="#D97706" stroke-width="2"/>
    <line x1="302" y1="198" x2="292" y2="234" stroke="#DC2626" stroke-width="2"/>

    <!-- Right bottom dynamic rule box (#6) -->
    <rect x="412" y="206" width="164" height="74" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
    <text x="494" y="226" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">实像动态口诀（靠近 F）</text>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：依次填写 ①–③ 三物距区像的性质、④–⑤ 分界点规律及 ⑥ 动态口诀</text>
  </svg>`,

  phys_eye_telescope: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="视力缺陷矫正与自制开普勒望远镜双凸透镜光路图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 眼球矫正对比（左）与自制望远镜光路（右）</text>

    <!-- Left Top: Myopia (focus in front of red retina) -->
    <rect x="20" y="46" width="268" height="112" rx="10" fill="#FEF2F2" stroke="#FECACA" stroke-width="2"/>
    <text x="32" y="64" font-size="12" font-weight="700" fill="#B91C1C">甲眼：像成在视网膜前方</text>
    <!-- Dashed corrective lens slot -->
    <rect x="48" y="78" width="18" height="58" rx="4" fill="#FFFFFF" stroke="#64748B" stroke-width="2" stroke-dasharray="4,3"/>
    <!-- Eyeball -->
    <ellipse cx="146" cy="108" rx="52" ry="38" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.6"/>
    <path d="M 142 72 A 48 35 0 0 1 142 144" fill="none" stroke="#DC2626" stroke-width="4"/>
    <ellipse cx="106" cy="108" rx="9" ry="20" fill="#BAE6FD" stroke="#0369A1" stroke-width="2.2"/>
    <!-- Rays converging BEFORE retina -->
    <line x1="28" y1="95" x2="106" y2="95" stroke="#D97706" stroke-width="2"/>
    <line x1="28" y1="121" x2="106" y2="121" stroke="#D97706" stroke-width="2"/>
    <line x1="106" y1="95" x2="168" y2="108" stroke="#D97706" stroke-width="2.4"/>
    <line x1="106" y1="121" x2="168" y2="108" stroke="#D97706" stroke-width="2.4"/>
    <circle cx="168" cy="108" r="4.5" fill="#DC2626"/>
    <line x1="176" y1="96" x2="208" y2="86" stroke="#B91C1C" stroke-width="1.8"/>

    <!-- Left Bottom: Hyperopia (focus behind red retina) -->
    <rect x="20" y="168" width="268" height="114" rx="10" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/>
    <text x="32" y="186" font-size="12" font-weight="700" fill="#1D4ED8">乙眼（远视）：像成在视网膜后方</text>
    <!-- Dashed corrective lens slot -->
    <rect x="48" y="198" width="18" height="58" rx="4" fill="#FFFFFF" stroke="#64748B" stroke-width="2" stroke-dasharray="4,3"/>
    <!-- Eyeball -->
    <ellipse cx="152" cy="228" rx="52" ry="38" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.6"/>
    <path d="M 148 192 A 48 35 0 0 1 148 264" fill="none" stroke="#DC2626" stroke-width="4"/>
    <ellipse cx="112" cy="228" rx="6" ry="19" fill="#BAE6FD" stroke="#0369A1" stroke-width="2.2"/>
    <!-- Rays converging BEHIND retina -->
    <line x1="28" y1="215" x2="112" y2="215" stroke="#2563EB" stroke-width="2"/>
    <line x1="28" y1="241" x2="112" y2="241" stroke="#2563EB" stroke-width="2"/>
    <line x1="112" y1="215" x2="232" y2="228" stroke="#2563EB" stroke-width="2.2" stroke-dasharray="5,3"/>
    <line x1="112" y1="241" x2="232" y2="228" stroke="#2563EB" stroke-width="2.2" stroke-dasharray="5,3"/>
    <circle cx="232" cy="228" r="4.5" fill="#1D4ED8"/>

    <!-- Divider -->
    <line x1="298" y1="46" x2="298" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>

    <!-- Right Panel: 2024 New 5.5 Keplerian Telescope (Dual Convex Lenses) -->
    <rect x="308" y="46" width="272" height="236" rx="10" fill="#F0FDF4" stroke="#BBF7D0" stroke-width="2"/>
    <text x="320" y="66" font-size="13" font-weight="700" fill="#15803D">5.5 自制套筒望远镜（L ≈ f₁+f₂）</text>

    <!-- Outer & Inner Paper Tubes -->
    <rect x="338" y="114" width="136" height="96" rx="6" fill="#FEF3C7" fill-opacity="0.55" stroke="#B45309" stroke-width="2.2"/>
    <rect x="462" y="126" width="84" height="72" rx="5" fill="#FFEDD5" fill-opacity="0.7" stroke="#C2410C" stroke-width="2.2"/>
    <!-- Principal axis -->
    <line x1="316" y1="162" x2="572" y2="162" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5,4"/>

    <!-- Left Front Lens (Long focal f1) -->
    <path d="M 366 120 Q 378 162, 366 204 Q 354 162, 366 120 Z" fill="#93C5FD" stroke="#1D4ED8" stroke-width="2.6"/>
    <text x="366" y="224" text-anchor="middle" font-size="11" font-weight="700" fill="#1D4ED8">前镜(长焦 f₁)</text>

    <!-- Inverted small real image arrow inside tube -->
    <line x1="454" y1="162" x2="454" y2="188" stroke="#DC2626" stroke-width="3"/>
    <polygon points="454,193 449,183 459,183" fill="#DC2626"/>
    <text x="450" y="152" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">中间倒缩实像</text>

    <!-- Right Back Lens (Short focal f2) -->
    <path d="M 508 134 Q 520 162, 508 190 Q 496 162, 508 134 Z" fill="#6EE7B7" stroke="#047857" stroke-width="2.6"/>
    <text x="508" y="118" text-anchor="middle" font-size="11" font-weight="700" fill="#047857">后镜(短焦 f₂)</text>

    <!-- Oblique parallel rays from a distant off-axis object converging on the focal plane at (454, 188) -->
    <line x1="318" y1="124" x2="366" y2="138" stroke="#F59E0B" stroke-width="2.2"/>
    <line x1="318" y1="148" x2="454" y2="188" stroke="#F59E0B" stroke-width="2.2"/>
    <line x1="318" y1="172" x2="366" y2="186" stroke="#F59E0B" stroke-width="2.2"/>
    <line x1="366" y1="138" x2="454" y2="188" stroke="#F59E0B" stroke-width="2.2"/>
    <line x1="366" y1="186" x2="454" y2="188" stroke="#F59E0B" stroke-width="2.2"/>
    <line x1="454" y1="188" x2="508" y2="178" stroke="#059669" stroke-width="2"/>
    <line x1="508" y1="178" x2="554" y2="164" stroke="#059669" stroke-width="2.2"/>
    <!-- Eye on far right -->
    <ellipse cx="562" cy="162" rx="10" ry="6" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
    <circle cx="559" cy="162" r="3" fill="#0369A1"/>
    <!-- Leader lines for #4 and #5 -->
    <line x1="366" y1="118" x2="386" y2="96" stroke="#1D4ED8" stroke-width="2"/>
    <line x1="508" y1="194" x2="504" y2="234" stroke="#047857" stroke-width="2"/>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：左图辨认视力问题与配镜，右图填写望远镜前镜与后镜的规范专名</text>
  </svg>`,

  phys_balance_density: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="托盘天平称量读数与量筒排水法及m-V图像密度分析图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0369A1">八上物理 · 托盘天平（左）与排水法测体积及 m-V 图（右）</text>

    <!-- Left Panel: Triple-beam / Pan Balance + Rider Scale -->
    <rect x="20" y="46" width="268" height="236" rx="10" fill="#FFFBEB" stroke="#FDE68A" stroke-width="2"/>
    <!-- Balance stand & beam -->
    <polygon points="154,126 142,184 166,184" fill="#94A3B8" stroke="#334155" stroke-width="2"/>
    <rect x="116" y="184" width="76" height="10" rx="3" fill="#475569"/>
    <line x1="56" y1="126" x2="252" y2="126" stroke="#1E293B" stroke-width="4.5"/>
    <!-- Balance nuts -->
    <circle cx="52" cy="126" r="5" fill="#64748B"/>
    <circle cx="256" cy="126" r="5" fill="#64748B"/>
    <!-- Left pan + stone -->
    <line x1="80" y1="126" x2="64" y2="158" stroke="#475569" stroke-width="1.8"/>
    <line x1="80" y1="126" x2="96" y2="158" stroke="#475569" stroke-width="1.8"/>
    <path d="M 52 158 L 108 158 Q 80 168, 52 158 Z" fill="#CBD5E1" stroke="#334155" stroke-width="2"/>
    <polygon points="64,158 72,138 92,140 96,158" fill="#94A3B8" stroke="#334155" stroke-width="2"/>
    <text x="80" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">石块</text>
    <!-- Right pan + weights 20g & 5g -->
    <line x1="228" y1="126" x2="212" y2="158" stroke="#475569" stroke-width="1.8"/>
    <line x1="228" y1="126" x2="244" y2="158" stroke="#475569" stroke-width="1.8"/>
    <path d="M 200 158 L 256 158 Q 228 168, 200 158 Z" fill="#CBD5E1" stroke="#334155" stroke-width="2"/>
    <rect x="208" y="136" width="18" height="22" rx="2" fill="#F59E0B" stroke="#92400E" stroke-width="1.8"/>
    <text x="217" y="151" text-anchor="middle" font-size="9" font-weight="700" fill="#FFFFFF">20g</text>
    <rect x="232" y="143" width="14" height="15" rx="2" fill="#F59E0B" stroke="#92400E" stroke-width="1.8"/>
    <text x="239" y="154" text-anchor="middle" font-size="8" font-weight="700" fill="#FFFFFF">5g</text>

    <!-- Enlarged Rider Scale Bar (0..5g, each 1g = 40px, start x=54) -->
    <rect x="38" y="204" width="232" height="34" rx="4" fill="#FFFFFF" stroke="#334155" stroke-width="2"/>
    <line x1="54" y1="204" x2="54" y2="220" stroke="#1E293B" stroke-width="2"/>
    <line x1="94" y1="204" x2="94" y2="220" stroke="#1E293B" stroke-width="2"/>
    <line x1="134" y1="204" x2="134" y2="220" stroke="#1E293B" stroke-width="2"/>
    <line x1="174" y1="204" x2="174" y2="220" stroke="#1E293B" stroke-width="2"/>
    <line x1="214" y1="204" x2="214" y2="220" stroke="#1E293B" stroke-width="2"/>
    <line x1="254" y1="204" x2="254" y2="220" stroke="#1E293B" stroke-width="2"/>
    <!-- 0.2g sub-ticks between 2 and 3 -->
    <line x1="142" y1="204" x2="142" y2="214" stroke="#64748B" stroke-width="1.4"/>
    <line x1="150" y1="204" x2="150" y2="216" stroke="#DC2626" stroke-width="2.2"/>
    <line x1="158" y1="204" x2="158" y2="214" stroke="#64748B" stroke-width="1.4"/>
    <line x1="166" y1="204" x2="166" y2="214" stroke="#64748B" stroke-width="1.4"/>
    <!-- Rider block from 2.4g (x=150) to 2.8g (x=166) -->
    <rect x="150" y="198" width="16" height="14" rx="2" fill="#0284C7" stroke="#0369A1" stroke-width="2"/>
    <!-- Red pointer showing LEFT edge at 2.4g -->
    <polygon points="150,218 145,227 155,227" fill="#DC2626"/>
    <text x="54" y="234" text-anchor="middle" font-size="11" font-weight="700" fill="#1E293B">0</text>
    <text x="94" y="234" text-anchor="middle" font-size="11" font-weight="700" fill="#1E293B">1</text>
    <text x="134" y="234" text-anchor="middle" font-size="11" font-weight="700" fill="#1E293B">2</text>
    <text x="174" y="234" text-anchor="middle" font-size="11" font-weight="700" fill="#1E293B">3</text>
    <text x="214" y="234" text-anchor="middle" font-size="11" font-weight="700" fill="#1E293B">4</text>
    <text x="254" y="234" text-anchor="middle" font-size="11" font-weight="700" fill="#1E293B">5g</text>
    <line x1="146" y1="228" x2="112" y2="248" stroke="#DC2626" stroke-width="1.8"/>

    <!-- Divider -->
    <line x1="298" y1="46" x2="298" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>

    <!-- Right Left-Sub: Graduated Cylinder (Water Displacement) -->
    <rect x="308" y="46" width="128" height="236" rx="10" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="2"/>
    <text x="372" y="65" text-anchor="middle" font-size="12" font-weight="700" fill="#0369A1">量筒排水（mL）</text>
    <!-- Cylinder body -->
    <rect x="348" y="122" width="46" height="104" rx="3" fill="#FFFFFF" stroke="#334155" stroke-width="2.4"/>
    <!-- Water up to 40mL (y=154) with concave meniscus -->
    <path d="M 350 150 Q 371 158, 392 150 L 392 224 L 350 224 Z" fill="#93C5FD" fill-opacity="0.8"/>
    <!-- V1=30mL dashed line -->
    <line x1="350" y1="184" x2="392" y2="184" stroke="#0369A1" stroke-width="1.6" stroke-dasharray="4,3"/>
    <!-- Submerged stone at bottom -->
    <polygon points="358,224 364,206 382,208 386,224" fill="#64748B" stroke="#1E293B" stroke-width="1.8"/>
    <!-- Scale marks -->
    <text x="330" y="158" text-anchor="middle" font-size="11" font-weight="700" fill="#DC2626">40</text>
    <text x="330" y="188" text-anchor="middle" font-size="11" font-weight="700" fill="#0369A1">30</text>
    <!-- Eye level horizontal sightline at meniscus bottom -->
    <line x1="371" y1="154" x2="416" y2="154" stroke="#DC2626" stroke-width="2" stroke-dasharray="4,3"/>
    <ellipse cx="422" cy="154" rx="8" ry="5" fill="#FFFFFF" stroke="#DC2626" stroke-width="1.8"/>
    <circle cx="420" cy="154" r="2.5" fill="#DC2626"/>
    <line x1="396" y1="148" x2="386" y2="116" stroke="#DC2626" stroke-width="1.8"/>

    <!-- Right Right-Sub: m-V Graph -->
    <rect x="446" y="46" width="134" height="236" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <text x="513" y="65" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">m-V 图像比较</text>
    <!-- Axes -->
    <line x1="464" y1="252" x2="570" y2="252" stroke="#1E293B" stroke-width="2.4"/>
    <polygon points="574,252 565,247 565,257" fill="#1E293B"/>
    <line x1="464" y1="252" x2="464" y2="108" stroke="#1E293B" stroke-width="2.4"/>
    <polygon points="464,104 459,113 469,113" fill="#1E293B"/>
    <text x="453" y="114" font-size="12" font-weight="700" fill="#1E293B">m</text>
    <text x="564" y="268" font-size="12" font-weight="700" fill="#1E293B">V</text>
    <!-- Steep line Jia & gentle line Yi -->
    <line x1="464" y1="252" x2="508" y2="162" stroke="#DC2626" stroke-width="3.6"/>
    <text x="502" y="182" font-size="12" font-weight="700" fill="#DC2626">甲</text>
    <line x1="464" y1="252" x2="560" y2="206" stroke="#2563EB" stroke-width="3.6"/>
    <text x="546" y="200" font-size="12" font-weight="700" fill="#2563EB">乙</text>
    <text x="513" y="274" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">斜率越大值越大</text>

    <text x="20" y="304" font-size="12" fill="#64748B">看图辨析：左图填摆放规则、标尺读端与总质量，右图填量筒读法、体积与斜率</text>
  </svg>`,
};
