import type { WeaponElement } from './types';

// ข้อมูลคู่หู (ผอบ) และทักษะคู่หูทั้งหมดจาก https://asura-wiki.online/pets

export interface AsuraPetFoodRef {
  wikiId: number;
  itemId: string;
  name: string;
}

export interface AsuraPetDef {
  id: number;
  name: string;
  line: string;
  imgUrl: string;
  source: string;
  food: string;
  foods: AsuraPetFoodRef[];
}

export interface AsuraRentalPetDef {
  id: string;
  name: string;
  imgUrl: string;
  roleSummary: string;
  feature: string;
  tiers: Array<{ level: 15 | 40 | 65 | 90; goldCost: number }>;
}

export type PetSkillCategory =
  | 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)'
  | 'โจมตีกายภาพ'
  | 'เวทธาตุ'
  | 'ดูดและสาป'
  | 'คำสั่งควบคุมคู่หู';

export interface AsuraPetSkillDef {
  id: number;
  name: string;
  category: PetSkillCategory;
  kind: 'passive_buff' | 'active_phys' | 'active_magic' | 'active_drain_curse' | 'command';
  learnable: boolean;
  element?: WeaponElement;
  description: string;
}

export const PET_SKILL_UNLOCK_LEVELS = [21, 41, 61] as const;

export const ASURA_PETS: AsuraPetDef[] = [
  {
    id: 40023,
    name: 'ผอบวุ้นองครักษ์',
    line: 'สายสมดุล',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_181.gif?v=5',
    source: 'ดรอปจาก วุ้นจ่าฝูง',
    food: 'ใบไม้ขาด หญ้า มัดหญ้า',
    foods: [
      { wikiId: 10001, itemId: 'wiki_10001', name: 'ใบไม้ขาด' },
      { wikiId: 20000, itemId: 'wiki_20000', name: 'หญ้า' },
      { wikiId: 28100, itemId: 'wiki_28100', name: 'มัดหญ้า' },
    ],
  },
  {
    id: 40024,
    name: 'ผอบผีน้อยยอดองครักษ์',
    line: 'สายปัญญา',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_405.gif?v=5',
    source: 'ดรอปจาก เจ้าผีน้อย',
    food: 'เอ็กซ์โตพลาสซึ่ม ผ้าขาด วิญญาณลมอัดกระป๋อง',
    foods: [
      { wikiId: 10055, itemId: 'wiki_10055', name: 'เอ็กซ์โตพลาสซึ่ม' },
      { wikiId: 10053, itemId: 'wiki_10053', name: 'ผ้าขาด' },
      { wikiId: 28101, itemId: 'wiki_28101', name: 'วิญญาณลมอัดกระป๋อง' },
    ],
  },
  {
    id: 40025,
    name: 'ผอบกระรอกเพื่อนรัก',
    line: 'สายกำลัง',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_406.gif?v=5',
    source: 'ดรอปจาก ชิปเปอร์',
    food: 'เมล็ดลิลลี่ ลูกนัท เกาลัด',
    foods: [
      { wikiId: 10134, itemId: 'wiki_10134', name: 'เมล็ดลิลลี่' },
      { wikiId: 20009, itemId: 'wiki_20009', name: 'ลูกนัท' },
      { wikiId: 28102, itemId: 'wiki_28102', name: 'เกาลัด' },
    ],
  },
  {
    id: 40026,
    name: 'ผอบป๊อกกี้ยอดองครักษ์',
    line: 'สายว่องไว',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_404.gif?v=5',
    source: 'ดรอปจาก ป็อกกี้',
    food: 'ปีกแมลง หนวดแมลง ซากแมลงอัดกระป๋อง',
    foods: [
      { wikiId: 10025, itemId: 'wiki_10025', name: 'ปีกแมลง' },
      { wikiId: 10023, itemId: 'wiki_10023', name: 'หนวดแมลง' },
      { wikiId: 28103, itemId: 'wiki_28103', name: 'ซากแมลงอัดกระป๋อง' },
    ],
  },
  {
    id: 40027,
    name: 'ผอบพิกม่าแพะน้อย',
    line: 'สายกำลัง',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_412.gif?v=5',
    source: 'ดรอปจาก พิกม่า',
    food: 'กล้วย กล้วยหวี ผลไม้',
    foods: [
      { wikiId: 20012, itemId: 'wiki_20012', name: 'กล้วย' },
      { wikiId: 20013, itemId: 'wiki_20013', name: 'กล้วยหวี' },
      { wikiId: 28104, itemId: 'wiki_28104', name: 'ผลไม้' },
    ],
  },
  {
    id: 40028,
    name: 'ผอบแซมจอมซน',
    line: 'สายว่องไว',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_408.gif?v=5',
    source: 'ดรอปจาก แซม',
    food: 'กล้วย กล้วยหวี ผลไม้',
    foods: [
      { wikiId: 20012, itemId: 'wiki_20012', name: 'กล้วย' },
      { wikiId: 20013, itemId: 'wiki_20013', name: 'กล้วยหวี' },
      { wikiId: 28104, itemId: 'wiki_28104', name: 'ผลไม้' },
    ],
  },
  {
    id: 40029,
    name: 'ผอบไลแคนจอมฉีกกระชาก',
    line: 'สายสมดุล',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_407.gif?v=5',
    source: 'ทำเควสต์ (เด็กน้อยลาวา → จ่าริดดิก → ป่าวินเดิ้ลวู้ด เขต 8)',
    food: 'หางกระพง เนื้อครอกโคเดี้ยน เนื้อสดอัดกระป๋อง',
    foods: [
      { wikiId: 10019, itemId: 'wiki_10019', name: 'หางกระพง' },
      { wikiId: 10128, itemId: 'wiki_10128', name: 'เนื้อครอกโคเดี้ยน' },
      { wikiId: 28106, itemId: 'wiki_28106', name: 'เนื้อสดอัดกระป๋อง' },
    ],
  },
  {
    id: 40030,
    name: 'ผอบวิญญาณแค้น',
    line: 'สายสมดุล',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_410.gif?v=5',
    source: 'ทำเควสต์ซูลัน (โนว่า หน้าโบสถ์เซาท์เทิร์นฟอร์ท → อาจารย์ทอง)',
    food: 'เอ็กซ์โตพลาสซึ่ม อิฐร้อน วิญญาณไฟอัดกระป๋อง',
    foods: [
      { wikiId: 10055, itemId: 'wiki_10055', name: 'เอ็กซ์โตพลาสซึ่ม' },
      { wikiId: 10187, itemId: 'wiki_10187', name: 'อิฐร้อน' },
      { wikiId: 28107, itemId: 'wiki_28107', name: 'วิญญาณไฟอัดกระป๋อง' },
    ],
  },
  {
    id: 40031,
    name: 'ผอบวุ้นอวตาร',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_401.gif?v=5',
    source: 'กิจกรรม / พิเศษ',
    food: 'ใบไม้ขาด หญ้า มัดหญ้า',
    foods: [
      { wikiId: 10001, itemId: 'wiki_10001', name: 'ใบไม้ขาด' },
      { wikiId: 20000, itemId: 'wiki_20000', name: 'หญ้า' },
      { wikiId: 28100, itemId: 'wiki_28100', name: 'มัดหญ้า' },
    ],
  },
  {
    id: 40046,
    name: 'ผอบอสูรน้อย',
    line: 'สายปัญญา',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_411.gif?v=5',
    source: 'ดรอปจาก อสูรน้อย',
    food: 'เศษวุ้นไหม้ อิฐร้อน วิญญาณไฟอัดกระป๋อง',
    foods: [
      { wikiId: 10186, itemId: 'wiki_10186', name: 'เศษวุ้นไหม้' },
      { wikiId: 10187, itemId: 'wiki_10187', name: 'อิฐร้อน' },
      { wikiId: 28107, itemId: 'wiki_28107', name: 'วิญญาณไฟอัดกระป๋อง' },
    ],
  },
  {
    id: 40047,
    name: 'ผอบอัศวินน้ำแข็ง',
    line: 'สายกำลัง',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_413.gif?v=5',
    source: 'ดรอปจาก อัศวินน้ำแข็ง (หรือ กล่องสุ่มผอบคลาส 3)',
    food: 'เศษผลึก ผลึก วิญญาณน้ำอัดกระป๋อง',
    foods: [
      { wikiId: 10306, itemId: 'wiki_10306', name: 'เศษผลึก' },
      { wikiId: 28108, itemId: 'wiki_28108', name: 'วิญญาณน้ำอัดกระป๋อง' },
    ],
  },
  {
    id: 40048,
    name: 'ผอบยากูด้า',
    line: 'สายว่องไว',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_409.gif?v=5',
    source: 'ดรอปจาก ยากูด้า (หรือ กล่องสุ่มผอบคลาส 3)',
    food: 'ใบไผ่ เยื่อไผ่ กองไม้ไผ่อ่อน',
    foods: [
      { wikiId: 10009, itemId: 'wiki_10009', name: 'ใบไผ่' },
      { wikiId: 10011, itemId: 'wiki_10011', name: 'เยื่อไผ่' },
      { wikiId: 28109, itemId: 'wiki_28109', name: 'กองไม้ไผ่อ่อน' },
    ],
  },
  {
    id: 40049,
    name: 'ผอบผู้เฝ้ามองแห่งอิคนัส',
    line: 'สายปัญญา',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_414.gif?v=5',
    source: 'ดรอปจาก ผู้เฝ้ามองแห่งอิคนัส (หรือ กล่องสุ่มผอบคลาส 3)',
    food: 'อิฐร้อน วิญญาณไฟอัดกระป๋อง กำมะถันกระป๋อง',
    foods: [
      { wikiId: 10187, itemId: 'wiki_10187', name: 'อิฐร้อน' },
      { wikiId: 28107, itemId: 'wiki_28107', name: 'วิญญาณไฟอัดกระป๋อง' },
      { wikiId: 28110, itemId: 'wiki_28110', name: 'กำมะถันกระป๋อง' },
    ],
  },
  {
    id: 40050,
    name: 'ผอบวุ้นอสุราซานต้า',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_423.gif?v=5',
    source: 'กิจกรรมคริสต์มาส',
    food: 'เศษวุ้นไหม้ อิฐร้อน วิญญาณไฟอัดกระป๋อง',
    foods: [
      { wikiId: 10186, itemId: 'wiki_10186', name: 'เศษวุ้นไหม้' },
      { wikiId: 10187, itemId: 'wiki_10187', name: 'อิฐร้อน' },
      { wikiId: 28107, itemId: 'wiki_28107', name: 'วิญญาณไฟอัดกระป๋อง' },
    ],
  },
  {
    id: 40051,
    name: 'ผอบกวางเบงกอล',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_421.gif?v=5',
    source: 'กิจกรรม / พิเศษ',
    food: 'หางกระพง เนื้อครอกโคเดี้ยน เนื้อสดอัดกระป๋อง',
    foods: [
      { wikiId: 10019, itemId: 'wiki_10019', name: 'หางกระพง' },
      { wikiId: 10128, itemId: 'wiki_10128', name: 'เนื้อครอกโคเดี้ยน' },
      { wikiId: 28106, itemId: 'wiki_28106', name: 'เนื้อสดอัดกระป๋อง' },
    ],
  },
  {
    id: 40052,
    name: 'ผอบผีงานปาร์ตี้',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_422.gif?v=5',
    source: 'กิจกรรม / พิเศษ',
    food: 'เอ็กซ์โตพลาสซึ่ม ผ้าขาด วิญญาณลมอัดกระป๋อง',
    foods: [
      { wikiId: 10055, itemId: 'wiki_10055', name: 'เอ็กซ์โตพลาสซึ่ม' },
      { wikiId: 10053, itemId: 'wiki_10053', name: 'ผ้าขาด' },
      { wikiId: 28101, itemId: 'wiki_28101', name: 'วิญญาณลมอัดกระป๋อง' },
    ],
  },
  {
    id: 40053,
    name: 'ผอบคู่หูสามสหาย วุ้นอสุรา',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_201.gif?v=5',
    source: 'กิจกรรม / ชุดคู่หูสามสหาย',
    food: 'ใบไม้ขาด หญ้า มัดหญ้า',
    foods: [
      { wikiId: 10001, itemId: 'wiki_10001', name: 'ใบไม้ขาด' },
      { wikiId: 20000, itemId: 'wiki_20000', name: 'หญ้า' },
      { wikiId: 28100, itemId: 'wiki_28100', name: 'มัดหญ้า' },
    ],
  },
  {
    id: 40054,
    name: 'ผอบคู่หูสามสหาย เสือเบงกอล',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_184.gif?v=5',
    source: 'กิจกรรม / ชุดคู่หูสามสหาย',
    food: 'หางกระพง เนื้อครอกโคเดี้ยน เนื้อสดอัดกระป๋อง',
    foods: [
      { wikiId: 10019, itemId: 'wiki_10019', name: 'หางกระพง' },
      { wikiId: 10128, itemId: 'wiki_10128', name: 'เนื้อครอกโคเดี้ยน' },
      { wikiId: 28106, itemId: 'wiki_28106', name: 'เนื้อสดอัดกระป๋อง' },
    ],
  },
  {
    id: 40055,
    name: 'ผอบคู่หูสามสหาย ผีน้อย',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_31.gif?v=5',
    source: 'กิจกรรม / ชุดคู่หูสามสหาย',
    food: 'เอ็กซ์โตพลาสซึ่ม ผ้าขาด วิญญาณลมอัดกระป๋อง',
    foods: [
      { wikiId: 10055, itemId: 'wiki_10055', name: 'เอ็กซ์โตพลาสซึ่ม' },
      { wikiId: 10053, itemId: 'wiki_10053', name: 'ผ้าขาด' },
      { wikiId: 28101, itemId: 'wiki_28101', name: 'วิญญาณลมอัดกระป๋อง' },
    ],
  },
  {
    id: 40061,
    name: 'ผอบ T1X-2013',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_486.gif?v=5',
    source: 'กิจกรรม / พิเศษ',
    food: 'น้ำมันงา น้ำมันดิบ',
    foods: [
      { wikiId: 3811, itemId: 'wiki_3811', name: 'น้ำมันงา' },
      { wikiId: 10026, itemId: 'wiki_10026', name: 'น้ำมันดิบ' },
    ],
  },
  {
    id: 40062,
    name: 'ผอบซาร่าตะลุยT1',
    line: 'สายพิเศษ',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_485.gif?v=5',
    source: 'กิจกรรม / พิเศษ',
    food: 'นมสด กล้วยหอม',
    foods: [
      { wikiId: 3808, itemId: 'wiki_3808', name: 'นมสด' },
      { wikiId: 20012, itemId: 'wiki_20012', name: 'กล้วยหอม' },
    ],
  },
];

export const ASURA_RENTAL_PETS: AsuraRentalPetDef[] = [
  {
    id: 'rent_sara_adv',
    name: 'ผอบซาร่านักผจญภัย (เช่า)',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_485.gif?v=5',
    roleSummary: 'สายว่องไว',
    feature: 'โจมตีระยะไกล · มีทักษะยิงหมดแม็ก',
    tiers: [
      { level: 15, goldCost: 2500 },
      { level: 40, goldCost: 8500 },
      { level: 65, goldCost: 22000 },
      { level: 90, goldCost: 55000 },
    ],
  },
  {
    id: 'rent_mercenary',
    name: 'ผอบทหารรับจ้าง (เช่า)',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_417.gif?v=5',
    roleSummary: 'สายกำลัง',
    feature: 'โจมตีระยะไกล · มีทักษะเล็งยิง (คูลดาวน์ 3 วินาที)',
    tiers: [
      { level: 15, goldCost: 2500 },
      { level: 40, goldCost: 8500 },
      { level: 65, goldCost: 22000 },
      { level: 90, goldCost: 55000 },
    ],
  },
  {
    id: 'rent_johan',
    name: 'ผอบอัศวินโยฮาน (เช่า)',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_413.gif?v=5',
    roleSummary: 'สายปัญญา',
    feature: 'สายสนับสนุน · มีทักษะฟื้นฟู HP ให้เจ้าของและตัวเอง',
    tiers: [
      { level: 15, goldCost: 2500 },
      { level: 40, goldCost: 8500 },
      { level: 65, goldCost: 22000 },
      { level: 90, goldCost: 55000 },
    ],
  },
  {
    id: 'rent_academy',
    name: 'ผอบอคาเดมีจอมบู๊ (เช่า)',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_408.gif?v=5',
    roleSummary: 'สายว่องไว',
    feature: 'โจมตีระยะประชิด · ทักษะติดตัวเพิ่ม AGI',
    tiers: [
      { level: 15, goldCost: 2500 },
      { level: 40, goldCost: 8500 },
      { level: 65, goldCost: 22000 },
      { level: 90, goldCost: 55000 },
    ],
  },
  {
    id: 'rent_destroyer',
    name: 'ผอบหุ่นพิฆาต (เช่า)',
    imgUrl: 'https://asura-wiki.online/assets/img/monsters/m_486.gif?v=5',
    roleSummary: 'สายกำลัง',
    feature: 'สายถึก · ทักษะติดตัวเพิ่ม VIT และ STR',
    tiers: [
      { level: 15, goldCost: 2500 },
      { level: 40, goldCost: 8500 },
      { level: 65, goldCost: 22000 },
      { level: 90, goldCost: 55000 },
    ],
  },
];

export const ASURA_PET_SKILLS: AsuraPetSkillDef[] = [
  // ช่วยเหลือเจ้าของ (บัฟยอดนิยม)
  {
    id: 9400,
    name: 'ช่วยเชียร์',
    category: 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)',
    kind: 'passive_buff',
    learnable: true,
    description: 'เพิ่มพลังโจมตีกายภาพและเวท 5-5 ต่อ 1 ระดับของคู่หู (ไม่เกินระดับของเจ้าของ)',
  },
  {
    id: 9401,
    name: 'ช่วยให้สดชื่น',
    category: 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)',
    kind: 'passive_buff',
    learnable: true,
    description: 'เพิ่มฟื้นฟู HP และ MP +1 ต่อ 1 ระดับของคู่หู (ไม่เกินระดับของเจ้าของ)',
  },
  {
    id: 9402,
    name: 'ช่วยให้โชคดี',
    category: 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)',
    kind: 'passive_buff',
    learnable: true,
    description: 'เพิ่มอัตราโป๊ะเชะ 0.1% และความแรงโป๊ะเชะ 1% ต่อ 1 ระดับของคู่หู (ไม่เกินระดับของเจ้าของ)',
  },
  {
    id: 9403,
    name: 'ช่วยขนของ',
    category: 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)',
    kind: 'passive_buff',
    learnable: true,
    description: 'เพิ่มน้ำหนัก 250 และเพิ่มอัตราดรอป 0.1% ต่อ 1 ระดับของคู่หู (ไม่เกินระดับของเจ้าของ)',
  },
  {
    id: 9500,
    name: 'ช่วยให้สดชื่นโชคดี',
    category: 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)',
    kind: 'passive_buff',
    learnable: true,
    description: 'เพิ่มฟื้นฟู HP/MP +1, อัตราโป๊ะเชะ 0.1% และความแรงโป๊ะเชะ 1% ต่อ 1 ระดับของคู่หู',
  },
  {
    id: 9501,
    name: 'ช่วยขนของเชียร์',
    category: 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)',
    kind: 'passive_buff',
    learnable: true,
    description: 'เพิ่ม ATK/MATK +5, น้ำหนัก 250 และอัตราดรอป 0.1% ต่อ 1 ระดับของคู่หู',
  },
  {
    id: 9502,
    name: 'บัฟขั้นเทพ!',
    category: 'ช่วยเหลือเจ้าของ (บัฟยอดนิยม)',
    kind: 'passive_buff',
    learnable: true,
    description: 'ใส่บัฟสนับสนุนเจ้าของ 30 วินาที (+ATK/MATK/DEF, โป๊ะเชะ และดรอปตามระดับคู่หู)',
  },
  // โจมตีกายภาพ
  {
    id: 9300,
    name: 'ตีสุดแรง',
    category: 'โจมตีกายภาพ',
    kind: 'active_phys',
    learnable: true,
    element: 'ปกติ',
    description: 'โจมตี 1 เป้าหมายด้วยพลังโจมตี 200% เพิ่มขึ้น 5% ต่อระดับของคู่หู (ไม่เกินระดับเจ้าของ)',
  },
  {
    id: 9301,
    name: 'ตีกวาด',
    category: 'โจมตีกายภาพ',
    kind: 'active_phys',
    learnable: true,
    element: 'ปกติ',
    description: 'โจมตีรอบเป้าหมายรัศมี 5 ช่องด้วยพลัง 100% เพิ่มขึ้น 2% ต่อระดับคู่หู (+รัศมีทุก 20 ระดับ)',
  },
  {
    id: 9302,
    name: 'ทุบให้มึน',
    category: 'โจมตีกายภาพ',
    kind: 'active_phys',
    learnable: true,
    element: 'ปกติ',
    description: 'โจมตีเป้าหมาย 50% และทำให้เป้าหมายติดมึนนานสูงสุด 4 วินาที (+0.1 วิ/ระดับคู่หู)',
  },
  // เวทธาตุ
  {
    id: 9320,
    name: 'พลังคลื่นไฟ',
    category: 'เวทธาตุ',
    kind: 'active_magic',
    learnable: true,
    element: 'ธาตุไฟ',
    description: 'โจมตีด้วยเวทธาตุไฟ 250% (+3%/ระดับคู่หู) โอกาส 50% ทำให้เป้าหมายลุกไหม้ 10 วินาที',
  },
  {
    id: 9321,
    name: 'พลังคลื่นน้ำ',
    category: 'เวทธาตุ',
    kind: 'active_magic',
    learnable: true,
    element: 'ธาตุน้ำ',
    description: 'โจมตีด้วยเวทธาตุน้ำ 100% โอกาส 50% ทำให้เป้าหมายติดแช่แข็ง 5 วินาที (+0.1 วิ/ระดับ)',
  },
  {
    id: 9322,
    name: 'พลังคลื่นแผ่นดินไหว',
    category: 'เวทธาตุ',
    kind: 'active_magic',
    learnable: true,
    element: 'ธาตุดิน',
    description: 'โจมตีด้วยเวทธาตุดิน 100% (+2%/ระดับคู่หู) โอกาส 50% ทำให้ติดพันธนาการ 15 วินาที',
  },
  {
    id: 9323,
    name: 'พลังคลื่นสายลม',
    category: 'เวทธาตุ',
    kind: 'active_magic',
    learnable: true,
    element: 'ธาตุลม',
    description: 'โจมตีด้วยเวทธาตุลม 100% โอกาส 50% ทำให้ตาบอด 20 วินาที ลดแม่นยำ 40 (+4/ระดับ)',
  },
  // ดูดและสาป
  {
    id: 9340,
    name: 'ดูดเลือด',
    category: 'ดูดและสาป',
    kind: 'active_drain_curse',
    learnable: true,
    element: 'ธาตุมืด',
    description: 'ดูด HP เป้าหมาย 100 (+10/ระดับคู่หู) มาฟื้นฟูให้เจ้าของหรือคู่หู',
  },
  {
    id: 9341,
    name: 'ดูดพลังงาน',
    category: 'ดูดและสาป',
    kind: 'active_drain_curse',
    learnable: true,
    element: 'ธาตุมืด',
    description: 'ดูด MP เป้าหมาย 100 (+5/ระดับคู่หู) มาฟื้นฟูให้เจ้าของ',
  },
  {
    id: 9342,
    name: 'ดูดกำลังใจ',
    category: 'ดูดและสาป',
    kind: 'active_drain_curse',
    learnable: true,
    element: 'ธาตุมืด',
    description: 'สาปเป้าหมายลดแม่นยำและหลบหลีก 0.3%/ระดับคู่หู แล้วโอนมาเพิ่มให้เจ้าของ',
  },
  {
    id: 9360,
    name: 'บอลผสมยาชา',
    category: 'ดูดและสาป',
    kind: 'active_drain_curse',
    learnable: true,
    element: 'ปกติ',
    description: 'โจมตีเวท 150% และทำให้เป้าหมายติดสถานะเดินช้าและแขนชา 10 วินาที (+0.1 วิ/ระดับ)',
  },
  {
    id: 9361,
    name: 'บอลผสมพริกไทย',
    category: 'ดูดและสาป',
    kind: 'active_drain_curse',
    learnable: true,
    element: 'ปกติ',
    description: 'โจมตีเวท 150% และทำให้เป้าหมายติดสถานะใบ้ 5 วินาที (+0.1 วิ/ระดับ)',
  },
  {
    id: 9362,
    name: 'บอลผสมเหล้า',
    category: 'ดูดและสาป',
    kind: 'active_drain_curse',
    learnable: true,
    element: 'ปกติ',
    description: 'โจมตีเวท 150% และทำให้เป้าหมายเมาเหล้าติดสถานะสับสน',
  },
  // คำสั่งควบคุมคู่หู
  {
    id: 30103,
    name: 'ควบคุมคู่หู',
    category: 'คำสั่งควบคุมคู่หู',
    kind: 'command',
    learnable: false,
    description: 'สลับโหมดคู่หูระหว่างโหมดช่วยโจมตี (โจมตีศัตรูพร้อมเจ้าของ) และโหมดปกติ (หยุดโจมตี/สนับสนุนอย่างเดียว)',
  },
];

export const LEARNABLE_PET_SKILLS: AsuraPetSkillDef[] = ASURA_PET_SKILLS.filter((s) => s.learnable);

export const PET_SKILL_BY_ID: Record<number, AsuraPetSkillDef> = Object.fromEntries(
  ASURA_PET_SKILLS.map((s) => [s.id, s]),
);

export function getPetSkillDef(skillId: number): AsuraPetSkillDef | undefined {
  return PET_SKILL_BY_ID[skillId];
}
