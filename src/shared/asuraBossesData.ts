// ข้อมูลมอนสเตอร์และบอสโลกจริงจาก https://asura-wiki.online/monsters
import type { MonsterDef } from './types';

export const ASURA_WIKI_MONSTERS_DATA: Record<string, MonsterDef> = {
  "mob_ninnin": {
    "id": "mob_ninnin",
    "wikiId": "218",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_469.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "ทั่วไป",
    "race": "แมลง",
    "spawnMapLabel": "สุสานกษัตริย์ ชั้นที่1 Asura Desert Sand Dungeon 1 สุสานกษัตริย์ ชั้นที่2 Asura Desert Sand Dungeon 2 สุสานกษัตริย์ ชั้นที่3 Asura Desert Sa",
    "mvpDrops": [
      "ทอง",
      "ทับทิม",
      "แร่เงิน"
    ],
    "name": "นินนิน",
    "level": 80,
    "maxHp": 432,
    "atk": 25,
    "def": 5,
    "flee": 9,
    "expReward": 266,
    "goldMin": 54,
    "goldMax": 78,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 54,
    "attackCooldownMs": 1500,
    "behavior": "flanker",
    "radius": 24,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_peetakhon_wind": {
    "id": "mob_peetakhon_wind",
    "wikiId": "146",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_210.gif?v=5",
    "element": "ธาตุลม",
    "rank": "ทั่วไป",
    "race": "ผีดิบ",
    "spawnMapLabel": "วิหารท้าวจตุรกร Jaturakon Temple Field 5 วิหารท้าวจตุรกร Bangkratom Dungeon Field07a วิหารท้าวจตุรกร Bangkratom Dungeon Field09a วิหารท้าวจต",
    "mvpDrops": [],
    "name": "ผีตาโขนตะบองลม",
    "level": 95,
    "maxHp": 908,
    "atk": 40,
    "def": 7,
    "flee": 14,
    "expReward": 574,
    "goldMin": 96,
    "goldMax": 139,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 54,
    "attackCooldownMs": 1500,
    "behavior": "flanker",
    "radius": 24,
    "color": "#059669",
    "accentColor": "#6ee7b7",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_peetakhon_magic": {
    "id": "mob_peetakhon_magic",
    "wikiId": "147",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_211.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "ทั่วไป",
    "race": "ผีดิบ",
    "spawnMapLabel": "วิหารท้าวจตุรกร Jaturakon Temple Field 5 วิหารท้าวจตุรกร Bangkratom Dungeon Field07a วิหารท้าวจตุรกร Bangkratom Dungeon Field09a วิหารท้าวจต",
    "mvpDrops": [
      "รองเท้าผ้าโบราณ"
    ],
    "name": "ผีตาโขนขมังเวท",
    "level": 93,
    "maxHp": 1316,
    "atk": 53,
    "def": 10,
    "flee": 19,
    "expReward": 838,
    "goldMin": 132,
    "goldMax": 191,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 240,
    "attackCooldownMs": 1500,
    "behavior": "kiter",
    "radius": 24,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_husky": {
    "id": "mob_husky",
    "wikiId": "132",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_147.gif?v=5",
    "element": "ธาตุลม",
    "rank": "ทั่วไป",
    "race": "สัตว์ป่า, สัตว์มีขน",
    "spawnMapLabel": "ถ้ำน้ำแข็ง ชั้นที่2 Ice Cave Field 2 ถ้ำน้ำแข็ง ชั้นที่3 Ice Cave Field 3 ถ้ำน้ำแข็ง ชั้นที่4 Ice Cave Field 4 ถ้ำน้ำแข็ง ชั้นที่5 Ice Cave ",
    "mvpDrops": [
      "หลาว",
      "มีดพก"
    ],
    "name": "วินโดเนีย ฮัสกี้",
    "level": 70,
    "maxHp": 1928,
    "atk": 73,
    "def": 13,
    "flee": 26,
    "expReward": 1234,
    "goldMin": 186,
    "goldMax": 270,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 54,
    "attackCooldownMs": 1500,
    "behavior": "flanker",
    "radius": 24,
    "color": "#059669",
    "accentColor": "#6ee7b7",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_ice_slime": {
    "id": "mob_ice_slime",
    "wikiId": "131",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_178.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "ทั่วไป",
    "race": "วุ้น",
    "spawnMapLabel": "ถ้ำน้ำแข็ง ชั้นที่2 Ice Cave Field 2 ถ้ำน้ำแข็ง ชั้นที่3 Ice Cave Field 3 ถ้ำน้ำแข็ง ชั้นที่4 Ice Cave Field 4 ถ้ำน้ำแข็ง ชั้นที่5 Ice Cave ",
    "mvpDrops": [
      "รองเท้าเกร็ดหิมะ",
      "เศษวุ้นน้ำแข็ง",
      "ยากันร้อน",
      "ใบไม้แปะหัว",
      "ผ้าคลุมนักสำรวจ"
    ],
    "name": "วุ้นน้ำแข็ง",
    "level": 65,
    "maxHp": 2030,
    "atk": 77,
    "def": 14,
    "flee": 28,
    "expReward": 1300,
    "goldMin": 195,
    "goldMax": 283,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 54,
    "attackCooldownMs": 1500,
    "behavior": "patrol",
    "radius": 24,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_polar_bear": {
    "id": "mob_polar_bear",
    "wikiId": "133",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_177.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "ทั่วไป",
    "race": "สัตว์ป่า, สัตว์มีขน",
    "spawnMapLabel": "ถ้ำน้ำแข็ง ชั้นที่2 Ice Cave Field 2 ถ้ำน้ำแข็ง ชั้นที่3 Ice Cave Field 3 ถ้ำน้ำแข็ง ชั้นที่4 Ice Cave Field 4 ถ้ำน้ำแข็ง ชั้นที่5 Ice Cave ",
    "mvpDrops": [
      "ผ้าคลุมหมีขาว",
      "ยากันร้อน"
    ],
    "name": "โพล่าแบร์",
    "level": 75,
    "maxHp": 2268,
    "atk": 84,
    "def": 15,
    "flee": 30,
    "expReward": 1454,
    "goldMin": 216,
    "goldMax": 313,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 165,
    "attackCooldownMs": 1500,
    "behavior": "charger",
    "radius": 24,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_lava_slime": {
    "id": "mob_lava_slime",
    "wikiId": "162",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_257.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "ทั่วไป",
    "race": "วุ้น",
    "spawnMapLabel": "ถ้ำภูเขาไฟ Magma Dungeon Field 1 ถ้ำภูเขาไฟ Magma Dungeon Field 2 ถ้ำภูเขาไฟ Magma Dungeon Field 3",
    "mvpDrops": [
      "ไม้เท้าเจ้าอัคคี"
    ],
    "name": "วุ้นภูเขาไฟ",
    "level": 65,
    "maxHp": 2608,
    "atk": 95,
    "def": 17,
    "flee": 34,
    "expReward": 1674,
    "goldMin": 246,
    "goldMax": 357,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 54,
    "attackCooldownMs": 1500,
    "behavior": "patrol",
    "radius": 24,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_fire_fiend": {
    "id": "mob_fire_fiend",
    "wikiId": "161",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_258.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "ทั่วไป",
    "race": "ปิศาจ",
    "spawnMapLabel": "ถ้ำภูเขาไฟ Magma Dungeon Field 1 ถ้ำภูเขาไฟ Magma Dungeon Field 2",
    "mvpDrops": [],
    "name": "อสูรเพลิง",
    "level": 65,
    "maxHp": 2744,
    "atk": 100,
    "def": 18,
    "flee": 35,
    "expReward": 1762,
    "goldMin": 258,
    "goldMax": 374,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 165,
    "attackCooldownMs": 1500,
    "behavior": "charger",
    "radius": 24,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mob_hell_lizard": {
    "id": "mob_hell_lizard",
    "wikiId": "177",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_151.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "ทั่วไป",
    "race": "สัตว์ป่า",
    "spawnMapLabel": "วิหารเพลิง ชั้นที่5 Inferno Dungeon Field 5",
    "mvpDrops": [],
    "name": "กิ้งก่านรก",
    "level": 90,
    "maxHp": 2880,
    "atk": 104,
    "def": 19,
    "flee": 35,
    "expReward": 1850,
    "goldMin": 270,
    "goldMax": 392,
    "moveSpeed": 88,
    "aggroRange": 240,
    "attackRange": 240,
    "attackCooldownMs": 1500,
    "behavior": "kiter",
    "radius": 24,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": false,
    "respawnMs": 7500,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.22
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.04
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.28
      },
      {
        "itemId": "mat_crystal",
        "chance": 0.45
      }
    ]
  },
  "mini_strider": {
    "id": "mini_strider",
    "wikiId": "1505",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_11.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "มินิบอส",
    "race": "กึ่งมนุษย์",
    "spawnMapLabel": "ป่าวินเดิลวู้ด ส่วนที่11 Windle Wood Field 11",
    "mvpDrops": [
      "เสื้อคลุมนักเวททำลายล้าง",
      "เหรียญรูปคลื่น",
      "เหรียญรูปกระดูกสัตว์",
      "เหรียญรูปป่าดงดิบ",
      "ดาบเขี้ยวทมิฬ",
      "โล่เหล็ก"
    ],
    "name": "สไตรเดอร์ นายกองเขี้ยวทมิฬ (มินิบอส)",
    "level": 30,
    "maxHp": 2960,
    "atk": 87,
    "def": 18,
    "flee": 22,
    "expReward": 2000,
    "goldMin": 480,
    "goldMax": 696,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 165,
    "attackCooldownMs": 1750,
    "behavior": "charger",
    "radius": 32,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_slime_king": {
    "id": "mini_slime_king",
    "wikiId": "1512",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_43.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "มินิบอส",
    "race": "วุ้น",
    "spawnMapLabel": "ทุ่งหญ้าเซาท์เทิร์นไชร์ ส่วนที่12 Southern Shire Field 12",
    "mvpDrops": [
      "เหรียญรูปภูเขาไฟ",
      "เหรียญรูปคลื่น",
      "เหรียญรูปกระดูกสัตว์",
      "ขวานตัดไม้",
      "โล่ใหญ่พญาอินทรี",
      "รูน EXP"
    ],
    "name": "วุ้นราชันย์ (มินิบอส)",
    "level": 25,
    "maxHp": 2700,
    "atk": 81,
    "def": 16,
    "flee": 22,
    "expReward": 1825,
    "goldMin": 440,
    "goldMax": 638,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 54,
    "attackCooldownMs": 1750,
    "behavior": "boss",
    "radius": 32,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_alfo": {
    "id": "mini_alfo",
    "wikiId": "1500",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_159.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "มินิบอส",
    "race": "ปลา",
    "spawnMapLabel": "ชายทะเลเร้ดคลิฟ ส่วนที่4 Red Cliff Field 4",
    "mvpDrops": [
      "เหรียญรูปภูเขาไฟ",
      "เหรียญรูปคลื่น",
      "เหรียญรูปกระดูกสัตว์",
      "คันศรอัสนีบาต",
      "ลูกแก้วไสยเวท",
      "ค้อนวารี"
    ],
    "name": "อสูรพันกร อัลโฟ่ (มินิบอส)",
    "level": 65,
    "maxHp": 3896,
    "atk": 107,
    "def": 22,
    "flee": 22,
    "expReward": 2630,
    "goldMin": 624,
    "goldMax": 905,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 54,
    "attackCooldownMs": 1750,
    "behavior": "boss",
    "radius": 32,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_jaturakon": {
    "id": "mini_jaturakon",
    "wikiId": "1502",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_172.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "มินิบอส",
    "race": "ปิศาจ",
    "spawnMapLabel": "วิหารท้าวจตุรกร Bangkratom Dungeon Field09c",
    "mvpDrops": [
      "ถุงมือนักรบทองคำ",
      "เหรียญรูปแท่งน้ำแข็ง",
      "เหรียญรูปห้องขัง",
      "เหรียญรูปผลึกคริสตัน",
      "หน้ากากผู้ทำลาย"
    ],
    "name": "ท้าวจตุรกร (มินิบอส)",
    "level": 96,
    "maxHp": 4104,
    "atk": 112,
    "def": 23,
    "flee": 22,
    "expReward": 2770,
    "goldMin": 656,
    "goldMax": 951,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 54,
    "attackCooldownMs": 1750,
    "behavior": "boss",
    "radius": 32,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_ice_knight": {
    "id": "mini_ice_knight",
    "wikiId": "1510",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_176.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "มินิบอส",
    "race": "ปิศาจ",
    "spawnMapLabel": "ถ้ำน้ำแข็ง ชั้นที่5 Ice Cave Field 5",
    "mvpDrops": [
      "เหรียญรูปวิหารแห่งแสง",
      "เหรียญรูปแท่งน้ำแข็ง",
      "เหรียญรูปห้องขัง",
      "รองเท้านักรบวิญญาณ",
      "เกราะปีศาจน้ำแข็ง",
      "ดาบใหญ่ปีศาจน้ำแข็ง"
    ],
    "name": "อัศวินน้ำแข็ง (มินิบอส)",
    "level": 89,
    "maxHp": 4728,
    "atk": 126,
    "def": 26,
    "flee": 22,
    "expReward": 3190,
    "goldMin": 752,
    "goldMax": 1090,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 165,
    "attackCooldownMs": 1750,
    "behavior": "charger",
    "radius": 32,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_emperor_penguin": {
    "id": "mini_emperor_penguin",
    "wikiId": "1516",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_415.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "มินิบอส",
    "race": "สัตว์ปีก",
    "spawnMapLabel": "หุบเขาวินโดเนีย2 Windonia Field 2",
    "mvpDrops": [
      "คฑาประสานเวท",
      "รองเท้านักรบทองคำ",
      "ผ้าคลุมจักรพรรดิ์",
      "เกราะจ้าวพสุธา"
    ],
    "name": "เพนกวิ้นจักรพรรดิ์ (มินิบอส)",
    "level": 90,
    "maxHp": 4936,
    "atk": 130,
    "def": 27,
    "flee": 22,
    "expReward": 3330,
    "goldMin": 784,
    "goldMax": 1137,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 54,
    "attackCooldownMs": 1750,
    "behavior": "boss",
    "radius": 32,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_volcanus": {
    "id": "mini_volcanus",
    "wikiId": "1524",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_70.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "มินิบอส",
    "race": "มังกร",
    "spawnMapLabel": "",
    "mvpDrops": [
      "ผ้าคลุมปีกมังกร",
      "หอกเหล็กยาว",
      "หมวกพยาบาล",
      "รองเท้าบูทสายลม",
      "ผ้าคลุมเดินทาง",
      "เหรียญรูปภูเขาไฟ"
    ],
    "name": "วอลเคนัส (มินิบอส)",
    "level": 65,
    "maxHp": 5456,
    "atk": 142,
    "def": 30,
    "flee": 22,
    "expReward": 3680,
    "goldMin": 864,
    "goldMax": 1253,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 54,
    "attackCooldownMs": 1750,
    "behavior": "boss",
    "radius": 32,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_magma_dragon": {
    "id": "mini_magma_dragon",
    "wikiId": "1514",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_206.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "มินิบอส",
    "race": "มังกร",
    "spawnMapLabel": "ถ้ำภูเขาไฟ Magma Dungeon Field 2",
    "mvpDrops": [
      "กระบี่ยาวเพลิงอัคคี",
      "กำไลข้อเท้าละอองเพลิง",
      "เสื้อคลุมนักเวททำลายล้าง",
      "เหรียญรูปภูเขาไฟ"
    ],
    "name": "แม็กม่าดราก้อน (มินิบอส)",
    "level": 80,
    "maxHp": 5664,
    "atk": 146,
    "def": 31,
    "flee": 22,
    "expReward": 3820,
    "goldMin": 896,
    "goldMax": 1299,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 165,
    "attackCooldownMs": 1750,
    "behavior": "charger",
    "radius": 32,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_crimson_drake": {
    "id": "mini_crimson_drake",
    "wikiId": "1521",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_70.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "มินิบอส",
    "race": "มังกร",
    "spawnMapLabel": "หุบเขาเดธวอลเลย์ ส่วนที่4 Death Valley Field 4",
    "mvpDrops": [
      "หอกเหล็กยาว",
      "คันศรมายาโลหิต",
      "โล่ใหญ่พญาอินทรี",
      "เหรียญรูปถ้ำใต้บาดาล",
      "เหรียญรูปวิหารแห่งแสง",
      "เหรียญรูปแท่งน้ำแข็ง"
    ],
    "name": "คริมสันเดรก (มินิบอส)",
    "level": 37,
    "maxHp": 5040,
    "atk": 133,
    "def": 28,
    "flee": 22,
    "expReward": 3400,
    "goldMin": 800,
    "goldMax": 1160,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 240,
    "attackCooldownMs": 1750,
    "behavior": "kiter",
    "radius": 32,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_sming": {
    "id": "mini_sming",
    "wikiId": "1523",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_310.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "มินิบอส",
    "race": "สัตว์ป่า",
    "spawnMapLabel": "ป่าเขตร้อนลับแล Jakar Forest Field 4",
    "mvpDrops": [
      "ดาบใหญ่เจ้าเสน่ห์",
      "เกราะเม็ดทราย"
    ],
    "name": "สมิง พยัคฆ์ร้ายแห่งชายป่า (มินิบอส)",
    "level": 97,
    "maxHp": 5872,
    "atk": 151,
    "def": 32,
    "flee": 22,
    "expReward": 3960,
    "goldMin": 928,
    "goldMax": 1346,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 165,
    "attackCooldownMs": 1750,
    "behavior": "charger",
    "radius": 32,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_grim_reaper": {
    "id": "mini_grim_reaper",
    "wikiId": "1546",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_940.gif?v=5",
    "element": "ธาตุแสง",
    "rank": "มินิบอส",
    "race": "มอนสเตอร์",
    "spawnMapLabel": "",
    "mvpDrops": [],
    "name": "ยมทูต (มินิบอส)",
    "level": 40,
    "maxHp": 4832,
    "atk": 128,
    "def": 27,
    "flee": 22,
    "expReward": 3260,
    "goldMin": 768,
    "goldMax": 1114,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 240,
    "attackCooldownMs": 1750,
    "behavior": "kiter",
    "radius": 32,
    "color": "#ca8a04",
    "accentColor": "#fef08a",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "mini_manil_dragon": {
    "id": "mini_manil_dragon",
    "wikiId": "1535",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_470.gif?v=5",
    "element": "ปกติ",
    "rank": "มินิบอส",
    "race": "สัตว์ป่า",
    "spawnMapLabel": "ชายทะเลเร้ดคลิฟ ส่วนที่2 Red Cliff Field 2 ชายทะเลเร้ดคลิฟ ส่วนที่3 Red Cliff Field 3 ชายทะเลเร้ดคลิฟ ส่วนที่4 Red Cliff Field 4 ชายทะเลเร้ด",
    "mvpDrops": [
      "ปลอกแขนพลซุ่มยิง",
      "ค้อนกระดูกมังกรทะเล",
      "แส้แห่งความยุติธรรม",
      "เหรียญรูปแท่งน้ำแข็ง",
      "เหรียญรูปห้องขัง",
      "เหรียญรูปผลึกคริสตัน"
    ],
    "name": "ม้านิลมังกรคลั่ง (มินิบอส)",
    "level": 40,
    "maxHp": 4520,
    "atk": 121,
    "def": 25,
    "flee": 22,
    "expReward": 3050,
    "goldMin": 720,
    "goldMax": 1044,
    "moveSpeed": 98,
    "aggroRange": 290,
    "attackRange": 165,
    "attackCooldownMs": 1750,
    "behavior": "charger",
    "radius": 32,
    "color": "#991b1b",
    "accentColor": "#f59e0b",
    "isBoss": true,
    "respawnMs": 14000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 0.65
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.35
      },
      {
        "itemId": "pot_hp_med",
        "chance": 0.7
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.22
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.16
      }
    ]
  },
  "boss_kaiser": {
    "id": "boss_kaiser",
    "wikiId": "1000",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_90.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "บอส",
    "race": "กึ่งมนุษย์",
    "spawnMapLabel": "ป่าวินเดิลวู้ด ส่วนที่3 Windle Wood Field 3",
    "mvpDrops": [
      "แส้แห่งความพยายาม",
      "เกราะเพชรเจ็ดสี",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ดาบใหญ่อัคคีทมิฬ",
      "กล่องใส่อุปกรณ์ระดับ 60-69",
      "ดาบราชันย์เขี้ยวอัคคี"
    ],
    "name": "ไกเซอร์ ออกญาเขี้ยวทมิฬ",
    "level": 999,
    "maxHp": 11725,
    "atk": 153,
    "def": 34,
    "flee": 30,
    "expReward": 9075,
    "goldMin": 1710,
    "goldMax": 2480,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_kaiser_flame",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "wp_asura_blade",
        "chance": 0.35
      }
    ]
  },
  "boss_chaotic": {
    "id": "boss_chaotic",
    "wikiId": "1001",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_36.gif?v=5",
    "element": "ปกติ",
    "rank": "บอส",
    "race": "หิน, ปิศาจ",
    "spawnMapLabel": "ถ้ำผลึก ชั้นที่3 Crystal Cave Field 3",
    "mvpDrops": [
      "มีดไร้สิ้นสุด",
      "ผ้าคลุมใบมีดแห่งซาตาน",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "หน้าไม้ทะลวงวิญญาณ",
      "เกราะเบาแสงแห่งความหวัง",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "เคออสติค เจ้าแห่งหายนะ",
    "level": 999,
    "maxHp": 13175,
    "atk": 166,
    "def": 37,
    "flee": 30,
    "expReward": 10025,
    "goldMin": 1890,
    "goldMax": 2741,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#991b1b",
    "accentColor": "#f59e0b",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dullahan_bow",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_galian": {
    "id": "boss_galian",
    "wikiId": "1002",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_94.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "มังกร, ปิศาจ",
    "spawnMapLabel": "หุบเขาเดธวอลเลย์ ส่วนที่5 Death Valley Field 5",
    "mvpDrops": [
      "ขวานทลายทัพ",
      "ผ้าคลุมขนนกสรวงสวรรค์",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "กระบี่มังกรคลั่ง",
      "เกราะเหล็กหมึกยักษ์",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "ราชามังกร เกเลี่ยน",
    "level": 999,
    "maxHp": 14190,
    "atk": 176,
    "def": 40,
    "flee": 30,
    "expReward": 10690,
    "goldMin": 2016,
    "goldMax": 2923,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dragon_blade",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_jack": {
    "id": "boss_jack",
    "wikiId": "1003",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_68.gif?v=5",
    "element": "ธาตุลม",
    "rank": "บอส",
    "race": "กึ่งมนุษย์",
    "spawnMapLabel": "ถ้ำโจรสลัด ชั้นที่3 Pirate Cave Field 3",
    "mvpDrops": [
      "AK-47",
      "ค้อนพลังงานแสงศักดิ์สิทธิ์",
      "ปืนพกทลายมิติ",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ปลอกแขนพญาผึ้ง",
      "หมวกกัปตันโจรสลัด"
    ],
    "name": "แจ็ค ดิ สปอย์เรอร์",
    "level": 999,
    "maxHp": 15060,
    "atk": 184,
    "def": 42,
    "flee": 30,
    "expReward": 11260,
    "goldMin": 2124,
    "goldMax": 3080,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#059669",
    "accentColor": "#6ee7b7",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_jack_rifle",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.35
      }
    ]
  },
  "boss_corruptor": {
    "id": "boss_corruptor",
    "wikiId": "1004",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_50.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "บอส",
    "race": "ปลา, ปิศาจ",
    "spawnMapLabel": "ถ้ำใต้น้ำ ชั้นที่4 Aqua Cave Field 4",
    "mvpDrops": [
      "ปลอกแขนเพชรฆาตสวรรค์",
      "เกราะวิญญาณซามูไร",
      "เสื้อหนังมังกรขาว",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "เสื้อเทพเมฆา",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "คอร์รัปเซอร์ เจ้าแห่งการล่มสลาย",
    "level": 999,
    "maxHp": 15930,
    "atk": 192,
    "def": 44,
    "flee": 30,
    "expReward": 11830,
    "goldMin": 2232,
    "goldMax": 3236,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_glacier_spear",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "wp_icy_staff",
        "chance": 0.35
      }
    ]
  },
  "boss_mushroom": {
    "id": "boss_mushroom",
    "wikiId": "1005",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_99.gif?v=5",
    "element": "ธาตุดิน",
    "rank": "บอส",
    "race": "พืช, ปิศาจ",
    "spawnMapLabel": "ชายทะเลเร้ดคลิฟ ส่วนที่7 Red Cliff Field 7",
    "mvpDrops": [
      "แกรนด์ดีไวเดอร์",
      "ชุดคลุมไหมเทวะ",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "คันศรเซฟิรัส",
      "กล่องใส่อุปกรณ์ระดับ 60-69",
      "ไม้เท้าไกอา"
    ],
    "name": "ผู้เฒ่าเห็ดหอม",
    "level": 999,
    "maxHp": 14480,
    "atk": 178,
    "def": 40,
    "flee": 30,
    "expReward": 10880,
    "goldMin": 2052,
    "goldMax": 2975,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#92400e",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_celestial_rod",
        "chance": 0.35
      },
      {
        "itemId": "arm_asura_plate",
        "chance": 0.35
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.35
      }
    ]
  },
  "boss_forest_queen": {
    "id": "boss_forest_queen",
    "wikiId": "1006",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_106.gif?v=5",
    "element": "ธาตุแสง",
    "rank": "บอส",
    "race": "พืช, กึ่งมนุษย์",
    "spawnMapLabel": "ป่าดงดิบส่วนที่6 Grand Forest Field 6",
    "mvpDrops": [
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "กระบี่อัศวินศักดิ์สิทธิ์",
      "ชุดนักบวชแห่งแสง",
      "กล่องใส่อุปกรณ์ระดับ 60-69",
      "คันศรตะวัน",
      "ไม้เท้าจักรวาล"
    ],
    "name": "ราชินีแห่งป่าไม้",
    "level": 999,
    "maxHp": 15350,
    "atk": 187,
    "def": 43,
    "flee": 30,
    "expReward": 11450,
    "goldMin": 2160,
    "goldMax": 3132,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#ca8a04",
    "accentColor": "#fef08a",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_icy_staff",
        "chance": 0.35
      },
      {
        "itemId": "wp_gale_bow",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_dullahan": {
    "id": "boss_dullahan",
    "wikiId": "1007",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_62.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "ปิศาจ",
    "spawnMapLabel": "สุสานใต้ดิน ชั้นที่2 Catacomb Field 2",
    "mvpDrops": [
      "คันศรผู้พิชิต",
      "เสื้อคลุมลอร์ดแห่งความมืด",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "มีดเจ้าแห่งพิษ",
      "เสื้อนอกจอมอสูร",
      "ชุดคลุมนักบวชโลกมืด"
    ],
    "name": "อัศวินปิศาจดูลาฮาน",
    "level": 999,
    "maxHp": 16075,
    "atk": 193,
    "def": 44,
    "flee": 30,
    "expReward": 11925,
    "goldMin": 2250,
    "goldMax": 3263,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dullahan_bow",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "wp_shadow_dagger",
        "chance": 0.35
      }
    ]
  },
  "boss_dragoon": {
    "id": "boss_dragoon",
    "wikiId": "1008",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_129.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "มังกร",
    "spawnMapLabel": "ค่ายทหารเผ่าซอเรียน Elven Ruin Field 7",
    "mvpDrops": [
      "ไม้เท้าหมอกสวรรค์",
      "รองเท้าเหล็กสามพิภพ",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ขวานใหญ่พลีชีพ",
      "กล่องใส่อุปกรณ์ระดับ 60-69",
      "ขวานใหญ่เหล็กเพชร"
    ],
    "name": "ดรากูน จอมทัพแห่งคล๊อกโคเดี้ยน",
    "level": 999,
    "maxHp": 16510,
    "atk": 197,
    "def": 45,
    "flee": 30,
    "expReward": 12210,
    "goldMin": 2304,
    "goldMax": 3341,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dragon_blade",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "wp_glacier_spear",
        "chance": 0.35
      }
    ]
  },
  "boss_king_ju": {
    "id": "boss_king_ju",
    "wikiId": "1009",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_142.gif?v=5",
    "element": "ธาตุลม",
    "rank": "บอส",
    "race": "สัตว์ปีก",
    "spawnMapLabel": "ป่าวินเดิลวู้ด ส่วนที่14 Windle Wood Field 14",
    "mvpDrops": [
      "ลูกแก้วจอมอัญเชิญ",
      "รองเท้าลวงตา",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "แส้หัวกะโหลก",
      "หมวกมงกุฎจักรพรรดิ",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "คิง จุ๊ พญานกยักษ์",
    "level": 999,
    "maxHp": 15640,
    "atk": 189,
    "def": 43,
    "flee": 30,
    "expReward": 11640,
    "goldMin": 2196,
    "goldMax": 3184,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#059669",
    "accentColor": "#6ee7b7",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dullahan_bow",
        "chance": 0.35
      },
      {
        "itemId": "wp_gale_bow",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_infernos": {
    "id": "boss_infernos",
    "wikiId": "1010",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_150.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "บอส",
    "race": "ปิศาจ",
    "spawnMapLabel": "วิหารเพลิง ชั้นที่5 Inferno Dungeon Field 5",
    "mvpDrops": [
      "ชุดนักฆ่าไร้เงา",
      "เกราะเบานักบวชแห่งจักรวาล",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ขวานพญาหงส์อัคคี",
      "เกราะเบฮีมอธ",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "อินเฟอร์นอส บุตรแห่งอิคนัส",
    "level": 999,
    "maxHp": 17380,
    "atk": 205,
    "def": 47,
    "flee": 30,
    "expReward": 12780,
    "goldMin": 2412,
    "goldMax": 3497,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_kaiser_flame",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "wp_flame_staff",
        "chance": 0.35
      }
    ]
  },
  "boss_icy": {
    "id": "boss_icy",
    "wikiId": "1011",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_179.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "บอส",
    "race": "ปิศาจ",
    "spawnMapLabel": "ถ้ำน้ำแข็ง ชั้นที่6 Ice Cave Field 6",
    "mvpDrops": [
      "คฑาสุดขั้วจอมเวทมนตร์",
      "เสื้อคลุมจอมปราชญ์สรรพธาตุ",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ปืนพกฝนดาวตก",
      "มงกุฎพลังน้ำแข็ง",
      "ไม้เท้าเกล็ดน้ำแข็ง"
    ],
    "name": "ไอซ์ซี่ นางพญาน้ำแข็ง",
    "level": 999,
    "maxHp": 15060,
    "atk": 184,
    "def": 42,
    "flee": 30,
    "expReward": 11260,
    "goldMin": 2124,
    "goldMax": 3080,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_icy_staff",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      },
      {
        "itemId": "wp_jack_rifle",
        "chance": 0.35
      }
    ]
  },
  "boss_pyro": {
    "id": "boss_pyro",
    "wikiId": "1012",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_212.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "บอส",
    "race": "หิน, ปิศาจ",
    "spawnMapLabel": "ถ้ำภูเขาไฟ Magma Dungeon Field 4",
    "mvpDrops": [
      "โล่แห่งโชคชะตา",
      "เกราะวัลคีรี่",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "มีดเขี้ยวอัคนี",
      "ไม้เท้าประกายเเห่งเพลิง",
      "ลูกแก้วแห่งลูซิส"
    ],
    "name": "ไพโร จ้าวแห่งการลุกไหม้",
    "level": 999,
    "maxHp": 17670,
    "atk": 208,
    "def": 48,
    "flee": 30,
    "expReward": 12970,
    "goldMin": 2448,
    "goldMax": 3550,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_kaiser_flame",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "wp_flame_staff",
        "chance": 0.35
      }
    ]
  },
  "boss_tempester": {
    "id": "boss_tempester",
    "wikiId": "1013",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_231.gif?v=5",
    "element": "ธาตุไฟ",
    "rank": "บอส",
    "race": "สัตว์ป่า, ปิศาจ",
    "spawnMapLabel": "วิหารท้าวจตุรกร Jaturakon Temple Field 5",
    "mvpDrops": [
      "ดาบใหญ่ฟ้าพิฆาต",
      "เสื้อเทพอัสนี",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ตรีเพชร",
      "ตะกรุดมหาอาคม",
      "รองเท้านักซิ่งความเร็วเสียง"
    ],
    "name": "เทมป์เฟสเตอร์ จ้าวแห่งพายุ",
    "level": 999,
    "maxHp": 17960,
    "atk": 211,
    "def": 49,
    "flee": 30,
    "expReward": 13160,
    "goldMin": 2484,
    "goldMax": 3602,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#dc2626",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_gale_bow",
        "chance": 0.35
      },
      {
        "itemId": "wp_dragon_blade",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_tortoise": {
    "id": "boss_tortoise",
    "wikiId": "1014",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_215.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "หิน, มังกร",
    "spawnMapLabel": "ถ้ำมรกต ชั้นที่4 Emerald Cave Field 4",
    "mvpDrops": [
      "ขวานใหญ่หายนะ",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "นางแอ่นเหิน",
      "ผ้าคลุมนักปราชญ์ดาวดึงส์",
      "เกราะ 11 รด.",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "เทอร์ทอยซ์ มังกรจ้าวผลึก",
    "level": 999,
    "maxHp": 17090,
    "atk": 203,
    "def": 47,
    "flee": 30,
    "expReward": 12590,
    "goldMin": 2376,
    "goldMax": 3445,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "wp_glacier_spear",
        "chance": 0.35
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.35
      }
    ]
  },
  "boss_busoloma": {
    "id": "boss_busoloma",
    "wikiId": "1015",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_302.gif?v=5",
    "element": "ธาตุดิน",
    "rank": "บอส",
    "race": "สัตว์ป่า",
    "spawnMapLabel": "ถ้ำสัตว์ปิศาจ ชั้นที่3 Bear Cave Field 3",
    "mvpDrops": [
      "โล่อีจีส",
      "เกราะวิหคศักดิ์สิทธิ์",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ไม้เท้าโลหะสวรรค์",
      "เกราะโลมายักษ์สีนิล",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "บิวโซโลมะ เฮนซุย",
    "level": 999,
    "maxHp": 17525,
    "atk": 207,
    "def": 48,
    "flee": 30,
    "expReward": 12875,
    "goldMin": 2430,
    "goldMax": 3524,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#92400e",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dragon_blade",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_glazer": {
    "id": "boss_glazer",
    "wikiId": "1016",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_416.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "บอส",
    "race": "มังกร",
    "spawnMapLabel": "หุบเขาวินโดเนีย3 Windonia Field 3",
    "mvpDrops": [
      "หอกทลายสวรรค์",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "คฑาไร้ลักษณ์",
      "เกลซเซอร์บูท",
      "เกราะเบานักดาบใต้พิภพ",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "ราชามังกรน้ำแข็งผู้ดุร้าย เกลซเซอร์",
    "level": 999,
    "maxHp": 15640,
    "atk": 189,
    "def": 43,
    "flee": 30,
    "expReward": 11640,
    "goldMin": 2196,
    "goldMax": 3184,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_glacier_spear",
        "chance": 0.35
      },
      {
        "itemId": "wp_icy_staff",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_aranea": {
    "id": "boss_aranea",
    "wikiId": "1017",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_428.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "แมลง, ปิศาจ",
    "spawnMapLabel": "ป่าเขตร้อนลับแล Jakar Forest Field 5",
    "mvpDrops": [
      "เกราะร้อยพันธมิตร",
      "ชุดรบสหัสศึก",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ค้อนมหาสงคราม",
      "เสื้อคลุมสตาร์แพลทินัม",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "ราชินีแมงมุม อาราเนีย",
    "level": 999,
    "maxHp": 16800,
    "atk": 200,
    "def": 46,
    "flee": 30,
    "expReward": 12400,
    "goldMin": 2340,
    "goldMax": 3393,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "wp_shadow_dagger",
        "chance": 0.35
      },
      {
        "itemId": "acc_jade_ring",
        "chance": 0.35
      }
    ]
  },
  "boss_takian": {
    "id": "boss_takian",
    "wikiId": "1018",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_461.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "พืช, ปิศาจ",
    "spawnMapLabel": "ป่าผู้วายชนม์ ชั้นที่3 Thaitania Graveyard Field 3",
    "mvpDrops": [
      "หน้าไม้ผู้เฝ้าประตูนรก",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "โล่พสุธา",
      "เกราะผนึกแสงศักดิ์สิทธิ์",
      "เสื้อคลุมจอมเวทพื้นฐาน",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "ตะเคียน ธิดาแห่งป่าผู้วายชนม์",
    "level": 999,
    "maxHp": 16220,
    "atk": 195,
    "def": 45,
    "flee": 30,
    "expReward": 12020,
    "goldMin": 2268,
    "goldMax": 3289,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_icy_staff",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_deceptifro": {
    "id": "boss_deceptifro",
    "wikiId": "1019",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_466.gif?v=5",
    "element": "ธาตุดิน",
    "rank": "บอส",
    "race": "หิน",
    "spawnMapLabel": "สุสานกษัตริย์ ชั้นที่3 Asura Desert Sand Dungeon 3",
    "mvpDrops": [
      "ดาบจอมราชันย์",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "หอกมังกรระบำ",
      "ชุดนินจาอารักษ์",
      "เสื้อคลุมราชานรก",
      "กล่องใส่อุปกรณ์ระดับ 60-69"
    ],
    "name": "ดีเซปติโฟร เจ้าแห่งการคืนชีพ",
    "level": 999,
    "maxHp": 17380,
    "atk": 205,
    "def": 47,
    "flee": 30,
    "expReward": 12780,
    "goldMin": 2412,
    "goldMax": 3497,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#92400e",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dullahan_bow",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "wp_asura_knuckle",
        "chance": 0.35
      }
    ]
  },
  "boss_pichit": {
    "id": "boss_pichit",
    "wikiId": "1020",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_569.gif?v=5",
    "element": "ปกติ",
    "rank": "บอส",
    "race": "กึ่งมนุษย์",
    "spawnMapLabel": "",
    "mvpDrops": [
      "หมวกดราม่า"
    ],
    "name": "จ่าพิชิตขจัดพาลชน ผู้ควบคุมโลกดราม่า",
    "level": 999,
    "maxHp": 18250,
    "atk": 214,
    "def": 50,
    "flee": 30,
    "expReward": 13350,
    "goldMin": 2520,
    "goldMax": 3654,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#991b1b",
    "accentColor": "#f59e0b",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_jack_rifle",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_randa": {
    "id": "boss_randa",
    "wikiId": "1021",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_592.gif?v=5",
    "element": "ธาตุดิน",
    "rank": "บอส",
    "race": "กึ่งมนุษย์",
    "spawnMapLabel": "ถ้ำรายา ชั้นที่ 3 Raya Dungeon Raya Dungeon 3",
    "mvpDrops": [
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "หินแห่งกูลา",
      "กล่องใส่อุปกรณ์ระดับ 60-69",
      "กล่องปริศนา",
      "กล่องใส่อุปกรณ์ระดับ 40-59",
      "กล่องใส่อุปกรณ์ระดับ 70-79"
    ],
    "name": "ผู้เฝ้าประตูแห่งกูลา รังดา",
    "level": 999,
    "maxHp": 17960,
    "atk": 211,
    "def": 49,
    "flee": 30,
    "expReward": 13160,
    "goldMin": 2484,
    "goldMax": 3602,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#92400e",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_kaiser_flame",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "wp_glacier_spear",
        "chance": 0.35
      }
    ]
  },
  "boss_termitier": {
    "id": "boss_termitier",
    "wikiId": "1023",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_684.gif?v=5",
    "element": "ธาตุดิน",
    "rank": "บอส",
    "race": "แมลง",
    "spawnMapLabel": "รังปลวกกู๋เฟน ชั้นที่ 3 Molehill Field 3",
    "mvpDrops": [
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "หินแห่งอวาริเทีย",
      "กล่องใส่อุปกรณ์ระดับ 60-69",
      "กล่องปริศนา",
      "กล่องใส่อุปกรณ์ระดับ 40-59",
      "กล่องใส่อุปกรณ์ระดับ 70-79"
    ],
    "name": "ผู้เฝ้าประตูแห่งอวาริเทีย เทอร์มิเทียร์",
    "level": 999,
    "maxHp": 18540,
    "atk": 216,
    "def": 50,
    "flee": 30,
    "expReward": 13540,
    "goldMin": 2556,
    "goldMax": 3706,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#92400e",
    "accentColor": "#fbbf24",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dragon_blade",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_black_dragoon": {
    "id": "boss_black_dragoon",
    "wikiId": "1025",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_907.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "มังกร",
    "spawnMapLabel": "ซากวังไอยรา Aiyara City Castle",
    "mvpDrops": [
      "หน้าไม้ผู้เฝ้าประตูนรก",
      "กล่องใส่อุปกรณ์ระดับ 80-89",
      "ค้อนมหาสงคราม",
      "เสื้อนอกจอมอสูร",
      "กล่องใส่อุปกรณ์ระดับ 60-69",
      "กล่องปริศนา"
    ],
    "name": "แบล็คดรากูน เทพสงครามคล๊อกโคเดี้ยน",
    "level": 999,
    "maxHp": 19120,
    "atk": 222,
    "def": 52,
    "flee": 30,
    "expReward": 13920,
    "goldMin": 2628,
    "goldMax": 3811,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_glacier_spear",
        "chance": 0.35
      },
      {
        "itemId": "wp_dragon_blade",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      }
    ]
  },
  "boss_bai_su_yao": {
    "id": "boss_bai_su_yao",
    "wikiId": "1026",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_929.gif?v=5",
    "element": "ธาตุน้ำ",
    "rank": "บอส",
    "race": "บอสอสุรา",
    "spawnMapLabel": "",
    "mvpDrops": [],
    "name": "นางพญาไป๋ซื่อเยา",
    "level": 110,
    "maxHp": 17670,
    "atk": 208,
    "def": 48,
    "flee": 30,
    "expReward": 12970,
    "goldMin": 2448,
    "goldMax": 3550,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#0284c7",
    "accentColor": "#7dd3fc",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_icy_staff",
        "chance": 0.35
      },
      {
        "itemId": "arm_shadow_garb",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  },
  "boss_lubu_general": {
    "id": "boss_lubu_general",
    "wikiId": "2426",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_1223.gif?v=5",
    "element": "ธาตุมืด",
    "rank": "บอส",
    "race": "กึ่งมนุษย์, ปิศาจ",
    "spawnMapLabel": "",
    "mvpDrops": [],
    "name": "ลิโป้ ขุนพลเฝ้าสุสาน",
    "level": 120,
    "maxHp": 18830,
    "atk": 219,
    "def": 51,
    "flee": 30,
    "expReward": 13730,
    "goldMin": 2592,
    "goldMax": 3758,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#581c87",
    "accentColor": "#e879f9",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_glacier_spear",
        "chance": 0.35
      },
      {
        "itemId": "wp_kaiser_flame",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      }
    ]
  },
  "boss_byakko": {
    "id": "boss_byakko",
    "wikiId": "2600",
    "wikiImgUrl": "https://asura-wiki.online/assets/img/monsters/m_863.gif?v=5",
    "element": "ธาตุลม",
    "rank": "บอส",
    "race": "สัตว์ป่า",
    "spawnMapLabel": "",
    "mvpDrops": [],
    "name": "เบียคโกะ",
    "level": 999,
    "maxHp": 19410,
    "atk": 224,
    "def": 52,
    "flee": 30,
    "expReward": 14110,
    "goldMin": 2664,
    "goldMax": 3863,
    "moveSpeed": 94,
    "aggroRange": 330,
    "attackRange": 175,
    "attackCooldownMs": 1950,
    "behavior": "boss",
    "radius": 44,
    "color": "#059669",
    "accentColor": "#6ee7b7",
    "isBoss": true,
    "respawnMs": 25000,
    "drops": [
      {
        "itemId": "stone_upgrade",
        "chance": 1
      },
      {
        "itemId": "amber_insurance",
        "chance": 0.85
      },
      {
        "itemId": "pot_hp_med",
        "chance": 1
      },
      {
        "itemId": "wp_dragon_blade",
        "chance": 0.35
      },
      {
        "itemId": "arm_diamond_plate",
        "chance": 0.35
      },
      {
        "itemId": "acc_dragon_crown",
        "chance": 0.35
      }
    ]
  }
};
