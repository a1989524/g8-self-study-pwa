/**
 * Clean, high-contrast, myopia-friendly interactive vector SVG diagrams
 * for Grade 8A Biology (2025/2026 PEP New Edition + Tianjin Exam) Image Occlusion drills
 * and KnowledgeHub dual-mode previews.
 *
 * Strict invariants:
 * - viewBox="0 0 600 320", eye-friendly warm background #FFFDF9
 * - Zero spoiler: <text> captions NEVER contain any hotspot primary answer
 * - Numbered mask badges are overlaid dynamically at (xPct, yPct)
 */
export const BIO_OCCLUSION_SVGS: Record<string, string> = {
  bio_eye: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="眼球结构与近视矫正模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 眼球结构与近视成像模式图</text>
    <!-- Eyeball outer wall (sclera) -->
    <ellipse cx="290" cy="175" rx="135" ry="105" fill="#F8FAFC" stroke="#1E293B" stroke-width="4"/>
    <!-- Inner retina layer hugging the BACK (right) wall of the eyeball -->
    <path d="M 250 84 A 126 96 0 1 1 250 266" fill="none" stroke="#DC2626" stroke-width="5.5"/>
    <!-- Cornea bulge on left -->
    <path d="M 176 112 Q 124 175 176 238" fill="#E0F2FE" stroke="#0284C7" stroke-width="4"/>
    <!-- Iris -->
    <line x1="186" y1="114" x2="186" y2="152" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
    <line x1="186" y1="198" x2="186" y2="236" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
    <!-- Crystalline lens -->
    <ellipse cx="212" cy="175" rx="18" ry="44" fill="#BAE6FD" stroke="#0369A1" stroke-width="3.5"/>
    <!-- Optic nerve exiting right -->
    <path d="M 421 157 L 515 151 L 515 199 L 421 193 Z" fill="#FEF3C7" stroke="#B45309" stroke-width="3"/>
    <!-- Corrective lens slot (dashed box in front of eye) -->
    <rect x="64" y="132" width="28" height="86" rx="6" fill="#F1F5F9" stroke="#64748B" stroke-width="2" stroke-dasharray="5,4"/>
    <!-- Myopia light rays converging at x=364, clearly IN FRONT OF (left of) retina x=416 -->
    <line x1="30" y1="150" x2="212" y2="150" stroke="#D97706" stroke-width="2.5" stroke-dasharray="6,4"/>
    <line x1="30" y1="200" x2="212" y2="200" stroke="#D97706" stroke-width="2.5" stroke-dasharray="6,4"/>
    <line x1="212" y1="150" x2="364" y2="175" stroke="#D97706" stroke-width="3"/>
    <line x1="212" y1="200" x2="364" y2="175" stroke="#D97706" stroke-width="3"/>
    <circle cx="364" cy="175" r="6" fill="#DC2626"/>
    <!-- Gap indicator showing focus is in front of red wall -->
    <line x1="370" y1="175" x2="412" y2="175" stroke="#DC2626" stroke-width="2" stroke-dasharray="4,3"/>
    <text x="246" y="214" font-size="13" fill="#B91C1C" font-weight="700">近视物像落点(红膜前方)</text>
    <!-- Pointer lines to hotspots -->
    <line x1="154" y1="145" x2="96" y2="74" stroke="#475569" stroke-width="2"/>
    <line x1="212" y1="131" x2="224" y2="62" stroke="#475569" stroke-width="2"/>
    <line x1="396" y1="123" x2="452" y2="68" stroke="#475569" stroke-width="2"/>
    <line x1="478" y1="175" x2="528" y2="175" stroke="#475569" stroke-width="2"/>
    <line x1="78" y1="218" x2="78" y2="262" stroke="#475569" stroke-width="2"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：依次填写 ①–④ 结构专名及 ⑤ 虚线框内应配戴的矫正透镜</text>
  </svg>`,

  bio_reflex: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="缩手反射弧五环节模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 缩手反射弧模式图（注意圆形神经节位置！）</text>
    <!-- Spinal cord butterfly gray matter -->
    <ellipse cx="420" cy="165" rx="95" ry="72" fill="#F1F5F9" stroke="#334155" stroke-width="3.5"/>
    <path d="M 380 120 Q 420 148 460 120 Q 445 165 460 210 Q 420 182 380 210 Q 395 165 380 120 Z" fill="#CBD5E1" stroke="#475569" stroke-width="2.5"/>
    <!-- Receptor (skin/finger) top left -->
    <rect x="44" y="88" width="96" height="44" rx="10" fill="#FEE2E2" stroke="#DC2626" stroke-width="3"/>
    <text x="92" y="115" text-anchor="middle" font-size="14" font-weight="700" fill="#991B1B">针刺皮肤</text>
    <!-- Effector (muscle) bottom left -->
    <ellipse cx="92" cy="235" rx="54" ry="24" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="3"/>
    <text x="92" y="240" text-anchor="middle" font-size="14" font-weight="700" fill="#1E40AF">手臂肌肉</text>
    <!-- Sensory neuron with ganglion (top arc) -->
    <path d="M 140 110 C 210 74, 300 74, 388 134" fill="none" stroke="#0F766E" stroke-width="4.5"/>
    <!-- Ganglion bulb -->
    <circle cx="265" cy="84" r="14" fill="#CCFBF1" stroke="#0F766E" stroke-width="3.5"/>
    <text x="265" y="56" text-anchor="middle" font-size="13" font-weight="700" fill="#0F766E">圆形神经节(识别标志)</text>
    <!-- Arrow on sensory -->
    <polygon points="330,101 316,90 314,104" fill="#0F766E"/>
    <!-- Motor neuron (bottom arc) -->
    <path d="M 388 196 C 300 248, 210 248, 146 235" fill="none" stroke="#D97706" stroke-width="4.5"/>
    <!-- Arrow on motor -->
    <polygon points="215,244 231,237 229,251" fill="#D97706"/>
    <!-- Damage mark M on motor neuron -->
    <line x1="294" y1="220" x2="314" y2="240" stroke="#DC2626" stroke-width="4"/>
    <line x1="314" y1="220" x2="294" y2="240" stroke="#DC2626" stroke-width="4"/>
    <text x="304" y="266" text-anchor="middle" font-size="13" font-weight="700" fill="#DC2626">M受损点</text>
    <!-- Interneuron inside gray matter -->
    <path d="M 392 138 L 415 165 L 392 192" fill="none" stroke="#7C3AED" stroke-width="3.5"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：按神经冲动传导方向 ①→②→③→④→⑤ 依次填写五结构专名</text>
  </svg>`,

  bio_joint: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="关节五结构与屈肘肌群模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 关节五结构（左）与屈肘动作（右）模式图</text>
    <!-- Left: Joint diagram -->
    <path d="M 116 54 L 116 128 C 116 158, 182 158, 182 128 L 182 54 Z" fill="#FDE68A" stroke="#92400E" stroke-width="3"/>
    <!-- Upper smooth blue cartilage cap -->
    <path d="M 118 132 C 122 156, 176 156, 180 132" fill="none" stroke="#0284C7" stroke-width="6.5"/>
    <path d="M 99 174 C 118 198, 180 198, 199 174 L 189 272 L 109 272 Z" fill="#FDE68A" stroke="#92400E" stroke-width="3"/>
    <!-- Lower smooth blue cartilage lining -->
    <path d="M 108 176 C 126 196, 172 196, 190 176" fill="none" stroke="#0284C7" stroke-width="6.5"/>
    <!-- Joint capsule (red outer sheath) -->
    <path d="M 106 108 C 76 148, 76 190, 102 214" fill="none" stroke="#DC2626" stroke-width="5"/>
    <path d="M 192 108 C 222 148, 222 190, 196 214" fill="none" stroke="#DC2626" stroke-width="5"/>
    <!-- Joint cavity highlight -->
    <ellipse cx="149" cy="164" rx="34" ry="12" fill="#E0F2FE" opacity="0.85"/>
    <!-- Leader lines for #2 (capsule), #3 (cavity), #7 (blue cartilage) -->
    <line x1="84" y1="154" x2="62" y2="154" stroke="#475569" stroke-width="2"/>
    <line x1="180" y1="162" x2="256" y2="124" stroke="#475569" stroke-width="2"/>
    <line x1="184" y1="184" x2="256" y2="216" stroke="#0284C7" stroke-width="2.5"/>
    <circle cx="184" cy="184" r="3.5" fill="#0284C7"/>
    <!-- Divider -->
    <line x1="326" y1="54" x2="326" y2="282" stroke="#E2E8F0" stroke-width="2" stroke-dasharray="5,5"/>
    <!-- Right: Flexing arm -->
    <rect x="434" y="72" width="22" height="142" rx="10" fill="#FEF3C7" stroke="#92400E" stroke-width="3"/>
    <path d="M 445 208 L 556 152 L 564 172 L 453 226 Z" fill="#FEF3C7" stroke="#92400E" stroke-width="3"/>
    <!-- Biceps (front/right, swollen) -->
    <ellipse cx="476" cy="142" rx="22" ry="44" fill="#FCA5A5" stroke="#B91C1C" stroke-width="3"/>
    <!-- Triceps (back/left, relaxed) -->
    <ellipse cx="412" cy="146" rx="13" ry="48" fill="#BFDBFE" stroke="#1D4ED8" stroke-width="3"/>
    <!-- Leaders for #5 and #6 -->
    <line x1="494" y1="132" x2="520" y2="118" stroke="#475569" stroke-width="2"/>
    <line x1="400" y1="158" x2="380" y2="168" stroke="#475569" stroke-width="2"/>
    <text x="475" y="260" text-anchor="middle" font-size="14" font-weight="700" fill="#0F766E">屈肘举杯动作</text>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：左侧辨认 ①–④ 与 ⑦ 蓝色光滑覆层，右侧辨认 ⑤–⑥ 上臂肌群专名</text>
  </svg>`,

  bio_microscope: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="动植物细胞核心结构对比模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">会考前置地基 · 植物细胞（左）与动物细胞（右）结构对比图</text>
    <!-- Left panel: Plant cell -->
    <text x="180" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="#15803D">植物细胞（多三项特有结构）</text>
    <polygon points="88,72 272,72 312,148 272,224 88,224 48,148" fill="#DCFCE7" stroke="#15803D" stroke-width="6"/>
    <polygon points="96,82 264,82 300,148 264,214 96,214 60,148" fill="#F0FDF4" stroke="#0F766E" stroke-width="2.5" stroke-dasharray="6,3"/>
    <!-- Plant large central vacuole -->
    <ellipse cx="164" cy="156" rx="64" ry="38" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
    <!-- Plant nucleus -->
    <circle cx="250" cy="134" r="24" fill="#FDE68A" stroke="#B45309" stroke-width="3"/>
    <circle cx="250" cy="134" r="8" fill="#D97706"/>
    <!-- Plant chloroplasts -->
    <ellipse cx="106" cy="108" rx="18" ry="9" fill="#22C55E" stroke="#166534" stroke-width="2.2"/>
    <ellipse cx="122" cy="196" rx="18" ry="9" fill="#22C55E" stroke="#166534" stroke-width="2.2"/>
    <!-- Plant mitochondrion -->
    <ellipse cx="238" cy="192" rx="16" ry="8" fill="#FED7AA" stroke="#EA580C" stroke-width="2"/>
    <path d="M 227 192 Q 232 187 236 192 Q 241 197 248 192" fill="none" stroke="#C2410C" stroke-width="1.6"/>
    <!-- Divider -->
    <line x1="336" y1="54" x2="336" y2="274" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>
    <!-- Right panel: Animal cell -->
    <text x="466" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="#1D4ED8">动物细胞（无壁/无绿/无大水袋）</text>
    <ellipse cx="466" cy="154" rx="92" ry="66" fill="#EFF6FF" stroke="#0F766E" stroke-width="3" stroke-dasharray="7,3"/>
    <!-- Animal nucleus -->
    <circle cx="448" cy="144" r="26" fill="#FDE68A" stroke="#B45309" stroke-width="3"/>
    <circle cx="448" cy="144" r="8" fill="#D97706"/>
    <!-- Animal mitochondria (orange peanut with cristae) -->
    <ellipse cx="508" cy="186" rx="22" ry="11" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5"/>
    <path d="M 493 186 Q 499 179 505 186 Q 511 193 517 186 Q 521 182 524 186" fill="none" stroke="#C2410C" stroke-width="2"/>
    <ellipse cx="412" cy="192" rx="16" ry="8" fill="#FED7AA" stroke="#EA580C" stroke-width="2"/>
    <!-- Leader lines -->
    <line x1="88" y1="78" x2="78" y2="76" stroke="#475569" stroke-width="2"/>
    <line x1="538" y1="112" x2="520" y2="86" stroke="#475569" stroke-width="2"/>
    <line x1="122" y1="205" x2="122" y2="246" stroke="#475569" stroke-width="2"/>
    <line x1="188" y1="190" x2="262" y2="246" stroke="#475569" stroke-width="2"/>
    <line x1="422" y1="144" x2="404" y2="144" stroke="#475569" stroke-width="2"/>
    <line x1="508" y1="197" x2="500" y2="242" stroke="#EA580C" stroke-width="2.2"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：辨认 ①–⑤ 细胞结构及 ⑥ 动植物共有的呼吸供能结构</text>
  </svg>`,

  bio_immunity: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="人体三道防线与免疫规划流程图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 人体三道防线与免疫规划流程图</text>
    <!-- 3 Defense Boxes -->
    <rect x="28" y="62" width="160" height="96" rx="12" fill="#ECFDF5" stroke="#059669" stroke-width="3"/>
    <text x="108" y="88" text-anchor="middle" font-size="14" font-weight="700" fill="#065F46">第一道防线</text>
    <text x="108" y="146" text-anchor="middle" font-size="12" fill="#047857">生来就有·非特异性</text>

    <rect x="218" y="62" width="164" height="96" rx="12" fill="#EFF6FF" stroke="#2563EB" stroke-width="3"/>
    <text x="300" y="88" text-anchor="middle" font-size="14" font-weight="700" fill="#1E40AF">第二道防线</text>
    <text x="300" y="146" text-anchor="middle" font-size="12" fill="#1D4ED8">生来就有·非特异性</text>

    <rect x="412" y="62" width="160" height="96" rx="12" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
    <text x="492" y="88" text-anchor="middle" font-size="14" font-weight="700" fill="#92400E">第三道防线</text>
    <text x="492" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="#92400E">免疫器官 + 免疫细胞</text>
    <text x="492" y="146" text-anchor="middle" font-size="12" fill="#B45309">后天获得·专一针对</text>

    <!-- Bottom Vaccine Chain -->
    <rect x="34" y="194" width="154" height="72" rx="10" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="111" y="216" text-anchor="middle" font-size="12.5" font-weight="700" fill="#991B1B">按免疫规划接种疫苗</text>
    <line x1="192" y1="230" x2="226" y2="230" stroke="#334155" stroke-width="3"/>
    <polygon points="232,230 220,223 220,237" fill="#334155"/>
    <rect x="236" y="194" width="144" height="72" rx="10" fill="#E0E7FF" stroke="#4338CA" stroke-width="2.5"/>
    <text x="308" y="216" text-anchor="middle" font-size="13" font-weight="700" fill="#3730A3">刺激淋巴细胞产生</text>
    <line x1="384" y1="230" x2="422" y2="230" stroke="#334155" stroke-width="3"/>
    <polygon points="428,230 416,223 416,237" fill="#334155"/>
    <rect x="432" y="194" width="140" height="72" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="502" y="216" text-anchor="middle" font-size="13" font-weight="700" fill="#166534">该免疫类型称为</text>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：依次填写第一、二道防线组成及免疫规划疫苗接种核心名词</text>
  </svg>`,

  bio_ear: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="耳的结构与听觉传导模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 耳的基本结构与听觉传导模式图</text>
    <!-- Sound waves entering left -->
    <path d="M 30 140 Q 40 156 30 172" fill="none" stroke="#D97706" stroke-width="2.5"/>
    <path d="M 44 134 Q 58 156 44 178" fill="none" stroke="#D97706" stroke-width="2.5"/>
    <text x="38" y="198" text-anchor="middle" font-size="12" font-weight="700" fill="#B45309">声波</text>
    <!-- Pinna / Auricle -->
    <path d="M 88 102 C 56 104, 52 142, 66 174 C 74 198, 92 206, 98 184" fill="#FEF3C7" stroke="#92400E" stroke-width="3"/>
    <!-- External auditory canal -->
    <path d="M 94 138 L 220 138 L 220 172 L 94 172" fill="#FFFBEB" stroke="#92400E" stroke-width="3"/>
    <line x1="115" y1="155" x2="196" y2="155" stroke="#D97706" stroke-width="2" stroke-dasharray="5,4"/>
    <!-- Tympanic membrane (tilted oval) -->
    <ellipse cx="224" cy="155" rx="7" ry="26" transform="rotate(-14 224 155)" fill="#FECDD3" stroke="#E11D48" stroke-width="3.5"/>
    <!-- Middle ear cavity -->
    <path d="M 228 112 Q 282 100 330 120 L 330 198 L 298 198 L 368 258 L 350 268 L 274 202 L 228 194 Z" fill="#F1F5F9" stroke="#475569" stroke-width="2.5"/>
    <!-- 3 Ossicles chain -->
    <path d="M 231 150 L 260 132 L 292 146 L 326 146" fill="none" stroke="#0F766E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="260" cy="132" r="6" fill="#0D9488"/>
    <circle cx="292" cy="146" r="6" fill="#0D9488"/>
    <!-- Inner ear: semicircular canals + spiral cochlea -->
    <path d="M 336 130 C 324 88, 376 82, 374 126" fill="none" stroke="#0284C7" stroke-width="4.5"/>
    <path d="M 352 128 C 362 96, 404 102, 386 136" fill="none" stroke="#0284C7" stroke-width="4"/>
    <!-- Cochlea snail shell -->
    <circle cx="412" cy="162" r="36" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="3.5"/>
    <path d="M 384 162 A 28 28 0 1 1 436 174 A 19 19 0 1 1 398 158 A 10 10 0 1 1 416 164" fill="none" stroke="#1E40AF" stroke-width="3.5" stroke-linecap="round"/>
    <!-- Auditory nerve exiting right -->
    <path d="M 447 150 L 538 144 L 538 176 L 447 172 Z" fill="#FEF3C7" stroke="#B45309" stroke-width="3"/>
    <polygon points="562,160 542,150 542,170" fill="#B45309"/>
    <text x="546" y="136" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">→大脑皮层</text>
    <!-- Throat note -->
    <text x="415" y="274" font-size="12" font-weight="700" fill="#475569">通向咽部(平衡气压)</text>
    <!-- Leader lines -->
    <line x1="152" y1="138" x2="136" y2="104" stroke="#475569" stroke-width="2"/>
    <line x1="222" y1="180" x2="206" y2="246" stroke="#E11D48" stroke-width="2"/>
    <line x1="278" y1="136" x2="278" y2="82" stroke="#0F766E" stroke-width="2"/>
    <line x1="426" y1="128" x2="444" y2="96" stroke="#1D4ED8" stroke-width="2"/>
    <line x1="496" y1="175" x2="514" y2="210" stroke="#B45309" stroke-width="2"/>
    <line x1="330" y1="228" x2="364" y2="246" stroke="#475569" stroke-width="2"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：沿声波传导路径填写 ①–⑤ 听觉结构及 ⑥ 连通咽部的管道专名</text>
  </svg>`,

  bio_brain_neuron: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="脑的纵剖面与神经元结构对比模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 脑的组成（左）与神经元结构（右）模式图</text>
    <!-- Left panel: Brain sagittal profile -->
    <text x="148" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="#0F766E">脑的纵剖面</text>
    <!-- Cerebrum (large wrinkled upper dome) -->
    <path d="M 68 170 C 56 112, 102 74, 168 78 C 228 82, 258 118, 250 168 C 242 184, 212 188, 188 182 C 166 178, 128 192, 68 170 Z" fill="#FDE68A" stroke="#B45309" stroke-width="3"/>
    <!-- Wrinkles (gyri) -->
    <path d="M 96 118 Q 124 98 150 116 Q 178 96 208 114" fill="none" stroke="#D97706" stroke-width="2.5"/>
    <path d="M 88 148 Q 122 130 156 146 Q 190 128 228 146" fill="none" stroke="#D97706" stroke-width="2.5"/>
    <!-- Cerebellum (back-bottom striped oval) -->
    <ellipse cx="212" cy="204" rx="36" ry="26" fill="#CCFBF1" stroke="#0F766E" stroke-width="3"/>
    <path d="M 186 204 L 238 204 M 192 192 L 232 192 M 194 216 L 230 216" stroke="#0D9488" stroke-width="2"/>
    <!-- Brainstem (column downward) -->
    <path d="M 146 176 L 176 178 L 172 266 L 146 266 Z" fill="#FECDD3" stroke="#BE123C" stroke-width="3"/>
    <!-- Divider -->
    <line x1="292" y1="54" x2="292" y2="278" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>
    <!-- Right panel: Neuron -->
    <text x="444" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="#1D4ED8">神经元（神经系统基本单位）</text>
    <!-- Short dendrites radiating left -->
    <path d="M 358 152 L 316 122 M 332 133 L 328 112 M 356 164 L 312 164 M 358 176 L 320 202 M 336 191 L 344 210" fill="none" stroke="#0F766E" stroke-width="3" stroke-linecap="round"/>
    <!-- Soma (star-like cell body) -->
    <polygon points="378,128 392,148 412,158 390,174 378,194 364,174 344,162 364,148" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="3"/>
    <circle cx="378" cy="161" r="11" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>
    <!-- Long axon with myelin sheath segments -->
    <line x1="408" y1="161" x2="526" y2="161" stroke="#1D4ED8" stroke-width="4.5"/>
    <rect x="418" y="151" width="28" height="20" rx="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.2"/>
    <rect x="454" y="151" width="28" height="20" rx="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.2"/>
    <rect x="490" y="151" width="28" height="20" rx="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.2"/>
    <!-- Axon terminals -->
    <path d="M 526 161 L 560 132 M 546 144 L 568 148 M 526 161 L 568 164 M 526 161 L 558 192 M 544 178 L 568 182" fill="none" stroke="#7C3AED" stroke-width="3" stroke-linecap="round"/>
    <!-- Impulse direction cue -->
    <line x1="340" y1="226" x2="520" y2="226" stroke="#64748B" stroke-width="2" stroke-dasharray="5,4"/>
    <polygon points="528,226 516,220 516,232" fill="#64748B"/>
    <text x="434" y="218" text-anchor="middle" font-size="12" fill="#475569">冲动传导方向</text>
    <!-- Leader lines -->
    <line x1="146" y1="104" x2="144" y2="78" stroke="#475569" stroke-width="2"/>
    <line x1="228" y1="224" x2="244" y2="246" stroke="#0F766E" stroke-width="2"/>
    <line x1="146" y1="242" x2="108" y2="246" stroke="#BE123C" stroke-width="2"/>
    <line x1="378" y1="130" x2="374" y2="90" stroke="#1D4ED8" stroke-width="2"/>
    <line x1="468" y1="173" x2="462" y2="244" stroke="#0284C7" stroke-width="2"/>
    <line x1="548" y1="136" x2="532" y2="96" stroke="#7C3AED" stroke-width="2"/>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：左侧辨认 ①–③ 脑的三大部位，右侧辨认 ④–⑥ 神经元核心结构</text>
  </svg>`,

  bio_endocrine: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="人体主要内分泌腺位置与功能对应图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 人体主要内分泌腺位置与激素功能对应图</text>
    <!-- Minimalist human silhouette centered at x=196 -->
    <circle cx="196" cy="76" r="24" fill="#F1F5F9" stroke="#475569" stroke-width="2.5"/>
    <rect x="184" y="100" width="24" height="22" fill="#F1F5F9" stroke="#475569" stroke-width="2.2"/>
    <path d="M 146 126 Q 196 116 246 126 L 238 268 Q 196 276 154 268 Z" fill="#F1F5F9" stroke="#475569" stroke-width="2.5"/>
    <!-- 1. Pituitary -->
    <circle cx="196" cy="80" r="6.5" fill="#7C3AED"/>
    <!-- 2. Thyroid (butterfly on neck) -->
    <path d="M 184 109 Q 196 116 208 109 Q 204 120 196 117 Q 188 120 184 109 Z" fill="#0D9488" stroke="#0F766E" stroke-width="1.8"/>
    <!-- 3. Adrenals (pair of caps) -->
    <polygon points="172,174 184,162 192,174" fill="#D97706"/>
    <polygon points="200,174 208,162 220,174" fill="#D97706"/>
    <!-- 4. Islets of pancreas (leaf shape) -->
    <ellipse cx="206" cy="198" rx="22" ry="9" fill="#93C5FD" stroke="#2563EB" stroke-width="2"/>
    <circle cx="198" cy="198" r="2.5" fill="#1D4ED8"/>
    <circle cx="208" cy="198" r="2.5" fill="#1D4ED8"/>
    <circle cx="218" cy="198" r="2.5" fill="#1D4ED8"/>
    <!-- 5. Gonads (pelvic pair) -->
    <circle cx="182" cy="244" r="7" fill="#E11D48"/>
    <circle cx="210" cy="244" r="7" fill="#E11D48"/>
    <!-- Leader lines to hotspot pills -->
    <line x1="188" y1="80" x2="96" y2="80" stroke="#7C3AED" stroke-width="2"/>
    <line x1="210" y1="114" x2="274" y2="114" stroke="#0D9488" stroke-width="2"/>
    <line x1="172" y1="170" x2="96" y2="174" stroke="#D97706" stroke-width="2"/>
    <line x1="228" y1="198" x2="274" y2="206" stroke="#2563EB" stroke-width="2"/>
    <line x1="175" y1="244" x2="96" y2="250" stroke="#E11D48" stroke-width="2"/>
    <!-- Right side function clue cards (zero gland-name spoilers) -->
    <rect x="358" y="58" width="222" height="34" rx="8" fill="#F5F3FF" stroke="#7C3AED" stroke-width="1.8"/>
    <text x="368" y="79" font-size="12" font-weight="700" fill="#5B21B6">① 生长激素（幼年少→侏儒症）</text>

    <rect x="358" y="100" width="222" height="34" rx="8" fill="#F0FDFA" stroke="#0D9488" stroke-width="1.8"/>
    <text x="368" y="121" font-size="12" font-weight="700" fill="#115E59">② 含碘激素（幼年少→呆小症）</text>

    <rect x="358" y="142" width="222" height="34" rx="8" fill="#FFFBEB" stroke="#D97706" stroke-width="1.8"/>
    <text x="368" y="163" font-size="12" font-weight="700" fill="#92400E">③ 应急激素（心跳加快血压升）</text>

    <rect x="358" y="184" width="222" height="34" rx="8" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.8"/>
    <text x="368" y="205" font-size="12" font-weight="700" fill="#1E40AF">④ 降血糖激素（不足→糖尿病）</text>

    <rect x="358" y="226" width="222" height="34" rx="8" fill="#FFF1F2" stroke="#E11D48" stroke-width="1.8"/>
    <text x="368" y="247" font-size="12" font-weight="700" fill="#9F1239">⑤ 性激素（维持第二性征）</text>
    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：结合解剖位置与右侧激素异常提示，填写 ①–⑤ 对应内分泌腺专名</text>
  </svg>`,

  bio_firstaid_bleed: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="血管出血止血部位与现代心肺急救模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 血管出血止血判别与心肺急救图</text>
    <!-- Left column: 3 bleeding types -->
    <rect x="24" y="54" width="302" height="66" rx="10" fill="#FEF2F2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="38" y="76" font-size="13" font-weight="700" fill="#991B1B">鲜红·喷射状 → 动脉出血</text>
    <text x="38" y="102" font-size="12" fill="#7F1D1D">心脏 ──▶ 伤口（需压迫）：</text>

    <rect x="24" y="130" width="302" height="66" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.5"/>
    <text x="38" y="152" font-size="13" font-weight="700" fill="#1E3A8A">暗红·连续流出 → 静脉出血</text>
    <text x="38" y="178" font-size="12" fill="#1E40AF">心脏 ◀── 伤口（需压迫）：</text>

    <rect x="24" y="206" width="302" height="66" rx="10" fill="#ECFDF5" stroke="#059669" stroke-width="2.5"/>
    <text x="38" y="228" font-size="13" font-weight="700" fill="#065F46">红色·缓慢渗出 → 消毒贴创可贴</text>
    <text x="38" y="254" font-size="12" fill="#047857">最细血管类型名称：</text>

    <!-- Right column: CPR & Defibrillator -->
    <rect x="342" y="54" width="234" height="102" rx="10" fill="#FFFBEB" stroke="#D97706" stroke-width="2.5"/>
    <text x="459" y="78" text-anchor="middle" font-size="13.5" font-weight="700" fill="#92400E">心肺复苏（CPR）操作配比</text>
    <text x="459" y="100" text-anchor="middle" font-size="12" fill="#B45309">胸外按压次数 : 人工呼吸次数</text>

    <rect x="342" y="168" width="234" height="104" rx="10" fill="#F5F3FF" stroke="#7C3AED" stroke-width="2.5"/>
    <!-- Heart + lightning icon -->
    <path d="M 382 192 C 374 182, 358 188, 364 202 L 382 218 L 400 202 C 406 188, 390 182, 382 192 Z" fill="#FECDD3" stroke="#DC2626" stroke-width="2"/>
    <polygon points="384,191 376,204 382,204 379,214 389,200 383,200" fill="#D97706"/>
    <text x="482" y="196" text-anchor="middle" font-size="13" font-weight="700" fill="#5B21B6">公共场所救命神器</text>
    <text x="482" y="216" text-anchor="middle" font-size="12" fill="#6D28D9">心跳骤停除颤设备简称</text>

    <text x="20" y="302" font-size="13" fill="#64748B">看图回忆：左侧辨认 ①–③ 止血部位与血管名，右侧填写 ④ CPR 配比与 ⑤ 除颤简称</text>
  </svg>`,

  bio_foodweb_pyramid: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="天津七里海湿地生态系统与双金字塔规律图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 天津七里海湿地生态系统与双金字塔图</text>
    <!-- Left panel: Wetland ecosystem 4 components -->
    <!-- Sun & water box (abiotic) -->
    <rect x="26" y="48" width="136" height="68" rx="10" fill="#FEF9C3" stroke="#CA8A04" stroke-width="2.2"/>
    <circle cx="50" cy="70" r="10" fill="#FACC15" stroke="#CA8A04" stroke-width="2"/>
    <text x="108" y="74" text-anchor="middle" font-size="12.5" font-weight="700" fill="#854D0E">阳光·水·空气</text>
    <!-- Consumers (Fish/Shrimp -> Stork) -->
    <rect x="184" y="48" width="158" height="86" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.2"/>
    <text x="263" y="70" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1E40AF">鱼虾 ──▶ 东方白鹳</text>
    <!-- Producers (Reeds) -->
    <rect x="26" y="192" width="136" height="84" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="94" y="216" text-anchor="middle" font-size="13" font-weight="700" fill="#166534">芦苇 · 水草</text>
    <!-- Decomposers (Bacteria & Fungi) -->
    <rect x="192" y="192" width="150" height="84" rx="10" fill="#FEF3C7" stroke="#B45309" stroke-width="2.5"/>
    <text x="267" y="216" text-anchor="middle" font-size="13" font-weight="700" fill="#92400E">细菌 · 真菌</text>
    <!-- Ecosystem arrows -->
    <line x1="94" y1="118" x2="94" y2="186" stroke="#CA8A04" stroke-width="2.5" stroke-dasharray="5,3"/>
    <polygon points="94,191 88,181 100,181" fill="#CA8A04"/>
    <line x1="126" y1="190" x2="212" y2="138" stroke="#15803D" stroke-width="3"/>
    <polygon points="218,135 206,136 212,146" fill="#15803D"/>
    <line x1="274" y1="136" x2="274" y2="186" stroke="#B45309" stroke-width="2.5" stroke-dasharray="5,3"/>
    <polygon points="274,191 268,181 280,181" fill="#B45309"/>
    <line x1="164" y1="234" x2="186" y2="234" stroke="#B45309" stroke-width="2.5" stroke-dasharray="5,3"/>
    <polygon points="191,234 181,228 181,240" fill="#B45309"/>
    <!-- Divider -->
    <line x1="358" y1="48" x2="358" y2="280" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>
    <!-- Right top: Upright energy pyramid -->
    <polygon points="474,48 544,118 404,118" fill="#BBF7D0" stroke="#15803D" stroke-width="2.5"/>
    <line x1="448" y1="74" x2="500" y2="74" stroke="#15803D" stroke-width="2"/>
    <line x1="426" y1="96" x2="522" y2="96" stroke="#15803D" stroke-width="2"/>
    <text x="474" y="69" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">白鹳</text>
    <text x="474" y="91" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">鱼虾</text>
    <text x="474" y="113" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">芦苇(最多)</text>
    <text x="474" y="162" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0F766E">单向流动 · 向上逐层减少</text>
    <!-- Right bottom: Inverted toxin magnification pyramid (flat narrow base so 芦苇 fits cleanly) -->
    <polygon points="408,172 540,172 500,230 448,230" fill="#FECDD3" stroke="#DC2626" stroke-width="2.5"/>
    <line x1="421" y1="191" x2="527" y2="191" stroke="#DC2626" stroke-width="2"/>
    <line x1="434" y1="210" x2="514" y2="210" stroke="#DC2626" stroke-width="2"/>
    <text x="474" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">白鹳(毒素最高!)</text>
    <text x="474" y="205" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">鱼虾</text>
    <text x="474" y="224" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">芦苇</text>
    <text x="474" y="282" text-anchor="middle" font-size="11.5" font-weight="700" fill="#B91C1C">重金属沿食物链逐级浓缩</text>
    <text x="20" y="304" font-size="13" fill="#64748B">看图回忆：左侧辨认湿地生态系统 ①–④ 四成分，右侧填写 ⑤–⑥ 生态规律专名</text>
  </svg>`,

  bio_carbon_ecobottle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="碳循环、封闭生态瓶与生态安全底线模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 碳循环（左）、封闭生态瓶与生态安全（右）图</text>
    <!-- Left half: Carbon Cycle -->
    <rect x="116" y="46" width="138" height="34" rx="10" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.5"/>
    <text x="185" y="68" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0369A1">大气中的 CO₂</text>
    <!-- Boxes: Plants, Animals, Microbes -->
    <rect x="28" y="176" width="88" height="38" rx="8" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="72" y="200" text-anchor="middle" font-size="13" font-weight="700" fill="#166534">绿色植物</text>

    <rect x="140" y="176" width="82" height="38" rx="8" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.5"/>
    <text x="181" y="200" text-anchor="middle" font-size="13" font-weight="700" fill="#1E40AF">动物</text>

    <rect x="246" y="176" width="94" height="38" rx="8" fill="#FEF3C7" stroke="#B45309" stroke-width="2.5"/>
    <text x="293" y="200" text-anchor="middle" font-size="13" font-weight="700" fill="#92400E">细菌·真菌</text>

    <!-- Fossil fuels box -->
    <rect x="92" y="230" width="186" height="54" rx="8" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.2"/>
    <text x="185" y="246" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">煤 · 石油 · 天然气（温室加剧）</text>

    <!-- Carbon arrows -->
    <!-- 1. Down arrow CO2 -> Plants (Photosynthesis) -->
    <path d="M 134 80 Q 74 116 74 170" fill="none" stroke="#15803D" stroke-width="4"/>
    <polygon points="74,175 67,163 81,163" fill="#15803D"/>
    <!-- 2. Up arrow Plants & Animals -> CO2 (Respiration) -->
    <path d="M 102 174 Q 134 148 183 136" fill="none" stroke="#2563EB" stroke-width="2.4"/>
    <path d="M 181 174 L 185 86" fill="none" stroke="#2563EB" stroke-width="3.5"/>
    <polygon points="185,81 179,93 191,93" fill="#2563EB"/>
    <!-- 3. Up arrow Microbes -> CO2 (Decomposition) -->
    <path d="M 294 174 Q 294 112 246 82" fill="none" stroke="#B45309" stroke-width="3.5"/>
    <polygon points="240,79 253,80 247,91" fill="#B45309"/>
    <!-- 4. Red arrow Fossil fuels -> CO2 -->
    <path d="M 92 257 C 14 244, 16 80, 110 64" fill="none" stroke="#DC2626" stroke-width="3" stroke-dasharray="6,3"/>
    <polygon points="116,63 104,58 106,70" fill="#DC2626"/>
    <!-- Plant -> Animal food arrow -->
    <line x1="118" y1="195" x2="134" y2="195" stroke="#475569" stroke-width="2.5"/>
    <polygon points="139,195 130,190 130,200" fill="#475569"/>

    <!-- Divider -->
    <line x1="358" y1="46" x2="358" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>

    <!-- Right Top: Sealed Eco-bottle -->
    <rect x="374" y="48" width="204" height="134" rx="10" fill="#F8FAFC" stroke="#0F766E" stroke-width="2"/>
    <text x="434" y="68" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0F766E">封闭透明生态瓶</text>
    <!-- Bottle shape -->
    <rect x="394" y="84" width="68" height="86" rx="12" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.5"/>
    <rect x="416" y="75" width="24" height="10" rx="2" fill="#B45309"/>
    <!-- Silt + waterweed + fish inside bottle -->
    <rect x="396" y="150" width="64" height="18" rx="4" fill="#D6D3D1"/>
    <path d="M 412 150 Q 406 128 416 112 M 422 150 Q 428 130 420 116" fill="none" stroke="#15803D" stroke-width="3"/>
    <ellipse cx="442" cy="126" rx="9" ry="4.5" fill="#F97316"/>
    <!-- Sun & rays entering bottle -->
    <circle cx="548" cy="76" r="14" fill="#FACC15" stroke="#CA8A04" stroke-width="2"/>
    <line x1="532" y1="84" x2="466" y2="112" stroke="#D97706" stroke-width="3" stroke-dasharray="5,3"/>
    <polygon points="462,114 474,114 470,104" fill="#D97706"/>
    <text x="518" y="148" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0369A1">水草+小鱼+河泥</text>
    <text x="518" y="166" text-anchor="middle" font-size="11" fill="#64748B">密闭但需外部能源</text>

    <!-- Right Bottom: Eco Security Redline -->
    <rect x="374" y="196" width="204" height="84" rx="10" fill="#FFF1F2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="476" y="218" text-anchor="middle" font-size="13" font-weight="700" fill="#991B1B">国家生态安全不可逾越底线</text>
    <line x1="388" y1="246" x2="564" y2="246" stroke="#DC2626" stroke-width="4" stroke-dasharray="8,5"/>

    <text x="20" y="304" font-size="13" fill="#64748B">看图回忆：左侧填写碳循环 ①–④ 过程，右侧填写生态瓶 ⑤ 能源条件与 ⑥ 保护底线专名</text>
  </svg>`,

  bio_microscope_body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="光学显微镜本体结构模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">会考前置地基 · 光学显微镜本体结构模式图</text>
    <!-- Base & Pillar -->
    <path d="M 168 274 L 342 274 Q 348 262 332 260 L 298 260 L 294 222 L 274 222 L 268 260 L 180 260 Q 164 262 168 274 Z" fill="#CBD5E1" stroke="#334155" stroke-width="2.5"/>
    <!-- Curved Arm -->
    <path d="M 248 98 C 318 98, 336 144, 304 224 L 278 224 C 304 158, 294 124, 248 122 Z" fill="#E2E8F0" stroke="#334155" stroke-width="2.5"/>
    <!-- Top lens tube (eyepiece, no screw thread) -->
    <rect x="218" y="54" width="26" height="32" rx="4" fill="#BAE6FD" stroke="#0369A1" stroke-width="2.8"/>
    <rect x="212" y="50" width="38" height="8" rx="3" fill="#0369A1"/>
    <!-- Body tube -->
    <rect x="214" y="86" width="34" height="50" fill="#F1F5F9" stroke="#334155" stroke-width="2.5"/>
    <!-- Revolving nosepiece disc -->
    <ellipse cx="231" cy="142" rx="31" ry="8" fill="#FDE68A" stroke="#B45309" stroke-width="2.6"/>
    <!-- Short low-power & long high-power bottom lenses (with screw thread lines) -->
    <rect x="203" y="148" width="14" height="24" rx="3" fill="#CCFBF1" stroke="#0F766E" stroke-width="2.4"/>
    <line x1="205" y1="154" x2="215" y2="154" stroke="#0F766E" stroke-width="1.4"/>
    <line x1="205" y1="159" x2="215" y2="159" stroke="#0F766E" stroke-width="1.4"/>
    <rect x="242" y="148" width="14" height="36" rx="3" fill="#99F6E4" stroke="#0F766E" stroke-width="2.4"/>
    <line x1="244" y1="154" x2="254" y2="154" stroke="#0F766E" stroke-width="1.4"/>
    <line x1="244" y1="159" x2="254" y2="159" stroke="#0F766E" stroke-width="1.4"/>
    <!-- Stage with slide clips -->
    <rect x="172" y="194" width="118" height="12" rx="3" fill="#334155"/>
    <rect x="219" y="194" width="24" height="12" fill="#E0F2FE"/>
    <path d="M 186 194 L 186 186 L 208 188 M 274 194 L 274 186 L 252 188" fill="none" stroke="#94A3B8" stroke-width="2"/>
    <text x="296" y="204" font-size="11.5" font-weight="700" fill="#475569">载物台</text>
    <!-- Diaphragm disc under stage -->
    <rect x="210" y="208" width="42" height="10" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="2.2"/>
    <circle cx="222" cy="213" r="2.2" fill="#92400E"/>
    <circle cx="231" cy="213" r="3.4" fill="#92400E"/>
    <circle cx="241" cy="213" r="1.8" fill="#92400E"/>
    <!-- Tilted double-sided mirror -->
    <line x1="231" y1="258" x2="231" y2="246" stroke="#475569" stroke-width="3"/>
    <ellipse cx="231" cy="244" rx="22" ry="7" transform="rotate(-20 231 244)" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.8"/>
    <!-- Coarse & fine adjustment knobs -->
    <circle cx="304" cy="112" r="16" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <circle cx="304" cy="112" r="6" fill="#FCA5A5"/>
    <text x="326" y="116" font-size="11" font-weight="700" fill="#991B1B">粗调大钮</text>
    <circle cx="320" cy="157" r="11" fill="#E0E7FF" stroke="#4338CA" stroke-width="2.5"/>
    <circle cx="320" cy="157" r="4" fill="#818CF8"/>
    <!-- Right side visual clue cards (zero spoilers) -->
    <rect x="382" y="50" width="192" height="68" rx="8" fill="#F0FDFA" stroke="#0F766E" stroke-width="1.8"/>
    <text x="392" y="70" font-size="12" font-weight="700" fill="#0F766E">镜头长短与倍数规律</text>
    <text x="392" y="89" font-size="11.5" fill="#334155">上镜无螺纹：越短倍数越大</text>
    <text x="392" y="107" font-size="11.5" fill="#334155">下镜有螺纹：越长倍数越大</text>
    <rect x="382" y="190" width="192" height="30" rx="8" fill="#FFFBEB" stroke="#D97706" stroke-width="1.8"/>
    <text x="392" y="209" font-size="11.5" font-weight="700" fill="#92400E">调亮视野：大孔＋凹面聚光</text>
    <!-- Leader lines to 6 hotspots -->
    <line x1="216" y1="70" x2="124" y2="70" stroke="#0369A1" stroke-width="2"/>
    <line x1="200" y1="142" x2="128" y2="134" stroke="#B45309" stroke-width="2"/>
    <line x1="204" y1="168" x2="128" y2="192" stroke="#0F766E" stroke-width="2"/>
    <line x1="210" y1="214" x2="140" y2="248" stroke="#D97706" stroke-width="2"/>
    <line x1="254" y1="248" x2="412" y2="248" stroke="#1D4ED8" stroke-width="2"/>
    <line x1="332" y1="157" x2="416" y2="157" stroke="#4338CA" stroke-width="2"/>
    <text x="20" y="304" font-size="12" fill="#64748B">看图回忆：依次填写 ①–③ 放大成像部件、④–⑤ 调光部件与 ⑥ 高倍微调旋钮专名</text>
  </svg>`,

  bio_photo_curve: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="24小时密闭大棚二氧化碳曲线与叶片表皮结构模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">会考前置地基 · 24h密闭大棚CO₂曲线与叶片表皮结构</text>
    <!-- Left panel: 24h CO2 concentration curve -->
    <line x1="52" y1="218" x2="52" y2="62" stroke="#334155" stroke-width="2.5"/>
    <polygon points="52,55 47,65 57,65" fill="#334155"/>
    <line x1="52" y1="218" x2="334" y2="218" stroke="#334155" stroke-width="2.5"/>
    <polygon points="341,218 331,213 331,223" fill="#334155"/>
    <text x="58" y="64" font-size="11.5" font-weight="700" fill="#334155">CO₂浓度</text>
    <!-- Baseline dashed line from start point a to compare with e -->
    <line x1="64" y1="146" x2="322" y2="146" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4,4"/>
    <!-- Curve a -> b (peak) -> c -> d (trough) -> e (lower than a) -->
    <path d="M 64 146 Q 92 106 120 84 C 154 84, 212 192, 254 192 Q 286 192 316 170" fill="none" stroke="#0F766E" stroke-width="3.8"/>
    <!-- Key points -->
    <circle cx="64" cy="146" r="4" fill="#334155"/>
    <text x="60" y="138" font-size="11" font-weight="700" fill="#334155">a</text>
    <circle cx="120" cy="84" r="5" fill="#DC2626"/>
    <text x="114" y="75" font-size="11" font-weight="700" fill="#DC2626">b(峰)</text>
    <circle cx="188" cy="138" r="3.5" fill="#0F766E"/>
    <text x="195" y="136" font-size="11" fill="#0F766E">c</text>
    <circle cx="254" cy="192" r="5" fill="#15803D"/>
    <text x="261" y="188" font-size="11" font-weight="700" fill="#15803D">d(谷)</text>
    <circle cx="316" cy="170" r="4" fill="#334155"/>
    <text x="321" y="173" font-size="11" font-weight="700" fill="#334155">e</text>
    <!-- Vertical drop guides for b and d -->
    <line x1="120" y1="90" x2="120" y2="218" stroke="#DC2626" stroke-width="1.8" stroke-dasharray="4,3"/>
    <line x1="254" y1="197" x2="254" y2="218" stroke="#15803D" stroke-width="1.8" stroke-dasharray="4,3"/>
    <!-- X-axis labels (zero spoiler: no 6时/18时/清晨/傍晚) -->
    <text x="64" y="233" text-anchor="middle" font-size="11" fill="#475569">0h</text>
    <text x="120" y="233" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">b(最少)</text>
    <text x="188" y="233" text-anchor="middle" font-size="11" fill="#475569">12h</text>
    <text x="254" y="233" text-anchor="middle" font-size="11" font-weight="700" fill="#15803D">d(最多)</text>
    <text x="316" y="233" text-anchor="middle" font-size="11" fill="#475569">24h</text>
    <!-- Leaders to #4 (inflection), #5 (b moment), #6 (d moment) -->
    <text x="234" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">b、d两拐点生理关系</text>
    <line x1="126" y1="84" x2="168" y2="88" stroke="#0F766E" stroke-width="1.8" stroke-dasharray="4,3"/>
    <line x1="254" y1="186" x2="254" y2="112" stroke="#0F766E" stroke-width="1.8" stroke-dasharray="4,3"/>
    <line x1="120" y1="238" x2="120" y2="250" stroke="#DC2626" stroke-width="2"/>
    <line x1="254" y1="238" x2="254" y2="250" stroke="#15803D" stroke-width="2"/>
    <!-- Divider -->
    <line x1="352" y1="48" x2="352" y2="282" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5,5"/>
    <!-- Right panel: Paired bean-shaped guard cells & central pore (shifted left 22px for clean #3 clearance) -->
    <text x="466" y="62" text-anchor="middle" font-size="12.5" font-weight="700" fill="#15803D">叶片表皮气体门户结构</text>
    <!-- Left bean-shaped cell (outer thin wall + inner thick wall) -->
    <path d="M 446 112 C 400 118, 400 198, 446 204 C 432 180, 432 136, 446 112 Z" fill="#DCFCE7" stroke="#15803D" stroke-width="2.4"/>
    <path d="M 446 114 C 432 138, 432 178, 446 202" fill="none" stroke="#166534" stroke-width="5"/>
    <!-- Right bean-shaped cell -->
    <path d="M 458 112 C 504 118, 504 198, 458 204 C 472 180, 472 136, 458 112 Z" fill="#DCFCE7" stroke="#15803D" stroke-width="2.4"/>
    <path d="M 458 114 C 472 138, 472 178, 458 202" fill="none" stroke="#166534" stroke-width="5"/>
    <!-- Central open pore highlight -->
    <ellipse cx="452" cy="158" rx="11" ry="30" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.8" stroke-dasharray="4,3"/>
    <!-- Green photosynthetic ovals inside both cells -->
    <ellipse cx="423" cy="136" rx="6" ry="3.5" fill="#16A34A"/>
    <ellipse cx="419" cy="158" rx="6" ry="3.5" fill="#16A34A"/>
    <ellipse cx="423" cy="180" rx="6" ry="3.5" fill="#16A34A"/>
    <ellipse cx="481" cy="136" rx="6" ry="3.5" fill="#16A34A"/>
    <ellipse cx="485" cy="158" rx="6" ry="3.5" fill="#16A34A"/>
    <ellipse cx="481" cy="180" rx="6" ry="3.5" fill="#16A34A"/>
    <!-- Leaders to #1 (guard cell), #2 (pore), #3 (chloroplast) -->
    <line x1="418" y1="126" x2="414" y2="112" stroke="#15803D" stroke-width="2"/>
    <line x1="487" y1="158" x2="498" y2="158" stroke="#16A34A" stroke-width="2"/>
    <line x1="452" y1="190" x2="452" y2="220" stroke="#0284C7" stroke-width="2"/>
    <text x="466" y="278" text-anchor="middle" font-size="11.5" font-weight="700" fill="#475569">内壁厚外壁薄 · 吸水张开失水闭</text>
    <text x="20" y="304" font-size="12" fill="#64748B">看图回忆：右侧填写 ①–③ 表皮结构，左侧填写 ④ 拐点关系及 ⑤–⑥ 有机物最值时刻</text>
  </svg>`,

  bio_secondary_immune: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="初次免疫与二次免疫双峰曲线模式图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 初次免疫与二次免疫双峰曲线模式图</text>
    <!-- Axes -->
    <line x1="54" y1="232" x2="54" y2="54" stroke="#334155" stroke-width="2.5"/>
    <polygon points="54,47 49,57 59,57" fill="#334155"/>
    <line x1="54" y1="232" x2="564" y2="232" stroke="#334155" stroke-width="2.5"/>
    <polygon points="571,232 561,227 561,237" fill="#334155"/>
    <text x="60" y="51" font-size="11.5" font-weight="700" fill="#334155">纵轴物质</text>
    <text x="556" y="248" text-anchor="end" font-size="12" font-weight="700" fill="#334155">时间</text>
    <!-- Primary response shaded area & curve (slow, low, short) -->
    <path d="M 104 232 L 130 230 Q 160 176 184 176 Q 214 176 286 218 L 286 232 Z" fill="#CCFBF1" opacity="0.7"/>
    <path d="M 104 232 L 130 230 Q 160 176 184 176 Q 214 176 286 218" fill="none" stroke="#0F766E" stroke-width="3.5"/>
    <text x="184" y="166" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">初次：慢·少·短</text>
    <!-- Secondary response shaded area & curve (rapid, high, lasting) -->
    <path d="M 286 218 L 316 216 C 334 156, 354 66, 376 66 C 404 66, 446 108, 540 124 L 540 232 L 286 232 Z" fill="#FED7AA" opacity="0.55"/>
    <path d="M 286 218 L 316 216 C 334 156, 354 66, 376 66 C 404 66, 446 108, 540 124" fill="none" stroke="#EA580C" stroke-width="4"/>
    <!-- Two injection/exposure arrows -->
    <line x1="104" y1="254" x2="104" y2="236" stroke="#0F766E" stroke-width="3"/>
    <polygon points="104,232 98,242 110,242" fill="#0F766E"/>
    <text x="104" y="268" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0F766E">初次接触</text>
    <line x1="316" y1="254" x2="316" y2="236" stroke="#DC2626" stroke-width="3"/>
    <polygon points="316,232 310,242 322,242" fill="#DC2626"/>
    <text x="316" y="268" text-anchor="middle" font-size="11.5" font-weight="700" fill="#DC2626">再次接触相同刺激</text>
    <!-- Leaders for #1 (antigen), #2 (antibody), #3 (memory cell), #4 (fast & abundant) -->
    <line x1="104" y1="174" x2="104" y2="226" stroke="#0F766E" stroke-width="2" stroke-dasharray="4,3"/>
    <line x1="56" y1="80" x2="106" y2="80" stroke="#1D4ED8" stroke-width="2"/>
    <path d="M 266 210 Q 264 180 270 156" fill="none" stroke="#7C3AED" stroke-width="2.2" stroke-dasharray="4,3"/>
    <path d="M 288 156 Q 302 182 314 212" fill="none" stroke="#7C3AED" stroke-width="2.2"/>
    <polygon points="315,215 307,207 316,204" fill="#7C3AED"/>
    <text x="230" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#6D28D9">潜伏·速醒</text>
    <text x="468" y="52" text-anchor="middle" font-size="11" font-weight="700" fill="#C2410C">二次高峰核心特点</text>
    <line x1="382" y1="68" x2="424" y2="77" stroke="#EA580C" stroke-width="2"/>
    <!-- Bottom-right badge box for #5 (specific immunity) -->
    <rect x="404" y="150" width="170" height="72" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.2"/>
    <text x="489" y="168" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1E40AF">后天获得·专一免疫称：</text>
    <text x="20" y="304" font-size="12" fill="#64748B">看图回忆：依次填写 ① 外来刺激、② 纵轴蛋白、③ 潜伏细胞、④ 二次特点与 ⑤ 免疫类型</text>
  </svg>`,

  bio_species_relations: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="生物种间四大关系动态曲线识图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="28" font-size="16" font-weight="700" fill="#0F766E">八上生物 · 生物种间四大关系动态曲线识图</text>
    <!-- Panel A: Mutualism (top-left) -->
    <rect x="22" y="46" width="272" height="114" rx="10" fill="#ECFDF5" stroke="#059669" stroke-width="2.2"/>
    <text x="34" y="64" font-size="12" font-weight="700" fill="#065F46">A · 同升同降，互惠依赖</text>
    <line x1="40" y1="148" x2="40" y2="76" stroke="#475569" stroke-width="1.8"/>
    <line x1="40" y1="148" x2="180" y2="148" stroke="#475569" stroke-width="1.8"/>
    <path d="M 44 138 Q 76 112 104 94 Q 134 78 174 84" fill="none" stroke="#15803D" stroke-width="3"/>
    <path d="M 44 144 Q 76 122 104 106 Q 134 90 174 96" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-dasharray="5,3"/>
    <!-- Panel B: Predation (top-right, 2 hotspots: #2 relation, #3 prey solid line) -->
    <rect x="306" y="46" width="272" height="114" rx="10" fill="#FFFBEB" stroke="#D97706" stroke-width="2.2"/>
    <text x="318" y="64" font-size="12" font-weight="700" fill="#92400E">B · 错峰波浪，甲先增先减</text>
    <line x1="324" y1="148" x2="324" y2="76" stroke="#475569" stroke-width="1.8"/>
    <line x1="324" y1="148" x2="452" y2="148" stroke="#475569" stroke-width="1.8"/>
    <!-- Solid line Jia (leads peak/trough) -->
    <path d="M 328 124 Q 350 80 370 112 Q 390 144 410 100 Q 428 76 446 132" fill="none" stroke="#15803D" stroke-width="3"/>
    <!-- Dashed line Yi (lags peak/trough) -->
    <path d="M 328 136 Q 364 134 384 96 Q 404 94 424 134 Q 438 136 448 114" fill="none" stroke="#EA580C" stroke-width="2.6" stroke-dasharray="5,3"/>
    <text x="348" y="86" font-size="11" font-weight="700" fill="#15803D">甲</text>
    <text x="386" y="92" font-size="11" font-weight="700" fill="#EA580C">乙</text>
    <line x1="446" y1="132" x2="462" y2="138" stroke="#15803D" stroke-width="2"/>
    <!-- Panel C: Competition (bottom-left) -->
    <rect x="22" y="170" width="272" height="114" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.2"/>
    <text x="34" y="188" font-size="12" font-weight="700" fill="#1E40AF">C · 抢夺资源，此消彼长</text>
    <line x1="40" y1="272" x2="40" y2="200" stroke="#475569" stroke-width="1.8"/>
    <line x1="40" y1="272" x2="180" y2="272" stroke="#475569" stroke-width="1.8"/>
    <path d="M 44 258 Q 88 228 122 212 Q 150 206 174 206" fill="none" stroke="#2563EB" stroke-width="3"/>
    <path d="M 44 252 Q 86 226 116 244 Q 146 264 174 268" fill="none" stroke="#DC2626" stroke-width="2.6" stroke-dasharray="5,3"/>
    <!-- Panel D: Parasitism (bottom-right) -->
    <rect x="306" y="170" width="272" height="114" rx="10" fill="#FFF1F2" stroke="#E11D48" stroke-width="2.2"/>
    <text x="318" y="188" font-size="12" font-weight="700" fill="#9F1239">D · 一利一害，宿主不即死</text>
    <line x1="324" y1="272" x2="324" y2="200" stroke="#475569" stroke-width="1.8"/>
    <line x1="324" y1="272" x2="452" y2="272" stroke="#475569" stroke-width="1.8"/>
    <!-- Host gently declines but stays alive -->
    <path d="M 328 214 Q 382 222 446 238" fill="none" stroke="#475569" stroke-width="2.8"/>
    <!-- Parasite rises steadily -->
    <path d="M 328 264 Q 382 246 446 220" fill="none" stroke="#E11D48" stroke-width="3" stroke-dasharray="5,3"/>
    <text x="336" y="210" font-size="10.5" font-weight="700" fill="#475569">宿主</text>
    <text x="418" y="216" font-size="10.5" font-weight="700" fill="#E11D48">受益方</text>
    <text x="20" y="304" font-size="12" fill="#64748B">看图回忆：根据四格种群数量曲线走势，依次填写 ①②④⑤ 种间关系及 ③ 实线甲角色</text>
  </svg>`,
};
