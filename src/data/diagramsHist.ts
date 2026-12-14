/**
 * Clean, high-contrast, myopia-friendly interactive vector SVG diagrams
 * for Grade 8A Chinese History (2025/2026 New PEP Curriculum + Tianjin Open-Book Exam).
 *
 * Contract:
 * - Uniform viewBox="0 0 600 320" and warm paper background #FFFDF9
 * - Strictly ZERO answer spoiler inside any <text>...</text> element
 * - Estimated text right-edge <= 575px and bottom hint font-size="12"
 * - Numbered occlusion pills are overlaid dynamically at (xPct, yPct) with generous spacing
 */
export const HISTORY_OCCLUSION_SVGS: Record<string, string> = {
  hist_treaties_ladder: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="近代四大不平等条约沉沦阶梯图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="26" font-size="16" font-weight="700" fill="#9A3412">八上历史 · 近代四大不平等条约沉沦阶梯（1842–1901）</text>
    <!-- Descending guide connectors -->
    <path d="M 154 96 L 160 96 L 160 120" fill="none" stroke="#DC2626" stroke-width="3"/>
    <path d="M 292 134 L 298 134 L 298 158" fill="none" stroke="#DC2626" stroke-width="3"/>
    <path d="M 430 172 L 436 172 L 436 196" fill="none" stroke="#DC2626" stroke-width="3"/>
    <!-- Step 1: 1842 -->
    <rect x="22" y="44" width="132" height="86" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="88" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">1842 · 割香港岛</text>
    <text x="88" y="121" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">五口通商 · 开始沦为</text>
    <!-- Step 2: 1860 -->
    <rect x="160" y="82" width="132" height="86" rx="10" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5"/>
    <text x="226" y="99" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">1860 · 增开天津商埠</text>
    <text x="226" y="159" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">割九龙司 · 进一步加深</text>
    <!-- Step 3: 1895 -->
    <rect x="298" y="120" width="132" height="86" rx="10" fill="#FECACA" stroke="#DC2626" stroke-width="2.5"/>
    <text x="364" y="137" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">1895 · 允许开设工厂</text>
    <text x="364" y="197" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">割台湾 · 大大加深</text>
    <!-- Step 4: 1901 -->
    <rect x="436" y="158" width="136" height="86" rx="10" fill="#FCA5A5" stroke="#991B1B" stroke-width="3"/>
    <text x="504" y="175" text-anchor="middle" font-size="11" font-weight="700" fill="#7F1D1D">1901 · 严禁反帝</text>
    <text x="504" y="235" text-anchor="middle" font-size="10" font-weight="700" fill="#7F1D1D">赔4.5亿两 · 无割地</text>
    <!-- Arrow from Step 4 to Abyss summary -->
    <path d="M 436 226 Q 370 250 308 242" fill="none" stroke="#991B1B" stroke-width="3" stroke-dasharray="6,4"/>
    <polygon points="300,240 313,234 311,248" fill="#991B1B"/>
    <!-- Abyss Callout (#5) -->
    <rect x="22" y="186" width="276" height="90" rx="10" fill="#FEE2E2" stroke="#991B1B" stroke-width="2.5" stroke-dasharray="6,3"/>
    <text x="160" y="205" text-anchor="middle" font-size="11" font-weight="700" fill="#7F1D1D">沉沦终局：清政府沦为“洋人的朝廷”</text>
    <text x="160" y="268" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">半殖民地半封建社会深渊程度（填4字）</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图定位：①–④依次填四大条约名，⑤填1901年最终沦陷程度（4字）</text>
  </svg>`,

  hist_modernization_steps: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="中国近代化探索四层上升阶梯图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="26" font-size="16" font-weight="700" fill="#9A3412">八上历史 · 中国近代化探索四层上升阶梯（器物→制度→思想）</text>
    <!-- Ascending progression arrow -->
    <path d="M 42 146 Q 168 68 386 50" fill="none" stroke="#0F766E" stroke-width="3.5" stroke-dasharray="7,4"/>
    <polygon points="396,49 381,43 383,57" fill="#0F766E"/>
    <text x="172" y="72" text-anchor="middle" font-size="12" font-weight="700" fill="#0F766E">由表及里 · 层层深入</text>
    <!-- Step 1: Technology -->
    <rect x="22" y="168" width="132" height="106" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="88" y="185" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">第一层 · 器物技术</text>
    <text x="88" y="252" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">自强求富 · 地主自救</text>
    <text x="88" y="266" text-anchor="middle" font-size="9.5" fill="#92400E">19世纪60–90年代</text>
    <!-- Step 2: Constitutional Monarchy -->
    <rect x="160" y="130" width="132" height="106" rx="10" fill="#CCFBF1" stroke="#0F766E" stroke-width="2.5"/>
    <text x="226" y="147" text-anchor="middle" font-size="11" font-weight="700" fill="#115E59">第二层① · 政治制度</text>
    <text x="226" y="214" text-anchor="middle" font-size="10" font-weight="700" fill="#115E59">君主立宪 · 公车上书</text>
    <text x="226" y="228" text-anchor="middle" font-size="9.5" fill="#115E59">1898 · 康梁严复</text>
    <!-- Step 3: Democratic Republic -->
    <rect x="298" y="92" width="132" height="106" rx="10" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
    <text x="364" y="109" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A8A">第二层② · 政治制度</text>
    <text x="364" y="176" text-anchor="middle" font-size="10" font-weight="700" fill="#1E3A8A">三民主义 · 共和体制</text>
    <text x="364" y="190" text-anchor="middle" font-size="9.5" fill="#1E3A8A">1911 · 孙中山终结帝制</text>
    <!-- Step 4: Thought & Culture -->
    <rect x="436" y="54" width="138" height="106" rx="10" fill="#EDE9FE" stroke="#7C3AED" stroke-width="2.5"/>
    <text x="505" y="71" text-anchor="middle" font-size="11" font-weight="700" fill="#5B21B6">第三层 · 思想文化</text>
    <text x="505" y="138" text-anchor="middle" font-size="10" font-weight="700" fill="#5B21B6">陈独秀 · 《新青年》</text>
    <text x="505" y="152" text-anchor="middle" font-size="9.5" fill="#5B21B6">1915 · 北大 · 白话文</text>
    <!-- Connector from Step 4 to Slogan Box -->
    <line x1="505" y1="160" x2="505" y2="198" stroke="#7C3AED" stroke-width="3" stroke-dasharray="5,3"/>
    <polygon points="505,204 499,192 511,192" fill="#7C3AED"/>
    <!-- Slogan Callout (#5) -->
    <rect x="316" y="206" width="258" height="72" rx="10" fill="#F5F3FF" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="6,3"/>
    <text x="445" y="223" text-anchor="middle" font-size="11" font-weight="700" fill="#5B21B6">1915年思想革新两面大旗（德/赛先生）</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图定位：①–④依次填四大探索事件名，⑤填1915年思想革新两大核心口号</text>
  </svg>`,

  hist_tianjin_modern: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="天津近代史开卷地标全景示意图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="26" font-size="16" font-weight="700" fill="#9A3412">天津乡土 · “一座天津城，半部近代史”开卷地标全景图</text>
    <!-- Map backdrop -->
    <rect x="22" y="44" width="556" height="236" rx="10" fill="#FEFCE8" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Bohai Bay right-bottom corner -->
    <path d="M 578 144 Q 520 156 502 228 Q 496 256 490 280 L 578 280 Z" fill="#BAE6FD" stroke="#0284C7" stroke-width="2"/>
    <text x="550" y="171" text-anchor="middle" font-size="11" font-weight="700" fill="#0369A1">渤海湾</text>
    <!-- Haihe River flowing NW to SE -->
    <path d="M 30 154 Q 180 156 300 166 Q 422 178 524 218" fill="none" stroke="#38BDF8" stroke-width="7" opacity="0.7"/>
    <text x="298" y="216" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">海河航道</text>
    <!-- Landmark #3: Top-Left 1900 -->
    <rect x="32" y="54" width="176" height="86" rx="9" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="120" y="70" text-anchor="middle" font-size="10.5" font-weight="700" fill="#991B1B">1900 · 吕祖堂/老龙头/紫竹林</text>
    <text x="120" y="133" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">“扶清灭洋”抗击八国联军</text>
    <!-- Landmark #5: Top-Right 1949 -->
    <rect x="386" y="54" width="182" height="86" rx="9" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="477" y="70" text-anchor="middle" font-size="10.5" font-weight="700" fill="#166534">1949.1.15 · 29小时解放天津</text>
    <text x="477" y="133" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">随后北平和平解放 · 华北全境</text>
    <!-- Landmark #2: Center 1860 -->
    <rect x="218" y="122" width="160" height="80" rx="9" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="298" y="138" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400E">1860 · 增开天津为商埠</text>
    <text x="298" y="196" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">近代商埠与租界转型</text>
    <!-- Landmark #4: Bottom-Left Enlightenment -->
    <rect x="32" y="186" width="180" height="86" rx="9" fill="#EDE9FE" stroke="#7C3AED" stroke-width="2.5"/>
    <text x="122" y="203" text-anchor="middle" font-size="10.5" font-weight="700" fill="#5B21B6">津门启蒙 · 《国闻报》《天演论》</text>
    <text x="122" y="263" text-anchor="middle" font-size="10" font-weight="700" fill="#5B21B6">联动张伯苓南开 · 侯德榜碱厂</text>
    <!-- Landmark #1: Bottom-Right Coastal Fort -->
    <rect x="386" y="186" width="182" height="86" rx="9" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
    <text x="477" y="203" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1E3A8A">渤海海防门户 · 1901被拆毁</text>
    <text x="477" y="263" text-anchor="middle" font-size="10" font-weight="700" fill="#1E3A8A">1858/1860/1900血战抗敌</text>
    <text x="20" y="302" font-size="12" fill="#64748B">天津乡土开卷：①海防炮台、②开埠条约、③1900民间运动、④维新译者、⑤解放战役</text>
  </svg>`,

  hist_long_march: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="井冈山道路与红军长征转折路线图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="26" font-size="16" font-weight="700" fill="#991B1B">八上历史 · 农村革命道路与红军长征生死转折路线图</text>
    <!-- Parchment map frame -->
    <rect x="20" y="44" width="560" height="236" rx="10" fill="#FFF7ED" stroke="#FDBA74" stroke-width="2"/>
    <!-- Pre-march path: #1 -> #2 -> #3 -->
    <path d="M 498 92 L 408 160 L 492 240" fill="none" stroke="#EA580C" stroke-width="3.5" stroke-dasharray="6,4"/>
    <!-- Main Long March crimson route: #3 -> Xiangjiang -> #4 -> Jinsha -> #5 -> Snow/Grass -> #6 -->
    <path d="M 492 240 Q 400 264 288 242 Q 194 242 114 180 Q 86 126 198 84" fill="none" stroke="#DC2626" stroke-width="5"/>
    <polygon points="208,82 192,76 195,90" fill="#DC2626"/>
    <!-- Key route markers (non-spoiler) -->
    <circle cx="388" cy="252" r="4.5" fill="#991B1B"/>
    <text x="388" y="271" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">血战湘江</text>
    <circle cx="182" cy="222" r="4.5" fill="#991B1B"/>
    <text x="136" y="272" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">四渡赤水→巧渡金沙江</text>
    <text x="78" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#0F766E">爬雪山过草地</text>
    <circle cx="312" cy="96" r="4.5" fill="#15803D"/>
    <text x="322" y="114" text-anchor="middle" font-size="10" font-weight="700" fill="#15803D">1935.10 陕北吴起镇</text>
    <!-- Hotspot #1 anchor -->
    <text x="498" y="64" text-anchor="middle" font-size="10.5" font-weight="700" fill="#9A3412">1927.8.1 · 武装第一枪</text>
    <!-- Hotspot #2 anchor -->
    <text x="408" y="134" text-anchor="middle" font-size="10.5" font-weight="700" fill="#9A3412">1927.10 · 农村包围城市</text>
    <!-- Hotspot #3 anchor -->
    <text x="492" y="214" text-anchor="middle" font-size="10.5" font-weight="700" fill="#991B1B">1934.10 · 长征出发地</text>
    <!-- Hotspot #4 anchor (Star) -->
    <text x="288" y="208" text-anchor="middle" font-size="10.5" font-weight="700" fill="#B91C1C">1935.1 ★ 生死攸关转折</text>
    <!-- Hotspot #5 anchor -->
    <text x="114" y="212" text-anchor="middle" font-size="10.5" font-weight="700" fill="#991B1B">大渡河铁索桥激战</text>
    <!-- Hotspot #6 anchor (Star) -->
    <text x="218" y="60" text-anchor="middle" font-size="10.5" font-weight="700" fill="#166534">1936.10 ★ 三大主力胜利结束</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图定位：①武装第一枪、②农村根据地、③出发地、④转折会议、⑤铁索桥、⑥胜利结束</text>
  </svg>`,

  hist_anti_japan_14y: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="十四年抗战双战场时空图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="26" font-size="16" font-weight="700" fill="#991B1B">八上历史 · 十四年抗战双战场时空联动图（1931–1945）</text>
    <!-- Flow arrows Row 1 -->
    <line x1="196" y1="102" x2="208" y2="102" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="212,102 203,97 203,107" fill="#DC2626"/>
    <line x1="386" y1="102" x2="398" y2="102" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="402,102 393,97 393,107" fill="#DC2626"/>
    <!-- Connector from Row 1 to Row 2 -->
    <path d="M 489 148 L 489 158 L 109 158 L 109 166" fill="none" stroke="#991B1B" stroke-width="2.5" stroke-dasharray="5,3"/>
    <line x1="299" y1="158" x2="299" y2="166" stroke="#991B1B" stroke-width="2.5" stroke-dasharray="5,3"/>
    <!-- Row 1 Card #1: 1931 -->
    <rect x="22" y="48" width="174" height="98" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="109" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">1931.9.18 · 沈阳东北</text>
    <text x="109" y="137" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">十四年局部抗战起点</text>
    <!-- Row 1 Card #2: 1936 -->
    <rect x="212" y="48" width="174" height="98" rx="10" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5"/>
    <text x="299" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">1936.12.12 · 张杨兵谏</text>
    <text x="299" y="137" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">统一战线初步形成</text>
    <!-- Row 1 Card #3: 1937 -->
    <rect x="402" y="48" width="174" height="98" rx="10" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="489" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">1937.7.7 · 卢沟桥烽火</text>
    <text x="489" y="137" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">全民族抗战开始</text>
    <!-- Flow arrows Row 2 -->
    <line x1="196" y1="222" x2="208" y2="222" stroke="#0F766E" stroke-width="3"/>
    <line x1="386" y1="222" x2="398" y2="222" stroke="#15803D" stroke-width="3.5"/>
    <polygon points="402,222 393,217 393,227" fill="#15803D"/>
    <!-- Row 2 Card #4: Frontline -->
    <rect x="22" y="168" width="174" height="106" rx="10" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
    <text x="109" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A8A">正面战场 · 1938李宗仁</text>
    <text x="109" y="259" text-anchor="middle" font-size="10" font-weight="700" fill="#1E3A8A">正面最大胜仗 · 配武汉会战</text>
    <!-- Row 2 Card #5: Behind Enemy Lines -->
    <rect x="212" y="168" width="174" height="106" rx="10" fill="#CCFBF1" stroke="#0F766E" stroke-width="2.5"/>
    <text x="299" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#115E59">敌后战场 · 1940彭德怀</text>
    <text x="299" y="259" text-anchor="middle" font-size="10" font-weight="700" fill="#115E59">破袭交通线 · 配1937平型关</text>
    <!-- Row 2 Card #6: 1945 Victory -->
    <rect x="402" y="168" width="174" height="106" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="489" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">1945.8.15 · 中共七大后</text>
    <text x="489" y="259" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">首次完全胜利 · 台湾回归</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图定位：①局部起点、②初步形成、③全民族起点、④正面胜仗、⑤敌后破袭、⑥1945结局</text>
  </svg>`,

  hist_liberation_war: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="人民解放战争三大战役与渡江示意图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="26" font-size="16" font-weight="700" fill="#991B1B">八上历史 · 人民解放战争战略进程与决战态势图（1945–1949）</text>
    <!-- Flow arrows Row 1 -->
    <line x1="196" y1="102" x2="208" y2="102" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="212,102 203,97 203,107" fill="#DC2626"/>
    <line x1="386" y1="102" x2="398" y2="102" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="402,102 393,97 393,107" fill="#DC2626"/>
    <!-- Connector from Row 1 to Row 2 -->
    <path d="M 489 148 L 489 158 L 109 158 L 109 166" fill="none" stroke="#991B1B" stroke-width="2.5" stroke-dasharray="5,3"/>
    <!-- Row 1 Card #1: 1945 Negotiation -->
    <rect x="22" y="48" width="174" height="98" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="109" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">1945.8–10 · 赴渝签协定</text>
    <text x="109" y="137" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">争取和平 · 随后挑起内战</text>
    <!-- Row 1 Card #2: 1947 Strategic Offensive -->
    <rect x="212" y="48" width="174" height="98" rx="10" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5"/>
    <text x="299" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">1947夏 · 刘邓大军千里直插</text>
    <text x="299" y="137" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">揭开战略进攻序幕</text>
    <!-- Row 1 Card #3: Northeast Decisive Battle -->
    <rect x="402" y="48" width="174" height="98" rx="10" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="489" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">1948.9–11 · 关门打狗</text>
    <text x="489" y="137" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">解放东北全境 · 决战首胜</text>
    <!-- Flow arrows Row 2 -->
    <line x1="196" y1="222" x2="208" y2="222" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="212,222 203,217 203,227" fill="#DC2626"/>
    <line x1="386" y1="222" x2="398" y2="222" stroke="#15803D" stroke-width="3.5"/>
    <polygon points="402,222 393,217 393,227" fill="#15803D"/>
    <!-- Row 2 Card #4: Huaihai -->
    <rect x="22" y="168" width="174" height="106" rx="10" fill="#FEE2E2" stroke="#DC2626" stroke-width="2.5"/>
    <text x="109" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">1948.11–49.1 · 小推车支前</text>
    <text x="109" y="259" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">解放长江中下游以北</text>
    <!-- Row 2 Card #5: Pingjin -->
    <rect x="212" y="168" width="174" height="106" rx="10" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
    <text x="299" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A8A">1948.11–49.1 · 先打两头</text>
    <text x="299" y="259" text-anchor="middle" font-size="10" font-weight="700" fill="#1E3A8A">解放天津 · 和平解放北平</text>
    <!-- Row 2 Card #6: Yangtze Crossing -->
    <rect x="402" y="168" width="174" height="106" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="489" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">1949.4.23 · 百万雄师过江</text>
    <path d="M 414 245 Q 452 239 489 245 T 564 245" fill="none" stroke="#38BDF8" stroke-width="3"/>
    <text x="489" y="263" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">占领南京 · 反动统治覆灭</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图定位：①1945和平谈判、②战略进攻序幕、③–⑤三大决战战役、⑥1949横渡长江</text>
  </svg>`,

  hist_modern_timeline: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" role="img" aria-label="中国近代史1840至1949全景主轴图">
    <rect width="600" height="320" fill="#FFFDF9" rx="12"/>
    <text x="20" y="26" font-size="16" font-weight="700" fill="#9A3412">八上历史 · 中国近代史全景主轴（1840–1949）</text>
    <!-- Row 1: Old Democratic Era -->
    <line x1="196" y1="98" x2="208" y2="98" stroke="#D97706" stroke-width="3.5"/>
    <polygon points="212,98 203,93 203,103" fill="#D97706"/>
    <line x1="386" y1="98" x2="398" y2="98" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="402,98 393,93 393,103" fill="#DC2626"/>
    <!-- Card #1: 1840 -->
    <rect x="22" y="46" width="174" height="96" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
    <text x="109" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">1840–1842 · 近代史开端</text>
    <text x="109" y="133" text-anchor="middle" font-size="10" font-weight="700" fill="#92400E">旧民主起点 · 开始沦为</text>
    <!-- Card #2: 1898/1911 -->
    <rect x="212" y="46" width="174" height="96" rx="10" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5"/>
    <text x="299" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#9A3412">1911 · 继1898维新再探制度</text>
    <text x="299" y="133" text-anchor="middle" font-size="10" font-weight="700" fill="#9A3412">终结两千多年君主专制</text>
    <!-- Card #3: 1919 Pivot -->
    <rect x="402" y="46" width="174" height="96" rx="10" fill="#FEE2E2" stroke="#DC2626" stroke-width="3"/>
    <text x="489" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">1919.5.4 · 工人阶级登舞台</text>
    <text x="489" y="133" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">新民主主义革命开端</text>
    <!-- Center Watershed Bar -->
    <rect x="22" y="148" width="554" height="20" rx="10" fill="#991B1B"/>
    <text x="299" y="162" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFFFFF">1919 历史分水岭：上排旧民主主义革命 ➔ 下排新民主主义革命（无产阶级领导）</text>
    <!-- Row 2: New Democratic Era -->
    <line x1="196" y1="226" x2="208" y2="226" stroke="#DC2626" stroke-width="3.5"/>
    <polygon points="212,226 203,221 203,231" fill="#DC2626"/>
    <line x1="386" y1="226" x2="398" y2="226" stroke="#15803D" stroke-width="3.5"/>
    <polygon points="402,226 393,221 393,231" fill="#15803D"/>
    <!-- Card #4: 1921 -->
    <rect x="22" y="174" width="174" height="100" rx="10" fill="#FEE2E2" stroke="#B91C1C" stroke-width="2.5"/>
    <text x="109" y="192" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">1921.7 · 石库门到南湖红船</text>
    <text x="109" y="264" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">开天辟地 · 革命面貌焕然一新</text>
    <!-- Card #5: 1931-1945 -->
    <rect x="212" y="174" width="174" height="100" rx="10" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
    <text x="299" y="192" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A8A">1931–1945 · 十四年全民族</text>
    <text x="299" y="264" text-anchor="middle" font-size="10" font-weight="700" fill="#1E3A8A">反外敌入侵首次完全胜利</text>
    <!-- Card #6: 1949 -->
    <rect x="402" y="174" width="174" height="100" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
    <text x="489" y="192" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">1949.4.23 · 百万雄师过江</text>
    <text x="489" y="264" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">国民党大陆反动统治覆灭</text>
    <text x="20" y="302" font-size="12" fill="#64748B">看图定位：串联1840–1949中国近代史全景六大里程碑（先分旧/新民主两段！）</text>
  </svg>`,
};
