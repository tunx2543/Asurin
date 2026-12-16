import { MAPS } from './gameData';
import type { MapId } from './types';

export interface MapTitleBannerInfo {
  mapId: MapId;
  imageUrl: string | null;
  bannerTitle: string;
  mapName: string;
  subLabel: string | null;
  recommendedLevel: string;
}

interface BannerAsset {
  imageUrl: string;
  bannerTitle: string;
}

const A = (file: string, bannerTitle: string): BannerAsset => ({
  imageUrl: `/assets/aistudio/${file}`,
  bannerTitle,
});

// Verified catalog of uploaded Asura Online transparent PNG map title icons
export const TITLEMAP_ASSETS = {
  jaturakonTemple: A('titlemap_000_419x290_ef3d44d3.png', 'วิหารท้าวจตุรกร'),
  aiyaraCastle: A('titlemap_001_332x258_c66558a8.png', 'ซากวังอัยรา'),
  aiyaraPlain: A('titlemap_002_430x243_322b597c.png', 'ที่ราบลุ่มอัยรา'),
  aiyaraSuburb: A('titlemap_003_442x269_996bf493.png', 'หมู่บ้านร้างเมืองอัยรา'),
  aiyaraCapital: A('titlemap_004_290x274_d256eedf.png', 'อดีตเมืองหลวงอัยรา'),
  ancientTomb: A('titlemap_005_289x272_ccff7a3a.png', 'สุสานโบราณลึกลับ'),
  aquaCave: A('titlemap_006_394x202_03f7c0d4.png', 'ถ้ำใต้น้ำ อควาร์'),
  bambooMaze: {
    imageUrl: '/assets/titlemap_007_bamboo.png',
    bannerTitle: 'ป่าไผ่วงกต',
  } satisfies BannerAsset,
  bangkratomVillage: A('titlemap_008_444x293_df5298da.png', 'หมู่บ้าน บางกระท่อม'),
  bearCave: A('titlemap_009_445x212_fffc086b.png', 'ถ้ำสัตว์ปีศาจ'),
  secretCatacomb: A('titlemap_010_501x220_416b6d19.png', 'สุสานลับใต้ดิน'),
  houShiValley: A('titlemap_011_460x341_2ff76cc2.png', 'หุบเขาโหวซือ'),
  crystalCave: A('titlemap_012_435x224_893cd859.png', 'ถ้ำผลึก'),
  deathValley: A('titlemap_013_452x236_5b2f72c6.png', 'หุบเขา เดธ วอลเลย์'),
  deathValleyFort: A('titlemap_014_460x247_ed666955.png', 'ป้อม ชั่วคราว เดธ วอลเลย์'),
  afrahaCity: A('titlemap_015_433x279_b5e2a4ba.png', 'อัฟราฮา นครแห่งทราย'),
  eastDesert: A('titlemap_017_425x288_cccbbe27.png', 'ทะเลทรายตะวันออก'),
  elfForest: A('titlemap_018_453x300_d3bb5b06.png', 'ป่าเอลฟ์ตะวันออก'),
  elvenRuin: A('titlemap_019_452x290_accdeecf.png', 'ซากเมืองเอลฟ์โบราณ'),
  emeraldCave: A('titlemap_020_449x234_65484c8c.png', 'ถ้ำมรกต'),
  graveyardForest: A('titlemap_021_409x365_e1aa5669.png', 'ป่าผู้วายชนม์'),
  oasisPlain: A('titlemap_022_444x273_57eea4b6.png', 'ที่ราบโอเอซิส'),
  frontierVillage: A('titlemap_023_411x228_04719faa.png', 'หมู่บ้าน ฟรอนเทียร์'),
  grandForest: A('titlemap_024_372x259_a0f64c6a.png', 'แกรนด์ ฟอร์เรส'),
  elfVillage: A('titlemap_025_499x213_630a164e.png', 'หมู่บ้าน เอลฟ์'),
  heavenPort: A('titlemap_026_350x300_409a5a71.png', 'เฮฟเวินพอร์ต'),
  jinzhouCity: A('titlemap_027_505x285_7fc3ab19.png', 'เมืองจินโจว'),
  kingTomb: A('titlemap_028_431x251_39924a34.png', 'สุสานกษัตริย์'),
  mapleForest: A('titlemap_029_464x255_86ffb8f6.png', 'ผืนป่าเมเปิ้ล'),
  molehillCave: A('titlemap_031_456x267_7c6221dc.png', 'ถ้ำปลวกแห่งกู๋เฟ่ย'),
  mushroomCave: A('titlemap_033_416x271_8cedb4ce.png', 'ถ้ำเห็ดลึกลับ'),
  oasis: A('titlemap_034_475x331_cd2d63a8.png', 'โอเอซิส'),
  rayaDungeon: A('titlemap_036_465x281_0547f904.png', 'ถ้ำใต้น้ำแห่งรายาบุรี'),
  mangroveForestA: A('titlemap_037_430x258_58e8197c.png', 'ป่าชายเลน'),
  mangroveForestB: A('titlemap_038_553x372_b665fc27.png', 'ป่าชายเลน'),
  rayaBuriCity: A('titlemap_039_288x257_452a6b48.png', 'เมืองรายาบุรี'),
  redCliffCoast: A('titlemap_040_409x227_3b58ee1c.png', 'ชายทะเล เรดคริฟ'),
  redCliffVillage: A('titlemap_041_408x225_4b2559bd.png', 'หมู่บ้านชายทะเล เรดคริฟ'),
  guFenDesert: A('titlemap_042_518x421_381885ad.png', 'ทะเลทรายกู๋เฟน'),
  volcanica: A('titlemap_043_442x265_e1d92111.png', 'ภูเขาไฟ วอคคานิก้า'),
  skyTrainingTemple: A('titlemap_044_431x298_755fc00b.png', 'วิหารฝึกหัด ลอยฟ้า'),
  saurianCamp: A('titlemap_045_444x264_27d89c85.png', 'ค่ายทหารซอเรียน'),
  southernFortCity: A('titlemap_046_362x311_08c7c8bf.png', 'เมืองเซาท์เทิร์น ฟอร์ท'),
  southernShireLake: A('titlemap_047_441x147_551e0535.png', 'ทะเลสาบ เซาท์เทิร์น ไชร์'),
  southernShireMeadow: A('titlemap_048_453x180_655edd60.png', 'ทุ่งหญ้า เซาท์เทิร์น ไชร์'),
  southernShireVillage: A('titlemap_050_450x142_2fa6054a.png', 'หมู่บ้าน เซาท์เทิร์น ไชร์'),
  eastFortress: A('titlemap_051_529x150_c3102509.png', 'ป้อมปราการ ตะวันออก'),
  southernFortHighland: A('titlemap_052_513x186_4f61aeec.png', 'ที่ราบสูง เซาท์เทิร์น ฟอร์ท'),
  infernoTemple: A('titlemap_053_291x295_f3f6a17d.png', 'วิหารเพลิง'),
  tropicalForest: A('titlemap_057_411x280_cdd46ae7.png', 'ป่าเขตร้อน'),
  nightmareCastle: A('titlemap_058_335x248_196aba50.png', 'ปราสาทรัตติกาล'),
  darkFangHideout: A('titlemap_059_418x166_43b7e001.png', 'แหล่งซ่อนตัวเขี้ยวทมิฬ'),
  windleWoodEdge: A('titlemap_060_442x158_47fcc07b.png', 'ชายป่า วินเดิ้ล วู้ด'),
  windleWoodForest: A('titlemap_061_480x240_5f739b06.png', 'ป่าวินเดิ้ล วู้ด'),
  windleWoodVillage: A('titlemap_062_460x204_a8d7044c.png', 'หมู่บ้าน วินเดิ้ล วู้ด'),
  windoniaCity: A('titlemap_063_413x305_bbb173bf.png', 'เมืองหิมะวินโดเนีย'),
  windoniaValley: A('titlemap_064_330x300_1773aefb.png', 'หุบเขาหิมะ วินโดเนียร์'),
} as const;

const EXACT_MAP_BANNERS: Record<string, BannerAsset> = {
  // Core maps
  town: TITLEMAP_ASSETS.southernFortCity,
  meadow: TITLEMAP_ASSETS.southernShireMeadow,
  forest: TITLEMAP_ASSETS.windleWoodForest,
  ruins: TITLEMAP_ASSETS.jaturakonTemple,
  snowfield: TITLEMAP_ASSETS.windoniaValley,
  volcano: TITLEMAP_ASSETS.volcanica,

  // Southern Shire
  southern_shire_town: TITLEMAP_ASSETS.southernShireVillage,
  southern_shire_field12: TITLEMAP_ASSETS.southernShireLake,
  southern_shire_field13: TITLEMAP_ASSETS.southernShireLake,

  // Southern Fort & sub-buildings
  southern_fort_center: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_south: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_market: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_town_hall: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_church: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_room_church: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_item_shop: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_weapon_shop: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_costume_shop: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_train: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_sword_guild: TITLEMAP_ASSETS.southernFortCity,
  southern_fort_field02: TITLEMAP_ASSETS.southernShireMeadow,
  southern_fort_field03: TITLEMAP_ASSETS.southernShireMeadow,

  // Southern Fort Plain & East Fortress
  southern_fort_plain_fort: TITLEMAP_ASSETS.eastFortress,
  southern_fort_plain_main_fort: TITLEMAP_ASSETS.eastFortress,

  // Red Cliff
  red_cliff_town: TITLEMAP_ASSETS.redCliffVillage,
  red_cliff_port: TITLEMAP_ASSETS.redCliffVillage,

  // Death Valley & Frontier
  death_valley_fort: TITLEMAP_ASSETS.deathValleyFort,
  frontier_village_town: TITLEMAP_ASSETS.frontierVillage,

  // Windle Wood (Edge / Forest / Dark Fang Hideout / Village / Bamboo Maze)
  windle_wood_town: TITLEMAP_ASSETS.windleWoodVillage,
  windle_wood_field01: TITLEMAP_ASSETS.windleWoodEdge,
  windle_wood_field02: TITLEMAP_ASSETS.windleWoodEdge,
  windle_wood_field03: TITLEMAP_ASSETS.windleWoodEdge,
  windle_wood_field04: TITLEMAP_ASSETS.windleWoodEdge,
  windle_wood_field07: TITLEMAP_ASSETS.darkFangHideout,
  windle_wood_field08: TITLEMAP_ASSETS.darkFangHideout,
  windle_wood_field09: TITLEMAP_ASSETS.darkFangHideout,
  windle_wood_field10: TITLEMAP_ASSETS.darkFangHideout,

  // Windonia
  windonia_town: TITLEMAP_ASSETS.windoniaCity,

  // Bang Kratom & Aiyara
  bangkratom_village_town: TITLEMAP_ASSETS.bangkratomVillage,
  thaitania_wat: TITLEMAP_ASSETS.bangkratomVillage,
  aiyara_city_castle: TITLEMAP_ASSETS.aiyaraCastle,
  aiyara_city_main_town: TITLEMAP_ASSETS.aiyaraCapital,
  aiyara_city_suburb: TITLEMAP_ASSETS.aiyaraSuburb,

  // Elven Ruin vs Saurian Camp
  elven_ruin_field01: TITLEMAP_ASSETS.elvenRuin,
  elven_ruin_field02: TITLEMAP_ASSETS.elvenRuin,
  elven_ruin_field03: TITLEMAP_ASSETS.elvenRuin,
  elven_ruin_field04: TITLEMAP_ASSETS.saurianCamp,
  elven_ruin_field05: TITLEMAP_ASSETS.saurianCamp,
  elven_ruin_field06: TITLEMAP_ASSETS.saurianCamp,
  elven_ruin_field07: TITLEMAP_ASSETS.saurianCamp,

  // Grand Forest & Elf Village
  grand_forest_elf_town: TITLEMAP_ASSETS.elfVillage,

  // Afraha & Desert
  asura_desert_town: TITLEMAP_ASSETS.afrahaCity,

  // Raya Buri & Mangrove Forest
  raya_buri_town_town: TITLEMAP_ASSETS.rayaBuriCity,
  raya_field_field01: TITLEMAP_ASSETS.mangroveForestA,
  raya_field_field02: TITLEMAP_ASSETS.mangroveForestB,
  raya_field_field03: TITLEMAP_ASSETS.mangroveForestB,

  // Heaven
  heaven_town: TITLEMAP_ASSETS.skyTrainingTemple,
  heaven_port: TITLEMAP_ASSETS.heavenPort,

  // China / Jinzhou / Ancient Tomb
  china_field_jinzhou: TITLEMAP_ASSETS.jinzhouCity,
  china_field_field07: TITLEMAP_ASSETS.ancientTomb,

  // Oasis
  oasis_field01: TITLEMAP_ASSETS.oasis,
  oasis_field02: TITLEMAP_ASSETS.oasisPlain,
  oasis_field03: TITLEMAP_ASSETS.oasisPlain,

  // Guild Camp
  guild_camp_fallen_leaf: TITLEMAP_ASSETS.mapleForest,
};

const PREFIX_MAP_BANNERS: Array<[string, BannerAsset]> = [
  ['southern_shire_field', TITLEMAP_ASSETS.southernShireMeadow],
  ['red_cliff_field', TITLEMAP_ASSETS.redCliffCoast],
  ['death_valley_field', TITLEMAP_ASSETS.deathValley],
  ['windle_wood_bamboo_dun', TITLEMAP_ASSETS.bambooMaze],
  ['windle_wood_field', TITLEMAP_ASSETS.windleWoodForest],
  ['windonia_field', TITLEMAP_ASSETS.windoniaValley],
  ['southern_fort_plain_field', TITLEMAP_ASSETS.southernFortHighland],
  ['bear_cave_field', TITLEMAP_ASSETS.bearCave],
  ['catacomb_field', TITLEMAP_ASSETS.secretCatacomb],
  ['dungeon_event_secret_catacomb_', TITLEMAP_ASSETS.secretCatacomb],
  ['magma_dungeon_field', TITLEMAP_ASSETS.volcanica],
  ['crystal_cave_field', TITLEMAP_ASSETS.crystalCave],
  ['jaturakon_temple_', TITLEMAP_ASSETS.jaturakonTemple],
  ['bangkratom_dungeon_', TITLEMAP_ASSETS.jaturakonTemple],
  ['asura_field_field', TITLEMAP_ASSETS.aiyaraPlain],
  ['aqua_cave_field', TITLEMAP_ASSETS.aquaCave],
  ['mushroom_cave_field', TITLEMAP_ASSETS.mushroomCave],
  ['inferno_dungeon_field', TITLEMAP_ASSETS.infernoTemple],
  ['grand_forest_field', TITLEMAP_ASSETS.grandForest],
  ['emerald_cave_field', TITLEMAP_ASSETS.emeraldCave],
  ['asura_forest_field', TITLEMAP_ASSETS.tropicalForest],
  ['jakar_forest_field', TITLEMAP_ASSETS.tropicalForest],
  ['thaitania_graveyard_field', TITLEMAP_ASSETS.graveyardForest],
  ['asura_desert_field', TITLEMAP_ASSETS.eastDesert],
  ['asura_desert_sand_dungeon', TITLEMAP_ASSETS.kingTomb],
  ['raya_dungeon_', TITLEMAP_ASSETS.rayaDungeon],
  ['vampire_castle_', TITLEMAP_ASSETS.nightmareCastle],
  ['sand_field_', TITLEMAP_ASSETS.guFenDesert],
  ['molehill_field', TITLEMAP_ASSETS.molehillCave],
  ['china_field_field', TITLEMAP_ASSETS.houShiValley],
  ['china_dungeon_field', TITLEMAP_ASSETS.ancientTomb],
  ['elf_forest_field', TITLEMAP_ASSETS.elfForest],
];

function resolveBannerAsset(mapId: MapId): BannerAsset | null {
  const exact = EXACT_MAP_BANNERS[mapId];
  if (exact) return exact;
  for (const [prefix, asset] of PREFIX_MAP_BANNERS) {
    if (mapId.startsWith(prefix)) {
      return asset;
    }
  }
  return null;
}

function normalizeForCompare(text: string): string {
  return text.replace(/[\s().-]+/g, '').trim();
}

function computeSubLabel(mapName: string, bannerTitle: string): string | null {
  // Extract floor/part/zone suffix if present (e.g. "ส่วนที่ 2", "ชั้นที่ 1", "เขต 1", "(ซิลเวอร์)")
  const partMatch = mapName.match(/(ส่วนที่|ชั้นที่|เขต)\s*(\d+)$/);
  if (partMatch) {
    return `${partMatch[1]} ${partMatch[2]}`;
  }
  const parenMatch = mapName.match(/\([^)]+\)$/);
  if (parenMatch) {
    return parenMatch[0].trim();
  }
  // If mapName is a distinct sub-room or specific place (e.g. "ตลาด", "ร้านขายอาวุธ", "วัดบางกระท่อม")
  const normMap = normalizeForCompare(mapName);
  const normBanner = normalizeForCompare(bannerTitle);
  if (normMap !== normBanner && !normBanner.includes(normMap) && !normMap.includes(normBanner)) {
    return mapName;
  }
  // Trailing zone number like "หุบเขาวินโดเนีย2"
  const numMatch = mapName.match(/(\d+)$/);
  if (numMatch) {
    return `ส่วนที่ ${numMatch[1]}`;
  }
  return null;
}

export function getMapTitleBanner(mapId: MapId): MapTitleBannerInfo {
  const mapDef = MAPS[mapId];
  const mapName = mapDef?.name ?? mapId;
  const recommendedLevel = mapDef?.recommendedLevel ?? '';
  const asset = resolveBannerAsset(mapId);

  if (!asset) {
    return {
      mapId,
      imageUrl: null,
      bannerTitle: mapName,
      mapName,
      subLabel: null,
      recommendedLevel,
    };
  }

  return {
    mapId,
    imageUrl: asset.imageUrl,
    bannerTitle: asset.bannerTitle,
    mapName,
    subLabel: computeSubLabel(mapName, asset.bannerTitle),
    recommendedLevel,
  };
}
