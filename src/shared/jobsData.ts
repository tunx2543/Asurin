import type { JobDef, JobId } from './types';

// ข้อมูล 22 สายอาชีพ ดวงจิตแห่งอาชีพ และทำเนียบสกิลจริงทั้งหมดจาก https://asura-wiki.online/jobs
export const JOB_ORDER: JobId[] = [
  "cadet",
  "fighter",
  "ranger",
  "caster",
  "berserker",
  "paladin",
  "blademaster",
  "assassin",
  "sharpshooter",
  "treasurehunter",
  "wizard",
  "cleric",
  "warlock",
  "centurion",
  "apprentice",
  "warrior",
  "magician",
  "warlord",
  "champion",
  "oracle",
  "necrolyte",
  "shaman"
];

export const JOBS: Record<JobId, JobDef> = {
  "cadet": {
    "id": "cadet",
    "race": "human",
    "tier": "T0",
    "minLevel": 1,
    "requiredJobs": [],
    "name": "นักรบฝึกหัด",
    "nameEn": "Cadet",
    "title": "นักรบฝึกหัด (Cadet)",
    "roleSummary": "คาเดท อาชีพเริ่มต้นของเผ่ามนุษย์",
    "weapons": [
      "ดาบ"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_cadet.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_cadet_b.png",
    "accentColor": "#f59e0b",
    "cloakColor": "#475569",
    "baseStats": {
      "str": 8,
      "agi": 7,
      "vit": 8,
      "int": 6,
      "dex": 7
    },
    "attackRange": 64,
    "isMagicBasic": false,
    "starterWeaponId": "wp_iron_sword",
    "spiritName": "ดวงจิตแห่งคาเดท",
    "spiritSkillName": null,
    "spiritBonus": {
      "hpMax": 1000,
      "mpMax": 600,
      "atk": 10,
      "matk": 10,
      "hit": 10,
      "flee": 10,
      "critPct": 1.5,
      "critDmgPct": 5,
      "def": 20,
      "mdef": 10
    },
    "skills": [
      {
        "id": "cadet_1003",
        "wikiId": 1003,
        "slotIndex": 0,
        "name": "เกร็งแขนฟาด",
        "nameEn": "เกร็งแขนฟาด",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 15 หน่วย · ระยะ (ช่อง): 2 · จำนวนเป้า [1]: 4",
        "mpCost": 12,
        "cooldownMs": 2800,
        "range": 95,
        "aoeRadius": 45,
        "multiplier": 1.65,
        "isMagic": false,
        "kind": "damage",
        "color": "#f59e0b",
        "vfxStyle": "slash",
        "asuraEffectName": "power_strike"
      },
      {
        "id": "cadet_1026",
        "wikiId": 1026,
        "slotIndex": 1,
        "name": "ปาหิน",
        "nameEn": "ปาหิน",
        "description": "หยิบหินมาโจมตีแบบลด HP โดยตรงใส่เป้าหมาย · ระยะ (ช่อง): 16 · ฟื้นฟู HP: -5",
        "mpCost": 8,
        "cooldownMs": 2000,
        "range": 210,
        "aoeRadius": 40,
        "multiplier": 1.45,
        "isMagic": false,
        "kind": "damage",
        "color": "#a8a29e",
        "vfxStyle": "rock_throw",
        "asuraEffectName": "rock",
        "element": "ธาตุดิน"
      },
      {
        "id": "cadet_1000",
        "wikiId": 1000,
        "slotIndex": 2,
        "name": "โกยแน่บ",
        "nameEn": "โกยแน่บ",
        "description": "เพิ่มความเร็วในการเคลื่อนที่ ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · บัฟตัวเอง: โกย: 10 วิ",
        "mpCost": 8,
        "cooldownMs": 12000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.15,
        "isMagic": false,
        "kind": "buff",
        "color": "#38bdf8",
        "vfxStyle": "buff_speed",
        "asuraEffectName": "treasurehunter_hispeed",
        "buffProfile": "speed",
        "durationMs": 16000
      },
      {
        "id": "cadet_1001",
        "wikiId": 1001,
        "slotIndex": 3,
        "name": "สู้ยิบตา",
        "nameEn": "สู้ยิบตา",
        "description": "เพิ่มความเร็วในการโจมตี ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · ใช้ HP: 1 (+ ตาม HP สูงสุด) · บัฟตัวเอง: สู้ยิบตา: 30 วิ",
        "mpCost": 8,
        "cooldownMs": 12000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.15,
        "isMagic": false,
        "kind": "buff",
        "color": "#ef4444",
        "vfxStyle": "buff_aspd",
        "asuraEffectName": "zest_power",
        "buffProfile": "aspd",
        "durationMs": 16000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_1000",
        "name": "โกยแน่บ",
        "meta": "max 1 · เดี่ยว",
        "description": "เพิ่มความเร็วในการเคลื่อนที่ ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · บัฟตัวเอง: โกย: 10 วิ"
      },
      {
        "id": "sk_1001",
        "name": "สู้ยิบตา",
        "meta": "max 1 · เดี่ยว",
        "description": "เพิ่มความเร็วในการโจมตี ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · ใช้ HP: 1 (+ ตาม HP สูงสุด) · บัฟตัวเอง: สู้ยิบตา: 30 วิ"
      },
      {
        "id": "sk_1003",
        "name": "เกร็งแขนฟาด",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 15 หน่วย · ระยะ (ช่อง): 2 · จำนวนเป้า [1]: 4"
      },
      {
        "id": "sk_1026",
        "name": "ปาหิน",
        "meta": "max 1 · โจมตีเดี่ยว",
        "description": "หยิบหินมาโจมตีแบบลด HP โดยตรงใส่เป้าหมาย · ระยะ (ช่อง): 16 · ฟื้นฟู HP: -5"
      },
      {
        "id": "sk_10117",
        "name": "ฝึกพลังเวท",
        "meta": "max 1 · —",
        "description": "ทักษะพิเศษที่เซรีนมอบให้เพื่อใช้ในการขอใบรับรองจากแคสเตอร์ผู้ทรงความรู้ 5 ท่าน · พลังทำลาย 100 กับศัตรูใกล้ตาย"
      }
    ]
  },
  "fighter": {
    "id": "fighter",
    "race": "human",
    "tier": "T1",
    "minLevel": 21,
    "requiredJobs": [
      "cadet"
    ],
    "name": "ไฟเตอร์",
    "nameEn": "Fighter",
    "title": "ไฟเตอร์ (Fighter)",
    "roleSummary": "ไฟเตอร์ นักสู้ผู้กล้าหาญ",
    "weapons": [
      "ดาบ",
      "ขวาน",
      "หอก"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_fighter.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_fighter_b.png",
    "accentColor": "#ef4444",
    "cloakColor": "#991b1b",
    "baseStats": {
      "str": 14,
      "agi": 8,
      "vit": 13,
      "int": 4,
      "dex": 9
    },
    "attackRange": 72,
    "isMagicBasic": false,
    "starterWeaponId": "wp_iron_sword",
    "spiritName": "ดวงจิตแห่งไฟเตอร์",
    "spiritSkillName": null,
    "spiritBonus": {
      "hpMax": 500,
      "mpMax": 300,
      "atk": 10,
      "matk": 10,
      "hit": 40,
      "flee": 10,
      "critPct": 1,
      "critDmgPct": 5,
      "def": 20,
      "mdef": 10
    },
    "skills": [
      {
        "id": "fighter_1400",
        "wikiId": 1400,
        "slotIndex": 0,
        "name": "ดาบสังหาร",
        "nameEn": "ดาบสังหาร",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 100%",
        "mpCost": 12,
        "cooldownMs": 2200,
        "range": 98,
        "aoeRadius": 55,
        "multiplier": 1.85,
        "isMagic": false,
        "kind": "damage",
        "color": "#ef4444",
        "vfxStyle": "slash",
        "asuraEffectName": "fighter_a_combo1"
      },
      {
        "id": "fighter_1406",
        "wikiId": 1406,
        "slotIndex": 1,
        "name": "ฟาดหอกโจมตี",
        "nameEn": "ฟาดหอกโจมตี",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 8 หน่วย · ระยะ (ช่อง): 1 · รัศมี (ช่อง): 4",
        "mpCost": 15,
        "cooldownMs": 3200,
        "range": 115,
        "aoeRadius": 140,
        "multiplier": 1.75,
        "isMagic": false,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "spear_thrust",
        "asuraEffectName": "fighter_a_spear_vacuum"
      },
      {
        "id": "fighter_1404",
        "wikiId": 1404,
        "slotIndex": 2,
        "name": "ปิดฉากสังหาร",
        "nameEn": "ปิดฉากสังหาร",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 250%",
        "mpCost": 22,
        "cooldownMs": 4200,
        "range": 100,
        "aoeRadius": 65,
        "multiplier": 0.85,
        "isMagic": false,
        "kind": "damage",
        "color": "#dc2626",
        "vfxStyle": "cross_slash",
        "asuraEffectName": "fighter_a_combo_final",
        "hitCount": 3
      },
      {
        "id": "fighter_1502",
        "wikiId": 1502,
        "slotIndex": 3,
        "name": "ขวานคลั่ง",
        "nameEn": "ขวานคลั่ง",
        "description": "เพิ่มอัตราโจมตีกายภาพต่ำสุด, อัตราโจมตีกายภาพสูงสุด ให้ผู้ใช้ · ต้องเสีย HP 1 หน่วย · ใช้ HP: 10 · บัฟตัวเอง: ขวานคลั่ง: เปิด / ปิด",
        "mpCost": 24,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.2,
        "isMagic": false,
        "kind": "buff",
        "color": "#f97316",
        "vfxStyle": "buff_berserk",
        "asuraEffectName": "fighter_axe_berserk",
        "buffProfile": "berserk",
        "durationMs": 18000
      },
      {
        "id": "fighter_1407",
        "wikiId": 1407,
        "slotIndex": 4,
        "name": "สะบัดหอกรอบตัว",
        "nameEn": "สะบัดหอกรอบตัว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 8 หน่วย · รัศมี (ช่อง): 6 · ความเสียหายกายภาพ · ตามอาวุธ: 250%",
        "mpCost": 18,
        "cooldownMs": 4500,
        "range": 110,
        "aoeRadius": 155,
        "multiplier": 1.9,
        "isMagic": false,
        "kind": "damage",
        "color": "#fbbf24",
        "vfxStyle": "whirlwind",
        "asuraEffectName": "round_slash"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_1400",
        "name": "ดาบสังหาร",
        "meta": "max 1 · —",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 100%"
      },
      {
        "id": "sk_1401",
        "name": "สังหารต่อเนื่อง",
        "meta": "max 1 · —",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ระยะ (ช่อง): 1 · คอมโบ: คอมโบนักสู้ ขั้น 1: ✓"
      },
      {
        "id": "sk_1402",
        "name": "เร่งพลังสังหาร",
        "meta": "max 1 · —",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ระยะ (ช่อง): 1 · คอมโบ: คอมโบนักสู้ ขั้น 1: ✓"
      },
      {
        "id": "sk_1403",
        "name": "พลังสังหารต่อเนื่อง",
        "meta": "max 1 · —",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 100%"
      },
      {
        "id": "sk_1404",
        "name": "ปิดฉากสังหาร",
        "meta": "max 1 · —",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 250%"
      },
      {
        "id": "sk_1405",
        "name": "หอกสูญญากาศ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 5 หน่วย · ระยะ (ช่อง): 25 · ความเสียหายกายภาพ · ตามอาวุธ: 200%"
      },
      {
        "id": "sk_1406",
        "name": "ฟาดหอกโจมตี",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 8 หน่วย · ระยะ (ช่อง): 1 · รัศมี (ช่อง): 4"
      },
      {
        "id": "sk_1407",
        "name": "สะบัดหอกรอบตัว",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 8 หน่วย · รัศมี (ช่อง): 6 · ความเสียหายกายภาพ · ตามอาวุธ: 250%"
      },
      {
        "id": "sk_1409",
        "name": "สับเต็มแรง",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 12 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 475%"
      },
      {
        "id": "sk_1410",
        "name": "กระแทกอาวุธ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 25 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 300%"
      },
      {
        "id": "sk_1411",
        "name": "ฟาดดาบ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 18 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 250%"
      },
      {
        "id": "sk_1502",
        "name": "ขวานคลั่ง",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มอัตราโจมตีกายภาพต่ำสุด, อัตราโจมตีกายภาพสูงสุด ให้ผู้ใช้ · ต้องเสีย HP 1 หน่วย · ใช้ HP: 10 · บัฟตัวเอง: ขวานคลั่ง: เปิด / ปิด"
      },
      {
        "id": "sk_1300",
        "name": "ความชำนาญใช้ดาบ",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +30% · อัตราโจมตีกายภาพสูงสุด: +30% · แม่นยำหลัก: +30 หน่วย"
      },
      {
        "id": "sk_1301",
        "name": "ความชำนาญการแทง",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +20% · อัตราโจมตีกายภาพสูงสุด: +20% · เกราะกายภาพ: +5 หน่วย"
      },
      {
        "id": "sk_1302",
        "name": "หลบหลีก",
        "meta": "max 5 · ติดตัว",
        "description": "หลบหลีกกายภาพ: +20 หน่วย"
      },
      {
        "id": "sk_1303",
        "name": "ความชำนาญใช้ขวาน",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +30% · อัตราโจมตีกายภาพสูงสุด: +30%"
      },
      {
        "id": "sk_1304",
        "name": "ความชำนาญอาวุธ",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +40 หน่วย"
      },
      {
        "id": "sk_1305",
        "name": "ความแข็งแกร่ง",
        "meta": "max 5 · ติดตัว",
        "description": "HP MAX: +1,500 หน่วย · ดึงดูดมอนสเตอร์: +10 หน่วย"
      },
      {
        "id": "sk_1306",
        "name": "ความรู้เรื่องคอมโบ",
        "meta": "max 1 · ติดตัว",
        "description": "— · 1. เกร็งแขนฟาด"
      },
      {
        "id": "sk_1308",
        "name": "สัญชาตญาณไฟเตอร์",
        "meta": "max 5 · ติดตัว",
        "description": "สัญชาตญาณไฟเตอร์ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_1309",
        "name": "ความเชี่ยวชาญเกราะ",
        "meta": "max 5 · ติดตัว",
        "description": "เกราะกายภาพ: +1 หน่วย"
      },
      {
        "id": "sk_1310",
        "name": "การใช้โล่",
        "meta": "max 5 · ติดตัว",
        "description": "ทนทานกายภาพเมื่อยกโล่: +50 หน่วย · ทนทานเวทเมื่อยกโล่: +50 หน่วย · เกราะกายภาพเมื่อยกโล่: +3 หน่วย · เกราะเวทเมื่อยกโล่: +3 หน่วย"
      },
      {
        "id": "sk_1408",
        "name": "ข่มขู่",
        "meta": "max 5 · ติดตัว",
        "description": "เมื่อโจมตี จะลดความเร็วในการเคลื่อนที่ และความเร็วในการโจมตีของเป้าหมาย · ขณะที่มีบัฟขวานคลั่งอยู่"
      },
      {
        "id": "sk_1500",
        "name": "ฟันดาบเร็ว",
        "meta": "max 5 · ติดตัว",
        "description": "ฟันดาบเร็ว (max 5 · ติดตัว)"
      },
      {
        "id": "sk_1501",
        "name": "เล็งแทงแม่นยำ",
        "meta": "max 5 · ติดตัว",
        "description": "เล็งแทงแม่นยำ (max 5 · ติดตัว)"
      }
    ]
  },
  "ranger": {
    "id": "ranger",
    "race": "human",
    "tier": "T1",
    "minLevel": 21,
    "requiredJobs": [
      "cadet"
    ],
    "name": "เรนเจอร์",
    "nameEn": "Ranger",
    "title": "เรนเจอร์ (Ranger)",
    "roleSummary": "เรนเจอร์ นักพเนจรผู้ชื่นชอบความสันโดษ",
    "weapons": [
      "มีดสั้น",
      "ธนู"
    ],
    "portraitUrl": "/src/assets/images/class_ranger_1797223529702.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_ranger.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_ran_g.png",
    "accentColor": "#10b981",
    "cloakColor": "#065f46",
    "baseStats": {
      "str": 7,
      "agi": 14,
      "vit": 8,
      "int": 5,
      "dex": 14
    },
    "attackRange": 230,
    "isMagicBasic": false,
    "starterWeaponId": "wp_hunter_bow",
    "spiritName": "ดวงจิตแห่งเรนเจอร์",
    "spiritSkillName": null,
    "spiritBonus": {
      "hpMax": 500,
      "mpMax": 300,
      "atk": 10,
      "matk": 10,
      "hit": 10,
      "flee": 40,
      "critPct": 1,
      "critDmgPct": 5,
      "def": 10,
      "mdef": 20
    },
    "skills": [
      {
        "id": "ranger_1702",
        "wikiId": 1702,
        "slotIndex": 0,
        "name": "ศรอัดกระแทก",
        "nameEn": "ศรอัดกระแทก",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 15 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 150%",
        "mpCost": 15,
        "cooldownMs": 2400,
        "range": 270,
        "aoeRadius": 45,
        "multiplier": 1.95,
        "isMagic": false,
        "kind": "damage",
        "color": "#22c55e",
        "vfxStyle": "arrow_shot",
        "asuraEffectName": "arrow_lock"
      },
      {
        "id": "ranger_1703",
        "wikiId": 1703,
        "slotIndex": 1,
        "name": "ยิงธนูปูพรม",
        "nameEn": "ยิงธนูปูพรม",
        "description": "ระยะ (ช่อง): 1 · รัศมี (ช่อง): 12 · ความเสียหายกายภาพ · ตามอาวุธ: 250% · + ต่อ Lv ของ เล็งสกัดการเคลื่อนไหว: +10%",
        "mpCost": 24,
        "cooldownMs": 4500,
        "range": 265,
        "aoeRadius": 145,
        "multiplier": 1.7,
        "isMagic": false,
        "kind": "damage",
        "color": "#4ade80",
        "vfxStyle": "arrow_rain",
        "asuraEffectName": "arrowshower",
        "hitCount": 3
      },
      {
        "id": "ranger_1801",
        "wikiId": 1801,
        "slotIndex": 2,
        "name": "หมอกควัน",
        "nameEn": "หมอกควัน",
        "description": "ทุกๆ 2 วินาที จะลดหลบหลีกกายภาพ, แม่นยำหลัก ของเป้าหมาย · ต้องเสีย MP 10 หน่วย · จำนวนครั้ง [2]: 63 · จำนวนครั้ง [3]: 9",
        "mpCost": 20,
        "cooldownMs": 6000,
        "range": 240,
        "aoeRadius": 135,
        "multiplier": 1.45,
        "isMagic": false,
        "kind": "damage",
        "color": "#84cc16",
        "vfxStyle": "poison_smoke",
        "asuraEffectName": "smoke_bomb"
      },
      {
        "id": "ranger_1700",
        "wikiId": 1700,
        "slotIndex": 3,
        "name": "กายมีดรวมเป็นหนึ่ง",
        "nameEn": "กายมีดรวมเป็นหนึ่ง",
        "description": "เพิ่มแม่นยำหลัก, พลังโจมตีกายภาพ(มือหลัก) ให้ผู้ใช้ · บัฟตัวเอง: กายมีดรวมเป็นหนึ่ง: เปิด / ปิด",
        "mpCost": 18,
        "cooldownMs": 14000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.15,
        "isMagic": false,
        "kind": "buff",
        "color": "#a3e635",
        "vfxStyle": "buff_precision",
        "asuraEffectName": "sharpshooter_t_hight_concentration",
        "buffProfile": "precision",
        "durationMs": 20000
      },
      {
        "id": "ranger_10118",
        "wikiId": 10118,
        "slotIndex": 4,
        "name": "แอบซุ่ม",
        "nameEn": "แอบซุ่ม",
        "description": "แอบซุ่มพรางตัวเข้าใกล้ศัตรู เพิ่มหลบหลีก ความเร็ว และอัตราโป๊ะเชะ",
        "mpCost": 20,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.12,
        "isMagic": false,
        "kind": "buff",
        "color": "#10b981",
        "vfxStyle": "buff_stealth",
        "asuraEffectName": "hieding",
        "buffProfile": "stealth",
        "durationMs": 15000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_1700",
        "name": "กายมีดรวมเป็นหนึ่ง",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มแม่นยำหลัก, พลังโจมตีกายภาพ(มือหลัก) ให้ผู้ใช้ · บัฟตัวเอง: กายมีดรวมเป็นหนึ่ง: เปิด / ปิด"
      },
      {
        "id": "sk_1702",
        "name": "ศรอัดกระแทก",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 15 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 150%"
      },
      {
        "id": "sk_1703",
        "name": "ยิงธนูปูพรม",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "ระยะ (ช่อง): 1 · รัศมี (ช่อง): 12 · ความเสียหายกายภาพ · ตามอาวุธ: 250% · + ต่อ Lv ของ เล็งสกัดการเคลื่อนไหว: +10%"
      },
      {
        "id": "sk_1801",
        "name": "หมอกควัน",
        "meta": "max 5 · เดี่ยว",
        "description": "ทุกๆ 2 วินาที จะลดหลบหลีกกายภาพ, แม่นยำหลัก ของเป้าหมาย · ต้องเสีย MP 10 หน่วย · จำนวนครั้ง [2]: 63 · จำนวนครั้ง [3]: 9"
      },
      {
        "id": "sk_10118",
        "name": "แอบซุ่ม",
        "meta": "max 5 · —",
        "description": "แอบซุ่ม (max 5 · —)"
      },
      {
        "id": "sk_30100",
        "name": "ประกายแสงผลึก",
        "meta": "max 1 · —",
        "description": "เปล่งประกายด้วยอำนาจแห่งผลึกลึกลับเป็นระยะเวลา 1 นาที ระหว่างนั้นจะ · - เพิ่มพลังโจมตี 15"
      },
      {
        "id": "sk_1600",
        "name": "ความชำนาญการใช้มีด",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +20% · โป๊ะเช๊ะหลัก: +4.00 หน่วย"
      },
      {
        "id": "sk_1601",
        "name": "ลอบโจมตีระยะไกล",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +20 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +20% · อัตราโจมตีกายภาพสูงสุด: +20%"
      },
      {
        "id": "sk_1602",
        "name": "ความชำนาญการโจมตีระยะไกล",
        "meta": "max 5 · ติดตัว",
        "description": "ระยะโจมตี: +2 ช่อง · แม่นยำหลัก: +25 หน่วย"
      },
      {
        "id": "sk_1603",
        "name": "พลิ้วไหวดุจสายลม",
        "meta": "max 5 · ติดตัว",
        "description": "หลบหลีกกายภาพ: +40 หน่วย · จำนวนผู้รุมที่รับได้: +5 หน่วย"
      },
      {
        "id": "sk_1604",
        "name": "โจมตีจุดสำคัญ",
        "meta": "max 5 · ติดตัว",
        "description": "โป๊ะเช๊ะหลัก: +5.00 หน่วย"
      },
      {
        "id": "sk_1605",
        "name": "แม่นราวจับวาง",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +25 หน่วย"
      },
      {
        "id": "sk_1606",
        "name": "อะไรอยู่ในหมอก",
        "meta": "max 5 · ติดตัว",
        "description": "อะไรอยู่ในหมอก (max 5 · ติดตัว)"
      },
      {
        "id": "sk_1701",
        "name": "แทงปลิดชีพ",
        "meta": "max 5 · ติดตัว",
        "description": "แทงปลิดชีพ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_1800",
        "name": "ลดเกราะ",
        "meta": "max 5 · ติดตัว",
        "description": "ลดเกราะ (max 5 · ติดตัว)"
      }
    ]
  },
  "caster": {
    "id": "caster",
    "race": "human",
    "tier": "T1",
    "minLevel": 21,
    "requiredJobs": [
      "cadet"
    ],
    "name": "แคสเตอร์",
    "nameEn": "Caster",
    "title": "แคสเตอร์ (Caster)",
    "roleSummary": "แคสเตอร์ นักเวทฝึกหัดผู้ฝักใฝ่ในมนตรา",
    "weapons": [
      "คฑา",
      "ไม้เท้า"
    ],
    "portraitUrl": "/src/assets/images/class_mage_1797223528995.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_caster.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_caster_g.png",
    "accentColor": "#8b5cf6",
    "cloakColor": "#4c1d95",
    "baseStats": {
      "str": 4,
      "agi": 7,
      "vit": 7,
      "int": 16,
      "dex": 12
    },
    "attackRange": 240,
    "isMagicBasic": true,
    "starterWeaponId": "wp_oak_staff",
    "spiritName": "ดวงจิตแห่งแคสเตอร์",
    "spiritSkillName": null,
    "spiritBonus": {
      "hpMax": 500,
      "mpMax": 300,
      "atk": 10,
      "matk": 40,
      "hit": 10,
      "flee": 10,
      "critPct": 1,
      "critDmgPct": 5,
      "def": 10,
      "mdef": 20
    },
    "skills": [
      {
        "id": "caster_2004",
        "wikiId": 2004,
        "slotIndex": 0,
        "name": "ลูกศรเวท",
        "nameEn": "ลูกศรเวท",
        "description": "ระยะ (ช่อง): 16 · จำนวนลูก: 10 · ความเสียหายเวท · ปกติ (มีเงื่อนไข): 150% · ความเสียหายเวท · ไร้ธาตุ (มีเงื่อนไข): 150%",
        "mpCost": 12,
        "cooldownMs": 1800,
        "range": 275,
        "aoeRadius": 45,
        "multiplier": 1.85,
        "isMagic": true,
        "kind": "damage",
        "color": "#60a5fa",
        "vfxStyle": "magic_arrow",
        "asuraEffectName": "magic_arrow",
        "hitCount": 3
      },
      {
        "id": "caster_2006",
        "wikiId": 2006,
        "slotIndex": 1,
        "name": "เปลวไฟบรรลัยกัลป์",
        "nameEn": "เปลวไฟบรรลัยกัลป์",
        "description": "โจมตีเวทธาตุไฟ บนพื้นที่ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง): 6",
        "mpCost": 30,
        "cooldownMs": 4200,
        "range": 260,
        "aoeRadius": 150,
        "multiplier": 2.05,
        "isMagic": true,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "fire_pillar",
        "asuraEffectName": "fire_tornado",
        "element": "ธาตุไฟ"
      },
      {
        "id": "caster_2000",
        "wikiId": 2000,
        "slotIndex": 2,
        "name": "ฟื้นฟู",
        "nameEn": "ฟื้นฟู",
        "description": "เพิ่ม HP ให้เป้าหมาย · 20 ช่อง",
        "mpCost": 18,
        "cooldownMs": 4500,
        "range": 220,
        "aoeRadius": 120,
        "multiplier": 1.4,
        "isMagic": true,
        "kind": "heal",
        "color": "#34d399",
        "vfxStyle": "heal_light",
        "asuraEffectName": "heal"
      },
      {
        "id": "caster_2101",
        "wikiId": 2101,
        "slotIndex": 3,
        "name": "บัฟพละกำลัง",
        "nameEn": "บัฟพละกำลัง",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง",
        "mpCost": 20,
        "cooldownMs": 15000,
        "range": 0,
        "aoeRadius": 180,
        "multiplier": 0.2,
        "isMagic": true,
        "kind": "buff",
        "color": "#fbbf24",
        "vfxStyle": "buff_rally",
        "asuraEffectName": "cast_buff",
        "buffProfile": "rally",
        "durationMs": 20000
      },
      {
        "id": "caster_2009",
        "wikiId": 2009,
        "slotIndex": 4,
        "name": "แสงอัสนีบาต",
        "nameEn": "แสงอัสนีบาต",
        "description": "โจมตีเวทธาตุลม ใส่กลุ่มเป้าหมาย · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · ลม: 300%",
        "mpCost": 30,
        "cooldownMs": 4800,
        "range": 265,
        "aoeRadius": 145,
        "multiplier": 2,
        "isMagic": true,
        "kind": "damage",
        "color": "#38bdf8",
        "vfxStyle": "lightning",
        "asuraEffectName": "cast_magic_thunder",
        "element": "ธาตุลม"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_2000",
        "name": "ฟื้นฟู",
        "meta": "max 10 · เดี่ยว",
        "description": "เพิ่ม HP ให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_2001",
        "name": "ลำแสงศักดิ์สิทธิ์",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ระยะ (ช่อง): 16 · จำนวนครั้ง: 5 · ความเสียหายเวท · แสง: 240%"
      },
      {
        "id": "sk_2002",
        "name": "สวดสู่สุขคติ",
        "meta": "max 1 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_2003",
        "name": "รักษา",
        "meta": "max 1 · ช่วยเพื่อน",
        "description": "แก้ไขสถานะผิดปกติ · ใช้ MP 15"
      },
      {
        "id": "sk_2004",
        "name": "ลูกศรเวท",
        "meta": "max 10 · โจมตีเดี่ยว",
        "description": "ระยะ (ช่อง): 16 · จำนวนลูก: 10 · ความเสียหายเวท · ปกติ (มีเงื่อนไข): 150% · ความเสียหายเวท · ไร้ธาตุ (มีเงื่อนไข): 150%"
      },
      {
        "id": "sk_2005",
        "name": "ลูกไฟเวท",
        "meta": "max 10 · โจมตีเดี่ยว",
        "description": "ระยะ (ช่อง): 16 · จำนวนเป้า: 7 · รัศมี (ช่อง): 12 · ความเสียหายเวท · ไฟ: 100%"
      },
      {
        "id": "sk_2006",
        "name": "เปลวไฟบรรลัยกัลป์",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุไฟ บนพื้นที่ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง): 6"
      },
      {
        "id": "sk_2007",
        "name": "พสุธาทลาย",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_2008",
        "name": "พลังอัสนีบาต",
        "meta": "max 10 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_2009",
        "name": "แสงอัสนีบาต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุลม ใส่กลุ่มเป้าหมาย · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · ลม: 300%"
      },
      {
        "id": "sk_2010",
        "name": "พลังน้ำแข็ง",
        "meta": "max 10 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุน้ำ ใส่เป้าหมาย · ต้องเสีย MP 6 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · น้ำ: 260%"
      },
      {
        "id": "sk_2011",
        "name": "พลังเยือกแข็ง",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุน้ำ ใส่กลุ่มเป้าหมาย · ต้องเสีย MP 14 หน่วย · ระยะ (ช่อง): 16 · กระจายเวทรอบเป้า · น้ำ: 300%"
      },
      {
        "id": "sk_2100",
        "name": "บัฟแม่นยำ",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_2101",
        "name": "บัฟพละกำลัง",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_2102",
        "name": "บัฟหลบหลีก",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_2104",
        "name": "พฤกษาพันธนาการ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_1900",
        "name": "ศาสตร์เวท",
        "meta": "max 10 · ติดตัว",
        "description": "พลังโจมตีเวท: +100 หน่วย"
      },
      {
        "id": "sk_1901",
        "name": "ขุมพลังเวท",
        "meta": "max 10 · ติดตัว",
        "description": "MP MAX: +500 หน่วย · ฟื้นฟู MP: +10 หน่วย"
      },
      {
        "id": "sk_1902",
        "name": "ศรัทธา",
        "meta": "max 5 · ติดตัว",
        "description": "HP MAX: +300 หน่วย · อัตราโจมตีธาตุดิน: -30% · อัตราโจมตีธาตุน้ำ: -30% · อัตราโจมตีธาตุลม: -30%"
      },
      {
        "id": "sk_1903",
        "name": "ปรัชญาแห่งเบิร์น",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มประสิทธิภาพให้ลูกไฟเวทและเปลวไฟบรรลัยกัลป์"
      },
      {
        "id": "sk_1904",
        "name": "ปรัชญาแห่งเฮอร์ราเคิล",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มจำนวนการสั่นต่ำสุดที่สุ่มได้ของทักษะพสุธาทลาย และเป้าหมายที่โดนผลของทักษะพสุธาทลายโจมตีมีโอกาส 2% ต่อระดับทักษะ ที่จะติดสถานะมึน 1 วินาที"
      },
      {
        "id": "sk_1905",
        "name": "ปรัชญาแห่งราซอร์",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มประสิทธิภาพของพลังอัสนีบาตและแสงอัสนีบาต"
      },
      {
        "id": "sk_1906",
        "name": "ปรัชญาแห่งฟรอซ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัวเพิ่มประสิทธิภาพของการใช้ทักษะพลังน้ำแข็งและพลังเยือกแข็ง · โจมตีเพิ่ม 10% เพิ่มการซ้อนทับการแช่แข็ง 1 ชั้น ลดระยะหลังใช้ 0.1 วินาที"
      },
      {
        "id": "sk_3703",
        "name": "ความรู้เรื่องบัฟ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มความสามารถให้กับทักษะบัฟแม่นยำ บัฟพละกำลัง และบัฟหลบหลีก(ค่า INT มีค่าในการเพิ่มให้อีก 25% )"
      },
      {
        "id": "sk_4200",
        "name": "สาปคลั่ง",
        "meta": "max 3 · เดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      },
      {
        "id": "sk_4201",
        "name": "สาปเป็นใบ้",
        "meta": "max 3 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      },
      {
        "id": "sk_4202",
        "name": "สาปเป็นหิน",
        "meta": "max 3 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      },
      {
        "id": "sk_4203",
        "name": "สาปสับสน",
        "meta": "max 3 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      }
    ]
  },
  "berserker": {
    "id": "berserker",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "fighter"
    ],
    "name": "เบอร์เซอร์เกอร์",
    "nameEn": "Berserker",
    "title": "เบอร์เซอร์เกอร์ (Berserker)",
    "roleSummary": "เบอร์เซอร์เกอร์ นักรบคลั่งผู้มีพลังชีวิตอันเหลือเฟือ",
    "weapons": [
      "ขวาน",
      "ขวานใหญ่",
      "ดาบใหญ่"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_berserker.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_ber_b.png",
    "accentColor": "#dc2626",
    "cloakColor": "#7f1d1d",
    "baseStats": {
      "str": 24,
      "agi": 11,
      "vit": 18,
      "int": 4,
      "dex": 12
    },
    "attackRange": 80,
    "isMagicBasic": false,
    "starterWeaponId": "wp_asura_blade",
    "spiritName": "ดวงจิตแห่งเบอเซอเกอร์",
    "spiritSkillName": "เกราะโลหิต",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 30,
      "matk": 10,
      "hit": 10,
      "flee": 10,
      "critPct": 1,
      "critDmgPct": 5,
      "def": 10,
      "mdef": 10
    },
    "skills": [
      {
        "id": "berserker_4006",
        "wikiId": 4006,
        "slotIndex": 0,
        "name": "โจมตีแผลเก่า",
        "nameEn": "โจมตีแผลเก่า",
        "description": "เปิดแผลด้วยการโจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 400%",
        "mpCost": 30,
        "cooldownMs": 2800,
        "range": 105,
        "aoeRadius": 65,
        "multiplier": 2.35,
        "isMagic": false,
        "kind": "damage",
        "color": "#ef4444",
        "vfxStyle": "axe_cleave",
        "asuraEffectName": "axe_strike"
      },
      {
        "id": "berserker_4003",
        "wikiId": 4003,
        "slotIndex": 1,
        "name": "หลั่งเลือดสังหาร",
        "nameEn": "หลั่งเลือดสังหาร",
        "description": "ทำให้เลือดออกและโจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย HP 1 หน่วย · ใช้ HP: 5 (+ ตาม HP สูงสุด) · ระยะ (ช่อง): 6",
        "mpCost": 28,
        "cooldownMs": 4200,
        "range": 115,
        "aoeRadius": 160,
        "multiplier": 2.25,
        "isMagic": false,
        "kind": "damage",
        "color": "#dc2626",
        "vfxStyle": "whirlwind",
        "asuraEffectName": "berserker_growl"
      },
      {
        "id": "berserker_4007",
        "wikiId": 4007,
        "slotIndex": 2,
        "name": "ระเบิดคลั่ง",
        "nameEn": "ระเบิดคลั่ง",
        "description": "บัฟตัวเอง ดีบัฟศัตรูและโจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · บัฟตัวเอง: คลั่งเต็มที่: 10 วิ · รัศมี (ช่อง) [2]: 12",
        "mpCost": 45,
        "cooldownMs": 8500,
        "range": 120,
        "aoeRadius": 175,
        "multiplier": 2.75,
        "isMagic": false,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "fire_pillar",
        "asuraEffectName": "berserker_final_explosion",
        "element": "ธาตุไฟ"
      },
      {
        "id": "berserker_4000",
        "wikiId": 4000,
        "slotIndex": 3,
        "name": "คลุ้มคลั่ง",
        "nameEn": "คลุ้มคลั่ง",
        "description": "เพิ่มแม่นยำหลัก, อัตราโจมตีกายภาพ ให้ผู้ใช้ · บัฟตัวเอง: คลุ้มคลั่ง: เปิด / ปิด",
        "mpCost": 32,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.22,
        "isMagic": false,
        "kind": "buff",
        "color": "#f43f5e",
        "vfxStyle": "buff_berserk",
        "asuraEffectName": "berserk_3rd_powerup",
        "buffProfile": "berserk",
        "durationMs": 20000
      },
      {
        "id": "berserker_spirit_8250",
        "wikiId": 8250,
        "slotIndex": 4,
        "name": "เกราะโลหิต",
        "nameEn": "เกราะโลหิต",
        "description": "บัฟตัวเอง · 1-2/0-1 วินาที",
        "mpCost": 65,
        "cooldownMs": 22000,
        "range": 0,
        "aoeRadius": 160,
        "multiplier": 0.4,
        "isMagic": false,
        "kind": "buff",
        "color": "#be123c",
        "isSpiritSkill": true,
        "vfxStyle": "buff_guard",
        "asuraEffectName": "blood_armor",
        "buffProfile": "guard",
        "durationMs": 20000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_4000",
        "name": "คลุ้มคลั่ง",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มแม่นยำหลัก, อัตราโจมตีกายภาพ ให้ผู้ใช้ · บัฟตัวเอง: คลุ้มคลั่ง: เปิด / ปิด"
      },
      {
        "id": "sk_4003",
        "name": "หลั่งเลือดสังหาร",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ทำให้เลือดออกและโจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย HP 1 หน่วย · ใช้ HP: 5 (+ ตาม HP สูงสุด) · ระยะ (ช่อง): 6"
      },
      {
        "id": "sk_4004",
        "name": "สะสมพลัง",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มอัตราโจมตีกายภาพ ให้ผู้ใช้ · ต้องเสีย MP 25 หน่วย · บัฟตัวเอง: สะสมพลัง: 15 วิ"
      },
      {
        "id": "sk_4006",
        "name": "โจมตีแผลเก่า",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "เปิดแผลด้วยการโจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 400%"
      },
      {
        "id": "sk_4007",
        "name": "ระเบิดคลั่ง",
        "meta": "max 5 · เดี่ยว",
        "description": "บัฟตัวเอง ดีบัฟศัตรูและโจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · บัฟตัวเอง: คลั่งเต็มที่: 10 วิ · รัศมี (ช่อง) [2]: 12"
      },
      {
        "id": "sk_4011",
        "name": "ขวานบิน",
        "meta": "max 1 · —",
        "description": "โจมตีศัตรูทั้งหมดที่อยู่ในทางของเป้าหมาย และวกกลับมา · และต้องใส่อาวุธประเภทขวานมือเดียว"
      },
      {
        "id": "sk_4012",
        "name": "เนตรแห่งความคลั่ง",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · ปกติ, ขวานคลั่ง, คลุ้มคลั่ง, คลั่งเต็มที่"
      },
      {
        "id": "sk_4014",
        "name": "ยืนหยัด",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · ปกติ, คลุ้มคลั่ง"
      },
      {
        "id": "sk_8220",
        "name": "ปลดอาวุธ",
        "meta": "max 10 · —",
        "description": "ถูกปิดความสามารถอุปกรณ์มือหลัก ใส่เป้าหมาย · ต้องเสีย MP 20 หน่วย · ระยะ (ช่อง): 2 · สถานะใส่เป้าหมาย: ปลดอาวุธ (มีเงื่อนไข): Lv 10"
      },
      {
        "id": "sk_8230",
        "name": "คำราม",
        "meta": "max 10 · —",
        "description": "เพิ่มความสามารถรอบตัวผู้ใช้ · 10x10 ช่อง"
      },
      {
        "id": "sk_30161",
        "name": "ขวานปลิดชีพ",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · ใช้ MP 200"
      },
      {
        "id": "sk_1410",
        "name": "กระแทกอาวุธ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 25 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 300%"
      },
      {
        "id": "sk_3900",
        "name": "เสริมกล้ามเนื้อ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · ปกติ, ขวานคลั่ง ,คลุ้มคลั่ง , คลั่งเต็มที่"
      },
      {
        "id": "sk_3901",
        "name": "เกราะเนื้อ",
        "meta": "max 1 · ติดตัว",
        "description": "ติดตัว · ปกติ, ขวานคลั่ง , คลุ้มคลั่ง, คลั่งเต็มที่"
      },
      {
        "id": "sk_3902",
        "name": "ความชำนาญอาวุธหนัก",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · ปกติ, ขวานคลั่ง ,คลุ้มคลั่ง, คลั่งเต็มที่"
      },
      {
        "id": "sk_3904",
        "name": "บ้าเลือด",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · ปกติ, ขวานคลั่ง ,คลุ้มคลั่ง, คลั่งเต็มที่"
      },
      {
        "id": "sk_4001",
        "name": "ความชำนาญความคลั่ง",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · คลุ้มคลั่ง, คลั่งเต็มที่"
      },
      {
        "id": "sk_4002",
        "name": "กระหายเลือด",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · คลุ้มคลั่ง, คลั่งเต็มที่"
      },
      {
        "id": "sk_4005",
        "name": "ทะลายภูผา",
        "meta": "max 5 · ติดตัว",
        "description": "ทะลายภูผา (max 5 · ติดตัว)"
      },
      {
        "id": "sk_4008",
        "name": "ตัดกำลัง",
        "meta": "max 5 · ติดตัว",
        "description": "ตัดกำลัง (max 5 · ติดตัว)"
      },
      {
        "id": "sk_4009",
        "name": "ทำลายความแกร่ง",
        "meta": "max 5 · ติดตัว",
        "description": "ทำลายความแกร่ง (max 5 · ติดตัว)"
      },
      {
        "id": "sk_4010",
        "name": "ลดความไว",
        "meta": "max 5 · ติดตัว",
        "description": "ลดความไว (max 5 · ติดตัว)"
      },
      {
        "id": "sk_4013",
        "name": "สลายพลัง",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · คลุ้มคลั่ง, คลั่งเต็มที่"
      },
      {
        "id": "sk_4015",
        "name": "กายาเหล็ก",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · คลุ้มคลั่ง, คลั่งเต็มที่"
      }
    ]
  },
  "paladin": {
    "id": "paladin",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "fighter"
    ],
    "name": "พาลาดิน",
    "nameEn": "Paladin",
    "title": "พาลาดิน (Paladin)",
    "roleSummary": "พาลาดิน นักรบแห่งศาสนจักรผู้ยึดมั่นในศรัทธา",
    "weapons": [
      "หอก",
      "กระบี่",
      "ค้อน"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_paladin.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_pala_b.png",
    "accentColor": "#fbbf24",
    "cloakColor": "#1e3a8a",
    "baseStats": {
      "str": 16,
      "agi": 8,
      "vit": 24,
      "int": 12,
      "dex": 10
    },
    "attackRange": 76,
    "isMagicBasic": false,
    "starterWeaponId": "wp_asura_blade",
    "spiritName": "ดวงจิตแห่งพาลาดิน",
    "spiritSkillName": "ปีกแห่งลูซิส",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 10,
      "matk": 10,
      "hit": 10,
      "flee": 10,
      "critPct": 0.5,
      "critDmgPct": 5,
      "def": 30,
      "mdef": 20
    },
    "skills": [
      {
        "id": "paladin_3601",
        "wikiId": 3601,
        "slotIndex": 0,
        "name": "แทงประกายแสง",
        "nameEn": "แทงประกายแสง",
        "description": "สกัดการใช้ทักษะของเป้าหมาย และ โจมตีกายภาพและเวทธาตุโจมตีปัจจุบัน แก่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 20 · ความเสียหายเวท · ตามอาวุธ: 250%",
        "mpCost": 18,
        "cooldownMs": 2400,
        "range": 115,
        "aoeRadius": 65,
        "multiplier": 2.2,
        "isMagic": false,
        "kind": "damage",
        "color": "#fde047",
        "vfxStyle": "spear_thrust",
        "asuraEffectName": "paladin_t_light_sword",
        "element": "ธาตุแสง"
      },
      {
        "id": "paladin_3550",
        "wikiId": 3550,
        "slotIndex": 1,
        "name": "หอกกางเขนศักดิ์สิทธิ์",
        "nameEn": "หอกกางเขนศักดิ์สิทธิ์",
        "description": "โจมตีเวทและโจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 90 หน่วย · ระยะ (ช่อง): 1 · กระจายกายภาพรอบเป้า · ตามอาวุธ: 700%",
        "mpCost": 45,
        "cooldownMs": 4500,
        "range": 155,
        "aoeRadius": 170,
        "multiplier": 2.55,
        "isMagic": false,
        "kind": "damage",
        "color": "#facc15",
        "vfxStyle": "holy_cross",
        "asuraEffectName": "paladin_grandcross",
        "hitCount": 3,
        "element": "ธาตุแสง"
      },
      {
        "id": "paladin_3606",
        "wikiId": 3606,
        "slotIndex": 2,
        "name": "ฟื้นฟู",
        "nameEn": "ฟื้นฟู",
        "description": "เพิ่ม HP ให้เป้าหมาย · 20 ช่อง",
        "mpCost": 24,
        "cooldownMs": 5000,
        "range": 200,
        "aoeRadius": 150,
        "multiplier": 1.55,
        "isMagic": true,
        "kind": "heal",
        "color": "#4ade80",
        "vfxStyle": "heal_light",
        "asuraEffectName": "paladin_a_lusis_blessing",
        "element": "ธาตุแสง"
      },
      {
        "id": "paladin_3600",
        "wikiId": 3600,
        "slotIndex": 3,
        "name": "เกราะแห่งสัจจะธรรม",
        "nameEn": "เกราะแห่งสัจจะธรรม",
        "description": "เพิ่มเกราะกายภาพ, เกราะเวท, ทนทานกายภาพ, ระดับการตรวจจับ ให้ปาร์ตี้ · ต้องเสีย MP 70 หน่วย · บัฟปาร์ตี้: เกราะแห่งสัจจะธรรม: 300 วิ",
        "mpCost": 40,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 190,
        "multiplier": 0.25,
        "isMagic": false,
        "kind": "buff",
        "color": "#38bdf8",
        "vfxStyle": "buff_guard",
        "asuraEffectName": "paladin_bodysteel",
        "buffProfile": "guard",
        "durationMs": 20000
      },
      {
        "id": "paladin_spirit_8150",
        "wikiId": 8150,
        "slotIndex": 4,
        "name": "ปีกแห่งลูซิส",
        "nameEn": "ปีกแห่งลูซิส",
        "description": "ทอนความเสียหาย และเพิ่มโอกาสป้องกันผลของทักษะประเภทเล็งเป้าศัตรู ให้ผู้ใช้ · ต้องเสีย MP 300 หน่วย · บัฟตัวเอง: ปีกแห่งลูซิส: 15 วิ",
        "mpCost": 70,
        "cooldownMs": 24000,
        "range": 0,
        "aoeRadius": 180,
        "multiplier": 0.35,
        "isMagic": false,
        "kind": "buff",
        "color": "#fef08a",
        "isSpiritSkill": true,
        "vfxStyle": "buff_holy",
        "asuraEffectName": "pd_lusis_wing",
        "buffProfile": "holy_ward",
        "durationMs": 18000,
        "element": "ธาตุแสง"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_3550",
        "name": "หอกกางเขนศักดิ์สิทธิ์",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีเวทและโจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 90 หน่วย · ระยะ (ช่อง): 1 · กระจายกายภาพรอบเป้า · ตามอาวุธ: 700%"
      },
      {
        "id": "sk_3600",
        "name": "เกราะแห่งสัจจะธรรม",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มเกราะกายภาพ, เกราะเวท, ทนทานกายภาพ, ระดับการตรวจจับ ให้ปาร์ตี้ · ต้องเสีย MP 70 หน่วย · บัฟปาร์ตี้: เกราะแห่งสัจจะธรรม: 300 วิ"
      },
      {
        "id": "sk_3601",
        "name": "แทงประกายแสง",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "สกัดการใช้ทักษะของเป้าหมาย และ โจมตีกายภาพและเวทธาตุโจมตีปัจจุบัน แก่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 20 · ความเสียหายเวท · ตามอาวุธ: 250%"
      },
      {
        "id": "sk_3603",
        "name": "เจ็ดเทพลงทัณฑ์",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพและเวทธาตุแสง, ธาตุโจมตีปัจจุบัน แก่เป้าหมาย · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 10 · จำนวนครั้ง [2]: 7"
      },
      {
        "id": "sk_3604",
        "name": "กายาเหล็กไหล",
        "meta": "max 5 · เดี่ยว",
        "description": "เปิด/ปิด · ใช้ MP 50 ในการเปิด"
      },
      {
        "id": "sk_3606",
        "name": "ฟื้นฟู",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่ม HP ให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_3607",
        "name": "พรแห่งลูซิส",
        "meta": "max 1 · ชุบเพื่อน",
        "description": "ให้ความสามารถฟื้นคืนชีพและฟื้นฟู HP แก่เป้าหมาย · ต้องเสีย MP 50 หน่วย · ระยะ (ช่อง): 14 · ชุบชีวิต: 5"
      },
      {
        "id": "sk_3608",
        "name": "ตวัดหอกทำลายล้าง",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพและเวทธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 20 หน่วย · รัศมี (ช่อง): 6 · ผลักถอย: 3"
      },
      {
        "id": "sk_3609",
        "name": "ทัณฑ์แห่งเทพ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "เอา HP MAX และ MP MAX มาเพิ่มให้โจมตีเวทธาตุแสง แก่เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 14 · กระจายเวทรอบเป้า · แสง: 350%"
      },
      {
        "id": "sk_3610",
        "name": "พิทักษ์ร่างจากลูซิส",
        "meta": "max 1 · เดี่ยว",
        "description": "ปกป้องจากการโจมตีและเพิ่มความต้านทานทุกชนิดแก่ผู้ใช้ · ต้องเสีย MP 65 หน่วย · บัฟตัวเอง: พิทักษ์ร่างจากลูซิส: 10 วิ"
      },
      {
        "id": "sk_3612",
        "name": "ปลดปล่อยการผนึก",
        "meta": "max 1 · —",
        "description": "ปลดปล่อยการผนึก · เวทที่ถูกผนึกอยู่"
      },
      {
        "id": "sk_3613",
        "name": "ผนึกความเสียหาย",
        "meta": "max 1 · —",
        "description": "ผนึกเวท · เพิ่มทนทานและทนเวท เมื่อปลดปล่อยจะสามารถโจมตีด้วยเวทธาตุแสงรอบตัวผู้ใช้โดยมีรัศมี 10x10 ช่อง ด้วยความเสียหายที่สะสมมา โดยที่สะสมได้ตามขีดความสามารถของระดับเวทผนึก"
      },
      {
        "id": "sk_3614",
        "name": "ผนึกพลังเวท",
        "meta": "max 1 · —",
        "description": "ผนึกเวท · - เมื่อได้รับความเสียหายจะแปรสภาพความเสียหายเป็นบัฟที่จะช่วยเพิ่มพลังโจมตีเวทและฟื้นฟู MP โดยทันทีโดยไม่ต้องปลดปล่อยการผนึก ซึ่งทุกๆ ความเสียหายแบบกายภาพหรือเวทที่ตัวละครได้รับทุกๆ 1000 จะช่วยเพิ่มระยะเวลาให้บั"
      },
      {
        "id": "sk_3615",
        "name": "ผนึกความคลั่ง",
        "meta": "max 1 · —",
        "description": "ผนึกเวท · เพิ่มแม่นยำ และหลบหลีก และเมื่อผู้ใช้ทำการโจมตีจะได้รับบัฟเพิ่มอัตราโจมตีกายภาพต่ำสุดและสูงสุด 50% ความต่อเนื่องเต็มที่ อัตรา HP MAX 100% และฟื้นฟู HP 1% ของ HP MAX ทุกๆ 2 วินาที แต่ลดโป๊ะเชะ 20% และลดเกราะกายภ"
      },
      {
        "id": "sk_3616",
        "name": "ผนึกความกลัว",
        "meta": "max 1 · —",
        "description": "ผนึกเวท · 5x5 ช่อง"
      },
      {
        "id": "sk_3618",
        "name": "กระหน่ำปฐพี",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "กระโดดไปโจมตีกายภาพและเวทธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 50 หน่วย · ระยะ (ช่อง): 8 · กระจายเวทรอบเป้า · ตามอาวุธ: 140%"
      },
      {
        "id": "sk_3619",
        "name": "ค้อนสอยดาว",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพและเวทธาตุโจมตีปัจจุบัน แก่เป้าหมาย · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายเวท · ตามอาวุธ: 900%"
      },
      {
        "id": "sk_8120",
        "name": "ศาสตราเทพฝ่าเวหา",
        "meta": "max 10 · —",
        "description": "โจมตี 1 เป้าหมาย · 1-2 วินาที"
      },
      {
        "id": "sk_8130",
        "name": "เรียกเกราะคุ้มกาย",
        "meta": "max 10 · —",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 10 ช่อง"
      },
      {
        "id": "sk_1407",
        "name": "สะบัดหอกรอบตัว",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 8 หน่วย · รัศมี (ช่อง): 6 · ความเสียหายกายภาพ · ตามอาวุธ: 250%"
      },
      {
        "id": "sk_3500",
        "name": "ความชำนาญการใช้โล่",
        "meta": "max 5 · ติดตัว",
        "description": "โอกาสยกอุปกรณ์ป้องกัน: +15.00%"
      },
      {
        "id": "sk_3503",
        "name": "ผลแห่งศรัทธา",
        "meta": "max 5 · ติดตัว",
        "description": "ต้านโป๊ะเช๊ะ: +40.00 หน่วย · ทนทานเวท: +30 หน่วย · เกราะเวท: +3 หน่วย"
      },
      {
        "id": "sk_3504",
        "name": "ศรัทธา",
        "meta": "max 5 · ติดตัว",
        "description": "HP MAX: +2,500 หน่วย · MP MAX: +1,500 หน่วย · อัตราโจมตีเวทต่ำสุด: +10% · อัตราโจมตีเวทสูงสุด: +10%"
      },
      {
        "id": "sk_3602",
        "name": "ความชำนาญกระบี่",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +30% · อัตราโจมตีกายภาพสูงสุด: +30% · แม่นยำหลัก: +75 หน่วย · ความเร็วในการโจมตี: +50 หน่วย"
      },
      {
        "id": "sk_3605",
        "name": "โล่กระแทก",
        "meta": "max 5 · ติดตัว",
        "description": "โล่กระแทก (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3611",
        "name": "แทงต่อเนื่อง",
        "meta": "max 5 · ติดตัว",
        "description": "แทงต่อเนื่อง (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3617",
        "name": "ความชำนาญค้อน",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีเวทต่ำสุด: +25% · อัตราโจมตีเวทสูงสุด: +25% · แม่นยำหลัก: +100 หน่วย · เกราะเวท: +3 หน่วย"
      }
    ]
  },
  "blademaster": {
    "id": "blademaster",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "fighter"
    ],
    "name": "เบลดมาสเตอร์",
    "nameEn": "Blademaster",
    "title": "เบลดมาสเตอร์ (Blademaster)",
    "roleSummary": "เบลดมาสเตอร์ จอมดาบผู้รวดเร็วและแม่นยำ",
    "weapons": [
      "ดาบ",
      "ดาบใหญ่"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_blademaster.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_blade_b.png",
    "accentColor": "#38bdf8",
    "cloakColor": "#0f172a",
    "baseStats": {
      "str": 19,
      "agi": 18,
      "vit": 12,
      "int": 5,
      "dex": 16
    },
    "attackRange": 78,
    "isMagicBasic": false,
    "starterWeaponId": "wp_asura_blade",
    "spiritName": "ดวงจิตแห่งเบลดมาสเตอร์",
    "spiritSkillName": "นักล่าโลหิต",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 30,
      "matk": 10,
      "hit": 20,
      "flee": 10,
      "critPct": 0.5,
      "critDmgPct": 5,
      "def": 10,
      "mdef": 10
    },
    "skills": [
      {
        "id": "blademaster_2801",
        "wikiId": 2801,
        "slotIndex": 0,
        "name": "ดาบคู่ผ่ามิติ",
        "nameEn": "ดาบคู่ผ่ามิติ",
        "description": "ให้ความสามารถกระโดดเข้าโจมตีเป้าหมาย, ธาตุโจมตีปัจจุบัน แก่ผู้ใช้ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · บัฟตัวเอง: จิตสังหาร (มีเงื่อนไข): 30 วิ",
        "mpCost": 26,
        "cooldownMs": 3600,
        "range": 210,
        "aoeRadius": 95,
        "multiplier": 2.1,
        "isMagic": false,
        "kind": "dash",
        "color": "#38bdf8",
        "vfxStyle": "dash_strike",
        "asuraEffectName": "blademaster_fast_fence"
      },
      {
        "id": "blademaster_2803",
        "wikiId": 2803,
        "slotIndex": 1,
        "name": "ตวัดดาบทำลาย",
        "nameEn": "ตวัดดาบทำลาย",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 35 หน่วย · รัศมี (ช่อง) [1]: 10 · ความเสียหายกายภาพ · ตามอาวุธ: 600%",
        "mpCost": 34,
        "cooldownMs": 4200,
        "range": 115,
        "aoeRadius": 165,
        "multiplier": 2.35,
        "isMagic": false,
        "kind": "damage",
        "color": "#0ea5e9",
        "vfxStyle": "whirlwind",
        "asuraEffectName": "blade_master_3rd_element_sword"
      },
      {
        "id": "blademaster_2802",
        "wikiId": 2802,
        "slotIndex": 2,
        "name": "ผ่าสามพิภพ",
        "nameEn": "ผ่าสามพิภพ",
        "description": "โจมตี 1 เป้าหมาย · และต้องใส่อาวุธประเภทดาบมือเดียว 2 เล่ม",
        "mpCost": 28,
        "cooldownMs": 3800,
        "range": 110,
        "aoeRadius": 75,
        "multiplier": 0.92,
        "isMagic": false,
        "kind": "damage",
        "color": "#7dd3fc",
        "vfxStyle": "cross_slash",
        "asuraEffectName": "comboblade_one_sky_haven_uite",
        "hitCount": 3
      },
      {
        "id": "blademaster_2800",
        "wikiId": 2800,
        "slotIndex": 3,
        "name": "เร่งกำลังจู่โจม",
        "nameEn": "เร่งกำลังจู่โจม",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · และต้องใส่อาวุธประเภทดาบคู่",
        "mpCost": 38,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.2,
        "isMagic": false,
        "kind": "buff",
        "color": "#22d3ee",
        "vfxStyle": "buff_aspd",
        "asuraEffectName": "sword_quicken",
        "buffProfile": "aspd",
        "durationMs": 20000
      },
      {
        "id": "blademaster_spirit_8050",
        "wikiId": 8050,
        "slotIndex": 4,
        "name": "นักล่าโลหิต",
        "nameEn": "นักล่าโลหิต",
        "description": "อัตรา HP MAX: +60.00%",
        "mpCost": 65,
        "cooldownMs": 16000,
        "range": 125,
        "aoeRadius": 170,
        "multiplier": 3.1,
        "isMagic": false,
        "kind": "damage",
        "color": "#e11d48",
        "isSpiritSkill": true,
        "vfxStyle": "cross_slash",
        "asuraEffectName": "bm_master_bloodhunter",
        "hitCount": 3,
        "drainHpPct": 0.3
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_2800",
        "name": "เร่งกำลังจู่โจม",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · และต้องใส่อาวุธประเภทดาบคู่"
      },
      {
        "id": "sk_2801",
        "name": "ดาบคู่ผ่ามิติ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ให้ความสามารถกระโดดเข้าโจมตีเป้าหมาย, ธาตุโจมตีปัจจุบัน แก่ผู้ใช้ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · บัฟตัวเอง: จิตสังหาร (มีเงื่อนไข): 30 วิ"
      },
      {
        "id": "sk_2802",
        "name": "ผ่าสามพิภพ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · และต้องใส่อาวุธประเภทดาบมือเดียว 2 เล่ม"
      },
      {
        "id": "sk_2803",
        "name": "ตวัดดาบทำลาย",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 35 หน่วย · รัศมี (ช่อง) [1]: 10 · ความเสียหายกายภาพ · ตามอาวุธ: 600%"
      },
      {
        "id": "sk_2804",
        "name": "ดาบพิโรธ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · และต้องใส่อาวุธประเภทดาบใหญ่"
      },
      {
        "id": "sk_2805",
        "name": "สมาธิในการต่อสู้",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · เพิ่มความสามารถตามสถานะของผู้ใช้"
      },
      {
        "id": "sk_2806",
        "name": "กระบวนท่าทำลาย",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · ต้องใส่อาวุธประเภทดาบ"
      },
      {
        "id": "sk_2807",
        "name": "กระบวนท่าทะลายฟ้า",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · ต้องใส่อาวุธประเภทดาบ"
      },
      {
        "id": "sk_2808",
        "name": "กระบวนท่าถล่มปฐพี",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · ต้องใส่อาวุธประเภทดาบ"
      },
      {
        "id": "sk_2809",
        "name": "กระบวนท่าสวรรค์คลั่ง",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · ต้องใส่อาวุธประเภทดาบ"
      },
      {
        "id": "sk_2810",
        "name": "กระบวนท่าโลกาวินาศ",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · ต้องใส่อาวุธประเภทดาบ"
      },
      {
        "id": "sk_2811",
        "name": "กระบวนท่านรกเดือด",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · ต้องใส่อาวุธประเภทดาบ"
      },
      {
        "id": "sk_2812",
        "name": "ดาบผ่าอากาศ",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีศัตรูทั้งหมดที่อยู่ในทางของเป้าหมาย(มีผลทำให้มึนงง 2 วินาที) · และต้องใส่อาวุธประเภทดาบ"
      },
      {
        "id": "sk_2813",
        "name": "เร่งจิตจู่โจม",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · และต้องใส่อาวุธประเภทดาบใหญ่"
      },
      {
        "id": "sk_2814",
        "name": "โจมตีสวนกลับ",
        "meta": "max 10 · —",
        "description": "โจมตีสวนกลับ (max 10 · —)"
      },
      {
        "id": "sk_2815",
        "name": "ดาบธาตุดิน",
        "meta": "max 1 · —",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · และต้องใส่อาวุธประเภทดาบ หรือดาบใหญ่"
      },
      {
        "id": "sk_2816",
        "name": "ดาบธาตุน้ำ",
        "meta": "max 1 · —",
        "description": "บัฟตัวเอง · และต้องใส่อาวุธประเภทดาบ หรือดาบใหญ่"
      },
      {
        "id": "sk_2817",
        "name": "ดาบธาตุลม",
        "meta": "max 1 · —",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · และต้องใส่อาวุธประเภทดาบ หรือดาบใหญ่"
      },
      {
        "id": "sk_2818",
        "name": "ดาบธาตุไฟ",
        "meta": "max 1 · —",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · และต้องใส่อาวุธประเภทดาบ หรือดาบใหญ่"
      },
      {
        "id": "sk_8020",
        "name": "สวนกลับ",
        "meta": "max 10 · —",
        "description": "ให้ความสามารถสวนกลับการโจมตีแก่ผู้ใช้ · บัฟตัวเอง: สวนกลับ: เปิด / ปิด"
      },
      {
        "id": "sk_1307",
        "name": "ความรู้เรื่องคอมโบประยุกต์",
        "meta": "max 1 · ติดตัว",
        "description": "— · 1. เกร็งแขนฟาด"
      },
      {
        "id": "sk_2700",
        "name": "ความชำนาญดาบคู่",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพ(มือรอง): -5% · อัตราแม่นยำรอง: - · โป๊ะเช๊ะ(มือรอง): -2.50 หน่วย"
      },
      {
        "id": "sk_2701",
        "name": "ความชำนาญดาบใหญ่",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +20% · อัตราโจมตีกายภาพสูงสุด: +20% · พลังโจมตีกายภาพ(มือหลัก): +200 หน่วย · โอกาสยกอุปกรณ์ป้องกัน: +10.00%"
      },
      {
        "id": "sk_2702",
        "name": "ใช้ดาบป้องกัน",
        "meta": "max 5 · ติดตัว",
        "description": "โอกาสยกอุปกรณ์ป้องกัน: +10.00%"
      },
      {
        "id": "sk_2703",
        "name": "เส้นทางจอมดาบ",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +50 หน่วย · ต้านทานอาการมึน: +5.00% · ต้านทานห้ามเดิน: +5.00% · ต้านทานห้ามกระทำ: +5.00%"
      }
    ]
  },
  "assassin": {
    "id": "assassin",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "ranger"
    ],
    "name": "แอสแซสซิน",
    "nameEn": "Assassin",
    "title": "แอสแซสซิน (Assassin)",
    "roleSummary": "แอสแซสซิน มือสังหารผู้เร้นกายลึกลับ",
    "weapons": [
      "มีดสั้น",
      "ปลอกแขน"
    ],
    "portraitUrl": "/src/assets/images/class_ranger_1797223529702.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_assassin.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_ass_g.png",
    "accentColor": "#a855f7",
    "cloakColor": "#3b0764",
    "baseStats": {
      "str": 14,
      "agi": 24,
      "vit": 10,
      "int": 5,
      "dex": 17
    },
    "attackRange": 68,
    "isMagicBasic": false,
    "starterWeaponId": "wp_shadow_dagger",
    "spiritName": "ดวงจิตแห่งแอสแซสซิน",
    "spiritSkillName": "เชิดเงาสังหาร",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 20,
      "matk": 10,
      "hit": 10,
      "flee": 20,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 10,
      "mdef": 10
    },
    "skills": [
      {
        "id": "assassin_3002",
        "wikiId": 3002,
        "slotIndex": 0,
        "name": "พุ่งแทง",
        "nameEn": "พุ่งแทง",
        "description": "ให้ความสามารถกระโดดเข้าโจมตีเป้าหมาย, ธาตุโจมตีปัจจุบัน แก่ผู้ใช้ · ต้องเสีย MP 25 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายกายภาพ · ตามอาวุธ: 500%",
        "mpCost": 22,
        "cooldownMs": 3400,
        "range": 220,
        "aoeRadius": 85,
        "multiplier": 2.1,
        "isMagic": false,
        "kind": "dash",
        "color": "#a855f7",
        "vfxStyle": "dash_strike",
        "asuraEffectName": "assassin_a_double_dagger"
      },
      {
        "id": "assassin_3009",
        "wikiId": 3009,
        "slotIndex": 1,
        "name": "พยุหดารา",
        "nameEn": "พยุหดารา",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ระยะ (ช่อง): 1 · จำนวนครั้ง: 10",
        "mpCost": 36,
        "cooldownMs": 6500,
        "range": 210,
        "aoeRadius": 160,
        "multiplier": 2.3,
        "isMagic": false,
        "kind": "damage",
        "color": "#c084fc",
        "vfxStyle": "shuriken_storm",
        "asuraEffectName": "shuriken_tornado",
        "hitCount": 4
      },
      {
        "id": "assassin_3003",
        "wikiId": 3003,
        "slotIndex": 2,
        "name": "หมื่นมีดทิ่มแทง",
        "nameEn": "หมื่นมีดทิ่มแทง",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 25 หน่วย · ระยะ (ช่อง): 1 · จำนวนครั้ง [1]: 5",
        "mpCost": 28,
        "cooldownMs": 4200,
        "range": 95,
        "aoeRadius": 65,
        "multiplier": 0.62,
        "isMagic": false,
        "kind": "damage",
        "color": "#e879f9",
        "vfxStyle": "dagger_flurry",
        "asuraEffectName": "knife_one_kill",
        "hitCount": 5
      },
      {
        "id": "assassin_3000",
        "wikiId": 3000,
        "slotIndex": 3,
        "name": "พรางตัว",
        "nameEn": "พรางตัว",
        "description": "เพิ่มระดับการพรางตัว ให้ผู้ใช้ · ต้องเสีย MP 20 หน่วย · บัฟตัวเอง: พรางตัว: 10 วิ",
        "mpCost": 24,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.15,
        "isMagic": false,
        "kind": "buff",
        "color": "#7e22ce",
        "vfxStyle": "buff_stealth",
        "asuraEffectName": "assassin_3rd_poison_body",
        "buffProfile": "stealth",
        "durationMs": 18000
      },
      {
        "id": "assassin_spirit_8350",
        "wikiId": 8350,
        "slotIndex": 4,
        "name": "เชิดเงาสังหาร",
        "nameEn": "เชิดเงาสังหาร",
        "description": "ขัดจังหวะการใช้ทักษะของศัตรู สลายบัฟประเภทพรางตัวและอมตะ พร้อมกับโจมตีแบบลด HP โดยตรงบนพื้นที่ · รัศมี (ช่อง): 24 · อัญเชิญ: การจู่โจมจากเงา: 10 วิ",
        "mpCost": 75,
        "cooldownMs": 16000,
        "range": 145,
        "aoeRadius": 175,
        "multiplier": 3.35,
        "isMagic": false,
        "kind": "damage",
        "color": "#9333ea",
        "isSpiritSkill": true,
        "vfxStyle": "dark_void",
        "asuraEffectName": "assassin_3rd_dark_fog",
        "hitCount": 3,
        "element": "ธาตุมืด"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_3000",
        "name": "พรางตัว",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มระดับการพรางตัว ให้ผู้ใช้ · ต้องเสีย MP 20 หน่วย · บัฟตัวเอง: พรางตัว: 10 วิ"
      },
      {
        "id": "sk_3002",
        "name": "พุ่งแทง",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ให้ความสามารถกระโดดเข้าโจมตีเป้าหมาย, ธาตุโจมตีปัจจุบัน แก่ผู้ใช้ · ต้องเสีย MP 25 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายกายภาพ · ตามอาวุธ: 500%"
      },
      {
        "id": "sk_3003",
        "name": "หมื่นมีดทิ่มแทง",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 25 หน่วย · ระยะ (ช่อง): 1 · จำนวนครั้ง [1]: 5"
      },
      {
        "id": "sk_3004",
        "name": "ผสมยาชา",
        "meta": "max 1 · —",
        "description": "สร้างของ · ขวดยาเปล่า, สปอร์เห็ดพิษพริกแดง, พริกเหลือง และพริกเขียว"
      },
      {
        "id": "sk_3005",
        "name": "ผสมยากล่อมประสาท",
        "meta": "max 1 · —",
        "description": "สร้างของ · ขวดยาเปล่า, เอ็กซ์โตพลาสซึ่มผงเห็ดพิษ, เห็ดพิษเรืองแสงและเข็มใน"
      },
      {
        "id": "sk_3006",
        "name": "ผสมสารหนู",
        "meta": "max 1 · —",
        "description": "สร้างของ · ขวดยาเปล่า, หนวดพิษเกลือ, พริกเดือด และหางหนู"
      },
      {
        "id": "sk_3007",
        "name": "ตัดชีพจร",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 4 · ฟื้นฟู HP (มีเงื่อนไข): -1"
      },
      {
        "id": "sk_3009",
        "name": "พยุหดารา",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ระยะ (ช่อง): 1 · จำนวนครั้ง: 10"
      },
      {
        "id": "sk_3011",
        "name": "บอลเวทสรรพธาตุ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุไฟ, ธาตุน้ำ, ธาตุลม, ธาตุดิน ใส่กลุ่มเป้าหมาย · ระยะ (ช่อง): 8 · กระจายกายภาพรอบเป้า · ดิน: 400%"
      },
      {
        "id": "sk_3012",
        "name": "หมื่นมีดซัดขว้าง",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · จำนวนครั้ง: 10 · รัศมี (ช่อง): 12"
      },
      {
        "id": "sk_3013",
        "name": "ผสมยาพิษ",
        "meta": "max 1 · เดี่ยว",
        "description": "แลกเปลี่ยน: 1"
      },
      {
        "id": "sk_8300",
        "name": "พันธมิตรแห่งเงา",
        "meta": "max 10 · —",
        "description": "เปิด/ปิด · เพิ่มความสามารถของทักษะหลบหลีกไร้ลักษณ์และเพิ่มหลบหลีกเวท ซึ่งจะหนีไปข้างหลัง 4 ช่อง หลังจากนั้นจะหายตัว 2 วินาที · บัฟตัวเอง: พันธมิตรแห่งเงา: เปิด / ปิด"
      },
      {
        "id": "sk_8330",
        "name": "ร่างกายพิษ",
        "meta": "max 10 · —",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 3 ช่อง"
      },
      {
        "id": "sk_1600",
        "name": "ความชำนาญการใช้มีด",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +20% · โป๊ะเช๊ะหลัก: +4.00 หน่วย"
      },
      {
        "id": "sk_2901",
        "name": "ความชำนาญการปามีดสั้น",
        "meta": "max 1 · ติดตัว",
        "description": "ความชำนาญการปามีดสั้น (max 1 · ติดตัว)"
      },
      {
        "id": "sk_2902",
        "name": "ความชำนาญการปาดาวกระจาย",
        "meta": "max 5 · ติดตัว",
        "description": "โป๊ะเช๊ะหลัก: +10.00 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +20% · อัตราโจมตีกายภาพสูงสุด: +20%"
      },
      {
        "id": "sk_2903",
        "name": "ความชำนาญการปาบอล",
        "meta": "max 1 · ติดตัว",
        "description": "ติดตัว · ทำให้สามารถปาอาวุธประเภทบอล"
      },
      {
        "id": "sk_2904",
        "name": "พลิ้วไหวไร้ลักษณ์",
        "meta": "max 5 · ติดตัว",
        "description": "หลบหลีกกายภาพ: +75 หน่วย · หลบหลีกไร้ลักษณ์: +10.00 หน่วย · ความแรงโป๊ะเช๊ะ: +200%"
      },
      {
        "id": "sk_2905",
        "name": "ความชำนาญการใช้มีดคู่",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพ(มือรอง): -25% · อัตราแม่นยำรอง: - · โป๊ะเช๊ะ(มือรอง): -0.50 หน่วย"
      },
      {
        "id": "sk_2907",
        "name": "ความชำนาญการใช้พิษ",
        "meta": "max 5 · ติดตัว",
        "description": "ต้านทานพิษ: +50.00% · ต้านทานอาการมึน: +10.00% · ต้านทานห้ามเดิน: +10.00% · ต้านทานจิตใจ: +10.00%"
      },
      {
        "id": "sk_3001",
        "name": "แทงข้างหลัง",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +100 หน่วย · โป๊ะเช๊ะขณะโจมตี: +10.00 หน่วย"
      },
      {
        "id": "sk_3008",
        "name": "พิษขั้นสูง",
        "meta": "max 5 · ติดตัว",
        "description": "พิษขั้นสูง (max 5 · ติดตัว)"
      }
    ]
  },
  "sharpshooter": {
    "id": "sharpshooter",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "ranger"
    ],
    "name": "ชาร์ปชูตเตอร์",
    "nameEn": "Sharpshooter",
    "title": "ชาร์ปชูตเตอร์ (Sharpshooter)",
    "roleSummary": "ชาร์ปชูตเตอร์ นักล่าผู้มีสายตาดุจดั่งพญาอินทรี",
    "weapons": [
      "ธนู"
    ],
    "portraitUrl": "/src/assets/images/class_ranger_1797223529702.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_sharpshooter.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_sharp_b.png",
    "accentColor": "#14b8a6",
    "cloakColor": "#115e59",
    "baseStats": {
      "str": 10,
      "agi": 20,
      "vit": 10,
      "int": 6,
      "dex": 24
    },
    "attackRange": 270,
    "isMagicBasic": false,
    "starterWeaponId": "wp_gale_bow",
    "spiritName": "ดวงจิตแห่งชาร์ปชูตเตอร์",
    "spiritSkillName": "กับดักเถาวัลย์",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 20,
      "matk": 10,
      "hit": 20,
      "flee": 10,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 10,
      "mdef": 10
    },
    "skills": [
      {
        "id": "sharpshooter_3403",
        "wikiId": 3403,
        "slotIndex": 0,
        "name": "เล็งยิงจุดตาย",
        "nameEn": "เล็งยิงจุดตาย",
        "description": "ระยะ (ช่อง): 1 · จำนวนเป้า: 4 · รัศมี (ช่อง): 8 · ความเสียหายกายภาพ · ตามอาวุธ: 700%",
        "mpCost": 24,
        "cooldownMs": 2600,
        "range": 320,
        "aoeRadius": 50,
        "multiplier": 2.45,
        "isMagic": false,
        "kind": "damage",
        "color": "#10b981",
        "vfxStyle": "arrow_shot",
        "asuraEffectName": "sharpshooter_a_shoot_kill"
      },
      {
        "id": "sharpshooter_3404",
        "wikiId": 3404,
        "slotIndex": 1,
        "name": "ศรกัมปนาท",
        "nameEn": "ศรกัมปนาท",
        "description": "ระยะ (ช่อง): 1 · จำนวนครั้ง [1]: 7 · รัศมี (ช่อง) [1]: 16 · ฟื้นฟู HP: -8",
        "mpCost": 38,
        "cooldownMs": 5200,
        "range": 300,
        "aoeRadius": 175,
        "multiplier": 2.35,
        "isMagic": false,
        "kind": "damage",
        "color": "#34d399",
        "vfxStyle": "arrow_rain",
        "asuraEffectName": "sharpshooter_a_arrow_thundering",
        "hitCount": 3
      },
      {
        "id": "sharpshooter_3408",
        "wikiId": 3408,
        "slotIndex": 2,
        "name": "ก้าวพริบตา",
        "nameEn": "ก้าวพริบตา",
        "description": "กระโดดไปยังตำแหน่งเป้าหมายบนพื้นที่ · ต้องเสีย MP 1 หน่วย · ระยะ (ช่อง): 28 · บัฟตัวเอง: เพิ่มอำนาจการทำลายล้าง: 0 วิ",
        "mpCost": 18,
        "cooldownMs": 5000,
        "range": 225,
        "aoeRadius": 85,
        "multiplier": 1.5,
        "isMagic": false,
        "kind": "dash",
        "color": "#6ee7b7",
        "vfxStyle": "dash_strike",
        "asuraEffectName": "sharpshooter_t_step_speed"
      },
      {
        "id": "sharpshooter_3409",
        "wikiId": 3409,
        "slotIndex": 3,
        "name": "สมาธิขั้นสูง",
        "nameEn": "สมาธิขั้นสูง",
        "description": "สลายบัฟทุกๆ 3 วินาที และเพิ่มอัตราโจมตีกายภาพต่ำสุด, อัตราโจมตีกายภาพสูงสุด, แม่นยำหลัก ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · บัฟตัวเอง: ตั้งสมาธิ: เปิด / ปิด",
        "mpCost": 35,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.2,
        "isMagic": false,
        "kind": "buff",
        "color": "#22c55e",
        "vfxStyle": "buff_precision",
        "asuraEffectName": "sharp_3rd_soul_arrow_buff",
        "buffProfile": "precision",
        "durationMs": 22000
      },
      {
        "id": "sharpshooter_spirit_8450",
        "wikiId": 8450,
        "slotIndex": 4,
        "name": "กับดักเถาวัลย์",
        "nameEn": "กับดักเถาวัลย์",
        "description": "กับดัก · 0-0.5 วินาที",
        "mpCost": 60,
        "cooldownMs": 14000,
        "range": 285,
        "aoeRadius": 165,
        "multiplier": 3.1,
        "isMagic": false,
        "kind": "damage",
        "color": "#15803d",
        "isSpiritSkill": true,
        "vfxStyle": "earth_quake",
        "asuraEffectName": "trap_hold01",
        "element": "ธาตุดิน"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_3403",
        "name": "เล็งยิงจุดตาย",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ระยะ (ช่อง): 1 · จำนวนเป้า: 4 · รัศมี (ช่อง): 8 · ความเสียหายกายภาพ · ตามอาวุธ: 700%"
      },
      {
        "id": "sk_3404",
        "name": "ศรกัมปนาท",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "ระยะ (ช่อง): 1 · จำนวนครั้ง [1]: 7 · รัศมี (ช่อง) [1]: 16 · ฟื้นฟู HP: -8"
      },
      {
        "id": "sk_3408",
        "name": "ก้าวพริบตา",
        "meta": "max 5 · หมู่",
        "description": "กระโดดไปยังตำแหน่งเป้าหมายบนพื้นที่ · ต้องเสีย MP 1 หน่วย · ระยะ (ช่อง): 28 · บัฟตัวเอง: เพิ่มอำนาจการทำลายล้าง: 0 วิ"
      },
      {
        "id": "sk_3409",
        "name": "สมาธิขั้นสูง",
        "meta": "max 5 · เดี่ยว",
        "description": "สลายบัฟทุกๆ 3 วินาที และเพิ่มอัตราโจมตีกายภาพต่ำสุด, อัตราโจมตีกายภาพสูงสุด, แม่นยำหลัก ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · บัฟตัวเอง: ตั้งสมาธิ: เปิด / ปิด"
      },
      {
        "id": "sk_3411",
        "name": "ศรสลายพลัง",
        "meta": "max 1 · —",
        "description": "โจมตี 1 เป้าหมาย · อาวุธประเภทธนู และลูกธนู 1 ลูก"
      },
      {
        "id": "sk_3412",
        "name": "ศรจิตรวมเป็นหนึ่ง",
        "meta": "max 1 · —",
        "description": "บัฟตัวเอง · บัฟตัวเองเพื่อเตรียมพร้อมสำหรับยิงศรสลายพลัง"
      },
      {
        "id": "sk_8410",
        "name": "ศรสายฟ้าฟาด",
        "meta": "max 10 · —",
        "description": "เพิ่มศาสตราเวท ให้ผู้ใช้ · บัฟตัวเอง: ไฟฟ้าสถิตย์: เปิด / ปิด"
      },
      {
        "id": "sk_8420",
        "name": "ล็อคเป้า",
        "meta": "max 10 · —",
        "description": "คำสาปให้โดนทักษะเหมือนเป้าหมายแรก บนพื้นที่ · ต้องเสีย MP 5 หน่วย · ระยะ (ช่อง): 1 · จำนวนเป้า: 4"
      },
      {
        "id": "sk_1702",
        "name": "ศรอัดกระแทก",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 15 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 150%"
      },
      {
        "id": "sk_1703",
        "name": "ยิงธนูปูพรม",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "ระยะ (ช่อง): 1 · รัศมี (ช่อง): 12 · ความเสียหายกายภาพ · ตามอาวุธ: 250% · + ต่อ Lv ของ เล็งสกัดการเคลื่อนไหว: +10%"
      },
      {
        "id": "sk_3300",
        "name": "เพิ่มอำนาจการทำลายล้าง",
        "meta": "max 5 · ติดตัว",
        "description": "เพิ่มอำนาจการทำลายล้าง (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3301",
        "name": "เพิ่มความเร็วในการยิง",
        "meta": "max 5 · ติดตัว",
        "description": "เพิ่มความเร็วในการยิง (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3302",
        "name": "นัยตาเหยี่ยว",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +100 หน่วย"
      },
      {
        "id": "sk_3303",
        "name": "ความชำนาญการเล็งธนู",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +50%"
      },
      {
        "id": "sk_3400",
        "name": "เล็งสกัดการเคลื่อนไหว",
        "meta": "max 5 · ติดตัว",
        "description": "เล็งสกัดการเคลื่อนไหว (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3401",
        "name": "เล็งสกัดการโจมตี",
        "meta": "max 5 · ติดตัว",
        "description": "เล็งสกัดการโจมตี (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3402",
        "name": "เล็งเปิดเกราะ",
        "meta": "max 5 · ติดตัว",
        "description": "เล็งเปิดเกราะ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3405",
        "name": "ศรวายุ",
        "meta": "max 5 · ติดตัว",
        "description": "ศรวายุ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_3406",
        "name": "ศรรัศมีตะวัน",
        "meta": "max 5 · ติดตัว",
        "description": "ศรรัศมีตะวัน (max 5 · ติดตัว)"
      }
    ]
  },
  "treasurehunter": {
    "id": "treasurehunter",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "ranger"
    ],
    "name": "เทรเชอร์ฮันเตอร์",
    "nameEn": "Treasure Hunter",
    "title": "เทรเชอร์ฮันเตอร์ (Treasure Hunter)",
    "roleSummary": "เทรเชอร์ฮันเตอร์ จอมโจรทรงเสน่ห์ผู้มั่งคั่ง",
    "weapons": [
      "มีดสั้น",
      "ปืนพก",
      "แส้",
      "หน้าไม้"
    ],
    "portraitUrl": "/src/assets/images/class_ranger_1797223529702.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_treasurehunter.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_tre_b.png",
    "accentColor": "#eab308",
    "cloakColor": "#713f12",
    "baseStats": {
      "str": 12,
      "agi": 18,
      "vit": 13,
      "int": 10,
      "dex": 17
    },
    "attackRange": 230,
    "isMagicBasic": false,
    "starterWeaponId": "wp_gale_bow",
    "spiritName": "ดวงจิตแห่งเทรเชอฮันเตอร์",
    "spiritSkillName": "ระเบิดห้วงเวลา",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 10,
      "matk": 10,
      "hit": 20,
      "flee": 20,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 10,
      "mdef": 10
    },
    "skills": [
      {
        "id": "treasurehunter_4410",
        "wikiId": 4410,
        "slotIndex": 0,
        "name": "เล็งยิงประณีต",
        "nameEn": "เล็งยิงประณีต",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 1,000%",
        "mpCost": 26,
        "cooldownMs": 2600,
        "range": 280,
        "aoeRadius": 50,
        "multiplier": 2.3,
        "isMagic": false,
        "kind": "damage",
        "color": "#fbbf24",
        "vfxStyle": "bullet_shot",
        "asuraEffectName": "bullet_gun"
      },
      {
        "id": "treasurehunter_4404",
        "wikiId": 4404,
        "slotIndex": 1,
        "name": "พายุแส้",
        "nameEn": "พายุแส้",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 60 หน่วย · จำนวนครั้ง [1]: 14 · จำนวนครั้ง [2]: 14",
        "mpCost": 40,
        "cooldownMs": 5000,
        "range": 155,
        "aoeRadius": 165,
        "multiplier": 2.3,
        "isMagic": false,
        "kind": "damage",
        "color": "#f59e0b",
        "vfxStyle": "whip_lash",
        "asuraEffectName": "whip_bash",
        "hitCount": 4
      },
      {
        "id": "treasurehunter_4402",
        "wikiId": 4402,
        "slotIndex": 2,
        "name": "ปาเหรียญ",
        "nameEn": "ปาเหรียญ",
        "description": "โจมตี 1 เป้าหมาย · 20 ช่อง",
        "mpCost": 22,
        "cooldownMs": 6000,
        "range": 245,
        "aoeRadius": 95,
        "multiplier": 2.55,
        "isMagic": false,
        "kind": "damage",
        "color": "#fde047",
        "vfxStyle": "coin_toss",
        "asuraEffectName": "coin_hit"
      },
      {
        "id": "treasurehunter_4406",
        "wikiId": 4406,
        "slotIndex": 3,
        "name": "ก้าวลมกรด",
        "nameEn": "ก้าวลมกรด",
        "description": "เปิด/ปิด · ใช้ MP 10 ในการเปิดใช้",
        "mpCost": 22,
        "cooldownMs": 15000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.2,
        "isMagic": false,
        "kind": "buff",
        "color": "#38bdf8",
        "vfxStyle": "buff_speed",
        "asuraEffectName": "treasurehunter_cheer",
        "buffProfile": "speed",
        "durationMs": 20000
      },
      {
        "id": "treasurehunter_spirit_8550",
        "wikiId": 8550,
        "slotIndex": 4,
        "name": "ระเบิดห้วงเวลา",
        "nameEn": "ระเบิดห้วงเวลา",
        "description": "โจมตีเป็นหมู่ · 16 ช่อง",
        "mpCost": 75,
        "cooldownMs": 15000,
        "range": 240,
        "aoeRadius": 185,
        "multiplier": 3.25,
        "isMagic": false,
        "kind": "damage",
        "color": "#d97706",
        "isSpiritSkill": true,
        "vfxStyle": "spirit_nova",
        "asuraEffectName": "treasure_3rd_time_stop"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_4400",
        "name": "โชคดี",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มความสามารถให้ผู้ใช้ · 1 วินาทีระยะเวลาหลังใช้ : 30 วินาที"
      },
      {
        "id": "sk_4401",
        "name": "สะเดาะกุญแจ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "พิเศษ · 3-5 วินาทีระยะเวลาหลังใช้ : 30 วินาที"
      },
      {
        "id": "sk_4402",
        "name": "ปาเหรียญ",
        "meta": "max 1 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_4403",
        "name": "พันธนาการ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "พันธนาการเพื่อให้ติดห้ามเดิน, โจมตีไม่ได้ ใส่เป้าหมาย · ต้องเสีย MP 50 หน่วย · ระยะ (ช่อง): 1 · จำนวนเป้า: 6"
      },
      {
        "id": "sk_4404",
        "name": "พายุแส้",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 60 หน่วย · จำนวนครั้ง [1]: 14 · จำนวนครั้ง [2]: 14"
      },
      {
        "id": "sk_4405",
        "name": "แส้จู่โจม",
        "meta": "max 5 · —",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 25 หน่วย · ระยะ (ช่อง): 1 · จำนวนครั้ง: 3"
      },
      {
        "id": "sk_4406",
        "name": "ก้าวลมกรด",
        "meta": "max 5 · เดี่ยว",
        "description": "เปิด/ปิด · ใช้ MP 10 ในการเปิดใช้"
      },
      {
        "id": "sk_4407",
        "name": "เชียร์",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 14 ช่อง"
      },
      {
        "id": "sk_4408",
        "name": "กลมกลืนกับธรรมชาติ",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มระดับการพรางตัว ให้ผู้ใช้ · ต้องเสีย MP 25 หน่วย · บัฟตัวเอง: กลมกลืนกับธรรมชาติ: 15 วิ"
      },
      {
        "id": "sk_4409",
        "name": "ชิงสมบัติ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ขโมย · ขโมยของจากMonster เท่านั้น ซึ่ง Monster 1 ตัวสามารถขโมยของได้ 1 ครั้งซึ่งจะขโมยอีกไม่ได้เลย(แม้จะไม่ได้ ITEM)(หมายเหตุ : ค่า LUK มีผลต่อทักษะนี้)"
      },
      {
        "id": "sk_4410",
        "name": "เล็งยิงประณีต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 1,000%"
      },
      {
        "id": "sk_4411",
        "name": "เล็งยิงหมดแม๊ก",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 1 · จำนวนครั้ง [2]: 7"
      },
      {
        "id": "sk_4416",
        "name": "ศรอัสนีบาต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่กลุ่มเป้าหมาย · ต้องเสีย MP 45 หน่วย · ระยะ (ช่อง): 1 · ผลักถอย: 5"
      },
      {
        "id": "sk_4417",
        "name": "สะบั้นจุดอ่อน",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 8 · รัศมี (ช่อง) [2]: 5"
      },
      {
        "id": "sk_4419",
        "name": "ชมเชย",
        "meta": "max 1 · —",
        "description": "พูดใส่ 1 เป้าหมาย · 22 ช่อง"
      },
      {
        "id": "sk_4420",
        "name": "ดูถูก",
        "meta": "max 1 · —",
        "description": "พูดใส่ 1 เป้าหมาย · 22 ช่อง"
      },
      {
        "id": "sk_4421",
        "name": "ตะโกน",
        "meta": "max 1 · —",
        "description": "พูดใส่รอบตัวผู้ใช้ · 30x30 ช่อง"
      },
      {
        "id": "sk_4422",
        "name": "จับมอนสเตอร์(1)",
        "meta": "max 1 · —",
        "description": "ใช้ใส่ 1 เป้าหมาย · จับมอนสเตอร์เก็บไว้ในช่องที่ 1 ทั่วไปยิ่งมอนสเตอร์เลเวลสูงยิ่งจับยากขึ้น โอกาสในการจับสำเร็จจะเพิ่มขึ้นเมื่อมอนสเตอร์ HP เหลือน้อยลง"
      },
      {
        "id": "sk_4423",
        "name": "ใช้งานมอนสเตอร์(1)",
        "meta": "max 1 · —",
        "description": "กดใช้ · เรียกใช้งานมอนสเตอร์ที่จับไว้ในช่องที่ 1 และสถานะฝึกมอนสเตอร์จะลดเวลาลง 20 นาที"
      },
      {
        "id": "sk_4424",
        "name": "จับมอนสเตอร์(2)",
        "meta": "max 1 · —",
        "description": "ใช้ใส่ 1 เป้าหมาย · จับมอนสเตอร์เก็บไว้ในช่องที่ 2 ทั่วไปยิ่งมอนสเตอร์เลเวลสูงยิ่งจับยากขึ้น โอกาสในการจับสำเร็จจะเพิ่มขึ้นเมื่อมอนสเตอร์ HP เหลือน้อยลง"
      },
      {
        "id": "sk_4425",
        "name": "ใช้งานมอนสเตอร์(2)",
        "meta": "max 1 · —",
        "description": "กดใช้ · เรียกใช้งานมอนสเตอร์ที่จับไว้ในช่องที่ 2 และสถานะฝึกมอนสเตอร์จะลดเวลาลง 20 นาที"
      },
      {
        "id": "sk_4426",
        "name": "จับมอนสเตอร์(3)",
        "meta": "max 1 · —",
        "description": "ใช้ใส่ 1 เป้าหมาย · จับมอนสเตอร์เก็บไว้ในช่องที่ 3 ทั่วไปยิ่งมอนสเตอร์เลเวลสูงยิ่งจับยากขึ้น โอกาสในการจับสำเร็จจะเพิ่มขึ้นเมื่อมอนสเตอร์ HP เหลือน้อยลง"
      },
      {
        "id": "sk_4427",
        "name": "ใช้งานมอนสเตอร์(3)",
        "meta": "max 1 · —",
        "description": "กดใช้ · เรียกใช้งานมอนสเตอร์ที่จับไว้ในช่องที่ 3 และสถานะฝึกมอนสเตอร์จะลดเวลาลง 20 นาที"
      },
      {
        "id": "sk_30155",
        "name": "ระบำอัคคี",
        "meta": "max 1 · —",
        "description": "บัฟตัวเอง · ความสามารถ"
      },
      {
        "id": "sk_1600",
        "name": "ความชำนาญการใช้มีด",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +20% · โป๊ะเช๊ะหลัก: +4.00 หน่วย"
      },
      {
        "id": "sk_1605",
        "name": "แม่นราวจับวาง",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +25 หน่วย"
      },
      {
        "id": "sk_4300",
        "name": "เท้าลมกรด",
        "meta": "max 1 · ติดตัว",
        "description": "ติดตัว · เพิ่มความเร็วในการเดิน 1"
      },
      {
        "id": "sk_4301",
        "name": "ค่าหัว",
        "meta": "max 5 · ติดตัว",
        "description": "ค่าหัว (max 5 · ติดตัว)"
      },
      {
        "id": "sk_4302",
        "name": "ความชำนาญการหาสมบัติ",
        "meta": "max 5 · ติดตัว",
        "description": "แบกน้ำหนัก: +2500.00 หน่วย"
      },
      {
        "id": "sk_4303",
        "name": "โกยแน่บขั้นสูง",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เมื่อถูกโจมตีจน HPเหลืออยู่ระดับหนึ่ง จะทำให้เดินเร็วขึ้นเป็นระยะเวลา 15 วินาที"
      },
      {
        "id": "sk_4306",
        "name": "ความชำนาญแส้",
        "meta": "max 5 · ติดตัว",
        "description": "ระยะโจมตี: +5 ช่อง · อัตราโจมตีกายภาพสูงสุด: +40%"
      },
      {
        "id": "sk_4307",
        "name": "ความชำนาญปืนสั้น",
        "meta": "max 5 · ติดตัว",
        "description": "ระยะโจมตี: +3 ช่อง · แม่นยำหลัก: +50 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +50%"
      },
      {
        "id": "sk_4412",
        "name": "มีดลมกรด",
        "meta": "max 5 · ติดตัว",
        "description": "การโจมตีซ้อน: +2 หน่วย"
      },
      {
        "id": "sk_4413",
        "name": "เผยจุดอ่อน",
        "meta": "max 5 · ติดตัว",
        "description": "เผยจุดอ่อน (max 5 · ติดตัว)"
      },
      {
        "id": "sk_4414",
        "name": "เล็งแขน",
        "meta": "max 5 · ติดตัว",
        "description": "เล็งแขน (max 5 · ติดตัว)"
      },
      {
        "id": "sk_4415",
        "name": "เล็งขา",
        "meta": "max 5 · ติดตัว",
        "description": "เล็งขา (max 5 · ติดตัว)"
      }
    ]
  },
  "wizard": {
    "id": "wizard",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "caster"
    ],
    "name": "วิซาร์ด",
    "nameEn": "Wizard",
    "title": "วิซาร์ด (Wizard)",
    "roleSummary": "วิซาด/วิทซ์ จอมอาคมผู้เข้าถึงพลังแห่งธรรมชาติ",
    "weapons": [
      "คฑา",
      "ไม้เท้า"
    ],
    "portraitUrl": "/src/assets/images/class_mage_1797223528995.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_wizard.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_wiz_g.png",
    "accentColor": "#6366f1",
    "cloakColor": "#312e81",
    "baseStats": {
      "str": 4,
      "agi": 9,
      "vit": 10,
      "int": 28,
      "dex": 19
    },
    "attackRange": 260,
    "isMagicBasic": true,
    "starterWeaponId": "wp_flame_staff",
    "spiritName": "ดวงจิตแห่งวิซาร์ด/วิทซ์",
    "spiritSkillName": "เดจาวู",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 10,
      "matk": 20,
      "hit": 10,
      "flee": 10,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 10,
      "mdef": 20
    },
    "skills": [
      {
        "id": "wizard_3203",
        "wikiId": 3203,
        "slotIndex": 0,
        "name": "เสาอัคคี",
        "nameEn": "เสาอัคคี",
        "description": "ระยะ (ช่อง): 27 · จำนวนครั้ง: 9 · รัศมี (ช่อง): 3 · ความเสียหายเวท · ไฟ: 400%",
        "mpCost": 36,
        "cooldownMs": 3200,
        "range": 280,
        "aoeRadius": 155,
        "multiplier": 2.45,
        "isMagic": true,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "fire_pillar",
        "asuraEffectName": "wizard_a_fire_pillar",
        "hitCount": 3,
        "element": "ธาตุไฟ"
      },
      {
        "id": "wizard_3206",
        "wikiId": 3206,
        "slotIndex": 1,
        "name": "สายลมแห่งเหมันต์",
        "nameEn": "สายลมแห่งเหมันต์",
        "description": "โจมตีเวทธาตุน้ำ บนพื้นที่ · ต้องเสีย MP 1 หน่วย · จำนวนครั้ง: 24 · รัศมี (ช่อง): 7",
        "mpCost": 38,
        "cooldownMs": 4200,
        "range": 270,
        "aoeRadius": 170,
        "multiplier": 2.35,
        "isMagic": true,
        "kind": "damage",
        "color": "#38bdf8",
        "vfxStyle": "ice_frost",
        "asuraEffectName": "wizard_a_cold_storm",
        "hitCount": 3,
        "element": "ธาตุน้ำ"
      },
      {
        "id": "wizard_3215",
        "wikiId": 3215,
        "slotIndex": 2,
        "name": "เพลิงอัสนีบาต",
        "nameEn": "เพลิงอัสนีบาต",
        "description": "โจมตีเวทธาตุไฟ, ธาตุลม บนพื้นที่ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง) [1]: 12",
        "mpCost": 42,
        "cooldownMs": 5200,
        "range": 280,
        "aoeRadius": 175,
        "multiplier": 2.65,
        "isMagic": true,
        "kind": "damage",
        "color": "#eab308",
        "vfxStyle": "lightning",
        "asuraEffectName": "wizard_a_fire_lightning2",
        "hitCount": 2,
        "element": "ธาตุลม"
      },
      {
        "id": "wizard_3200",
        "wikiId": 3200,
        "slotIndex": 3,
        "name": "เกราะมนตรา",
        "nameEn": "เกราะมนตรา",
        "description": "บัฟตัวเอง: เกราะมนตรา (มีเงื่อนไข): เปิด / ปิด",
        "mpCost": 35,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.25,
        "isMagic": true,
        "kind": "buff",
        "color": "#818cf8",
        "vfxStyle": "buff_magic_shield",
        "asuraEffectName": "wizard_t_magic_shield",
        "buffProfile": "magic_shield",
        "durationMs": 22000
      },
      {
        "id": "wizard_spirit_8650",
        "wikiId": 8650,
        "slotIndex": 4,
        "name": "เดจาวู",
        "nameEn": "เดจาวู",
        "description": "ติดตัว · เมื่อใช้ทักษะจะมีโอกาสที่ทำให้ผลของทักษะนั้นเกิดขึ้นอีก ใช้ได้กับทักษะประเภทโจมตีหรือเวทมนตร์เท่านั้น",
        "mpCost": 75,
        "cooldownMs": 14000,
        "range": 275,
        "aoeRadius": 190,
        "multiplier": 1.75,
        "isMagic": true,
        "kind": "damage",
        "color": "#a855f7",
        "isSpiritSkill": true,
        "vfxStyle": "meteor",
        "asuraEffectName": "wizard_a_storm_ruthless",
        "hitCount": 2
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_3200",
        "name": "เกราะมนตรา",
        "meta": "max 5 · เดี่ยว",
        "description": "บัฟตัวเอง: เกราะมนตรา (มีเงื่อนไข): เปิด / ปิด"
      },
      {
        "id": "sk_3202",
        "name": "อัคคีทำลายล้าง",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุไฟ บนพื้นที่ · ต้องเสีย MP 1 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 10"
      },
      {
        "id": "sk_3203",
        "name": "เสาอัคคี",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "ระยะ (ช่อง): 27 · จำนวนครั้ง: 9 · รัศมี (ช่อง): 3 · ความเสียหายเวท · ไฟ: 400%"
      },
      {
        "id": "sk_3204",
        "name": "สัมผัสแห่งอิกนัส",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีและสาปให้แพ้ธาตุใส่เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · ไฟ: 100%"
      },
      {
        "id": "sk_3205",
        "name": "หอกวารี",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุน้ำ ใส่เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 2"
      },
      {
        "id": "sk_3206",
        "name": "สายลมแห่งเหมันต์",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีเวทธาตุน้ำ บนพื้นที่ · ต้องเสีย MP 1 หน่วย · จำนวนครั้ง: 24 · รัศมี (ช่อง): 7"
      },
      {
        "id": "sk_3207",
        "name": "สัมผัสแห่งอควา",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีและสาปให้แพ้ธาตุใส่เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · น้ำ: 100%"
      },
      {
        "id": "sk_3208",
        "name": "กงล้ออัสนีบาต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_3209",
        "name": "วายุคลั่ง",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีบนพื้นที่ · 16 ช่อง"
      },
      {
        "id": "sk_3210",
        "name": "สัมผัสแห่งเวนทัส",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีและสาปให้แพ้ธาตุใส่เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · ลม: 100%"
      },
      {
        "id": "sk_3211",
        "name": "ธรณีพิโรธ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_3212",
        "name": "พสุธากัมปนาท",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุดิน บนพื้นที่ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง) [1]: 12"
      },
      {
        "id": "sk_3213",
        "name": "สัมผัสแห่งเทอร์ร่า",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีและสาปให้แพ้ธาตุใส่เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · ดิน: 100%"
      },
      {
        "id": "sk_3214",
        "name": "หมอกแห่งเทอร์ร่า",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุน้ำ, ธาตุดิน บนพื้นที่ · ต้องเสีย MP 150 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง) [1]: 18"
      },
      {
        "id": "sk_3215",
        "name": "เพลิงอัสนีบาต",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุไฟ, ธาตุลม บนพื้นที่ · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง) [1]: 12"
      },
      {
        "id": "sk_8600",
        "name": "แรงโน้มถ่วง",
        "meta": "max 10 · —",
        "description": "โจมตีบนพื้นที่ · ใช้ MP 200 หน่วย"
      },
      {
        "id": "sk_8610",
        "name": "การจองจำจากธรรมชาติ",
        "meta": "max 10 · —",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 200 หน่วย"
      },
      {
        "id": "sk_8620",
        "name": "ท่องเวลา",
        "meta": "max 10 · —",
        "description": "บัฟตัวเอง · เพิ่มโอกาสโป๊ะเชะ เป็นระยะเวลา 20 วินาที"
      },
      {
        "id": "sk_3100",
        "name": "ศาสตร์แห่งมหาเวท",
        "meta": "max 5 · ติดตัว",
        "description": "MP MAX: +180 หน่วย · อัตราโจมตีเวทต่ำสุด: +25% · อัตราโจมตีเวทสูงสุด: +25%"
      },
      {
        "id": "sk_3101",
        "name": "สะกดเวลา",
        "meta": "max 5 · ติดตัว",
        "description": "ความเร็วในการร่ายเวท: +25%"
      },
      {
        "id": "sk_3102",
        "name": "พลังแห่งอิกนัส",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มพลังเวทธาตุไฟ"
      },
      {
        "id": "sk_3103",
        "name": "พลังแห่งอควา",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มพลังเวทธาตุน้ำ"
      },
      {
        "id": "sk_3104",
        "name": "พลังแห่งเวนทัส",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มพลังเวทธาตุลม"
      },
      {
        "id": "sk_3105",
        "name": "พลังแห่งเทอร์ร่า",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มพลังเวทธาตดิน"
      }
    ]
  },
  "cleric": {
    "id": "cleric",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "caster"
    ],
    "name": "เครลิค",
    "nameEn": "Cleric",
    "title": "เครลิค (Cleric)",
    "roleSummary": "เครลิค/นัน นักบวชแห่งศาสนจักรผู้โอบอ้อม",
    "weapons": [
      "ค้อน",
      "ไม้เท้า"
    ],
    "portraitUrl": "/src/assets/images/class_cleric_1797223529958.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_cleric.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_cleric_g.png",
    "accentColor": "#34d399",
    "cloakColor": "#064e3b",
    "baseStats": {
      "str": 6,
      "agi": 8,
      "vit": 17,
      "int": 25,
      "dex": 14
    },
    "attackRange": 220,
    "isMagicBasic": true,
    "starterWeaponId": "wp_lotus_mace",
    "spiritName": "ดวงจิตแห่งเครลิค/นัน",
    "spiritSkillName": "หัตถ์แห่งลูซิส",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 10,
      "matk": 20,
      "hit": 10,
      "flee": 10,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 10,
      "mdef": 20
    },
    "skills": [
      {
        "id": "cleric_3802",
        "wikiId": 3802,
        "slotIndex": 0,
        "name": "ลำแสงเทวะ",
        "nameEn": "ลำแสงเทวะ",
        "description": "โจมตีเวทธาตุแสง ใส่เป้าหมาย · ต้องเสีย MP 20 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า: 6",
        "mpCost": 22,
        "cooldownMs": 2400,
        "range": 265,
        "aoeRadius": 55,
        "multiplier": 2.2,
        "isMagic": true,
        "kind": "damage",
        "color": "#fde047",
        "vfxStyle": "holy_beam",
        "asuraEffectName": "cleric_m_god_light",
        "element": "ธาตุแสง"
      },
      {
        "id": "cleric_3801",
        "wikiId": 3801,
        "slotIndex": 1,
        "name": "ประกาศิตเทวะ",
        "nameEn": "ประกาศิตเทวะ",
        "description": "โจมตีเวทธาตุแสง บนพื้นที่ · ต้องเสีย MP 50 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 8",
        "mpCost": 46,
        "cooldownMs": 6500,
        "range": 250,
        "aoeRadius": 175,
        "multiplier": 2.55,
        "isMagic": true,
        "kind": "damage",
        "color": "#fef08a",
        "vfxStyle": "holy_cross",
        "asuraEffectName": "cleric_m_god_decree",
        "hitCount": 4,
        "element": "ธาตุแสง"
      },
      {
        "id": "cleric_3809",
        "wikiId": 3809,
        "slotIndex": 2,
        "name": "ฟื้นฟูขั้นสูง",
        "nameEn": "ฟื้นฟูขั้นสูง",
        "description": "ฟื้นฟูให้เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 20 · บัฟ / ดีบัฟเป้าหมาย: เพิ่ม HP MAX พิเศษจากการฟื้นฟูขั้นสูง (มีเงื่อนไข): 60 วิ",
        "mpCost": 36,
        "cooldownMs": 4500,
        "range": 240,
        "aoeRadius": 185,
        "multiplier": 2.1,
        "isMagic": true,
        "kind": "heal",
        "color": "#4ade80",
        "vfxStyle": "heal_light",
        "asuraEffectName": "cleric_m_hight_heal",
        "element": "ธาตุแสง"
      },
      {
        "id": "cleric_3800",
        "wikiId": 3800,
        "slotIndex": 3,
        "name": "ศาสตราแห่งลูซิส",
        "nameEn": "ศาสตราแห่งลูซิส",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง",
        "mpCost": 35,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 210,
        "multiplier": 0.25,
        "isMagic": true,
        "kind": "buff",
        "color": "#facc15",
        "vfxStyle": "buff_rally",
        "asuraEffectName": "cleric_m_god_weapon",
        "buffProfile": "rally",
        "durationMs": 24000,
        "element": "ธาตุแสง"
      },
      {
        "id": "cleric_spirit_8750",
        "wikiId": 8750,
        "slotIndex": 4,
        "name": "หัตถ์แห่งลูซิส",
        "nameEn": "หัตถ์แห่งลูซิส",
        "description": "สนับสนุนเพื่อน · 0-1 วินาที",
        "mpCost": 75,
        "cooldownMs": 22000,
        "range": 0,
        "aoeRadius": 200,
        "multiplier": 0.45,
        "isMagic": true,
        "kind": "buff",
        "color": "#fef9c3",
        "isSpiritSkill": true,
        "vfxStyle": "buff_holy",
        "asuraEffectName": "cleric_3rd_soul_column",
        "buffProfile": "holy_ward",
        "durationMs": 20000,
        "element": "ธาตุแสง"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_3800",
        "name": "ศาสตราแห่งลูซิส",
        "meta": "max 2 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_3801",
        "name": "ประกาศิตเทวะ",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุแสง บนพื้นที่ · ต้องเสีย MP 50 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 8"
      },
      {
        "id": "sk_3802",
        "name": "ลำแสงเทวะ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุแสง ใส่เป้าหมาย · ต้องเสีย MP 20 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า: 6"
      },
      {
        "id": "sk_3803",
        "name": "สุริยาสาดแสง",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีเวทธาตุแสง บนพื้นที่ · ต้องเสีย MP 70 หน่วย · จำนวนเป้า: 1 · จำนวนครั้ง: 10"
      },
      {
        "id": "sk_3804",
        "name": "อ้อมกอดเเห่งลูซิส",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 12 ช่อง"
      },
      {
        "id": "sk_3805",
        "name": "บทเพลงสรรเสริญเทวะ",
        "meta": "max 5 · เดี่ยว",
        "description": "ปาร์ตี้ · ใช้ความสามารถของทักษะบัฟแม่นยำ บัฟพละกำลังและบัฟหลบหลีก ให้กับปาร์ตี้ในรัศมี 32x32"
      },
      {
        "id": "sk_3806",
        "name": "โอนถ่ายพลังเวทหมู่",
        "meta": "max 1 · เดี่ยว",
        "description": "ปาร์ตี้แบบต่อเนื่อง · ฟื้นฟู MP 2.5% จาก MP MAX ของผู้ใช้ ให้ปาร์ตี้ในรัศมี 32x32 โดยที่ MP ผู้ใช้ จะลดลง ต่อสมาชิก 1 คนแต่ไม่สามารถให้สมาชิกในปาร์ตี้ที่ใช้ทักษะนี้อยู่เมื่อใช้แล้ว ผลของทักษะจะอยู่ 15 วินาที"
      },
      {
        "id": "sk_3807",
        "name": "รักษาขั้นสูง",
        "meta": "max 1 · ช่วยเพื่อน",
        "description": "แก้ไขสถานะผิดปกติ · ใช้ MP 15"
      },
      {
        "id": "sk_3809",
        "name": "ฟื้นฟูขั้นสูง",
        "meta": "max 5 · เดี่ยว",
        "description": "ฟื้นฟูให้เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 20 · บัฟ / ดีบัฟเป้าหมาย: เพิ่ม HP MAX พิเศษจากการฟื้นฟูขั้นสูง (มีเงื่อนไข): 60 วิ"
      },
      {
        "id": "sk_3810",
        "name": "ฟื้นพลังหมู่",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่ม HP ให้กับปาร์ตี้ · 1-3 วินาที"
      },
      {
        "id": "sk_3811",
        "name": "พรแห่งลูซิส",
        "meta": "max 5 · ชุบเพื่อน",
        "description": "ให้ความสามารถฟื้นคืนชีพและฟื้นฟู HP แก่เป้าหมาย · ต้องเสีย MP 50 หน่วย · ระยะ (ช่อง): 14 · ชุบชีวิต: 51"
      },
      {
        "id": "sk_3812",
        "name": "มหาพรแห่งลูซิส",
        "meta": "max 1 · เดี่ยว",
        "description": "ให้ความสามารถฟื้นคืนชีพและฟื้นฟู HP แก่ปาร์ตี้ · ต้องเสีย MP 100 หน่วย · ผลพิเศษให้ปาร์ตี้: ชุบชีวิตปาร์ตี้: ✓"
      },
      {
        "id": "sk_3813",
        "name": "ทำน้ำมนต์",
        "meta": "max 1 · เดี่ยว",
        "description": "สร้างของ · ขวดยาเปล่า"
      },
      {
        "id": "sk_3814",
        "name": "โอนถ่ายพลังเวท",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "โอน MP · 12 ช่อง"
      },
      {
        "id": "sk_3815",
        "name": "เทวะศาตราหมู่",
        "meta": "max 5 · —",
        "description": "เปลี่ยนการโจมตีของเพื่อนในทีมให้เป็นธาตุศักดิ์สิทธิ์ · ระยะเวลา 40 วินาที และโบนัสเวลา"
      },
      {
        "id": "sk_3816",
        "name": "จุมพิตเเห่งลูซิส",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "ให้ความสามารถฟื้นคืนชีพอัตโนมัติแก่เป้าหมาย · ต้องเสีย MP 70 หน่วย · ระยะ (ช่อง): 12 · บัฟ / ดีบัฟเป้าหมาย: จุมพิตแห่งลูซิส: 70 วิ"
      },
      {
        "id": "sk_3817",
        "name": "กายทิพย์",
        "meta": "max 1 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 12 ช่อง"
      },
      {
        "id": "sk_3818",
        "name": "ฟื้นฟูพลังกาย",
        "meta": "max 1 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_3819",
        "name": "ฟื้นฟูพลังเวท",
        "meta": "max 1 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_3820",
        "name": "ประตูแห่งลูซิส",
        "meta": "max 1 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_3821",
        "name": "อาภรณ์แห่งลูซิส",
        "meta": "max 2 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_3822",
        "name": "สาส์นแห่งชัยชนะ",
        "meta": "max 1 · เดี่ยว",
        "description": "โจมตีรอบผู้ใช้ · 30x30"
      },
      {
        "id": "sk_3825",
        "name": "ทวนกระแส",
        "meta": "max 10 · —",
        "description": "โจมตีเวทธาตุแสง, ธาตุมืด บนพื้นที่ · ต้องเสีย MP 10 หน่วย · รัศมี (ช่อง) [1]: 10 · ความเสียหายเวท · มืด: 300%"
      },
      {
        "id": "sk_3826",
        "name": "ดวงแสงปิศาจ",
        "meta": "max 10 · —",
        "description": "เพิ่มเกราะเวท, ทนทานเวท, ฟื้นฟู HP, ฟื้นฟู MP ให้ผู้ใช้ · ต้องเสีย MP 150 หน่วย · บัฟตัวเอง: ดวงแสงของปิศาจ: 120 วิ"
      },
      {
        "id": "sk_8700",
        "name": "แสงแห่งเทพ",
        "meta": "max 10 · —",
        "description": "โจมตีเวทธาตุแสง บนพื้นที่ · ต้องเสีย MP 50 หน่วย · รัศมี (ช่อง) [1]: 25 · ความเสียหายเวท · แสง: 600%"
      },
      {
        "id": "sk_8710",
        "name": "เสาวิญญาณ",
        "meta": "max 10 · —",
        "description": "โจมตีเวทธาตุแสง บนพื้นที่ · ต้องเสีย MP 150 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง [1]: 2"
      },
      {
        "id": "sk_2100",
        "name": "บัฟแม่นยำ",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_2101",
        "name": "บัฟพละกำลัง",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_2102",
        "name": "บัฟหลบหลีก",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_3700",
        "name": "ศรัทธาแรงกล้า",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่ม HP MAX และ MP MAXแต่จะลดพลังโจมตีเวทสายธรรมชาติ 50%"
      },
      {
        "id": "sk_3701",
        "name": "ขุมพลังเทวะ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มพลังโจมตีของเวทแสง"
      },
      {
        "id": "sk_3702",
        "name": "คืนชีพ",
        "meta": "max 1 · ติดตัว",
        "description": "คืนชีพ (max 1 · ติดตัว)"
      },
      {
        "id": "sk_3703",
        "name": "ความรู้เรื่องบัฟ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มความสามารถให้กับทักษะบัฟแม่นยำ บัฟพละกำลัง และบัฟหลบหลีก(ค่า INT มีค่าในการเพิ่มให้อีก 25% )"
      }
    ]
  },
  "warlock": {
    "id": "warlock",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "caster"
    ],
    "name": "วอร์ล็อก",
    "nameEn": "Warlock",
    "title": "วอร์ล็อก (Warlock)",
    "roleSummary": "วอร์ลอค จอมขมังเวทผู้ฝึกคาถานอกรีต",
    "weapons": [
      "คฑา",
      "ลูกแก้ว"
    ],
    "portraitUrl": "/src/assets/images/class_mage_1797223528995.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_warlock.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_war_b.png",
    "accentColor": "#ec4899",
    "cloakColor": "#500724",
    "baseStats": {
      "str": 5,
      "agi": 10,
      "vit": 11,
      "int": 26,
      "dex": 18
    },
    "attackRange": 250,
    "isMagicBasic": true,
    "starterWeaponId": "wp_flame_staff",
    "spiritName": "ดวงจิตแห่งวอร์ลอค",
    "spiritSkillName": "รัศมีแห่งอาทรัม",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 10,
      "matk": 20,
      "hit": 10,
      "flee": 10,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 10,
      "mdef": 20
    },
    "skills": [
      {
        "id": "warlock_4213",
        "wikiId": 4213,
        "slotIndex": 0,
        "name": "เขี้ยวรัตติกาล",
        "nameEn": "เขี้ยวรัตติกาล",
        "description": "โจมตี 1 เป้าหมาย · 16 ช่อง",
        "mpCost": 20,
        "cooldownMs": 2200,
        "range": 260,
        "aoeRadius": 55,
        "multiplier": 2.25,
        "isMagic": true,
        "kind": "damage",
        "color": "#a855f7",
        "vfxStyle": "dark_void",
        "asuraEffectName": "warlock_fang",
        "drainHpPct": 0.22,
        "element": "ธาตุมืด"
      },
      {
        "id": "warlock_4212",
        "wikiId": 4212,
        "slotIndex": 1,
        "name": "บัญญัติแห่งความพินาศ",
        "nameEn": "บัญญัติแห่งความพินาศ",
        "description": "ระดมสาปหลากหลายและโจมตีเวทธาตุมืด บนพื้นที่ · ต้องเสีย MP 200 หน่วย · รัศมี (ช่อง) [1]: 30 · สถานะใส่เป้าหมาย: ลดต้านทาน (เบา): Lv 5",
        "mpCost": 48,
        "cooldownMs": 5500,
        "range": 255,
        "aoeRadius": 175,
        "multiplier": 2.65,
        "isMagic": true,
        "kind": "damage",
        "color": "#7e22ce",
        "vfxStyle": "dark_void",
        "asuraEffectName": "warlock_3rd_artrum_curse",
        "hitCount": 2,
        "element": "ธาตุมืด"
      },
      {
        "id": "warlock_4205",
        "wikiId": 4205,
        "slotIndex": 2,
        "name": "สายฝนแห่งความมืด",
        "nameEn": "สายฝนแห่งความมืด",
        "description": "โจมตีบนพื้นที่ · 16 ช่อง",
        "mpCost": 42,
        "cooldownMs": 5000,
        "range": 265,
        "aoeRadius": 175,
        "multiplier": 2.4,
        "isMagic": true,
        "kind": "damage",
        "color": "#9333ea",
        "vfxStyle": "dark_rain",
        "asuraEffectName": "warlock_dark_rain",
        "hitCount": 3,
        "element": "ธาตุมืด"
      },
      {
        "id": "warlock_4101",
        "wikiId": 4101,
        "slotIndex": 3,
        "name": "ศาสตราแห่งอาทรัม",
        "nameEn": "ศาสตราแห่งอาทรัม",
        "description": "เพิ่มอัตราโจมตี แต่ถ้าไม่ใช่วอลอคจะถูกลดค่าสถานะบางอย่างแก่เป้าหมาย · ต้องเสีย MP 1 หน่วย · ระยะ (ช่อง): 12 · บัฟ / ดีบัฟเป้าหมาย: ศาสตราแห่งอาทรัม (มีเงื่อนไข): 60 วิ",
        "mpCost": 34,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.22,
        "isMagic": true,
        "kind": "buff",
        "color": "#c084fc",
        "vfxStyle": "buff_magic_shield",
        "asuraEffectName": "artrum_weapon",
        "buffProfile": "magic_shield",
        "durationMs": 22000,
        "element": "ธาตุมืด"
      },
      {
        "id": "warlock_spirit_8850",
        "wikiId": 8850,
        "slotIndex": 4,
        "name": "รัศมีแห่งอาทรัม",
        "nameEn": "รัศมีแห่งอาทรัม",
        "description": "บัฟตัวเอง · 1-2 วินาที",
        "mpCost": 75,
        "cooldownMs": 22000,
        "range": 0,
        "aoeRadius": 185,
        "multiplier": 0.3,
        "isMagic": true,
        "kind": "buff",
        "color": "#581c87",
        "isSpiritSkill": true,
        "vfxStyle": "buff_berserk",
        "asuraEffectName": "artrum_armor",
        "buffProfile": "berserk",
        "durationMs": 18000,
        "element": "ธาตุมืด"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_4101",
        "name": "ศาสตราแห่งอาทรัม",
        "meta": "max 3 · เดี่ยว",
        "description": "เพิ่มอัตราโจมตี แต่ถ้าไม่ใช่วอลอคจะถูกลดค่าสถานะบางอย่างแก่เป้าหมาย · ต้องเสีย MP 1 หน่วย · ระยะ (ช่อง): 12 · บัฟ / ดีบัฟเป้าหมาย: ศาสตราแห่งอาทรัม (มีเงื่อนไข): 60 วิ"
      },
      {
        "id": "sk_4102",
        "name": "อาภรณ์แห่งอาทรัม",
        "meta": "max 3 · เดี่ยว",
        "description": "เพิ่มค่าเกราะกายภาพ แต่ถ้าไม่ใช่วอลอคจะถูกลดอัตราโจมตีและล้างบัฟดีทุกๆ 5 วินาทีแก่เป้าหมาย · ต้องเสีย MP 1 หน่วย · ระยะ (ช่อง): 12 · บัฟ / ดีบัฟเป้าหมาย: อาภรณ์แห่งอาทรัม (มีเงื่อนไข): 60 วิ"
      },
      {
        "id": "sk_4200",
        "name": "สาปคลั่ง",
        "meta": "max 3 · เดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      },
      {
        "id": "sk_4201",
        "name": "สาปเป็นใบ้",
        "meta": "max 3 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      },
      {
        "id": "sk_4202",
        "name": "สาปเป็นหิน",
        "meta": "max 3 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      },
      {
        "id": "sk_4203",
        "name": "สาปสับสน",
        "meta": "max 3 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · ใช้ MP 30"
      },
      {
        "id": "sk_4204",
        "name": "วงแหวนรัตติกาล",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีรอบตัวผู้ใช้ · 10x10"
      },
      {
        "id": "sk_4205",
        "name": "สายฝนแห่งความมืด",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีบนพื้นที่ · 16 ช่อง"
      },
      {
        "id": "sk_4206",
        "name": "ผู้เดินทางในความมืด",
        "meta": "max 5 · เดี่ยว",
        "description": "อัญเชิญ · ใช้ MP 100"
      },
      {
        "id": "sk_4207",
        "name": "อัศวินแห่งความมืด",
        "meta": "max 5 · เดี่ยว",
        "description": "อัญเชิญ · ใช้ MP 100"
      },
      {
        "id": "sk_4208",
        "name": "ผู้นำสารแห่งความมืด",
        "meta": "max 5 · เดี่ยว",
        "description": "อัญเชิญ · ใช้ MP 100"
      },
      {
        "id": "sk_4209",
        "name": "กลืนกินโลหิต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ดูดซับแบบต่อเนื่อง (หากเป้าหมายเดินออกจากระยะห่างจากผู้ใช้เกิน 30 ช่อง ความสามารถจะหยุดแสดงผลชั่วคราว) · ใช้ MP 50"
      },
      {
        "id": "sk_4210",
        "name": "กลืนกินวิญญาณ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ดูดซับแบบต่อเนื่อง (หากเป้าหมายเดินออกจากระยะห่างจากผู้ใช้เกิน 30 ช่อง ความสามารถจะหยุดแสดงผลชั่วคราว) · ใช้ MP 10"
      },
      {
        "id": "sk_4211",
        "name": "ผลาญวิญญาณ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ทำลาย MP และโจมตีเวทธาตุมืด แก่กลุ่มเป้าหมาย · ต้องเสีย MP 75 หน่วย · ระยะ (ช่อง): 16 · สถานะกระจายรอบเป้า: เผาผลาญ MP: Lv 5"
      },
      {
        "id": "sk_4212",
        "name": "บัญญัติแห่งความพินาศ",
        "meta": "max 1 · เดี่ยว",
        "description": "ระดมสาปหลากหลายและโจมตีเวทธาตุมืด บนพื้นที่ · ต้องเสีย MP 200 หน่วย · รัศมี (ช่อง) [1]: 30 · สถานะใส่เป้าหมาย: ลดต้านทาน (เบา): Lv 5"
      },
      {
        "id": "sk_4213",
        "name": "เขี้ยวรัตติกาล",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_4214",
        "name": "ราตรีนิรันดร์",
        "meta": "max 1 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุมืด ใส่กลุ่มเป้าหมาย · ต้องเสีย MP 1 หน่วย · ระยะ (ช่อง): 16 · กระจายเวทรอบเป้า · มืด: 500%"
      },
      {
        "id": "sk_4215",
        "name": "ทูตแห่งความมืด",
        "meta": "max 5 · เดี่ยว",
        "description": "อัญเชิญ · ใช้ MP 50"
      },
      {
        "id": "sk_8800",
        "name": "คำสาปแห่งอาทรัม",
        "meta": "max 10 · —",
        "description": "สาปรอบตัวผู้ใช้ · 1 นาที"
      },
      {
        "id": "sk_8810",
        "name": "เกราะสะท้อน",
        "meta": "max 10 · —",
        "description": "เปิด/ปิด · เปิดเกราะสะท้อนเป็นเวลา 5 วินาที เมื่อเปิดจะสะท้อนเวทกลับไปยังผู้ใช้ และเพิ่มเกราะเวทของเราและลดเกราะเวทของคนที่โดนสะท้อน"
      },
      {
        "id": "sk_8820",
        "name": "ระเบิดวิญญาณ",
        "meta": "max 10 · —",
        "description": "สาป 1 เป้าหมาย · 8 ช่อง"
      },
      {
        "id": "sk_1903",
        "name": "ปรัชญาแห่งเบิร์น",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มประสิทธิภาพให้ลูกไฟเวทและเปลวไฟบรรลัยกัลป์"
      },
      {
        "id": "sk_1904",
        "name": "ปรัชญาแห่งเฮอร์ราเคิล",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มจำนวนการสั่นต่ำสุดที่สุ่มได้ของทักษะพสุธาทลาย และเป้าหมายที่โดนผลของทักษะพสุธาทลายโจมตีมีโอกาส 2% ต่อระดับทักษะ ที่จะติดสถานะมึน 1 วินาที"
      },
      {
        "id": "sk_1905",
        "name": "ปรัชญาแห่งราซอร์",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มประสิทธิภาพของพลังอัสนีบาตและแสงอัสนีบาต"
      },
      {
        "id": "sk_1906",
        "name": "ปรัชญาแห่งฟรอซ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัวเพิ่มประสิทธิภาพของการใช้ทักษะพลังน้ำแข็งและพลังเยือกแข็ง · โจมตีเพิ่ม 10% เพิ่มการซ้อนทับการแช่แข็ง 1 ชั้น ลดระยะหลังใช้ 0.1 วินาที"
      },
      {
        "id": "sk_4100",
        "name": "เรียนรู้เรื่องคำสาป",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มความสามารถให้สาปทั้ง 4ของผู้ใช้และเมื่อใช้สาปทั้ง 4 มีโอกาสติดสาปแช่งระยะ 30 วินาที (เพิ่ม 10 วินาที ต่อการสาป 1 ที)"
      },
      {
        "id": "sk_4103",
        "name": "ทักษะอัญเชิญ",
        "meta": "max 1 · ติดตัว",
        "description": "ติดตัว · สามารถเรียนรู้การเรียกสัตว์อัญเชิญได้ พลังจากสัตว์อัญเชิญจะช่วยเพิ่มให้พลังชีวิตสูงขึ้น โดยแลกกับพลังโจมตีเวทสายธรรมชาติ"
      }
    ]
  },
  "centurion": {
    "id": "centurion",
    "race": "human",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "fighter",
      "ranger"
    ],
    "name": "เซนจูเรี่ยน",
    "nameEn": "Centurion",
    "title": "เซนจูเรี่ยน (Centurion)",
    "roleSummary": "เซนจูเรียน ทหารผู้อุทิศตนเพื่อจักรวรรดิ",
    "weapons": [
      "กระบี่",
      "ปืนไรเฟิล"
    ],
    "portraitUrl": "/src/assets/images/class_ranger_1797223529702.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_human_class_centurion.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/h_cen_b.png",
    "accentColor": "#60a5fa",
    "cloakColor": "#1e293b",
    "baseStats": {
      "str": 16,
      "agi": 16,
      "vit": 18,
      "int": 6,
      "dex": 19
    },
    "attackRange": 250,
    "isMagicBasic": false,
    "starterWeaponId": "wp_imperial_rifle",
    "spiritName": "ดวงจิตแห่งเซนจูเรียน",
    "spiritSkillName": "เตรียมความพร้อมขั้นสูง",
    "spiritBonus": {
      "hpMax": 250,
      "mpMax": 150,
      "atk": 10,
      "matk": 10,
      "hit": 10,
      "flee": 20,
      "critPct": 0.5,
      "critDmgPct": 5,
      "def": 30,
      "mdef": 10
    },
    "skills": [
      {
        "id": "centurion_2300",
        "wikiId": 2300,
        "slotIndex": 0,
        "name": "ยิงประณีต",
        "nameEn": "ยิงประณีต",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 1,300%",
        "mpCost": 22,
        "cooldownMs": 2200,
        "range": 295,
        "aoeRadius": 50,
        "multiplier": 2.35,
        "isMagic": false,
        "kind": "damage",
        "color": "#60a5fa",
        "vfxStyle": "bullet_shot",
        "asuraEffectName": "centurion_continuous_shot"
      },
      {
        "id": "centurion_2309",
        "wikiId": 2309,
        "slotIndex": 1,
        "name": "ยิงสนับสนุน",
        "nameEn": "ยิงสนับสนุน",
        "description": "ระยะ (ช่อง): 100 · จำนวนครั้ง [1]: 15 · จำนวนครั้ง [2]: 30 · จำนวนครั้ง [3]: 15",
        "mpCost": 44,
        "cooldownMs": 5500,
        "range": 280,
        "aoeRadius": 180,
        "multiplier": 2.65,
        "isMagic": false,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "meteor",
        "asuraEffectName": "centurion_3rd_deadly_attack",
        "hitCount": 3,
        "element": "ธาตุไฟ"
      },
      {
        "id": "centurion_2306",
        "wikiId": 2306,
        "slotIndex": 2,
        "name": "แพทย์สนาม",
        "nameEn": "แพทย์สนาม",
        "description": "ใช้ผ้าพันแผลเพื่อฟื้นฟูให้เป้าหมาย · ต้องเสีย MP 35 หน่วย · ระยะ (ช่อง): 4 · บัฟ / ดีบัฟเป้าหมาย: ปฐมพยาบาลขั้นสูง: 0 วิ",
        "mpCost": 26,
        "cooldownMs": 5000,
        "range": 200,
        "aoeRadius": 155,
        "multiplier": 1.75,
        "isMagic": false,
        "kind": "heal",
        "color": "#34d399",
        "vfxStyle": "heal_light",
        "asuraEffectName": "centurian_3rd_transfusion"
      },
      {
        "id": "centurion_1005",
        "wikiId": 1005,
        "slotIndex": 3,
        "name": "ระดมพล",
        "nameEn": "ระดมพล",
        "description": "กดใช้ · ต้องมีคาเดทหรือเซนจูเรี่ยนในปาร์ตี้ตั้งแต่ 2 คนขึ้นไป",
        "mpCost": 35,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 210,
        "multiplier": 0.25,
        "isMagic": false,
        "kind": "buff",
        "color": "#3b82f6",
        "vfxStyle": "buff_rally",
        "asuraEffectName": "centurion_rearm",
        "buffProfile": "rally",
        "durationMs": 22000
      },
      {
        "id": "centurion_spirit_8950",
        "wikiId": 8950,
        "slotIndex": 4,
        "name": "เตรียมความพร้อมขั้นสูง",
        "nameEn": "เตรียมความพร้อมขั้นสูง",
        "description": "ใช้กับตนเอง · ระยะร่าย 3 วินาที ระยะหลังใช้ของศัตรูเพิ่มขึ้น 20% เป็นระยะเวลา 4 วินาที",
        "mpCost": 75,
        "cooldownMs": 24000,
        "range": 0,
        "aoeRadius": 160,
        "multiplier": 1,
        "isMagic": false,
        "kind": "buff",
        "color": "#93c5fd",
        "isSpiritSkill": true,
        "vfxStyle": "buff_holy",
        "asuraEffectName": "centurian_resurrect",
        "buffProfile": "holy_ward",
        "durationMs": 18000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_1005",
        "name": "ระดมพล",
        "meta": "max 1 · —",
        "description": "กดใช้ · ต้องมีคาเดทหรือเซนจูเรี่ยนในปาร์ตี้ตั้งแต่ 2 คนขึ้นไป"
      },
      {
        "id": "sk_2300",
        "name": "ยิงประณีต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ (มีเงื่อนไข): 1,300%"
      },
      {
        "id": "sk_2301",
        "name": "ยิงกราดรอบตัว",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · รัศมี (ช่อง): 12 · ความเสียหายกายภาพ · ตามอาวุธ: 400%"
      },
      {
        "id": "sk_2305",
        "name": "ปฐมพยาบาลขั้นสูง",
        "meta": "max 5 · —",
        "description": "เพิ่ม HP · ใช้ MP 20"
      },
      {
        "id": "sk_2306",
        "name": "แพทย์สนาม",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "ใช้ผ้าพันแผลเพื่อฟื้นฟูให้เป้าหมาย · ต้องเสีย MP 35 หน่วย · ระยะ (ช่อง): 4 · บัฟ / ดีบัฟเป้าหมาย: ปฐมพยาบาลขั้นสูง: 0 วิ"
      },
      {
        "id": "sk_2307",
        "name": "แทงกระบี่",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่กลุ่มเป้าหมาย · ต้องเสีย MP 20 หน่วย · ระยะ (ช่อง): 16 · กระจายกายภาพรอบเป้า · ตามอาวุธ: 400%"
      },
      {
        "id": "sk_2308",
        "name": "ปั๊มหัวใจ",
        "meta": "max 1 · —",
        "description": "ให้ความสามารถฟื้นคืนชีพและฟื้นฟู HP แก่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 20 · ชุบชีวิต (มีเงื่อนไข): 100"
      },
      {
        "id": "sk_2309",
        "name": "ยิงสนับสนุน",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "ระยะ (ช่อง): 100 · จำนวนครั้ง [1]: 15 · จำนวนครั้ง [2]: 30 · จำนวนครั้ง [3]: 15"
      },
      {
        "id": "sk_2400",
        "name": "กลั้นหายใจ",
        "meta": "max 5 · —",
        "description": "เพิ่มอัตราโจมตีกายภาพสูงสุด, แม่นยำหลัก ให้ผู้ใช้ · ต้องเสีย HP 5 หน่วย · ใช้ HP: 5 (+ ตาม HP สูงสุด) · บัฟตัวเอง: กลั้นหายใจ: 25 วิ"
      },
      {
        "id": "sk_2401",
        "name": "ยิงต่อเนื่อง",
        "meta": "max 5 · เดี่ยว",
        "description": "เปิด/ปิด · ต้องการอาวุธประเภทปืนไรเฟิล"
      },
      {
        "id": "sk_2402",
        "name": "พลซุ่มยิง",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มระดับการพรางตัว ให้ผู้ใช้ · ต้องเสีย MP 25 หน่วย · บัฟตัวเอง: ซุ่ม: 20 วิ"
      },
      {
        "id": "sk_2403",
        "name": "วาดกระบี่",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 1 · ความเสียหายกายภาพ · ตามอาวุธ: 400%"
      },
      {
        "id": "sk_2405",
        "name": "แทงสลายบัฟ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "สลายบัฟและโจมตีกายภาพใส่เป้าหมาย · ต้องเสีย MP 50 หน่วย · ระยะ (ช่อง): 1 · จำนวนเป้า: 6"
      },
      {
        "id": "sk_2406",
        "name": "เตรียมความพร้อม",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "ใส่เป้าหมายที่เป็นเพื่อน · ใช้ MP 100"
      },
      {
        "id": "sk_30160",
        "name": "ยิงระเบิด",
        "meta": "max 1 · —",
        "description": "โจมตีบนพื้นที่ · 32 ช่อง"
      },
      {
        "id": "sk_2200",
        "name": "ความชำนาญปืนไรเฟิล",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +5% · อัตราโจมตีกายภาพสูงสุด: +25% · แม่นยำหลัก: +25 หน่วย"
      },
      {
        "id": "sk_2201",
        "name": "ความชำนาญกระบี่",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +20% · อัตราโจมตีกายภาพสูงสุด: +20% · แม่นยำหลัก: +25 หน่วย"
      },
      {
        "id": "sk_2202",
        "name": "ความแข็งแกร่ง",
        "meta": "max 5 · ติดตัว",
        "description": "HP MAX: +2,000 หน่วย · ดึงดูดมอนสเตอร์: +10 หน่วย"
      },
      {
        "id": "sk_2203",
        "name": "พลิ้วไหวดุจสายลม",
        "meta": "max 5 · ติดตัว",
        "description": "หลบหลีกกายภาพ: +25 หน่วย · หลบหลีกไร้ลักษณ์: +0.00 หน่วย"
      },
      {
        "id": "sk_2204",
        "name": "ฐานพลังงาน",
        "meta": "max 5 · ติดตัว",
        "description": "MP MAX: +300 หน่วย"
      },
      {
        "id": "sk_2205",
        "name": "ทักษะการใช้ลูกระเบิด",
        "meta": "max 5 · ติดตัว",
        "description": "ทักษะการใช้ลูกระเบิด (max 5 · ติดตัว)"
      },
      {
        "id": "sk_2206",
        "name": "เงากระบี่",
        "meta": "max 5 · ติดตัว",
        "description": "เงากระบี่ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_2207",
        "name": "ท.ทหารอดทน",
        "meta": "max 5 · ติดตัว",
        "description": "ดึงดูดมอนสเตอร์: +10 หน่วย"
      }
    ]
  },
  "apprentice": {
    "id": "apprentice",
    "race": "asura",
    "tier": "T0",
    "minLevel": 1,
    "requiredJobs": [],
    "name": "ผู้ฝึกตน",
    "nameEn": "Apprentice",
    "title": "ผู้ฝึกตน (Apprentice)",
    "roleSummary": "ผู้ฝึกตน อาชีพเริ่มต้นของเผ่าอสุรา",
    "weapons": [
      "ดาบ",
      "คฑา",
      "คมแฝก"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_apprentice.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_cadet_b.png",
    "accentColor": "#fb7185",
    "cloakColor": "#4c0519",
    "baseStats": {
      "str": 9,
      "agi": 8,
      "vit": 9,
      "int": 7,
      "dex": 7
    },
    "attackRange": 66,
    "isMagicBasic": false,
    "starterWeaponId": "wp_iron_sword",
    "spiritName": "ดวงจิตแห่งผู้ฝึกตน",
    "spiritSkillName": null,
    "spiritBonus": {
      "hpMax": 1200,
      "mpMax": 400,
      "atk": 36,
      "matk": 36,
      "hit": 30,
      "flee": 20,
      "critPct": 3,
      "critDmgPct": 5,
      "def": 24,
      "mdef": 24
    },
    "skills": [
      {
        "id": "apprentice_40001",
        "wikiId": 40001,
        "slotIndex": 0,
        "name": "เตะก้านคอ",
        "nameEn": "เตะก้านคอ",
        "description": "โจมตีกายภาพธาตุทั่วไป ใส่เป้าหมาย · ต้องเสีย MP 5 หน่วย · ระยะ (ช่อง): 2 · ความเสียหายกายภาพ · ปกติ: 300%",
        "mpCost": 8,
        "cooldownMs": 1800,
        "range": 95,
        "aoeRadius": 45,
        "multiplier": 1.65,
        "isMagic": false,
        "kind": "damage",
        "color": "#fb7185",
        "vfxStyle": "punch_combo",
        "asuraEffectName": "asura_impact"
      },
      {
        "id": "apprentice_40002",
        "wikiId": 40002,
        "slotIndex": 1,
        "name": "กระสุนเวทมนตร์",
        "nameEn": "กระสุนเวทมนตร์",
        "description": "สร้างความเสียหายด้วยพลังโจมตีกายภาพหรือเวทธาตุทั่วไป แก่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 5",
        "mpCost": 12,
        "cooldownMs": 2400,
        "range": 225,
        "aoeRadius": 45,
        "multiplier": 1.7,
        "isMagic": true,
        "kind": "damage",
        "color": "#f43f5e",
        "vfxStyle": "magic_arrow",
        "asuraEffectName": "asura_soul_strike",
        "hitCount": 3
      },
      {
        "id": "apprentice_40000",
        "wikiId": 40000,
        "slotIndex": 2,
        "name": "ฟื้นฟูสภาพ",
        "nameEn": "ฟื้นฟูสภาพ",
        "description": "ค่อยๆฟื้นฟู HP ให้ผู้ใช้ · ต้องเสีย MP 1 หน่วย · บัฟตัวเอง: ฟื้นฟูสภาพ: 10 วิ",
        "mpCost": 12,
        "cooldownMs": 8000,
        "range": 0,
        "aoeRadius": 90,
        "multiplier": 1.3,
        "isMagic": false,
        "kind": "heal",
        "color": "#34d399",
        "vfxStyle": "heal_light",
        "asuraEffectName": "asura_power_regen"
      },
      {
        "id": "apprentice_40004",
        "wikiId": 40004,
        "slotIndex": 3,
        "name": "โกยแน่บ",
        "nameEn": "โกยแน่บ",
        "description": "เพิ่มความเร็วในการเคลื่อนที่ ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · บัฟตัวเอง: โกย: 10 วิ",
        "mpCost": 8,
        "cooldownMs": 12000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.15,
        "isMagic": false,
        "kind": "buff",
        "color": "#38bdf8",
        "vfxStyle": "buff_speed",
        "asuraEffectName": "asura_soul_speed",
        "buffProfile": "speed",
        "durationMs": 16000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40000",
        "name": "ฟื้นฟูสภาพ",
        "meta": "max 5 · —",
        "description": "ค่อยๆฟื้นฟู HP ให้ผู้ใช้ · ต้องเสีย MP 1 หน่วย · บัฟตัวเอง: ฟื้นฟูสภาพ: 10 วิ"
      },
      {
        "id": "sk_40001",
        "name": "เตะก้านคอ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุทั่วไป ใส่เป้าหมาย · ต้องเสีย MP 5 หน่วย · ระยะ (ช่อง): 2 · ความเสียหายกายภาพ · ปกติ: 300%"
      },
      {
        "id": "sk_40002",
        "name": "กระสุนเวทมนตร์",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "สร้างความเสียหายด้วยพลังโจมตีกายภาพหรือเวทธาตุทั่วไป แก่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 5"
      },
      {
        "id": "sk_40003",
        "name": "สัญญาแห่งจิตวิญญาณ",
        "meta": "max 1 · เดี่ยว",
        "description": "ให้ความสามารถสร้างผลึกวิญญาณธาตุ แก่ผู้ใช้ · บัฟตัวเอง: สัญญาแห่งจิตวิญญาณ: เปิด / ปิด"
      },
      {
        "id": "sk_40004",
        "name": "โกยแน่บ",
        "meta": "max 1 · เดี่ยว",
        "description": "เพิ่มความเร็วในการเคลื่อนที่ ให้ผู้ใช้ · ต้องเสีย MP 5 หน่วย · บัฟตัวเอง: โกย: 10 วิ"
      }
    ]
  },
  "warrior": {
    "id": "warrior",
    "race": "asura",
    "tier": "T1",
    "minLevel": 21,
    "requiredJobs": [
      "apprentice"
    ],
    "name": "นักรบ",
    "nameEn": "Warrior",
    "title": "นักรบ (Warrior)",
    "roleSummary": "นักรบ ชาวอสุราผู้เน้นฝึกฝนพลังกาย",
    "weapons": [
      "ดาบ",
      "คมแฝก"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_warrior.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_fighter_b.png",
    "accentColor": "#f43f5e",
    "cloakColor": "#881337",
    "baseStats": {
      "str": 16,
      "agi": 10,
      "vit": 15,
      "int": 4,
      "dex": 9
    },
    "attackRange": 76,
    "isMagicBasic": false,
    "starterWeaponId": "wp_asura_blade",
    "spiritName": "ดวงจิตแห่งนักรบ",
    "spiritSkillName": null,
    "spiritBonus": {
      "hpMax": 900,
      "mpMax": 300,
      "atk": 72,
      "matk": 12,
      "hit": 30,
      "flee": 20,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 24,
      "mdef": 24
    },
    "skills": [
      {
        "id": "warrior_40101",
        "wikiId": 40101,
        "slotIndex": 0,
        "name": "ฟาดฟัน",
        "nameEn": "ฟาดฟัน",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 1 · จำนวนครั้ง: 2",
        "mpCost": 12,
        "cooldownMs": 2200,
        "range": 105,
        "aoeRadius": 55,
        "multiplier": 1.9,
        "isMagic": false,
        "kind": "damage",
        "color": "#ef4444",
        "vfxStyle": "slash",
        "asuraEffectName": "asura_weapon_attack",
        "hitCount": 2
      },
      {
        "id": "warrior_40102",
        "wikiId": 40102,
        "slotIndex": 1,
        "name": "ซัดกวาด",
        "nameEn": "ซัดกวาด",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 15 หน่วย · รัศมี (ช่อง): 8 · ความเสียหายกายภาพ · ตามอาวุธ: 500%",
        "mpCost": 18,
        "cooldownMs": 3200,
        "range": 115,
        "aoeRadius": 150,
        "multiplier": 1.95,
        "isMagic": false,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "whirlwind",
        "asuraEffectName": "asura_heavy_stomp"
      },
      {
        "id": "warrior_40107",
        "wikiId": 40107,
        "slotIndex": 2,
        "name": "หมัดอสุราทะลวงไส้",
        "nameEn": "หมัดอสุราทะลวงไส้",
        "description": "โจมตี 1 เป้าหมาย · ไม่สวมอาวุธหรือต้องใส่อาวุธประเภทสนับมือ",
        "mpCost": 18,
        "cooldownMs": 3400,
        "range": 100,
        "aoeRadius": 65,
        "multiplier": 0.95,
        "isMagic": false,
        "kind": "damage",
        "color": "#fb7185",
        "vfxStyle": "punch_combo",
        "asuraEffectName": "asura_high_impact",
        "hitCount": 2
      },
      {
        "id": "warrior_40110",
        "wikiId": 40110,
        "slotIndex": 3,
        "name": "ตั้งท่าป้องกัน",
        "nameEn": "ตั้งท่าป้องกัน",
        "description": "เพิ่มเกราะกายภาพ ให้ผู้ใช้ · ต้องเสีย MP 30 หน่วย · บัฟตัวเอง: กำลังป้องกัน: 15 วิ · รัศมี (ช่อง) [2]: 16",
        "mpCost": 26,
        "cooldownMs": 15000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.25,
        "isMagic": false,
        "kind": "buff",
        "color": "#fbbf24",
        "vfxStyle": "buff_guard",
        "asuraEffectName": "asura_soul_armor",
        "buffProfile": "guard",
        "durationMs": 18000
      },
      {
        "id": "warrior_40112",
        "wikiId": 40112,
        "slotIndex": 4,
        "name": "ปลุกใจสู้",
        "nameEn": "ปลุกใจสู้",
        "description": "บัฟ 1 เป้าหมาย · 12 ช่อง",
        "mpCost": 24,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 180,
        "multiplier": 0.2,
        "isMagic": false,
        "kind": "buff",
        "color": "#f43f5e",
        "vfxStyle": "buff_rally",
        "asuraEffectName": "asura_lowbuff_up_attack",
        "buffProfile": "rally",
        "durationMs": 20000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40101",
        "name": "ฟาดฟัน",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 1 · จำนวนครั้ง: 2"
      },
      {
        "id": "sk_40102",
        "name": "ซัดกวาด",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 15 หน่วย · รัศมี (ช่อง): 8 · ความเสียหายกายภาพ · ตามอาวุธ: 500%"
      },
      {
        "id": "sk_40105",
        "name": "ย๊ากๆ",
        "meta": "max 1 · —",
        "description": "ย๊ากๆ (max 1 · —)"
      },
      {
        "id": "sk_40106",
        "name": "หมัดอสุราพัวพัน",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · ไม่สวมอาวุธหรือต้องใส่อาวุธประเภทสนับมือ"
      },
      {
        "id": "sk_40107",
        "name": "หมัดอสุราทะลวงไส้",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · ไม่สวมอาวุธหรือต้องใส่อาวุธประเภทสนับมือ"
      },
      {
        "id": "sk_40110",
        "name": "ตั้งท่าป้องกัน",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่มเกราะกายภาพ ให้ผู้ใช้ · ต้องเสีย MP 30 หน่วย · บัฟตัวเอง: กำลังป้องกัน: 15 วิ · รัศมี (ช่อง) [2]: 16"
      },
      {
        "id": "sk_40111",
        "name": "ยั่วยุ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · 12 ช่อง"
      },
      {
        "id": "sk_40112",
        "name": "ปลุกใจสู้",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "บัฟ 1 เป้าหมาย · 12 ช่อง"
      },
      {
        "id": "sk_40303",
        "name": "โทสะคืนสนอง (ดาบ)",
        "meta": "max 5 · —",
        "description": "ระยะ (ช่อง): 6 · จำนวนครั้ง: 2 · ความเสียหายกายภาพ · ตามอาวุธ: 250%"
      },
      {
        "id": "sk_40304",
        "name": "โทสะคืนสนอง (ขวาน)",
        "meta": "max 5 · —",
        "description": "รัศมี (ช่อง): 6 · ความเสียหายกายภาพ · ตามอาวุธ: 180%"
      },
      {
        "id": "sk_40305",
        "name": "โทสะคืนสนอง (หอก)",
        "meta": "max 5 · —",
        "description": "ระยะ (ช่อง): 32 · ความเสียหายกายภาพ · ตามอาวุธ: 250% · สถานะกระจาย: มึนงง (เบา): ✓"
      },
      {
        "id": "sk_40306",
        "name": "โทสะคืนสนอง (คมแฝก)",
        "meta": "max 5 · —",
        "description": "ระยะ (ช่อง): 6 · ความเสียหายกายภาพ · ตามอาวุธ: 400%"
      },
      {
        "id": "sk_40100",
        "name": "ความชำนาญอาวุธ",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +30 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +50% · อัตราโจมตีกายภาพสูงสุด: +50%"
      },
      {
        "id": "sk_40103",
        "name": "ความชำนาญการใช้หมัด",
        "meta": "max 5 · ติดตัว",
        "description": "แม่นยำหลัก: +35 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +25% · อัตราโจมตีกายภาพสูงสุด: +25%"
      },
      {
        "id": "sk_40104",
        "name": "เทคนิคต่อยต่อเนื่อง",
        "meta": "max 5 · ติดตัว",
        "description": "ความเร็วในการโจมตี: +20 หน่วย"
      },
      {
        "id": "sk_40108",
        "name": "พลังชีวิตแห่งอสุรา",
        "meta": "max 5 · ติดตัว",
        "description": "HP MAX: +2,500 หน่วย · ดึงดูดมอนสเตอร์: +10 หน่วย"
      },
      {
        "id": "sk_40109",
        "name": "ความชำนาญป้องกัน",
        "meta": "max 5 · ติดตัว",
        "description": "ความชำนาญป้องกัน (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40301",
        "name": "ยั่วยุโทสะ",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "รัศมี (ช่อง): 2 · บัฟ / ดีบัฟเป้าหมาย: กำลังโมโห (มีเงื่อนไข): 7 วิ"
      },
      {
        "id": "sk_40314",
        "name": "ลั่นกลองศึก",
        "meta": "max 5 · เดี่ยว",
        "description": "ออร่าตามอาวุธของผู้ใช้เพิ่มโป๊ะเช๊ะหลัก, ความเร็วในการโจมตี, อัตราแม่นยำหลัก, อัตราโจมตีกายภาพ ให้ปาร์ตี้ · ต้องเสีย MP 40 หน่วย · บัฟตัวเอง: เสียงกลองศึก: เปิด / ปิด"
      },
      {
        "id": "sk_40317",
        "name": "ความชำนาญป้องกันขั้นสูง",
        "meta": "max 5 · ติดตัว",
        "description": "ทนทานกายภาพ: +50 หน่วย · เกราะกายภาพ: +10 หน่วย · ทนทานเวท: +25 หน่วย · เกราะเวท: +5 หน่วย"
      },
      {
        "id": "sk_40405",
        "name": "เทคนิคต่อยต่อเนื่องขั้นสูง",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · ไม่สวมอาวุธหรือต้องใส่อาวุธประเภทสนับมือ"
      }
    ]
  },
  "magician": {
    "id": "magician",
    "race": "asura",
    "tier": "T1",
    "minLevel": 21,
    "requiredJobs": [
      "apprentice"
    ],
    "name": "ผู้ใช้มนตรา",
    "nameEn": "Magician",
    "title": "ผู้ใช้มนตรา (Magician)",
    "roleSummary": "ผู้ใช้มนตรา ชาวอสุราผู้เน้นฝึกฝนพลังจิต",
    "weapons": [
      "คฑา"
    ],
    "portraitUrl": "/src/assets/images/class_mage_1797223528995.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_magician.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_caster_b.png",
    "accentColor": "#c084fc",
    "cloakColor": "#581c87",
    "baseStats": {
      "str": 5,
      "agi": 8,
      "vit": 9,
      "int": 17,
      "dex": 12
    },
    "attackRange": 240,
    "isMagicBasic": true,
    "starterWeaponId": "wp_oak_staff",
    "spiritName": "ดวงจิตแห่งผู้ใช้มนตรา",
    "spiritSkillName": null,
    "spiritBonus": {
      "hpMax": 900,
      "mpMax": 300,
      "atk": 12,
      "matk": 72,
      "hit": 10,
      "flee": 20,
      "critPct": 1.5,
      "critDmgPct": 10,
      "def": 24,
      "mdef": 24
    },
    "skills": [
      {
        "id": "magician_40206",
        "wikiId": 40206,
        "slotIndex": 0,
        "name": "คลื่นพลังจิต",
        "nameEn": "คลื่นพลังจิต",
        "description": "โจมตีเวทธาตุวิญญาณ ใส่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · ไร้ธาตุ: 550%",
        "mpCost": 14,
        "cooldownMs": 2000,
        "range": 260,
        "aoeRadius": 55,
        "multiplier": 1.9,
        "isMagic": true,
        "kind": "damage",
        "color": "#a78bfa",
        "vfxStyle": "magic_arrow",
        "asuraEffectName": "asura_magic_release"
      },
      {
        "id": "magician_40203",
        "wikiId": 40203,
        "slotIndex": 1,
        "name": "ระเบิดจิตวิญญาณ",
        "nameEn": "ระเบิดจิตวิญญาณ",
        "description": "โจมตีรอบตัวผู้ใช้ · ใช้ MP 35",
        "mpCost": 30,
        "cooldownMs": 4200,
        "range": 160,
        "aoeRadius": 160,
        "multiplier": 2.1,
        "isMagic": true,
        "kind": "damage",
        "color": "#8b5cf6",
        "vfxStyle": "spirit_nova",
        "asuraEffectName": "asura_spirit"
      },
      {
        "id": "magician_40207",
        "wikiId": 40207,
        "slotIndex": 2,
        "name": "กระแสพลังจิต",
        "nameEn": "กระแสพลังจิต",
        "description": "โจมตีแบบลูกโซ่ · ระยะร่าย 1 วินาที",
        "mpCost": 26,
        "cooldownMs": 4200,
        "range": 265,
        "aoeRadius": 140,
        "multiplier": 1.95,
        "isMagic": true,
        "kind": "damage",
        "color": "#38bdf8",
        "vfxStyle": "lightning",
        "asuraEffectName": "asura_mind_aura",
        "element": "ธาตุลม"
      },
      {
        "id": "magician_40210",
        "wikiId": 40210,
        "slotIndex": 3,
        "name": "วารีฟื้นฟู",
        "nameEn": "วารีฟื้นฟู",
        "description": "เพิ่ม HP ให้เป้าหมาย · 16 ช่อง",
        "mpCost": 20,
        "cooldownMs": 4500,
        "range": 210,
        "aoeRadius": 130,
        "multiplier": 1.5,
        "isMagic": true,
        "kind": "heal",
        "color": "#34d399",
        "vfxStyle": "heal_light",
        "asuraEffectName": "asura_oracle_water_field",
        "element": "ธาตุน้ำ"
      },
      {
        "id": "magician_40209",
        "wikiId": 40209,
        "slotIndex": 4,
        "name": "ธรณีโอบอุ้ม",
        "nameEn": "ธรณีโอบอุ้ม",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง",
        "mpCost": 22,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 160,
        "multiplier": 0.22,
        "isMagic": true,
        "kind": "buff",
        "color": "#d97706",
        "vfxStyle": "buff_guard",
        "asuraEffectName": "asura_magic_armor",
        "buffProfile": "guard",
        "durationMs": 20000,
        "element": "ธาตุดิน"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40201",
        "name": "ประจุผลึกวิญญาณ",
        "meta": "max 1 · เดี่ยว",
        "description": "สร้างของใช้ · ผลึกวิญญาณเปล่า"
      },
      {
        "id": "sk_40202",
        "name": "ศรจิตวิญญาณ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40203",
        "name": "ระเบิดจิตวิญญาณ",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีรอบตัวผู้ใช้ · ใช้ MP 35"
      },
      {
        "id": "sk_40206",
        "name": "คลื่นพลังจิต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุวิญญาณ ใส่เป้าหมาย · ต้องเสีย MP 10 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · ไร้ธาตุ: 550%"
      },
      {
        "id": "sk_40207",
        "name": "กระแสพลังจิต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีแบบลูกโซ่ · ระยะร่าย 1 วินาที"
      },
      {
        "id": "sk_40209",
        "name": "ธรณีโอบอุ้ม",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40210",
        "name": "วารีฟื้นฟู",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่ม HP ให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40211",
        "name": "สายลมแห่งโชค",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40212",
        "name": "เท้าอัคคี",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40213",
        "name": "แสงคุ้มครอง",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40214",
        "name": "ความมืดแห่งพลังทำลาย",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40200",
        "name": "ศาสตร์แห่งผลึกวิญญาณ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เพิ่มโอกาสการเก็บวิญญาณลงผลึกวิญญาณเปล่าจากทักษะสัญญาแห่งจิตวิญญาณ"
      },
      {
        "id": "sk_40204",
        "name": "แก่นแท้ของวิญญาณ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · เมื่อใช้ทักษะศรจิตวิญญาณหรือระเบิดจิตวิญญาณ มีโอกาสที่จะทำให้เป้าหมายติดสถานะผิดปกติ ตามธาตุของเวทนั้นๆ"
      },
      {
        "id": "sk_40205",
        "name": "ภูมิปัญญาอสุรา",
        "meta": "max 5 · ติดตัว",
        "description": "พลังโจมตีเวทต่ำสุด: +100 หน่วย · พลังโจมตีเวทสูงสุด: +100 หน่วย · ฟื้นฟู MP: +25 หน่วย"
      },
      {
        "id": "sk_40208",
        "name": "ศาสตร์แห่งการช่วยเหลือ",
        "meta": "max 1 · ติดตัว",
        "description": "สามารถเรียนทักษะประเภทบัฟได้"
      },
      {
        "id": "sk_40515",
        "name": "คำพยากรณ์แห่งผืนดิน",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดเกราะกายภาพ, ทนทานกายภาพ, ธาตุดิน ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40516",
        "name": "คำพยากรณ์แห่งสายน้ำ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดพลังโจมตีกายภาพต่ำสุด, พลังโจมตีกายภาพสูงสุด, ธาตุน้ำ ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40517",
        "name": "คำพยากรณ์แห่งสายลม",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดความเร็วในการโจมตี, ธาตุลม ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40518",
        "name": "คำพยากรณ์แห่งเปลวไฟ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดหลบหลีกกายภาพ, ธาตุไฟ ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40519",
        "name": "คำพยากรณ์แห่งแสงสว่าง",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดโอกาสยกอุปกรณ์ป้องกัน, ธาตุแสง ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40520",
        "name": "คำพยากรณ์แห่งความมืด",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดความแรงโป๊ะเช๊ะ, โป๊ะเช๊ะขณะโจมตี, ธาตุมืด ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      }
    ]
  },
  "warlord": {
    "id": "warlord",
    "race": "asura",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "warrior"
    ],
    "name": "ขุนศึก",
    "nameEn": "Warlord",
    "title": "ขุนศึก (Warlord)",
    "roleSummary": "ขุนศึก นักรบผู้ชำนาญการศึก",
    "weapons": [
      "ดาบ",
      "คมแฝก",
      "ขวาน",
      "หอก"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_warlord.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_warlord_b.png",
    "accentColor": "#f97316",
    "cloakColor": "#7c2d12",
    "baseStats": {
      "str": 24,
      "agi": 11,
      "vit": 22,
      "int": 5,
      "dex": 13
    },
    "attackRange": 84,
    "isMagicBasic": false,
    "starterWeaponId": "wp_asura_blade",
    "spiritName": "ดวงจิตแห่งขุนศึก",
    "spiritSkillName": "จิตขุนศึก",
    "spiritBonus": {
      "hpMax": 600,
      "mpMax": 200,
      "atk": 36,
      "matk": 12,
      "hit": 30,
      "flee": 20,
      "critPct": 0.5,
      "critDmgPct": 10,
      "def": 72,
      "mdef": 24
    },
    "skills": [
      {
        "id": "warlord_40308",
        "wikiId": 40308,
        "slotIndex": 0,
        "name": "ตัดเขี้ยวหมูป่า",
        "nameEn": "ตัดเขี้ยวหมูป่า",
        "description": "ขึ้นอยู่กับอาวุธ · โจมตีเป้าหมายด้วยพลังโจมตี 100% ความแม่นยำของเป้าหมายจะช่วยเพิ่มความรุนแรง และมีโอกาสทำให้อุปกรณ์มือรองของเป้าหมายถูกปิดความสามารถ ลดแม่นยำ ลดต้านทานอาการบาดเจ็บ เป็นระยะเวลา 10 วินาที ความต่างของค่า S",
        "mpCost": 28,
        "cooldownMs": 2600,
        "range": 115,
        "aoeRadius": 65,
        "multiplier": 2.35,
        "isMagic": false,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "axe_cleave",
        "asuraEffectName": "warlord_a_hellsycthe_c2"
      },
      {
        "id": "warlord_40301",
        "wikiId": 40301,
        "slotIndex": 1,
        "name": "ยั่วยุโทสะ",
        "nameEn": "ยั่วยุโทสะ",
        "description": "รัศมี (ช่อง): 2 · บัฟ / ดีบัฟเป้าหมาย: กำลังโมโห (มีเงื่อนไข): 7 วิ",
        "mpCost": 30,
        "cooldownMs": 5000,
        "range": 120,
        "aoeRadius": 175,
        "multiplier": 2.25,
        "isMagic": false,
        "kind": "damage",
        "color": "#ef4444",
        "vfxStyle": "earth_quake",
        "asuraEffectName": "asura_earth_scream"
      },
      {
        "id": "warlord_40316",
        "wikiId": 40316,
        "slotIndex": 2,
        "name": "มังกรพิทักษ์กาย",
        "nameEn": "มังกรพิทักษ์กาย",
        "description": "ตามอาวุธของผู้ใช้จะให้ความสามารถบัฟ แก่ปาร์ตี้ · ต้องเสีย MP 1 หน่วย · บัฟปาร์ตี้: มังกรพิทักษ์(ดาบ) (มีเงื่อนไข): 20 วิ · บัฟปาร์ตี้: มังกรพิทักษ์(ขวาน) (มีเงื่อนไข): 20 วิ",
        "mpCost": 42,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 200,
        "multiplier": 0.25,
        "isMagic": false,
        "kind": "buff",
        "color": "#38bdf8",
        "vfxStyle": "buff_guard",
        "asuraEffectName": "asura_dragon",
        "buffProfile": "guard",
        "durationMs": 20000
      },
      {
        "id": "warlord_40314",
        "wikiId": 40314,
        "slotIndex": 3,
        "name": "ลั่นกลองศึก",
        "nameEn": "ลั่นกลองศึก",
        "description": "ออร่าตามอาวุธของผู้ใช้เพิ่มโป๊ะเช๊ะหลัก, ความเร็วในการโจมตี, อัตราแม่นยำหลัก, อัตราโจมตีกายภาพ ให้ปาร์ตี้ · ต้องเสีย MP 40 หน่วย · บัฟตัวเอง: เสียงกลองศึก: เปิด / ปิด",
        "mpCost": 40,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 200,
        "multiplier": 0.24,
        "isMagic": false,
        "kind": "buff",
        "color": "#fbbf24",
        "vfxStyle": "buff_rally",
        "asuraEffectName": "asura_warlord_aura",
        "buffProfile": "rally",
        "durationMs": 20000
      },
      {
        "id": "warlord_spirit_41050",
        "wikiId": 41050,
        "slotIndex": 4,
        "name": "เกราะมังกรคลั่ง",
        "nameEn": "เกราะมังกรคลั่ง",
        "description": "บัฟปาร์ตี้ · ใส่บัฟเกราะให้กับทุกคนในปาร์ตี้ ในระยะ 32x32 ช่อง ขณะกดใช้ทักษะหากพลังโจมตีเฉลี่ยสูงกว่าทนทาน เกราะมังกรคลั่งจะมีความสามารถเชิงรุก นั่นคือ ระเบิดเกราะสร้างความเสียหายทุกๆ 3 วินาที แต่หากพลังโจมตีน้อยกว่าพลัง",
        "mpCost": 75,
        "cooldownMs": 24000,
        "range": 0,
        "aoeRadius": 220,
        "multiplier": 0.35,
        "isMagic": false,
        "kind": "buff",
        "color": "#f59e0b",
        "isSpiritSkill": true,
        "vfxStyle": "buff_holy",
        "asuraEffectName": "warlord_a_havenshield_c2",
        "buffProfile": "holy_ward",
        "durationMs": 20000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40301",
        "name": "ยั่วยุโทสะ",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "รัศมี (ช่อง): 2 · บัฟ / ดีบัฟเป้าหมาย: กำลังโมโห (มีเงื่อนไข): 7 วิ"
      },
      {
        "id": "sk_40308",
        "name": "ตัดเขี้ยวหมูป่า",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ขึ้นอยู่กับอาวุธ · โจมตีเป้าหมายด้วยพลังโจมตี 100% ความแม่นยำของเป้าหมายจะช่วยเพิ่มความรุนแรง และมีโอกาสทำให้อุปกรณ์มือรองของเป้าหมายถูกปิดความสามารถ ลดแม่นยำ ลดต้านทานอาการบาดเจ็บ เป็นระยะเวลา 10 วินาที ความต่างของค่า S"
      },
      {
        "id": "sk_40309",
        "name": "ปลดเล็บพยัคฆ์",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ขึ้นอยู่กับอาวุธ · โจมตีเป้าหมายด้วยพลังโจมตี 100% พลังโจมตีสูงสุดของเป้าหมายจะช่วยเพิ่มความรุนแรง และมีโอกาสทำให้อุปกรณ์มือหลักของเป้าหมายถูกปิดความสามารถ ลดอัตราโจมตีกายภาพ ลดต้านทานการลดค่าจู่โจม เป็นระยะเวลา 10 วินาท"
      },
      {
        "id": "sk_40310",
        "name": "ดึงปีกปักษา",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ขึ้นอยู่กับอาวุธ · โจมตีเป้าหมายด้วยพลังโจมตี 100% หลบหลีกของเป้าหมายจะช่วยเพิ่มความรุนแรง และมีโอกาสทำให้ผ้าคลุมของเป้าหมายถูกปิดความสามารถ ลดหลบหลีก ลดต้านทานการปิดกั้นประสาทสัมผัส เป็นระยะเวลา 10 วินาที ความต่างของค่า"
      },
      {
        "id": "sk_40311",
        "name": "ลอกเกล็ดมังกร",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ขึ้นอยู่กับอาวุธ · โจมตีเป้าหมายด้วยพลังโจมตี 100% พลังป้องกันของเป้าหมายจะช่วยเพิ่มความรุนแรง และมีโอกาสทำให้ชุดเกราะของเป้าหมายถูกปิดความสามารถ ลดทนทานกายภาพและเกราะกายภาพ ลดต้านทานการลดค่าตั้งรับ เป็นระยะเวลา 10 วินาท"
      },
      {
        "id": "sk_40312",
        "name": "หักเข่าอาชา",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ขึ้นอยู่กับอาวุธ · โจมตีเป้าหมายด้วยพลังโจมตี 100% ความเร็วของเป้าหมายจะช่วยเพิ่มความรุนแรง และมีโอกาสทำให้รองเท้าของเป้าหมายถูกปิดความสามารถ ลดความเร็วการเดิน ลดต้านทานการทำให้ช้าลง เป็นระยะเวลา 10 วินาที ความต่างของค่า"
      },
      {
        "id": "sk_40313",
        "name": "เด็ดกลีบบุปผชาติ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ขึ้นอยู่กับอาวุธ · โจมตีเป้าหมายด้วยพลังโจมตี 100% ความแรงโป๊ะเชะเป้าหมายจะช่วยเพิ่มความรุนแรง และมีโอกาสทำให้เครื่องประดับของเป้าหมายถูกปิดความสามารถ ลดพังป้องกันเวท ลดต้านทานจิตใจ เป็นระยะเวลา 10 วินาที ความต่างของค่า "
      },
      {
        "id": "sk_40314",
        "name": "ลั่นกลองศึก",
        "meta": "max 5 · เดี่ยว",
        "description": "ออร่าตามอาวุธของผู้ใช้เพิ่มโป๊ะเช๊ะหลัก, ความเร็วในการโจมตี, อัตราแม่นยำหลัก, อัตราโจมตีกายภาพ ให้ปาร์ตี้ · ต้องเสีย MP 40 หน่วย · บัฟตัวเอง: เสียงกลองศึก: เปิด / ปิด"
      },
      {
        "id": "sk_40315",
        "name": "เชื่อมกายา",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "บัฟ 1 เป้าหมาย · 20 ช่อง"
      },
      {
        "id": "sk_40316",
        "name": "มังกรพิทักษ์กาย",
        "meta": "max 5 · เดี่ยว",
        "description": "ตามอาวุธของผู้ใช้จะให้ความสามารถบัฟ แก่ปาร์ตี้ · ต้องเสีย MP 1 หน่วย · บัฟปาร์ตี้: มังกรพิทักษ์(ดาบ) (มีเงื่อนไข): 20 วิ · บัฟปาร์ตี้: มังกรพิทักษ์(ขวาน) (มีเงื่อนไข): 20 วิ"
      },
      {
        "id": "sk_41000",
        "name": "เทพอสูรกลืนพลัง",
        "meta": "max 10 · —",
        "description": "บัฟตัวเอง · เปลี่ยนความเสียหายที่ได้รับเป็นพลังชีวิต เป็นระยะเวลา 10 วินาที"
      },
      {
        "id": "sk_41003",
        "name": "กระบวนทัพเคียวนรก",
        "meta": "max 10 · —",
        "description": "เปิด-ปิด · เพิ่มพลังโจมตี พลังโจมตีเวท และความแม่นยำ 1.5% ต่อระดับทักษะให้กับพันธมิตรในระยะ 20 ช่อง แต่จะลดพลังป้องกัน พลังป้องกันเวท และ HP MAX 3% ต่อระดับทักษะ"
      },
      {
        "id": "sk_41004",
        "name": "กระบวนทัพโล่สวรรค์",
        "meta": "max 10 · —",
        "description": "เปิด-ปิด · เพิ่มพลังป้องกัน พลังป้องกันเวท และ HP MAX 1.5% ต่อระดับทักษะให้กับพันธมิตรในระยะ 20 ช่อง แต่จะลดพลังโจมตี พลังโจมตีเวทและความแม่นยำ 3% ต่อระดับทักษะ"
      },
      {
        "id": "sk_40109",
        "name": "ความชำนาญป้องกัน",
        "meta": "max 5 · ติดตัว",
        "description": "ความชำนาญป้องกัน (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40111",
        "name": "ยั่วยุ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · 12 ช่อง"
      },
      {
        "id": "sk_40112",
        "name": "ปลุกใจสู้",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "บัฟ 1 เป้าหมาย · 12 ช่อง"
      },
      {
        "id": "sk_40300",
        "name": "ศาสตราปัดป้อง",
        "meta": "max 5 · ติดตัว",
        "description": "โอกาสยกอุปกรณ์ป้องกัน: -10.00%"
      },
      {
        "id": "sk_40302",
        "name": "โทสะคืนสนอง",
        "meta": "max 5 · ติดตัว",
        "description": "โทสะคืนสนอง (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40307",
        "name": "พลังแห่งโทสะ",
        "meta": "max 5 · ติดตัว",
        "description": "ดึงดูดมอนสเตอร์: +10 หน่วย"
      },
      {
        "id": "sk_40317",
        "name": "ความชำนาญป้องกันขั้นสูง",
        "meta": "max 5 · ติดตัว",
        "description": "ทนทานกายภาพ: +50 หน่วย · เกราะกายภาพ: +10 หน่วย · ทนทานเวท: +25 หน่วย · เกราะเวท: +5 หน่วย"
      },
      {
        "id": "sk_40318",
        "name": "เส้นทางผู้ชำนาญดาบ",
        "meta": "max 1 · ติดตัว",
        "description": "แม่นยำหลัก: +20 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +30% · อัตราโจมตีกายภาพสูงสุด: +30%"
      },
      {
        "id": "sk_40319",
        "name": "เส้นทางผู้ชำนาญขวาน",
        "meta": "max 1 · ติดตัว",
        "description": "แม่นยำหลัก: +20 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +30% · อัตราโจมตีกายภาพสูงสุด: +30%"
      },
      {
        "id": "sk_40320",
        "name": "เส้นทางผู้ชำนาญหอก",
        "meta": "max 1 · ติดตัว",
        "description": "แม่นยำหลัก: +20 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +30% · อัตราโจมตีกายภาพสูงสุด: +30%"
      },
      {
        "id": "sk_40321",
        "name": "เส้นทางผู้ชำนาญคมแฝก",
        "meta": "max 1 · ติดตัว",
        "description": "แม่นยำหลัก: +20 หน่วย · อัตราโจมตีกายภาพต่ำสุด: +30% · อัตราโจมตีกายภาพสูงสุด: +30%"
      }
    ]
  },
  "champion": {
    "id": "champion",
    "race": "asura",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "warrior"
    ],
    "name": "จ้าวสังเวียน",
    "nameEn": "Champion",
    "title": "จ้าวสังเวียน (Champion)",
    "roleSummary": "จ้าวสังเวียน นักมวยผู้มีพลังหมัดอันรุนแรง",
    "weapons": [
      "สนับมือ"
    ],
    "portraitUrl": "/src/assets/images/class_warrior_1797223527209.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_champion.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_champion_b.png",
    "accentColor": "#fb7185",
    "cloakColor": "#9f1239",
    "baseStats": {
      "str": 22,
      "agi": 21,
      "vit": 15,
      "int": 5,
      "dex": 17
    },
    "attackRange": 72,
    "isMagicBasic": false,
    "starterWeaponId": "wp_asura_knuckle",
    "spiritName": "ดวงจิตแห่งจ้าวสังเวียน",
    "spiritSkillName": "จิตจ้าวสังเวียน",
    "spiritBonus": {
      "hpMax": 600,
      "mpMax": 200,
      "atk": 36,
      "matk": 12,
      "hit": 60,
      "flee": 20,
      "critPct": 0.5,
      "critDmgPct": 15,
      "def": 24,
      "mdef": 24
    },
    "skills": [
      {
        "id": "champion_40403",
        "wikiId": 40403,
        "slotIndex": 0,
        "name": "คมเข่าทะยานฟ้า",
        "nameEn": "คมเข่าทะยานฟ้า",
        "description": "โจมตี 1 เป้าหมาย · พุ่งไปโจมตี 1 เป้าหมาย อัตราโจมตีเพิ่มขึ้น 30% ต่อระยะห่างระหว่างตัวเราและเป้าหมาย 1 ช่อง และทำให้สามารถใช้ทักษะกระบวนท่าที่หนึ่ง! หมัดตัดสายฟ้าได้ทันที",
        "mpCost": 24,
        "cooldownMs": 3600,
        "range": 210,
        "aoeRadius": 90,
        "multiplier": 2.25,
        "isMagic": false,
        "kind": "dash",
        "color": "#fb7185",
        "vfxStyle": "dash_strike",
        "asuraEffectName": "asura_tiger_punch"
      },
      {
        "id": "champion_40412",
        "wikiId": 40412,
        "slotIndex": 1,
        "name": "หมัดสลายโลกา",
        "nameEn": "หมัดสลายโลกา",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 200 หน่วย · รัศมี (ช่อง) [1]: 10 · ความเสียหายกายภาพ · ตามอาวุธ: 800%",
        "mpCost": 52,
        "cooldownMs": 6500,
        "range": 125,
        "aoeRadius": 180,
        "multiplier": 2.8,
        "isMagic": false,
        "kind": "damage",
        "color": "#f43f5e",
        "vfxStyle": "earth_quake",
        "asuraEffectName": "asura_world_punch"
      },
      {
        "id": "champion_40408",
        "wikiId": 40408,
        "slotIndex": 2,
        "name": "กระบวนท่าสุดท้าย! หมัด18อสุรกาย",
        "nameEn": "กระบวนท่าสุดท้าย! หมัด18อสุรกาย",
        "description": "โจมตีแบบสุ่ม · กระโดดไปโจมตีศัตรูในรัศมี 6x6 ช่องแบบสุ่ม ความต่อเนื่องจะถูกเพิ่มขึ้นเรื่อยๆ ถ้าโจมตีใส่เป้าหมายเดิม",
        "mpCost": 42,
        "cooldownMs": 4800,
        "range": 105,
        "aoeRadius": 85,
        "multiplier": 0.56,
        "isMagic": false,
        "kind": "damage",
        "color": "#fb923c",
        "vfxStyle": "punch_combo",
        "asuraEffectName": "champion_d_wrathpunch_c2",
        "hitCount": 6
      },
      {
        "id": "champion_40410",
        "wikiId": 40410,
        "slotIndex": 3,
        "name": "สะสมพลังหมัด",
        "nameEn": "สะสมพลังหมัด",
        "description": "เปิดการสะสมพลังหมัดแก่ผู้ใช้ · ต้องเสีย MP 40 หน่วย · บัฟตัวเอง: สะสมพลังหมัด: เปิด / ปิด",
        "mpCost": 34,
        "cooldownMs": 15000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.25,
        "isMagic": false,
        "kind": "buff",
        "color": "#ef4444",
        "vfxStyle": "buff_berserk",
        "asuraEffectName": "asura_triple_punch",
        "buffProfile": "berserk",
        "durationMs": 20000
      },
      {
        "id": "champion_spirit_41150",
        "wikiId": 41150,
        "slotIndex": 4,
        "name": "จ้าวแห่งสังเวียน",
        "nameEn": "จ้าวแห่งสังเวียน",
        "description": "เพิ่มความสามารถให้ตนเอง · อมตะ 1 วินาที สุ่มล้างสถานะผิดปกติ 2 สถานะ",
        "mpCost": 60,
        "cooldownMs": 24000,
        "range": 0,
        "aoeRadius": 140,
        "multiplier": 0.45,
        "isMagic": false,
        "kind": "buff",
        "color": "#fda4af",
        "isSpiritSkill": true,
        "vfxStyle": "buff_holy",
        "asuraEffectName": "asura_king_fight",
        "buffProfile": "holy_ward",
        "durationMs": 16000
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40401",
        "name": "ก้าวพริบตา",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "วาร์ปไปบนพื้นที่ · อาวุธประเภทสนับมือ หรือมือเปล่า และใช้ MP 50 หน่วย"
      },
      {
        "id": "sk_40402",
        "name": "ก้าวทะลุมิติ",
        "meta": "max 5 · เดี่ยว",
        "description": "สลับตำแหน่งกับเป้าหมาย · สลับตำแหน่งกับเป้าหมายที่ไม่ใช่มอนสเตอร์"
      },
      {
        "id": "sk_40403",
        "name": "คมเข่าทะยานฟ้า",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · พุ่งไปโจมตี 1 เป้าหมาย อัตราโจมตีเพิ่มขึ้น 30% ต่อระยะห่างระหว่างตัวเราและเป้าหมาย 1 ช่อง และทำให้สามารถใช้ทักษะกระบวนท่าที่หนึ่ง! หมัดตัดสายฟ้าได้ทันที"
      },
      {
        "id": "sk_40406",
        "name": "กระบวนท่าที่หนึ่ง! หมัดตัดสายฟ้า",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · โจมตีเป้าหมายด้วยพลังโจมตี 100% และทำให้ศัตรูภายในรัศมี 5x5 ช่องติดสถานะห้ามเดิน รัศมีจะเพิ่มขึ้นตามระดับของทักษะ กระบวนท่าที่สอง! หมัดระเบิดพยัคฆ์เหิน"
      },
      {
        "id": "sk_40407",
        "name": "กระบวนท่าที่สอง! หมัดระเบิดพยัคฆ์เหิน",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · โจมตีเป้าหมายด้วยพลังโจมตี 100% ถ้าโจมตีโดนเป้าหมาย จะทำให้ศัตรูภายในรัศมียกเว้นเป้าหมายกระเด็นออกไป"
      },
      {
        "id": "sk_40408",
        "name": "กระบวนท่าสุดท้าย! หมัด18อสุรกาย",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีแบบสุ่ม · กระโดดไปโจมตีศัตรูในรัศมี 6x6 ช่องแบบสุ่ม ความต่อเนื่องจะถูกเพิ่มขึ้นเรื่อยๆ ถ้าโจมตีใส่เป้าหมายเดิม"
      },
      {
        "id": "sk_40410",
        "name": "สะสมพลังหมัด",
        "meta": "max 5 · เดี่ยว",
        "description": "เปิดการสะสมพลังหมัดแก่ผู้ใช้ · ต้องเสีย MP 40 หน่วย · บัฟตัวเอง: สะสมพลังหมัด: เปิด / ปิด"
      },
      {
        "id": "sk_40412",
        "name": "หมัดสลายโลกา",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน บนพื้นที่ · ต้องเสีย MP 200 หน่วย · รัศมี (ช่อง) [1]: 10 · ความเสียหายกายภาพ · ตามอาวุธ: 800%"
      },
      {
        "id": "sk_40413",
        "name": "เทพนักสู้อสุรา",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีกายภาพธาตุโจมตีปัจจุบัน ใส่เป้าหมาย · ต้องเสีย MP 30 หน่วย · ระยะ (ช่อง): 2 · ฟื้นฟู HP (มีเงื่อนไข): -1"
      },
      {
        "id": "sk_41100",
        "name": "อสุราไร้พ่าย",
        "meta": "max 10 · —",
        "description": "สาป 1 เป้าหมาย · 12 ช่อง"
      },
      {
        "id": "sk_41101",
        "name": "ระบำอสูรกาย",
        "meta": "max 10 · —",
        "description": "เปิด-ปิด · มีโอกาสป้องกันการโจมตี โอกาสสำเร็จสูงสุด 20% และกระโดดใส่ผู้โจมตีโดยอัตโนมัติ"
      },
      {
        "id": "sk_40104",
        "name": "เทคนิคต่อยต่อเนื่อง",
        "meta": "max 5 · ติดตัว",
        "description": "ความเร็วในการโจมตี: +20 หน่วย"
      },
      {
        "id": "sk_40400",
        "name": "เท้าลมกรด",
        "meta": "max 1 · ติดตัว",
        "description": "ความเร็วในการเคลื่อนที่: +1 หน่วย"
      },
      {
        "id": "sk_40404",
        "name": "เพิ่มความเร็วในการต่อย",
        "meta": "max 5 · ติดตัว",
        "description": "ความเร็วในการโจมตี: +75 หน่วย"
      },
      {
        "id": "sk_40405",
        "name": "เทคนิคต่อยต่อเนื่องขั้นสูง",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · ไม่สวมอาวุธหรือต้องใส่อาวุธประเภทสนับมือ"
      },
      {
        "id": "sk_40409",
        "name": "เพิ่มอำนาจการทำลายล้าง",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีกายภาพต่ำสุด: +50% · อัตราโจมตีกายภาพสูงสุด: +50%"
      },
      {
        "id": "sk_40414",
        "name": "หมัดเวทมนตร์",
        "meta": "max 1 · ติดตัว",
        "description": "หมัดเวทมนตร์ (max 1 · ติดตัว)"
      },
      {
        "id": "sk_40415",
        "name": "จ้าวแห่งผลึกวิญญาณ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · สามารถใช้ผลึกวิญญาณได้หลายธาตุพร้อมกัน"
      },
      {
        "id": "sk_40416",
        "name": "เสริมกล้ามเนื้อ",
        "meta": "max 5 · ติดตัว",
        "description": "อัตรา HP MAX: +10.00% · ดึงดูดมอนสเตอร์: +10 หน่วย"
      }
    ]
  },
  "oracle": {
    "id": "oracle",
    "race": "asura",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "magician"
    ],
    "name": "นักพยากรณ์",
    "nameEn": "Oracle",
    "title": "นักพยากรณ์ (Oracle)",
    "roleSummary": "นักพยากร ผู้คลั่งไคล้ในศาสตร์แห่งการทำนาย",
    "weapons": [
      "คฑา",
      "ลูกแก้ว"
    ],
    "portraitUrl": "/src/assets/images/class_cleric_1797223529958.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_oracle.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_oracle_g.png",
    "accentColor": "#22d3ee",
    "cloakColor": "#164e63",
    "baseStats": {
      "str": 6,
      "agi": 10,
      "vit": 16,
      "int": 27,
      "dex": 16
    },
    "attackRange": 230,
    "isMagicBasic": true,
    "starterWeaponId": "wp_celestial_rod",
    "spiritName": "ดวงจิตแห่งนักพยากร",
    "spiritSkillName": "จิตนักพยากรณ์",
    "spiritBonus": {
      "hpMax": 600,
      "mpMax": 200,
      "atk": 12,
      "matk": 36,
      "hit": 10,
      "flee": 20,
      "critPct": 1.5,
      "critDmgPct": 10,
      "def": 24,
      "mdef": 72
    },
    "skills": [
      {
        "id": "oracle_40505",
        "wikiId": 40505,
        "slotIndex": 0,
        "name": "ชีพจรโลกา",
        "nameEn": "ชีพจรโลกา",
        "description": "โจมตีเวทธาตุดิน บนพื้นที่ · ต้องเสีย MP 18 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง) [1]: 16",
        "mpCost": 26,
        "cooldownMs": 3200,
        "range": 260,
        "aoeRadius": 165,
        "multiplier": 2.35,
        "isMagic": true,
        "kind": "damage",
        "color": "#d97706",
        "vfxStyle": "earth_quake",
        "asuraEffectName": "asura_oracle_earth_field",
        "hitCount": 3,
        "element": "ธาตุดิน"
      },
      {
        "id": "oracle_40509",
        "wikiId": 40509,
        "slotIndex": 1,
        "name": "วายุทมิฬ",
        "nameEn": "วายุทมิฬ",
        "description": "โจมตีเวทธาตุลม บนพื้นที่ · ต้องเสีย MP 10 หน่วย · จำนวนครั้ง [2]: 3 · รัศมี (ช่อง) [2]: 11",
        "mpCost": 34,
        "cooldownMs": 4200,
        "range": 265,
        "aoeRadius": 170,
        "multiplier": 2.45,
        "isMagic": true,
        "kind": "damage",
        "color": "#38bdf8",
        "vfxStyle": "lightning",
        "asuraEffectName": "asura_oracle_wind_field",
        "hitCount": 3,
        "element": "ธาตุลม"
      },
      {
        "id": "oracle_40513",
        "wikiId": 40513,
        "slotIndex": 2,
        "name": "วันสิ้นโลก",
        "nameEn": "วันสิ้นโลก",
        "description": "โจมตีเวทธาตุทั่วไป บนพื้นที่ · ต้องเสีย MP 200 หน่วย · จำนวนครั้ง [1]: 48 · รัศมี (ช่อง) [1]: 20",
        "mpCost": 62,
        "cooldownMs": 7500,
        "range": 280,
        "aoeRadius": 190,
        "multiplier": 2.95,
        "isMagic": true,
        "kind": "damage",
        "color": "#f97316",
        "vfxStyle": "meteor",
        "asuraEffectName": "asura_oracle_amageddon",
        "hitCount": 4,
        "element": "ธาตุไฟ"
      },
      {
        "id": "oracle_40504",
        "wikiId": 40504,
        "slotIndex": 3,
        "name": "สมรภูมิแห่งหินหลอมเหลว",
        "nameEn": "สมรภูมิแห่งหินหลอมเหลว",
        "description": "เพิ่มอัตราโจมตีเวทธาตุไฟให้ฝ่ายเดียวกัน และลดอัตราโจมตีเวทธาตุดินของศัตรูบนพื้นที่ · ต้องเสีย MP 70 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 20",
        "mpCost": 40,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 200,
        "multiplier": 0.25,
        "isMagic": true,
        "kind": "buff",
        "color": "#fb923c",
        "vfxStyle": "buff_fountain",
        "asuraEffectName": "asura_oracle_fire_field",
        "buffProfile": "elemental_field",
        "durationMs": 22000,
        "element": "ธาตุไฟ"
      },
      {
        "id": "oracle_spirit_41250",
        "wikiId": 41250,
        "slotIndex": 4,
        "name": "เสียงกระซิบแห่งดวงดาว",
        "nameEn": "เสียงกระซิบแห่งดวงดาว",
        "description": "โจมตีและสลายบัฟรอบตัวผู้ใช้ · —",
        "mpCost": 80,
        "cooldownMs": 16000,
        "range": 220,
        "aoeRadius": 195,
        "multiplier": 3.3,
        "isMagic": true,
        "kind": "damage",
        "color": "#c084fc",
        "isSpiritSkill": true,
        "vfxStyle": "spirit_nova",
        "asuraEffectName": "oracle_a_universorigin_c2"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40501",
        "name": "สมรภูมิแห่งโคลนตม",
        "meta": "max 5 · หมู่",
        "description": "เพิ่มอัตราโจมตีเวทธาตุดินให้ฝ่ายเดียวกัน และลดอัตราโจมตีเวทธาตุลมของศัตรูบนพื้นที่ · ต้องเสีย MP 70 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 20"
      },
      {
        "id": "sk_40502",
        "name": "สมรภูมิแห่งหนองน้ำ",
        "meta": "max 5 · หมู่",
        "description": "เพิ่มอัตราโจมตีเวทธาตุน้ำให้ฝ่ายเดียวกัน และลดอัตราโจมตีเวทธาตุไฟของศัตรูบนพื้นที่ · ต้องเสีย MP 70 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 20"
      },
      {
        "id": "sk_40503",
        "name": "สมรภูมิแห่งลมกรรโชก",
        "meta": "max 5 · หมู่",
        "description": "เพิ่มอัตราโจมตีเวทธาตุลมให้ฝ่ายเดียวกัน และลดอัตราโจมตีเวทธาตุน้ำของศัตรูบนพื้นที่ · ต้องเสีย MP 70 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 20"
      },
      {
        "id": "sk_40504",
        "name": "สมรภูมิแห่งหินหลอมเหลว",
        "meta": "max 5 · หมู่",
        "description": "เพิ่มอัตราโจมตีเวทธาตุไฟให้ฝ่ายเดียวกัน และลดอัตราโจมตีเวทธาตุดินของศัตรูบนพื้นที่ · ต้องเสีย MP 70 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง: 20"
      },
      {
        "id": "sk_40505",
        "name": "ชีพจรโลกา",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุดิน บนพื้นที่ · ต้องเสีย MP 18 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง) [1]: 16"
      },
      {
        "id": "sk_40507",
        "name": "พิรุณกัดกร่อน",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุน้ำ บนพื้นที่ · ต้องเสีย MP 35 หน่วย · ระยะ (ช่อง): 16 · จำนวนครั้ง [2]: 10"
      },
      {
        "id": "sk_40509",
        "name": "วายุทมิฬ",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีเวทธาตุลม บนพื้นที่ · ต้องเสีย MP 10 หน่วย · จำนวนครั้ง [2]: 3 · รัศมี (ช่อง) [2]: 11"
      },
      {
        "id": "sk_40511",
        "name": "เพลิงผลาญพสุธา",
        "meta": "max 5 · เดี่ยว",
        "description": "โจมตีเวทธาตุไฟ บนพื้นที่ · ต้องเสีย MP 70 หน่วย · จำนวนครั้ง [2]: 10 · รัศมี (ช่อง) [2]: 10"
      },
      {
        "id": "sk_40513",
        "name": "วันสิ้นโลก",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีเวทธาตุทั่วไป บนพื้นที่ · ต้องเสีย MP 200 หน่วย · จำนวนครั้ง [1]: 48 · รัศมี (ช่อง) [1]: 20"
      },
      {
        "id": "sk_40515",
        "name": "คำพยากรณ์แห่งผืนดิน",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดเกราะกายภาพ, ทนทานกายภาพ, ธาตุดิน ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40516",
        "name": "คำพยากรณ์แห่งสายน้ำ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดพลังโจมตีกายภาพต่ำสุด, พลังโจมตีกายภาพสูงสุด, ธาตุน้ำ ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40517",
        "name": "คำพยากรณ์แห่งสายลม",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดความเร็วในการโจมตี, ธาตุลม ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40518",
        "name": "คำพยากรณ์แห่งเปลวไฟ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดหลบหลีกกายภาพ, ธาตุไฟ ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40519",
        "name": "คำพยากรณ์แห่งแสงสว่าง",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดโอกาสยกอุปกรณ์ป้องกัน, ธาตุแสง ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40520",
        "name": "คำพยากรณ์แห่งความมืด",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ลดความแรงโป๊ะเช๊ะ, โป๊ะเช๊ะขณะโจมตี, ธาตุมืด ของเป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 6"
      },
      {
        "id": "sk_40521",
        "name": "ขจัดรังควาญ",
        "meta": "max 3 · โจมตีเดี่ยว",
        "description": "สาป 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_41200",
        "name": "คำพยากรณ์แห่งกาลกิณี",
        "meta": "max 10 · —",
        "description": "สาปให้ลดความต้านทานทุกชนิดบนพื้นที่ · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง): 10"
      },
      {
        "id": "sk_41201",
        "name": "นิมิตแห่งอสุรา",
        "meta": "max 10 · —",
        "description": "มอบบัฟให้ฝ่ายเดียวกันและโจมตีพร้อมสาปศัตรูบนพื้นที่ · ต้องเสีย MP 300 หน่วย · ระยะ (ช่อง): 16 · รัศมี (ช่อง): 16"
      },
      {
        "id": "sk_41202",
        "name": "ศูนย์รวมแห่งจักรวาล",
        "meta": "max 10 · —",
        "description": "สาป 1 เป้าหมายและศัตรูของเรารอบๆเป้าหมาย · 300 MP"
      },
      {
        "id": "sk_40208",
        "name": "ศาสตร์แห่งการช่วยเหลือ",
        "meta": "max 1 · ติดตัว",
        "description": "สามารถเรียนทักษะประเภทบัฟได้"
      },
      {
        "id": "sk_40209",
        "name": "ธรณีโอบอุ้ม",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40210",
        "name": "วารีฟื้นฟู",
        "meta": "max 5 · เดี่ยว",
        "description": "เพิ่ม HP ให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40211",
        "name": "สายลมแห่งโชค",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40212",
        "name": "เท้าอัคคี",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40213",
        "name": "แสงคุ้มครอง",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40214",
        "name": "ความมืดแห่งพลังทำลาย",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "เพิ่มความสามารถให้เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40500",
        "name": "หยั่งรู้ฟ้าดิน",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีธาตุทั่วไป: +25% · อัตราโจมตีธาตุไฟ: +25% · อัตราโจมตีธาตุน้ำ: +25% · อัตราโจมตีธาตุลม: +25%"
      },
      {
        "id": "sk_40514",
        "name": "ศาสตร์แห่งการพยากรณ์",
        "meta": "max 5 · ติดตัว",
        "description": "ศาสตร์แห่งการพยากรณ์ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40522",
        "name": "อาถรรพ์แห่งดิน",
        "meta": "max 5 · ติดตัว",
        "description": "อาถรรพ์แห่งดิน (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40523",
        "name": "อาถรรพ์แห่งน้ำ",
        "meta": "max 5 · ติดตัว",
        "description": "อาถรรพ์แห่งน้ำ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40524",
        "name": "อาถรรพ์แห่งลม",
        "meta": "max 5 · ติดตัว",
        "description": "อาถรรพ์แห่งลม (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40525",
        "name": "อาถรรพ์แห่งไฟ",
        "meta": "max 5 · ติดตัว",
        "description": "อาถรรพ์แห่งไฟ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40526",
        "name": "อาถรรพ์แห่งแสง",
        "meta": "max 5 · ติดตัว",
        "description": "อาถรรพ์แห่งแสง (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40527",
        "name": "อาถรรพ์แห่งความมืด",
        "meta": "max 5 · ติดตัว",
        "description": "อาถรรพ์แห่งความมืด (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40528",
        "name": "สาส์นแห่งบรรพกาล",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีธาตุแสง: +25% · อัตราโจมตีธาตุมืด: +25%"
      }
    ]
  },
  "necrolyte": {
    "id": "necrolyte",
    "race": "asura",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "magician"
    ],
    "name": "ผู้สื่อวิญญาณ",
    "nameEn": "Necrolyte",
    "title": "ผู้สื่อวิญญาณ (Necrolyte)",
    "roleSummary": "ผู้สื่อวิญญาณ นักเต้นผู้มีสัมผัสทางวิญญาณ",
    "weapons": [
      "คฑา",
      "ลูกแก้ว"
    ],
    "portraitUrl": "/src/assets/images/class_mage_1797223528995.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_necrolyte.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_necolyte_g.png",
    "accentColor": "#a855f7",
    "cloakColor": "#2e1065",
    "baseStats": {
      "str": 5,
      "agi": 9,
      "vit": 12,
      "int": 29,
      "dex": 19
    },
    "attackRange": 255,
    "isMagicBasic": true,
    "starterWeaponId": "wp_flame_staff",
    "spiritName": "ดวงจิตแห่งผู้สื่อวิญญาณ",
    "spiritSkillName": "จิตผู้สื่อวิญญาณ",
    "spiritBonus": {
      "hpMax": 600,
      "mpMax": 200,
      "atk": 12,
      "matk": 36,
      "hit": 10,
      "flee": 60,
      "critPct": 1.5,
      "critDmgPct": 10,
      "def": 24,
      "mdef": 24
    },
    "skills": [
      {
        "id": "necrolyte_40601",
        "wikiId": 40601,
        "slotIndex": 0,
        "name": "สูบชีวิต",
        "nameEn": "สูบชีวิต",
        "description": "โจมตี 1 เป้าหมาย · ลด HP เป้าหมายโดยตรงและเพิ่ม HP ของเราตาม HP ที่เป้าหมายสูญเสีย พลังโจมตีเวทมืดช่วย เพิ่ม/ลด ความรุนแรง หากไม่มีบัฟจิตวิญญาณแห่งความมืดผลของทักษะจะเหลือครึ่งเดียว",
        "mpCost": 24,
        "cooldownMs": 2600,
        "range": 255,
        "aoeRadius": 55,
        "multiplier": 2.25,
        "isMagic": true,
        "kind": "damage",
        "color": "#be185d",
        "vfxStyle": "dark_void",
        "asuraEffectName": "asura_drain_hp_mp",
        "drainHpPct": 0.35,
        "element": "ธาตุมืด"
      },
      {
        "id": "necrolyte_40607",
        "wikiId": 40607,
        "slotIndex": 1,
        "name": "สุริยะกาลดับสูญ",
        "nameEn": "สุริยะกาลดับสูญ",
        "description": "ทำให้ศัตรูต่อสู้ยากขึ้นและโจมตีเวทธาตุมืด ใส่เป้าหมาย · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 16 · สถานะใส่เป้าหมาย: อัมพาต (เบา): Lv 1",
        "mpCost": 42,
        "cooldownMs": 4800,
        "range": 265,
        "aoeRadius": 170,
        "multiplier": 2.6,
        "isMagic": true,
        "kind": "damage",
        "color": "#9333ea",
        "vfxStyle": "dark_void",
        "asuraEffectName": "asura_dark_spirit",
        "hitCount": 2,
        "element": "ธาตุมืด"
      },
      {
        "id": "necrolyte_40608",
        "wikiId": 40608,
        "slotIndex": 2,
        "name": "น้ำพุเวทมนตร์",
        "nameEn": "น้ำพุเวทมนตร์",
        "description": "สนับสนุนบนพื้นที่ · 16 ช่อง",
        "mpCost": 20,
        "cooldownMs": 15000,
        "range": 0,
        "aoeRadius": 200,
        "multiplier": 0.3,
        "isMagic": true,
        "kind": "buff",
        "color": "#38bdf8",
        "vfxStyle": "buff_fountain",
        "asuraEffectName": "asura_fountain_magic",
        "buffProfile": "fountain",
        "durationMs": 20000
      },
      {
        "id": "necrolyte_40615",
        "wikiId": 40615,
        "slotIndex": 3,
        "name": "ชีวิตหลังความตาย",
        "nameEn": "ชีวิตหลังความตาย",
        "description": "บัฟตัวเอง · 16 ช่อง",
        "mpCost": 40,
        "cooldownMs": 16000,
        "range": 0,
        "aoeRadius": 0,
        "multiplier": 0.25,
        "isMagic": true,
        "kind": "buff",
        "color": "#a855f7",
        "vfxStyle": "buff_magic_shield",
        "asuraEffectName": "necolyte_a_lifesacrifire_c2",
        "buffProfile": "magic_shield",
        "durationMs": 22000,
        "element": "ธาตุมืด"
      },
      {
        "id": "necrolyte_spirit_41350",
        "wikiId": 41350,
        "slotIndex": 4,
        "name": "กองพันวิญญาณ",
        "nameEn": "กองพันวิญญาณ",
        "description": "โจมตีแบบสุ่ม · 0.1-1 วินาที",
        "mpCost": 75,
        "cooldownMs": 16000,
        "range": 250,
        "aoeRadius": 185,
        "multiplier": 0.55,
        "isMagic": true,
        "kind": "damage",
        "color": "#7e22ce",
        "isSpiritSkill": true,
        "vfxStyle": "dark_rain",
        "asuraEffectName": "asura_dead_spirit",
        "hitCount": 6,
        "drainHpPct": 0.25,
        "drainMpPct": 0.15,
        "element": "ธาตุมืด"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40600",
        "name": "ดูดกลืนเวทมนตร์",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · ลด MP เป้าหมายโดยตรงและเพิ่ม MP ของเราตาม MP ที่เป้าหมายสูญเสีย พลังโจมตีเวทแสงช่วย เพิ่ม/ลด ความรุนแรง หากไม่มีบัฟจิตวิญญาณแห่งแสงผลของทักษะจะเหลือครึ่งเดียว"
      },
      {
        "id": "sk_40601",
        "name": "สูบชีวิต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตี 1 เป้าหมาย · ลด HP เป้าหมายโดยตรงและเพิ่ม HP ของเราตาม HP ที่เป้าหมายสูญเสีย พลังโจมตีเวทมืดช่วย เพิ่ม/ลด ความรุนแรง หากไม่มีบัฟจิตวิญญาณแห่งความมืดผลของทักษะจะเหลือครึ่งเดียว"
      },
      {
        "id": "sk_40602",
        "name": "วิญญาณหลอน",
        "meta": "max 5 · เดี่ยว",
        "description": "ก่อกวน 1 เป้าหมาย · ปรับ % ของ MP เป้าหมายให้เหลือเท่ากับ % ของ MP เรา ไม่สามารถใช้ใส่เป้าหมายที่เป็นบอสหรือมินิบอส พลังเวทแสงช่วย เพิ่ม/ลด โอกาสสำเร็จ"
      },
      {
        "id": "sk_40603",
        "name": "ผีหลอก",
        "meta": "max 5 · เดี่ยว",
        "description": "ก่อกวน 1 เป้าหมาย · ปรับ % ของ HP เป้าหมายให้เหลือเท่ากับ % ของ HP เรา ไม่สามารถใช้ใส่เป้าหมายที่เป็นบอสหรือมินิบอส พลังเวทมืดช่วย เพิ่ม/ลด โอกาสสำเร็จ ปรับ HP ของเป้าหมายได้เหลือต่ำสุด 1%"
      },
      {
        "id": "sk_40604",
        "name": "วิญญาณหวนคืน",
        "meta": "max 5 · เดี่ยว",
        "description": "ใช้ใส่ 1 เป้าหมาย · ปรับ % ของ MP เราให้เหลือเท่ากับ % ของ MP เป้าหมาย พลังเวทแสงช่วย เพิ่ม/ลด โอกาสสำเร็จ"
      },
      {
        "id": "sk_40605",
        "name": "ภูติผีสิงสู่",
        "meta": "max 5 · เดี่ยว",
        "description": "ใช้ใส่ 1 เป้าหมาย · ปรับ % ของ HP เราให้เหลือเท่ากับ % ของ HP เป้าหมาย พลังเวทมืดช่วย เพิ่ม/ลด โอกาสสำเร็จ ปรับ HP ของเราได้เหลือต่ำสุด 1%"
      },
      {
        "id": "sk_40606",
        "name": "แสงสลายวิญญาณ",
        "meta": "max 5 · เดี่ยว",
        "description": "ทำลาย MP และโจมตีเวทธาตุแสง ใส่เป้าหมาย · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 16 · สถานะใส่เป้าหมาย: เผาผลาญ MP: Lv 4"
      },
      {
        "id": "sk_40607",
        "name": "สุริยะกาลดับสูญ",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ทำให้ศัตรูต่อสู้ยากขึ้นและโจมตีเวทธาตุมืด ใส่เป้าหมาย · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 16 · สถานะใส่เป้าหมาย: อัมพาต (เบา): Lv 1"
      },
      {
        "id": "sk_40608",
        "name": "น้ำพุเวทมนตร์",
        "meta": "max 5 · หมู่เพื่อน",
        "description": "สนับสนุนบนพื้นที่ · 16 ช่อง"
      },
      {
        "id": "sk_40609",
        "name": "เสียงโหยหวนจากสุสาน",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "ก่อกวนบนพื้นที่ · 16 ช่อง"
      },
      {
        "id": "sk_40610",
        "name": "เสียงเรียกจากยมทูต",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "โจมตีเวทธาตุมืด ใส่เป้าหมาย · ต้องเสีย MP 120 หน่วย · ระยะ (ช่อง): 16 · ความเสียหายเวท · มืด: 800%"
      },
      {
        "id": "sk_40611",
        "name": "วิญญาณสับสน",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ถูกปิดการฟื้นฟู MP ทุกรูปแบบ ใส่เป้าหมาย · ต้องเสีย HP 40 หน่วย · ใช้ HP: 40 · ระยะ (ช่อง): 16"
      },
      {
        "id": "sk_40612",
        "name": "ราตรีหลอกหลอน",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ถูกปิดการฟื้นฟู HP ทุกรูปแบบ ใส่เป้าหมาย · ต้องเสีย MP 40 หน่วย · ระยะ (ช่อง): 16"
      },
      {
        "id": "sk_40613",
        "name": "เนตรส่องวิญญาณ",
        "meta": "max 1 · เดี่ยว",
        "description": "ดูรายละเอียด · 16 ช่อง"
      },
      {
        "id": "sk_40614",
        "name": "เสริมวิญญาณ",
        "meta": "max 5 · ช่วยเพื่อน",
        "description": "บัฟเป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40615",
        "name": "ชีวิตหลังความตาย",
        "meta": "max 5 · เดี่ยว",
        "description": "บัฟตัวเอง · 16 ช่อง"
      },
      {
        "id": "sk_40616",
        "name": "เสียงเพรียกแห่งชีวิต",
        "meta": "max 1 · ช่วยเพื่อน",
        "description": "บัฟ 1 เป้าหมาย · 16 ช่อง"
      },
      {
        "id": "sk_40624",
        "name": "สลับขั้ววิญญาณ",
        "meta": "max 1 · เดี่ยว",
        "description": "เปิด/ปิด · สลับ HP กับ MP ของตัวเอง ในขณะนั้น"
      },
      {
        "id": "sk_40625",
        "name": "ระดับ 5 ดูดกลืนเวทมนตร์",
        "meta": "max 1 · —",
        "description": "โจมตีเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40626",
        "name": "พลังชีวิต 4 ดูดกลืนเวทมนตร์",
        "meta": "max 1 · —",
        "description": "โจมตีเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40627",
        "name": "พลังงาน 3 ดูดกลืนเวทมนตร์",
        "meta": "max 1 · —",
        "description": "โจมตีเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40628",
        "name": "ระดับ 5 สูบชีวิต",
        "meta": "max 1 · —",
        "description": "โจมตีเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40629",
        "name": "พลังชีวิต 4 สูบชีวิต",
        "meta": "max 1 · —",
        "description": "โจมตีเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40630",
        "name": "พลังงาน 3 สูบชีวิต",
        "meta": "max 1 · —",
        "description": "โจมตีเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40631",
        "name": "ระดับ 5 วิญญาณหลอน",
        "meta": "max 1 · —",
        "description": "ก่อกวนเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40632",
        "name": "พลังชีวิต 4 วิญญาณหลอน",
        "meta": "max 1 · —",
        "description": "ก่อกวนเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40633",
        "name": "พลังงาน 3 วิญญาณหลอน",
        "meta": "max 1 · —",
        "description": "ก่อกวนเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40634",
        "name": "ระดับ 5 ผีหลอก",
        "meta": "max 1 · —",
        "description": "ก่อกวนเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40635",
        "name": "พลังชีวิต 4 ผีหลอก",
        "meta": "max 1 · —",
        "description": "ก่อกวนเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40636",
        "name": "พลังงาน 3 ผีหลอก",
        "meta": "max 1 · —",
        "description": "ก่อกวนเป็นกลุ่ม · 16x16"
      },
      {
        "id": "sk_40646",
        "name": "ระดับ 5 วิญญาณสับสน",
        "meta": "max 5 · —",
        "description": "ถูกปิดการฟื้นฟู MP ทุกรูปแบบ บนพื้นที่ · ต้องเสีย HP 120 หน่วย · ใช้ HP: 120 · รัศมี (ช่อง): 16"
      },
      {
        "id": "sk_40647",
        "name": "พลังชีวิต 4 วิญญาณสับสน",
        "meta": "max 5 · —",
        "description": "ถูกปิดการฟื้นฟู MP ทุกรูปแบบ บนพื้นที่ · ต้องเสีย HP 120 หน่วย · ใช้ HP: 120 · รัศมี (ช่อง): 16"
      },
      {
        "id": "sk_40648",
        "name": "พลังงาน 3 วิญญาณสับสน",
        "meta": "max 5 · —",
        "description": "ถูกปิดการฟื้นฟู MP ทุกรูปแบบ บนพื้นที่ · ต้องเสีย HP 120 หน่วย · ใช้ HP: 120 · รัศมี (ช่อง): 16"
      },
      {
        "id": "sk_40649",
        "name": "ระดับ 5 ราตรีหลอกหลอน",
        "meta": "max 5 · —",
        "description": "ถูกปิดการฟื้นฟู HP ทุกรูปแบบ บนพื้นที่ · ต้องเสีย MP 120 หน่วย · รัศมี (ช่อง): 16 · บัฟ / ดีบัฟเป้าหมาย: ไม่สามารถฟื้นฟู HP: 0.5 วิ"
      },
      {
        "id": "sk_40650",
        "name": "พลังชีวิต 4 ราตรีหลอกหลอน",
        "meta": "max 5 · —",
        "description": "ถูกปิดการฟื้นฟู HP ทุกรูปแบบ บนพื้นที่ · ต้องเสีย MP 120 หน่วย · รัศมี (ช่อง): 16 · บัฟ / ดีบัฟเป้าหมาย: ไม่สามารถฟื้นฟู HP: 0.5 วิ"
      },
      {
        "id": "sk_40651",
        "name": "พลังงาน 3 ราตรีหลอกหลอน",
        "meta": "max 5 · —",
        "description": "ถูกปิดการฟื้นฟู HP ทุกรูปแบบ บนพื้นที่ · ต้องเสีย MP 120 หน่วย · รัศมี (ช่อง): 16 · บัฟ / ดีบัฟเป้าหมาย: ไม่สามารถฟื้นฟู HP: 0.5 วิ"
      },
      {
        "id": "sk_40652",
        "name": "ระดับ 5 เสริมวิญญาณ",
        "meta": "max 1 · —",
        "description": "บัฟเป็นกลุ่ม · 16 ช่อง"
      },
      {
        "id": "sk_40653",
        "name": "พลังชีวิต 4 เสริมวิญญาณ",
        "meta": "max 1 · —",
        "description": "บัฟเป็นกลุ่ม · 16 ช่อง"
      },
      {
        "id": "sk_40654",
        "name": "พลังงาน 3 เสริมวิญญาณ",
        "meta": "max 1 · —",
        "description": "บัฟเป็นกลุ่ม · 16 ช่อง"
      },
      {
        "id": "sk_40655",
        "name": "ระดับ 5 เสียงเพรียกแห่งชีวิต",
        "meta": "max 1 · —",
        "description": "บัฟเป็นกลุ่ม · 16 ช่อง"
      },
      {
        "id": "sk_40656",
        "name": "พลังชีวิต 4 เสียงเพรียกแห่งชีวิต",
        "meta": "max 1 · —",
        "description": "บัฟเป็นกลุ่ม · 16 ช่อง"
      },
      {
        "id": "sk_40657",
        "name": "พลังงาน 3 เสียงเพรียกแห่งชีวิต",
        "meta": "max 1 · —",
        "description": "บัฟเป็นกลุ่ม · 16 ช่อง"
      },
      {
        "id": "sk_41300",
        "name": "สัมภเวสีคืนชีพ",
        "meta": "max 10 · —",
        "description": "สาป 1 เป้าหมาย · 32 ช่อง"
      },
      {
        "id": "sk_41301",
        "name": "ร่างแยกวิญญาณ",
        "meta": "max 10 · —",
        "description": "บัฟตัวเอง · บัฟตัวเองเพื่อสร้างร่างแยกวิญญาณไปช่วยให้ผลของทักษะที่จะใช้หลังจากนี้เกิดขึ้น 2 ครั้ง (ทักษะประเภทเวทมนตร์เท่านั้น)"
      },
      {
        "id": "sk_41302",
        "name": "สังเวยชีพจร",
        "meta": "max 10 · —",
        "description": "บัฟตัวเอง · ค่า HP ที่เหลืออยู่"
      },
      {
        "id": "sk_40617",
        "name": "ศาสตร์แห่งแสงสว่าง",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีธาตุแสง: +60% · อัตราโจมตีธาตุมืด: -30%"
      },
      {
        "id": "sk_40618",
        "name": "ศาสตร์แห่งความมืด",
        "meta": "max 5 · ติดตัว",
        "description": "อัตราโจมตีธาตุแสง: -30% · อัตราโจมตีธาตุมืด: +60%"
      },
      {
        "id": "sk_40619",
        "name": "ความลึกลับของวิญญาณ",
        "meta": "max 5 · ติดตัว",
        "description": "อัตรา MP MAX: +10.00% · MP MAX: +1,000 หน่วย · อัตรา HP MAX: -5.00% · HP MAX: -500 หน่วย"
      },
      {
        "id": "sk_40620",
        "name": "กลไกแห่งชีวิต",
        "meta": "max 5 · ติดตัว",
        "description": "อัตรา HP MAX: +10.00% · HP MAX: +1,000 หน่วย · อัตรา MP MAX: -5.00% · MP MAX: -500 หน่วย"
      },
      {
        "id": "sk_40621",
        "name": "ระดับ 5 สัมผัสวิญญาณ",
        "meta": "max 1 · ติดตัว",
        "description": "ระดับ 5 สัมผัสวิญญาณ (max 1 · ติดตัว)"
      },
      {
        "id": "sk_40622",
        "name": "พลังชีวิต 4 สัมผัสวิญญาณ",
        "meta": "max 1 · ติดตัว",
        "description": "พลังชีวิต 4 สัมผัสวิญญาณ (max 1 · ติดตัว)"
      },
      {
        "id": "sk_40623",
        "name": "พลังงาน 3 สัมผัสวิญญาณ",
        "meta": "max 1 · ติดตัว",
        "description": "ติดตัว · เรียนเพื่อเพิ่มความสามารถทักษะของผู้สื่อวิญญาณ"
      }
    ]
  },
  "shaman": {
    "id": "shaman",
    "race": "asura",
    "tier": "T2",
    "minLevel": 41,
    "requiredJobs": [
      "warrior",
      "magician"
    ],
    "name": "คนทรง",
    "nameEn": "Shaman",
    "title": "คนทรง (Shaman)",
    "roleSummary": "คนทรง นักบวชผู้ชำนาญการทรงเจ้าเข้าผี",
    "weapons": [
      "ลูกแก้ว"
    ],
    "portraitUrl": "/src/assets/images/class_cleric_1797223529958.jpg",
    "emblemUrl": "https://asura-wiki.online/assets/img/emblems/emblem_asura_class_shaman.png",
    "portraitWikiUrl": "https://asura-wiki.online/assets/img/status/a_shaman_b.png",
    "accentColor": "#eab308",
    "cloakColor": "#422006",
    "baseStats": {
      "str": 17,
      "agi": 14,
      "vit": 17,
      "int": 17,
      "dex": 15
    },
    "attackRange": 210,
    "isMagicBasic": false,
    "starterWeaponId": "wp_celestial_rod",
    "spiritName": "ดวงจิตแห่งคนทรง",
    "spiritSkillName": "จิตคนทรง",
    "spiritBonus": {
      "hpMax": 600,
      "mpMax": 200,
      "atk": 24,
      "matk": 24,
      "hit": 20,
      "flee": 20,
      "critPct": 1,
      "critDmgPct": 30,
      "def": 24,
      "mdef": 24
    },
    "skills": [
      {
        "id": "shaman_40716",
        "wikiId": 40716,
        "slotIndex": 0,
        "name": "กรงเล็บกระชากไส้",
        "nameEn": "กรงเล็บกระชากไส้",
        "description": "ให้ความสามารถกระโดดหาเป้าหมาย, ธาตุโจมตีปัจจุบัน แก่ผู้ใช้ · ต้องเสีย MP 36 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 4",
        "mpCost": 28,
        "cooldownMs": 3600,
        "range": 215,
        "aoeRadius": 90,
        "multiplier": 2.2,
        "isMagic": false,
        "kind": "dash",
        "color": "#f43f5e",
        "vfxStyle": "dash_strike",
        "asuraEffectName": "asura_spirit_of_revenge"
      },
      {
        "id": "shaman_40707",
        "wikiId": 40707,
        "slotIndex": 1,
        "name": "เสาอาคมคลื่นพลังเวท",
        "nameEn": "เสาอาคมคลื่นพลังเวท",
        "description": "เรียกเสาอาคมตามธาตุของผลึกวิญญาณออกมาเพื่อโจมตีบนพื้นที่ · ต้องเสีย MP 80 หน่วย · ระยะ (ช่อง): 16",
        "mpCost": 42,
        "cooldownMs": 4500,
        "range": 255,
        "aoeRadius": 170,
        "multiplier": 2.5,
        "isMagic": true,
        "kind": "damage",
        "color": "#14b8a6",
        "vfxStyle": "lightning",
        "asuraEffectName": "asura_gates_of_hell"
      },
      {
        "id": "shaman_40720",
        "wikiId": 40720,
        "slotIndex": 2,
        "name": "ฟ้าถล่มแผ่นดินทลาย",
        "nameEn": "ฟ้าถล่มแผ่นดินทลาย",
        "description": "โจมตีกายภาพธาตุทั่วไป บนพื้นที่ · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 12 · กระโดดลงพื้นที่: 12",
        "mpCost": 56,
        "cooldownMs": 7000,
        "range": 240,
        "aoeRadius": 185,
        "multiplier": 2.85,
        "isMagic": true,
        "kind": "damage",
        "color": "#f59e0b",
        "vfxStyle": "earth_quake",
        "asuraEffectName": "asura_ground_stomp",
        "element": "ธาตุดิน"
      },
      {
        "id": "shaman_40706",
        "wikiId": 40706,
        "slotIndex": 3,
        "name": "เสาอาคมแห่งการรักษา",
        "nameEn": "เสาอาคมแห่งการรักษา",
        "description": "เรียกเสาอาคมแห่งการรักษาออกมาเพื่อฟื้นฟู hpบนพื้นที่ · ต้องเสีย MP 80 หน่วย · ระยะ (ช่อง): 16",
        "mpCost": 40,
        "cooldownMs": 5500,
        "range": 230,
        "aoeRadius": 175,
        "multiplier": 1.95,
        "isMagic": true,
        "kind": "heal",
        "color": "#34d399",
        "vfxStyle": "heal_light",
        "asuraEffectName": "shaman_p_havenforce_c2"
      },
      {
        "id": "shaman_spirit_41450",
        "wikiId": 41450,
        "slotIndex": 4,
        "name": "ร่างสถิตเทพีสุริยะ",
        "nameEn": "ร่างสถิตเทพีสุริยะ",
        "description": "ทำให้ศัตรูตาบอด สลายบัฟประเภทอมตะ และโจมตีแบบลด HP โดยตรงบนพื้นที่ · บัฟตัวเอง: เพลิงสุริยะ: 10 วิ · รัศมี (ช่อง) [2]: 22",
        "mpCost": 80,
        "cooldownMs": 16000,
        "range": 260,
        "aoeRadius": 195,
        "multiplier": 3.35,
        "isMagic": true,
        "kind": "damage",
        "color": "#fbbf24",
        "isSpiritSkill": true,
        "vfxStyle": "sun_flare",
        "asuraEffectName": "asura_sun_boom",
        "element": "ธาตุแสง"
      }
    ],
    "wikiSkills": [
      {
        "id": "sk_40701",
        "name": "ชิคิกามิจงออกมา!!",
        "meta": "max 1 · —",
        "description": "อัญเชิญลงบนพื้นที่ · เรียกไข่ของชิคิกามิลงยังพื้นที่ที่ต้องการ โดยชิคิกามิจะยังไม่สามารถทำอะไรได้ จนกว่าจะได้รับพลังธาตุ ชิคิกามิจะมีระยะเวลา 20 วินาทีก่อนจะหายไปหลังจากได้รับพลังธาตุ"
      },
      {
        "id": "sk_40702",
        "name": "ปิดผนึกชิคิกามิ",
        "meta": "max 1 · เดี่ยว",
        "description": "เก็บชิคิกามิของเรา · เก็บชิคิกามิของเรา เมื่อเก็บชิคิกามิสำเร็จ ทักษะ ชิคิกามิจงออกมา!! จะเพิ่มให้ 1 ชาร์จ โดยไม่เกินจำนวนสูงสุดที่สามารถเก็บได้"
      },
      {
        "id": "sk_40704",
        "name": "คาถาอัญเชิญหวนกลับ",
        "meta": "max 5 · เดี่ยว",
        "description": "ทำลายมอนสเตอร์อัญเชิญที่เป็นเป้าหมาย · ทำลายมอนสเตอร์อัญเชิญที่เป็นเป้าหมายโดยทันที"
      },
      {
        "id": "sk_40705",
        "name": "มหาเวทอัญเชิญหวนกลับ",
        "meta": "max 1 · เดี่ยว",
        "description": "ทำลายมอนสเตอร์อัญเชิญทุกตัว · ทำลายมอนสเตอร์อัญเชิญทุกตัวในรัศมี 26x26 รอบตัวเรา"
      },
      {
        "id": "sk_40706",
        "name": "เสาอาคมแห่งการรักษา",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "เรียกเสาอาคมแห่งการรักษาออกมาเพื่อฟื้นฟู hpบนพื้นที่ · ต้องเสีย MP 80 หน่วย · ระยะ (ช่อง): 16"
      },
      {
        "id": "sk_40707",
        "name": "เสาอาคมคลื่นพลังเวท",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "เรียกเสาอาคมตามธาตุของผลึกวิญญาณออกมาเพื่อโจมตีบนพื้นที่ · ต้องเสีย MP 80 หน่วย · ระยะ (ช่อง): 16"
      },
      {
        "id": "sk_40708",
        "name": "เสาอาคมลงทัณฑ์",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "เรียกเสาอาคมออกมาสุ่มโจมตี 1 เป้าหมาย จำนวน 12 ครั้งธาตุทั่วไป บนพื้นที่ · ต้องเสีย MP 80 หน่วย · ระยะ (ช่อง): 16"
      },
      {
        "id": "sk_40709",
        "name": "เสาอาคมศักดิ์สิทธิ์",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "เรียกเสาอาคมศักดิ์สิทธิ์ออกมาเพื่อป้องกันการโจมตีกายภาพและเวทบนพื้นที่ · ต้องเสีย MP 120 หน่วย · ระยะ (ช่อง): 16"
      },
      {
        "id": "sk_40710",
        "name": "เสาอาคมแห่งเงา",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "เรียกเสาอาคมออกมาโจมตีด้วยธาตุมืดและทำให้เป้าหมายเดินช้าลงบนพื้นที่ · ต้องเสีย MP 150 หน่วย · ระยะ (ช่อง): 16"
      },
      {
        "id": "sk_40712",
        "name": "เข้าทรงรวมร่างนักล่า",
        "meta": "max 1 · เดี่ยว",
        "description": "เปิด/ปิด · จำแลงร่างเป็นนักล่าและนำค่าเฉลี่ยพลังโจมตีเวท ณ ขณะนั้นมาเพิ่มพลังโจมตี แม่นยำ และหลบหลีก"
      },
      {
        "id": "sk_40713",
        "name": "เข้าทรงรวมร่างผู้พิทักษ์",
        "meta": "max 1 · เดี่ยว",
        "description": "เปิด/ปิด · จำแลงร่างเป็นผู้พิทักษ์และนำค่าเฉลี่ยพลังโจมตีเวท ณ ขณะนั้นมาเพิ่มพลังโจมตี HPMAX และทนทาน"
      },
      {
        "id": "sk_40714",
        "name": "เข้าทรงรวมร่างนักปราชญ์",
        "meta": "max 1 · เดี่ยว",
        "description": "เปิด/ปิด · จำแลงร่างเป็นนักปราชญ์และนำค่าเฉลี่ยพลังโจมตีเวท ณ ขณะนั้นมาเพิ่ม MP MAX พลังโจมตีเวท และทนเวท"
      },
      {
        "id": "sk_40715",
        "name": "หอน",
        "meta": "max 5 · เดี่ยว",
        "description": "บัฟหมู่ · 20 ช่อง"
      },
      {
        "id": "sk_40716",
        "name": "กรงเล็บกระชากไส้",
        "meta": "max 5 · โจมตีเดี่ยว",
        "description": "ให้ความสามารถกระโดดหาเป้าหมาย, ธาตุโจมตีปัจจุบัน แก่ผู้ใช้ · ต้องเสีย MP 36 หน่วย · ระยะ (ช่อง): 16 · จำนวนเป้า [2]: 4"
      },
      {
        "id": "sk_40719",
        "name": "ผนึกเสาอาคมสถิตร่าง",
        "meta": "max 5 · เดี่ยว",
        "description": "ให้ความสามารถโอนพลังจากเสาอาคม แก่ผู้ใช้ · ต้องเสีย MP 150 หน่วย"
      },
      {
        "id": "sk_40720",
        "name": "ฟ้าถล่มแผ่นดินทลาย",
        "meta": "max 5 · หมู่ศัตรู",
        "description": "โจมตีกายภาพธาตุทั่วไป บนพื้นที่ · ต้องเสีย MP 100 หน่วย · ระยะ (ช่อง): 12 · กระโดดลงพื้นที่: 12"
      },
      {
        "id": "sk_40721",
        "name": "ชิคิกามิหกวิถี",
        "meta": "max 1 · หมู่ศัตรู",
        "description": "อัญเชิญลงบนพื้นที่ · อัญเชิญชิคิกามิทั้ง 6 ธาตุ(ดินน้ำลมไฟแสงมืด) ออกมาพร้อมกันทีเดียว โดยไม่ต้องใส่พลังธาตุ ระยะ และระยะร่ายขึ้นอยู่กับทักษะผู้เรียกใช้ชิคิกามิ"
      },
      {
        "id": "sk_40722",
        "name": "ค่ายกลนรกสี่ทิศ",
        "meta": "max 5 · เดี่ยว",
        "description": "อัญเชิญใส่เป้าหมาย · อัญเชิญค่ายกลขึ้นมาล้อมเป้าหมาย(ค่ายกลจะถูกทำลายเมื่อถูกโจมตีครบ 3 ครั้ง)"
      },
      {
        "id": "sk_40724",
        "name": "ปิดผนึกชิคิกามิหมู่",
        "meta": "max 1 · เดี่ยว",
        "description": "เก็บชิคิกามิของเราทั้งหมด · เก็บชิคิกามิของเรารอบตัวในรัศมี 40x40 ช่อง เมื่อเก็บชิคิกามิสำเร็จ ทักษะ ชิคิกามิจงออกมา!! จะเพิ่มให้ 1 ชาร์จ โดยไม่เกินจำนวนสูงสุดที่สามารถเก็บได้"
      },
      {
        "id": "sk_41401",
        "name": "แพนโดร่า",
        "meta": "max 10 · —",
        "description": "สุ่มใช้ทักษะที่กำหนด · 100 MP"
      },
      {
        "id": "sk_40700",
        "name": "ผู้เรียกใช้ชิคิกามิ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · ได้รับทักษะ ชิคิกามิจงออกมา!! ทักษะนี้สามารถเก็บได้สูงสุด 6 ชาร์จ ใช้เวลา 30 วินาทีในการเพิ่ม 1 ชาร์จ เมื่อใช้ทักษะจะเรียกไข่ของชิคิกามิออกมาเและสูญเสียทักษะ ชิคิกามิจงออกมา!! 1 ชาร์จ ไข่ของชิคิกามิจะยังไม่สามาร"
      },
      {
        "id": "sk_40703",
        "name": "ราชันย์แห่งภูติ",
        "meta": "max 5 · ติดตัว",
        "description": "ติดตัว · ลดระยะเวลาในการเพิ่มชาร์จของทักษะ ชิคิกามิจงออกมา!!"
      },
      {
        "id": "sk_40711",
        "name": "ความชำนาญการใช้เสาอาคม",
        "meta": "max 5 · ติดตัว",
        "description": "ความชำนาญการใช้เสาอาคม (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40717",
        "name": "ขีดข่วนกระชาก",
        "meta": "max 5 · ติดตัว",
        "description": "การโจมตีซ้อน: +2 หน่วย · โอกาสโจมตีซ้อน: +60.00%"
      },
      {
        "id": "sk_40718",
        "name": "พลังแห่งผู้พิทักษ์",
        "meta": "max 5 · ติดตัว",
        "description": "พลังแห่งผู้พิทักษ์ (max 5 · ติดตัว)"
      },
      {
        "id": "sk_40723",
        "name": "สัตว์อัญเชิญกัมปนาท",
        "meta": "max 5 · ติดตัว",
        "description": "สัตว์อัญเชิญกัมปนาท (max 5 · ติดตัว)"
      }
    ]
  }
};
