/**
 * 《奶蛙异常区》全量暖纸细墨线纯矢量 SVG 图标库
 * 覆盖：4 把主武器 + 19 件独立造型搜打撤收藏品 + 4 件挂件 + 补给/门禁/战术图标 + 4 种异常体徽章
 * 统一规范：#231E16 细墨线描边 + 暖纸明快色块 + 高辨识剪影 + 严守奶蛙零眼白铁律
 */

const S = 'stroke="#231E16" stroke-linejoin="round" stroke-linecap="round"';

export const UI_ICONS = {
  // ===================== 4 把核心玩具武器 SVG =====================
  bubble_pistol: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M10 24 L7 34 L14 34 L16 24 Z" fill="#FFB608" ${S} stroke-width="2.2"/>
    <rect x="6" y="14" width="20" height="10" rx="4" fill="#00C8EA" ${S} stroke-width="2.2"/>
    <circle cx="16" cy="11" r="5.2" fill="#8BF3FF" ${S} stroke-width="2"/>
    <circle cx="14.5" cy="9.5" r="1.4" fill="#FBF7EC"/>
    <ellipse cx="27.5" cy="19" rx="3.4" ry="6.2" fill="#FBF7EC" ${S} stroke-width="2.1"/>
    <circle cx="34.5" cy="13.5" r="3" fill="#4CE8FF" ${S} stroke-width="1.8"/>
    <circle cx="35.5" cy="23.5" r="1.9" fill="#8BF3FF" ${S} stroke-width="1.5"/>
  </svg>`,

  mega_slap: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="16.5" y="24" width="7" height="11.5" rx="2.8" fill="#5B536E" ${S} stroke-width="2.2"/>
    <path d="M9 17 C9 9.5 13 5.5 20 5.5 C27 5.5 31 9.5 31 17 L29.5 24 C29.5 26 27.5 27.5 25 27.5 L15 27.5 C12.5 27.5 10.5 26 10.5 24 Z" fill="#FFB608" ${S} stroke-width="2.3"/>
    <ellipse cx="20" cy="18.5" rx="5.5" ry="4.5" fill="#F3E2C6"/>
    <path d="M14.5 11.5 V14.5 M20 9.5 V13.5 M25.5 11.5 V14.5" ${S} stroke-width="2"/>
    <path d="M4.5 10 L7.5 12 M35.5 10 L32.5 12" stroke="#D64538" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  glitch_beam: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="4.5" y="14.5" width="24" height="10" rx="4.2" fill="#E03E73" ${S} stroke-width="2.2"/>
    <rect x="11" y="13" width="4.5" height="13" rx="1.4" fill="#00D8F5" ${S} stroke-width="1.8"/>
    <rect x="19.5" y="13" width="4.5" height="13" rx="1.4" fill="#FFD166" ${S} stroke-width="1.8"/>
    <path d="M9 24.5 L8 31.5 L13.5 31.5 L14.5 24.5 Z" fill="#5A4D3C" ${S} stroke-width="2"/>
    <path d="M29 19.5 L36.5 12.5 M29 19.5 L37 19.5 M29 19.5 L36.5 26.5" stroke="#00C8EA" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="7.5" cy="19.5" r="2" fill="#231E16"/>
  </svg>`,

  lychee_mortar: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M8 23 L14 33 L20 33 L16 23 Z" fill="#7A573B" ${S} stroke-width="2.1"/>
    <rect x="6" y="12.5" width="22" height="12.5" rx="4.5" fill="#D64538" ${S} stroke-width="2.3"/>
    <rect x="12" y="12.5" width="4.8" height="12.5" fill="#F6C647" ${S} stroke-width="1.7"/>
    <circle cx="29" cy="18.7" r="5.5" fill="#C9342C" ${S} stroke-width="2.1"/>
    <circle cx="28" cy="17.5" r="1.3" fill="#FFD166"/>
    <circle cx="30.5" cy="20.2" r="1.2" fill="#FFD166"/>
    <path d="M33 13 L36.5 8.5 M35.5 14 L38 12" stroke="#F6C647" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="36" cy="8.5" r="2.2" fill="#FFD166" stroke="#D64538" stroke-width="1.2"/>
  </svg>`,

  // ===================== 19 件搜打撤独立手绘收藏品 SVG =====================
  // --- 普通 4 件 ---
  iced_coffee: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M24 5 L20 14" stroke="#1F9D6D" stroke-width="3" stroke-linecap="round"/>
    <path d="M11 13 H29 L26.5 34 H13.5 Z" fill="#E8F4F8" ${S} stroke-width="2.1"/>
    <path d="M12.2 21 H27.8 L26.3 33.5 H13.7 Z" fill="#8C593B"/>
    <rect x="14.5" y="16" width="5" height="5" rx="1" fill="#FBF7EC" ${S} stroke-width="1.4" transform="rotate(-10 17 18)"/>
    <rect x="20.5" y="17.5" width="4.8" height="4.8" rx="1" fill="#FBF7EC" ${S} stroke-width="1.4" transform="rotate(14 23 20)"/>
    <rect x="9.5" y="10.5" width="21" height="3.2" rx="1.4" fill="#FBF7EC" ${S} stroke-width="1.8"/>
  </svg>`,

  soggy_chips: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M10 8 L30 8 L28 13 L30 33 L10 33 L12 13 Z" fill="#E86A3B" ${S} stroke-width="2.1"/>
    <rect x="13" y="15" width="14" height="12" rx="2.5" fill="#FFF2C2" ${S} stroke-width="1.6"/>
    <path d="M15.5 23 Q18 18 20.5 22 Q23 18 24.5 23" fill="none" stroke="#D97B18" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M10 8 L13 10.5 L16 8 L20 10.5 L24 8 L27 10.5 L30 8" fill="none" ${S} stroke-width="1.6"/>
  </svg>`,

  old_coupon: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M5 12 H35 V17 A3 3 0 0 0 35 23 V28 H5 V23 A3 3 0 0 0 5 17 Z" fill="#F6D78B" ${S} stroke-width="2.1"/>
    <line x1="14" y1="12.5" x2="14" y2="27.5" stroke="#231E16" stroke-width="1.6" stroke-dasharray="2.5 2.5"/>
    <text x="24.5" y="22.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#B83C2E">-¥5</text>
  </svg>`,

  rubber_duck: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <ellipse cx="19" cy="27" rx="12" ry="7.5" fill="#FFD13B" ${S} stroke-width="2.1"/>
    <circle cx="25" cy="16" r="6.8" fill="#FFD13B" ${S} stroke-width="2.1"/>
    <ellipse cx="32.5" cy="17.2" rx="3.8" ry="2.2" fill="#F26B27" ${S} stroke-width="1.8"/>
    <circle cx="26.5" cy="14.8" r="1.5" fill="#231E16"/>
    <path d="M12 26 Q17 23 22 27" fill="none" ${S} stroke-width="1.8"/>
    <path d="M14 21 L17 22.5" stroke="#FBF7EC" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  // --- 精良 6 件 ---
  auto_bill: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M10 6 H30 V33 L26.5 30.5 L23.5 33 L20 30.5 L16.5 33 L13.5 30.5 L10 33 Z" fill="#FBF7EC" ${S} stroke-width="2.1"/>
    <line x1="14" y1="12" x2="26" y2="12" stroke="#2487B5" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="14" y1="17" x2="23" y2="17" stroke="#8C8272" stroke-width="2" stroke-linecap="round"/>
    <text x="20" y="26.5" text-anchor="middle" font-size="8.5" font-weight="900" fill="#D64538">¥998!</text>
  </svg>`,

  stuck_save: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M8 7 H27 L32 12 V33 H8 Z" fill="#3B82B6" ${S} stroke-width="2.2"/>
    <rect x="13" y="7" width="12" height="9" fill="#E8EEF2" ${S} stroke-width="1.8"/>
    <rect x="12" y="20" width="16" height="10" rx="1.5" fill="#FBF7EC" ${S} stroke-width="1.8"/>
    <rect x="13.5" y="23.5" width="12" height="3.2" rx="1" fill="#1F9D6D"/>
    <text x="20" y="22.8" text-anchor="middle" font-size="5.5" font-weight="900" fill="#231E16">99%</text>
  </svg>`,

  clicky_switch: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="9" y="19" width="22" height="13" rx="3" fill="#E6DFCE" ${S} stroke-width="2.1"/>
    <path d="M12 19 L14.5 11 H25.5 L28 19 Z" fill="#36B6E0" ${S} stroke-width="2.1"/>
    <path d="M20 4.5 V8.5 M11 7 L13.5 9.5 M29 7 L26.5 9.5" stroke="#D98E04" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="16.5" y1="15" x2="23.5" y2="15" stroke="#FBF7EC" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  neon_horn: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M10 17 L26 9 V29 L10 21 Z" fill="#2487B5" ${S} stroke-width="2.1"/>
    <rect x="6" y="16" width="6" height="6.5" rx="2" fill="#FFD166" ${S} stroke-width="2"/>
    <path d="M11 22.5 L10 31 H15 L15.5 23.5" fill="#E05B3D" ${S} stroke-width="2"/>
    <path d="M30 14.5 Q34 19 30 23.5 M33 11.5 Q38 19 33 26.5" fill="none" stroke="#E5A218" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  lychee_latte: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M11 14 H29 L26.5 34 H13.5 Z" fill="#FBF7EC" ${S} stroke-width="2.1"/>
    <path d="M12.3 22 H27.7 L26.2 33.4 H13.8 Z" fill="#A06744"/>
    <path d="M12 16.5 H28 L27.7 22 H12.3 Z" fill="#F4C7C3"/>
    <circle cx="24" cy="11.5" r="5" fill="#D94545" ${S} stroke-width="1.9"/>
    <path d="M19 8.5 Q14 6.5 13 11.5 Q17 12.5 19 8.5 Z" fill="#2FA36B" ${S} stroke-width="1.6"/>
    <circle cx="23" cy="10.5" r="1" fill="#FFD5D5"/>
    <circle cx="25.8" cy="12" r="1" fill="#FFD5D5"/>
  </svg>`,

  parking_ticket: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="8" y="6" width="24" height="28" rx="3" fill="#FFD857" ${S} stroke-width="2.2"/>
    <rect x="11" y="9.5" width="18" height="5" rx="1" fill="#D64538"/>
    <line x1="12" y1="19" x2="28" y2="19" ${S} stroke-width="2"/>
    <line x1="12" y1="23.5" x2="24" y2="23.5" ${S} stroke-width="2"/>
    <circle cx="25.5" cy="27.5" r="3.4" fill="none" stroke="#D64538" stroke-width="2"/>
  </svg>`,

  // --- 稀有 5 件 ---
  no_sclera_selfie: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="7" y="5" width="26" height="30" rx="2.5" fill="#FBF7EC" ${S} stroke-width="2.2"/>
    <rect x="10.5" y="8.5" width="19" height="17" rx="1.5" fill="#B9E7F2" ${S} stroke-width="1.6"/>
    <ellipse cx="20" cy="20" rx="7" ry="6.5" fill="#FFB608" ${S} stroke-width="1.6"/>
    <circle cx="17.2" cy="16.8" r="2.2" fill="#1BC173" ${S} stroke-width="1.2"/>
    <circle cx="22.8" cy="16.8" r="2.2" fill="#1BC173" ${S} stroke-width="1.2"/>
    <circle cx="17.2" cy="16.8" r="1.05" fill="#000000"/>
    <circle cx="22.8" cy="16.8" r="1.05" fill="#000000"/>
    <path d="M17.5 21 Q20 23 22.5 21" fill="none" ${S} stroke-width="1.4"/>
    <line x1="13" y1="30" x2="27" y2="30" stroke="#7D55D6" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  fps_fan: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="6" y="6" width="28" height="28" rx="6" fill="#7D55D6" ${S} stroke-width="2.2"/>
    <circle cx="20" cy="20" r="10.5" fill="#FBF7EC" ${S} stroke-width="1.9"/>
    <path d="M20 20 Q20 11 26 13 Q25 18 20 20 Z M20 20 Q29 20 27 26 Q22 25 20 20 Z M20 20 Q20 29 14 27 Q15 22 20 20 Z M20 20 Q11 20 13 14 Q18 15 20 20 Z" fill="#00C8EA" ${S} stroke-width="1.4"/>
    <circle cx="20" cy="20" r="3" fill="#FFD166" ${S} stroke-width="1.6"/>
  </svg>`,

  rebel_watch: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="16.5" y="4" width="7" height="4.5" rx="1.5" fill="#E5A218" ${S} stroke-width="1.8"/>
    <circle cx="20" cy="22" r="12.5" fill="#8C62E2" ${S} stroke-width="2.2"/>
    <circle cx="20" cy="22" r="9" fill="#FBF7EC" ${S} stroke-width="1.7"/>
    <path d="M20 15.5 V22 L15 24" fill="none" ${S} stroke-width="2.2"/>
    <path d="M12.5 11 A13 13 0 0 1 28 11" fill="none" stroke="#E5A218" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M12 11 L15.5 9.5 M12 11 L13.5 14" stroke="#E5A218" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  blind_box: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <polygon points="20,6 33,13 20,20 7,13" fill="#B592FF" ${S} stroke-width="2.1"/>
    <polygon points="7,13 20,20 20,34 7,27" fill="#7D55D6" ${S} stroke-width="2.1"/>
    <polygon points="33,13 20,20 20,34 33,27" fill="#633EB8" ${S} stroke-width="2.1"/>
    <text x="13.5" y="27" text-anchor="middle" font-size="11" font-weight="900" fill="#FFD166">?</text>
    <circle cx="26.5" cy="24" r="3.2" fill="#FFB608" ${S} stroke-width="1.4"/>
  </svg>`,

  imax_ticket: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="5" y="10" width="30" height="20" rx="3.5" fill="#7D55D6" ${S} stroke-width="2.2"/>
    <rect x="8.5" y="13.5" width="23" height="13" rx="1.8" fill="#FFF4D2" ${S} stroke-width="1.6"/>
    <text x="20" y="21.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#231E16">4F IMAX</text>
    <text x="20" y="25.5" text-anchor="middle" font-size="5" font-weight="800" fill="#D64538">VIP 00:00</text>
  </svg>`,

  // --- 传说大金 4 件 ---
  gold_keycap: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M6 31 L10 12 H30 L34 31 Z" fill="#E5A218" ${S} stroke-width="2.2"/>
    <rect x="11" y="11" width="18" height="14" rx="3" fill="#FFE07D" ${S} stroke-width="2"/>
    <text x="20" y="21" text-anchor="middle" font-size="8.5" font-weight="900" fill="#231E16">404</text>
    <path d="M20 3.5 L21.4 7.2 L25 8.5 L21.4 9.8 L20 13.5 L18.6 9.8 L15 8.5 L18.6 7.2 Z" fill="#FFF9DC" stroke="#D98E04" stroke-width="1.2"/>
  </svg>`,

  gold_noodle: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M12 6 L29 14 M15 4 L31 11.5" stroke="#8C5633" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M9 15 H31 L27.5 34 H12.5 Z" fill="#F2B824" ${S} stroke-width="2.2"/>
    <rect x="8" y="12.5" width="24" height="3.8" rx="1.6" fill="#FFE588" ${S} stroke-width="1.9"/>
    <path d="M13 23 Q16.5 19.5 20 23 Q23.5 26.5 27 23" fill="none" stroke="#B83C2E" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="20" cy="28.5" r="2.2" fill="#FFF4CF"/>
  </svg>`,

  read_stamp: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M16 14 C14 9 16.5 6 20 6 C23.5 6 26 9 24 14 L25 22 H15 Z" fill="#F2B824" ${S} stroke-width="2.1"/>
    <rect x="8" y="21.5" width="24" height="7" rx="2.2" fill="#FFE07D" ${S} stroke-width="2.1"/>
    <rect x="10" y="28.5" width="20" height="5" rx="1.4" fill="#C9342C" ${S} stroke-width="2"/>
    <circle cx="20" cy="10.5" r="2" fill="#1F9D6D"/>
  </svg>`,

  nianli_lion: `<svg class="ui-svg" viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="21" r="12.5" fill="#D6382E" ${S} stroke-width="2.2"/>
    <path d="M9 17 Q20 7 31 17" fill="none" stroke="#FFE07D" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="20" cy="8.5" r="3.4" fill="#FFD166" ${S} stroke-width="1.8"/>
    <circle cx="15" cy="20" r="3.4" fill="#FBF7EC" ${S} stroke-width="1.7"/>
    <circle cx="25" cy="20" r="3.4" fill="#FBF7EC" ${S} stroke-width="1.7"/>
    <circle cx="15.5" cy="20" r="1.5" fill="#231E16"/>
    <circle cx="24.5" cy="20" r="1.5" fill="#231E16"/>
    <path d="M13.5 27.5 Q20 31.5 26.5 27.5" fill="none" stroke="#FFE07D" stroke-width="3" stroke-linecap="round"/>
    <circle cx="11" cy="29" r="2.2" fill="#FFD166" ${S} stroke-width="1.4"/>
    <circle cx="29" cy="29" r="2.2" fill="#FFD166" ${S} stroke-width="1.4"/>
  </svg>`,

  // ===================== 4 件贩卖机挂件 SVG =====================
  speed_sticker: `<svg class="ui-svg" viewBox="0 0 32 32" aria-hidden="true">
    <rect x="4" y="6" width="24" height="20" rx="4" fill="#FFD166" ${S} stroke-width="2"/>
    <path d="M18 9 L11 17 H16 L14 24 L21 15 H16 Z" fill="#D64538" ${S} stroke-width="1.6"/>
  </svg>`,

  mosaic_cloak: `<svg class="ui-svg" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 5 L27 26 H5 Z" fill="#7D55D6" ${S} stroke-width="2"/>
    <rect x="13" y="13" width="4" height="4" fill="#00D8F5"/>
    <rect x="17" y="17" width="4" height="4" fill="#FBF7EC"/>
    <rect x="11" y="19" width="4" height="4" fill="#FFD166"/>
  </svg>`,

  quiet_headset: `<svg class="ui-svg" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M7 18 A9 9 0 0 1 25 18" fill="none" stroke="#231E16" stroke-width="3" stroke-linecap="round"/>
    <rect x="4.5" y="15" width="5.5" height="10" rx="2.5" fill="#1F9D6D" ${S} stroke-width="1.8"/>
    <rect x="22" y="15" width="5.5" height="10" rx="2.5" fill="#1F9D6D" ${S} stroke-width="1.8"/>
  </svg>`,

  magnet_pouch: `<svg class="ui-svg" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9 7 V17 A7 7 0 0 0 23 17 V7 H18.5 V17 A2.5 2.5 0 0 1 13.5 17 V7 Z" fill="#D64538" ${S} stroke-width="2"/>
    <rect x="9" y="7" width="4.5" height="4" fill="#E8EEF2" ${S} stroke-width="1.5"/>
    <rect x="18.5" y="7" width="4.5" height="4" fill="#E8EEF2" ${S} stroke-width="1.5"/>
  </svg>`,

  // ===================== 战术/补给/安全袋/地图/大招 SVG =====================
  soda: `<svg class="ui-svg" viewBox="0 0 28 28" aria-hidden="true">
    <rect x="7" y="6" width="14" height="18" rx="3.5" fill="#00C8EA" ${S} stroke-width="2"/>
    <path d="M7 12.5 H21" stroke="#FBF7EC" stroke-width="2.6"/>
    <rect x="10" y="3" width="8" height="3.2" rx="1.2" fill="#FFD166" ${S} stroke-width="1.7"/>
    <circle cx="14" cy="18" r="2.6" fill="#FBF7EC"/>
  </svg>`,

  mint: `<svg class="ui-svg" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M4 14 L8.5 9.5 V18.5 Z M24 14 L19.5 9.5 V18.5 Z" fill="#1F9D6D" ${S} stroke-width="1.9"/>
    <rect x="8" y="8" width="12" height="12" rx="4.5" fill="#2EE6A6" ${S} stroke-width="2"/>
    <circle cx="14" cy="14" r="2.7" fill="#FBF7EC"/>
  </svg>`,

  keycard: `<svg class="ui-svg" viewBox="0 0 28 28" aria-hidden="true">
    <rect x="3" y="6.5" width="22" height="15" rx="3" fill="#FFD166" ${S} stroke-width="2"/>
    <rect x="3" y="10" width="22" height="3.4" fill="#231E16"/>
    <rect x="6.5" y="15.5" width="6" height="3.5" rx="1" fill="#00C8EA" ${S} stroke-width="1.5"/>
  </svg>`,

  safe_pouch: `<svg class="ui-svg" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M14 3.5 L23.5 7.5 V14.5 C23.5 19.8 19.2 23.6 14 25 C8.8 23.6 4.5 19.8 4.5 14.5 V7.5 Z" fill="#FFB608" ${S} stroke-width="2.1"/>
    <ellipse cx="14" cy="15" rx="5.2" ry="4.5" fill="#F3E2C6"/>
  </svg>`,

  ultimate_slam: `<svg class="ui-svg" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 2.5 L19.8 10.2 L28.4 9.2 L22.6 16 L28.4 22.8 L19.8 21.8 L16 29.5 L12.2 21.8 L3.6 22.8 L9.4 16 L3.6 9.2 L12.2 10.2 Z" fill="#FFD166" ${S} stroke-width="2.1"/>
    <circle cx="16" cy="16" r="6" fill="#FFB608" ${S} stroke-width="1.9"/>
    <ellipse cx="16" cy="17.4" rx="3.6" ry="2.7" fill="#F3E2C6"/>
  </svg>`,

  tactical_map: `<svg class="ui-svg" viewBox="0 0 28 28" aria-hidden="true">
    <polygon points="3.5,6.5 10.5,4 17.5,6.5 24.5,4 24.5,21.5 17.5,24 10.5,21.5 3.5,24" fill="#FBF7EC" ${S} stroke-width="2"/>
    <line x1="10.5" y1="4.5" x2="10.5" y2="21.5" ${S} stroke-width="1.6"/>
    <line x1="17.5" y1="6.5" x2="17.5" y2="23.5" ${S} stroke-width="1.6"/>
    <circle cx="14" cy="13.5" r="2.6" fill="#D64538"/>
  </svg>`,

  // ===================== 4 种异常体图鉴徽章 SVG =====================
  popup: `<svg class="ui-svg" viewBox="0 0 36 36" aria-hidden="true">
    <rect x="5" y="7" width="26" height="23" rx="5" fill="#FF3B7F" ${S} stroke-width="2.4"/>
    <rect x="5" y="7" width="26" height="6" rx="3" fill="#A61D59" ${S} stroke-width="2"/>
    <rect x="9" y="16" width="18" height="10" rx="3" fill="#FBF7EC" ${S} stroke-width="2"/>
    <circle cx="14.5" cy="21" r="2" fill="#231E16"/>
    <circle cx="21.5" cy="21" r="2" fill="#231E16"/>
  </svg>`,

  lag: `<svg class="ui-svg" viewBox="0 0 36 36" aria-hidden="true">
    <ellipse cx="18" cy="21" rx="12" ry="10" fill="#8965F5" ${S} stroke-width="2.4"/>
    <rect x="9" y="7" width="6" height="6" rx="1.5" fill="#FBF7EC" ${S} stroke-width="2"/>
    <rect x="16.5" y="5" width="6" height="6" rx="1.5" fill="#00D8F5" ${S} stroke-width="2"/>
    <rect x="23" y="8" width="5" height="5" rx="1.5" fill="#FFD166" ${S} stroke-width="2"/>
    <circle cx="14.5" cy="21" r="2" fill="#231E16"/>
    <circle cx="21.5" cy="21" r="2" fill="#231E16"/>
  </svg>`,

  clock: `<svg class="ui-svg" viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="10.5" cy="9.5" r="4" fill="#FFD166" ${S} stroke-width="2.2"/>
    <circle cx="25.5" cy="9.5" r="4" fill="#FFD166" ${S} stroke-width="2.2"/>
    <circle cx="18" cy="20" r="11" fill="#FF8254" ${S} stroke-width="2.4"/>
    <circle cx="18" cy="20" r="7.5" fill="#FBF7EC" ${S} stroke-width="1.8"/>
    <path d="M18 15 V20 L22 21.5" fill="none" ${S} stroke-width="2.4"/>
  </svg>`,

  enforcer: `<svg class="ui-svg" viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="9.5" cy="8.5" r="4.5" fill="#FFD166" ${S} stroke-width="2.4"/>
    <circle cx="26.5" cy="8.5" r="4.5" fill="#FFD166" ${S} stroke-width="2.4"/>
    <circle cx="18" cy="20.5" r="12" fill="#D62839" ${S} stroke-width="2.5"/>
    <circle cx="18" cy="20.5" r="7.5" fill="#FFF0C4" ${S} stroke-width="2"/>
    <path d="M18 14.5 L19.8 18.2 L23.8 18.7 L20.9 21.5 L21.6 25.5 L18 23.6 L14.4 25.5 L15.1 21.5 L12.2 18.7 L16.2 18.2 Z" fill="#FFB608" ${S} stroke-width="1.4"/>
  </svg>`,

  shield: `<svg class="ui-svg" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M8 7 H28 V20 C28 26.5 23.2 30.5 18 32.5 C12.8 30.5 8 26.5 8 20 Z" fill="#4E667A" ${S} stroke-width="2.4"/>
    <rect x="11.5" y="11" width="13" height="5" rx="1.5" fill="#8BF3FF" ${S} stroke-width="1.7"/>
    <text x="18" y="24.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#FFD166">403</text>
  </svg>`,

  healer: `<svg class="ui-svg" viewBox="0 0 36 36" aria-hidden="true">
    <rect x="7" y="9" width="22" height="20" rx="6" fill="#1F9D6D" ${S} stroke-width="2.4"/>
    <rect x="15.5" y="13.5" width="5" height="11" rx="1.2" fill="#FBF7EC"/>
    <rect x="12.5" y="16.5" width="11" height="5" rx="1.2" fill="#FBF7EC"/>
    <circle cx="18" cy="5.5" r="2.8" fill="#FFD166" ${S} stroke-width="1.8"/>
    <line x1="18" y1="8.2" x2="18" y2="9.5" ${S} stroke-width="2"/>
  </svg>`,

  vest: `<svg class="ui-svg" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M8 4 L11 4 L14 8 L17 4 L20 4 L23 9 L21 24 H7 L5 9 Z" fill="#3B6E5C" ${S} stroke-width="2"/>
    <rect x="9.5" y="12.5" width="9" height="7" rx="1.5" fill="#FFD166" ${S} stroke-width="1.6"/>
  </svg>`,
};

export const HD_ART_IDS = new Set([
  'bubble_pistol',
  'mega_slap',
  'glitch_beam',
  'lychee_mortar',
  'gold_keycap',
  'gold_noodle',
  'read_stamp',
  'nianli_lion',
]);

export const ENEMY_HD_ART_IDS = new Set([
  'popup',
  'healer',
  'clock',
  'lag',
  'shield',
  'enforcer',
  'stitch_king',
]);

export function hasHdArt(id) {
  return HD_ART_IDS.has(id) || ENEMY_HD_ART_IDS.has(id);
}

export function getIconSvg(id, fallback = 'blind_box') {
  if (HD_ART_IDS.has(id)) {
    return `<img class="ui-art-img" src="./assets/art/${id}.webp" alt="" draggable="false" />`;
  }
  if (ENEMY_HD_ART_IDS.has(id)) {
    return `<img class="ui-art-img" src="./assets/art/enemy_${id}_idle.webp" alt="" draggable="false" />`;
  }
  return UI_ICONS[id] || UI_ICONS[fallback] || '';
}
