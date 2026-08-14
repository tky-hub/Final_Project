import type { MountainTagCode, PublicTransportAccess, SeedData, SeedMountain } from './seed-data';
import {
  HYAKUMEIZAN_ACCESS_SOURCE,
  HYAKUMEIZAN_COURSE_SOURCE,
  hyakumeizanPublicTransportAccess,
  hyakumeizanResearch,
} from './hyakumeizan-research-data';

const VERIFIED_AT = '2026-08-10T00:00:00.000Z';
const GSI_SOURCE = 'https://web2.gsi.go.jp/kihonjohochousa/kihonjohochousa41139.html';
const HYAKUMEIZAN_SOURCE = 'https://www.jspacesystems.or.jp/ersdac/ASTERimage4/library0_J.html';
const NATURAL_CATEGORY_ID = '10000000-0000-4000-8000-000000000002';
const BOOTS_ID = '40000000-0000-4000-8000-000000000001';
const RAINWEAR_ID = '40000000-0000-4000-8000-000000000002';
const JACKET_ID = '40000000-0000-4000-8000-000000000004';

type MountainTuple = readonly [
  name: string,
  nameKana: string,
  prefecture: string,
  elevation: number,
  latitude: string,
  longitude: string,
];

// List membership follows Japan Space Systems' list based on Fukada Kyuya.
// Elevation, location, kana and prefecture follow GSI's 2026-03-31 mountain CSV.
export const hyakumeizan: readonly MountainTuple[] = [
  ['利尻岳', 'りしりざん', '北海道', 1721, '45.178536', '141.242036'],
  ['羅臼岳', 'らうすだけ', '北海道', 1660, '44.075917', '145.122246'],
  ['斜里岳', 'しゃりだけ', '北海道', 1547, '43.765743', '144.717659'],
  ['阿寒岳', 'めあかんだけ', '北海道', 1499, '43.386318', '144.008813'],
  ['大雪山', 'たいせつざん', '北海道', 2291, '43.663582', '142.854138'],
  ['トムラウシ', 'とむらうしやま', '北海道', 2141, '43.527111', '142.848790'],
  ['十勝岳', 'とかちだけ', '北海道', 2077, '43.417859', '142.686283'],
  ['幌尻岳', 'ぽろしりだけ', '北海道', 2052, '42.719435', '142.682894'],
  ['後方羊蹄山', 'ようていざん', '北海道', 1898, '42.826659', '140.811488'],
  ['岩木山', 'いわきさん', '青森県', 1624, '40.655916', '140.303075'],
  ['八甲田山', 'はっこうださん', '青森県', 1584, '40.658907', '140.877249'],
  ['八幡平', 'はちまんたい', '岩手県', 1613, '39.957808', '140.854094'],
  ['岩手山', 'いわてさん', '岩手県', 2038, '39.852607', '141.001018'],
  ['早池峰', 'はやちねさん', '岩手県', 1917, '39.558445', '141.488876'],
  ['鳥海山', 'ちょうかいさん', '山形県', 2236, '39.099369', '140.048885'],
  ['月山', 'がっさん', '山形県', 1984, '38.549136', '140.026971'],
  ['朝日岳', 'あさひだけ', '山形県', 1871, '38.260533', '139.922321'],
  ['蔵王山', 'ざおうざん', '山形県', 1841, '38.143878', '140.439741'],
  ['飯豊山', 'いいでさん', '福島県', 2105, '37.854831', '139.707110'],
  ['吾妻山', 'にしあづまやま', '福島県 山形県', 2035, '37.738140', '140.140800'],
  ['安達太良山', 'あだたらやま', '福島県', 1709, '37.633051', '140.283175'],
  ['磐梯山', 'ばんだいさん', '福島県', 1816, '37.600975', '140.072248'],
  ['会津駒ヶ岳', 'あいづこまがたけ', '福島県', 2133, '37.047574', '139.353543'],
  ['那須岳', 'なすだけ', '栃木県', 1915, '37.124861', '139.963135'],
  ['魚沼駒ヶ岳', 'うおぬまこまがたけ', '新潟県', 2003, '37.123620', '139.075249'],
  ['平ヶ岳', 'ひらがたけ', '群馬県 新潟県', 2141, '37.002089', '139.170919'],
  ['巻機山', 'まきはたやま', '群馬県 新潟県', 1967, '36.978551', '138.964448'],
  ['燧岳', 'ひうちだけ', '福島県', 2356, '36.955139', '139.285314'],
  ['至仏山', 'しぶつさん', '群馬県', 2228, '36.903474', '139.173248'],
  ['谷川岳', 'たにがわだけ', '群馬県 新潟県', 1978, '36.849166', '138.916666'],
  ['雨飾山', 'あまかざりやま', '新潟県 長野県', 1963, '36.902021', '137.962610'],
  ['苗場山', 'なえばさん', '新潟県 長野県', 2145, '36.845937', '138.690320'],
  ['妙高山', 'みょうこうさん', '新潟県', 2454, '36.891260', '138.113457'],
  ['火打山', 'ひうちやま', '新潟県', 2462, '36.922702', '138.068122'],
  ['高妻山', 'たかつまやま', '新潟県 長野県', 2353, '36.800046', '138.051934'],
  ['男体山', 'なんたいさん', '栃木県', 2486, '36.764951', '139.490684'],
  ['奥白根山', 'しらねさん', '群馬県 栃木県', 2578, '36.798602', '139.375921'],
  ['皇海山', 'すかいさん', '栃木県 群馬県', 2144, '36.689863', '139.336965'],
  ['武尊山', 'ほたかやま', '群馬県', 2158, '36.805189', '139.132601'],
  ['赤城山', 'あかぎさん', '群馬県', 1828, '36.560367', '139.193270'],
  ['草津白根山', 'くさつしらねさん', '群馬県', 2160, '36.643948', '138.527727'],
  ['四阿山', 'あずまやさん', '長野県 群馬県', 2354, '36.541764', '138.412969'],
  ['浅間山', 'あさまやま', '群馬県 長野県', 2568, '36.406526', '138.522963'],
  ['筑波山', 'つくばさん', '茨城県', 877, '36.225359', '140.106942'],
  ['白馬岳', 'しろうまだけ', '富山県 長野県', 2932, '36.758510', '137.758555'],
  ['五竜岳', 'ごりゅうだけ', '富山県', 2814, '36.658407', '137.752691'],
  ['鹿島槍岳', 'かしまやりがたけ', '富山県 長野県', 2889, '36.624553', '137.747058'],
  ['剱岳', 'つるぎだけ', '富山県', 2999, '36.623248', '137.616878'],
  ['立山', 'たてやま', '富山県', 3015, '36.575959', '137.619808'],
  ['薬師岳', 'やくしだけ', '富山県', 2926, '36.468841', '137.544800'],
  ['黒部五郎岳', 'くろべごろうだけ', '富山県 岐阜県', 2840, '36.392550', '137.539948'],
  ['水晶岳', 'すいしょうだけ', '富山県', 2986, '36.426363', '137.602779'],
  ['鷲羽岳', 'わしばだけ', '富山県 長野県', 2924, '36.402996', '137.605250'],
  ['槍ヶ岳', 'やりがたけ', '長野県', 3180, '36.342024', '137.647643'],
  ['穂高岳', 'おくほたかだけ', '長野県 岐阜県', 3190, '36.289226', '137.647988'],
  ['常念岳', 'じょうねんだけ', '長野県', 2857, '36.325524', '137.727592'],
  ['笠ヶ岳', 'かさがたけ', '岐阜県', 2897, '36.315477', '137.550401'],
  ['焼岳', 'やけだけ', '長野県 岐阜県', 2455, '36.226864', '137.587067'],
  ['乗鞍岳', 'のりくらだけ', '岐阜県 長野県', 3026, '36.106487', '137.553634'],
  ['御嶽山', 'おんたけさん', '長野県', 3067, '35.893014', '137.480439'],
  ['美ヶ原', 'うつくしがはら', '長野県', 2034, '36.225796', '138.107445'],
  ['霧ヶ峰', 'きりがみね', '長野県', 1925, '36.102894', '138.196669'],
  ['蓼科山', 'たてしなやま', '長野県', 2531, '36.103729', '138.295071'],
  ['八ヶ岳', 'あかだけ', '長野県 山梨県', 2899, '35.970797', '138.370067'],
  ['両神山', 'りょうかみさん', '埼玉県', 1723, '36.023400', '138.841317'],
  ['雲取山', 'くもとりやま', '埼玉県 東京都', 2017, '35.855508', '138.943913'],
  ['甲武信岳', 'こぶしがたけ', '埼玉県 山梨県 長野県', 2475, '35.909115', '138.728908'],
  ['金峰山', 'きんぷさん', '山梨県 長野県', 2599, '35.871661', '138.625530'],
  ['瑞牆山', 'みずがきやま', '山梨県', 2230, '35.893455', '138.592088'],
  ['大菩薩嶺', 'だいぼさつれい', '山梨県', 2057, '35.748762', '138.845506'],
  ['丹沢山', 'たんざわさん', '神奈川県', 1673, '35.486279', '139.138865'],
  ['富士山', 'ふじさん', '山梨県 静岡県', 3776, '35.360738', '138.727373'],
  ['天城山', 'あまぎさん', '静岡県', 1405, '34.862844', '139.001803'],
  ['木曽駒ヶ岳', 'きそこまがたけ', '長野県', 2956, '35.789550', '137.804574'],
  ['空木岳', 'うつぎだけ', '長野県', 2864, '35.718979', '137.817092'],
  ['恵那山', 'えなさん', '長野県 岐阜県', 2191, '35.443044', '137.597891'],
  ['甲斐駒ヶ岳', 'かいこまがたけ', '山梨県 長野県', 2967, '35.758009', '138.236688'],
  ['仙丈ヶ岳', 'せんじょうがたけ', '山梨県 長野県', 3033, '35.720069', '138.183581'],
  ['鳳凰山', 'ほうおうざん', '山梨県', 2841, '35.701667', '138.304722'],
  ['北岳', 'きただけ', '山梨県', 3193, '35.674314', '138.238828'],
  ['間ノ岳', 'あいのたけ', '山梨県 静岡県', 3190, '35.646012', '138.228324'],
  ['塩見岳', 'しおみだけ', '長野県 静岡県', 3052, '35.573139', '138.183636'],
  ['悪沢岳', 'わるさわだけ', '静岡県', 3141, '35.500735', '138.182477'],
  ['赤石岳', 'あかいしだけ', '長野県 静岡県', 3121, '35.461206', '138.157360'],
  ['聖岳', 'ひじりだけ', '長野県 静岡県', 3013, '35.422540', '138.139629'],
  ['光岳', 'てかりだけ', '静岡県 長野県', 2592, '35.338176', '138.083779'],
  ['白山', 'はくさん', '石川県 岐阜県', 2702, '36.155063', '136.771449'],
  ['荒島岳', 'あらしまだけ', '福井県', 1523, '35.934289', '136.601273'],
  ['伊吹山', 'いぶきやま', '滋賀県', 1377, '35.417836', '136.406346'],
  ['大台ヶ原山', 'おおだいがはらざん', '奈良県 三重県', 1695, '34.185227', '136.109199'],
  ['大峰山', 'はっきょうがだけ', '奈良県', 1915, '34.173586', '135.907550'],
  ['大山', 'だいせん', '鳥取県', 1729, '35.371204', '133.546356'],
  ['剣山', 'つるぎさん', '徳島県', 1955, '33.853576', '134.094281'],
  ['石鎚山', 'いしづちさん', '愛媛県', 1982, '33.767770', '133.115086'],
  ['九重山', 'くじゅうれんざん', '大分県', 1791, '33.085955', '131.249001'],
  ['祖母山', 'そぼさん', '大分県 宮崎県', 1756, '32.828131', '131.347045'],
  ['阿蘇山', 'あそさん', '熊本県', 1592, '32.884318', '131.103918'],
  ['霧島山', 'きりしまやま', '宮崎県 鹿児島県', 1700, '31.934170', '130.861577'],
  ['開聞岳', 'かいもんだけ', '鹿児島県', 924, '31.179926', '130.528406'],
  ['宮之浦岳', 'みやのうらだけ', '鹿児島県', 1936, '30.335951', '130.504287'],
] as const;

const existingHyakumeizan = new Set([
  '大雪山',
  '岩木山',
  '八甲田山',
  '磐梯山',
  '赤城山',
  '筑波山',
  '雲取山',
  '立山',
  '伊吹山',
]);

function mountainId(index: number): string {
  return `20000000-0000-4000-8000-${String(1000 + index).padStart(12, '0')}`;
}

function makeHyakumeizanMountain(tuple: MountainTuple, id: string): SeedMountain {
  const [name, nameKana, prefecture, elevation, latitude, longitude] = tuple;
  const research = hyakumeizanResearch[name];
  if (!research) throw new Error(`missing Hyakumeizan recommendation research: ${name}`);
  const publicTransportAccess = hyakumeizanPublicTransportAccess(name);
  return {
    id,
    recommendationEligible: true,
    name,
    nameKana,
    prefecture,
    elevation,
    difficulty: 'unknown',
    recommendedSeason: '要確認',
    latitude,
    longitude,
    searchAttributes: {
      roundTripMinutes: research.roundTripMinutes,
      dayTripSuitable: research.dayTripSuitable,
      publicTransportAccess,
      publicTransportNotes:
        publicTransportAccess === 'good'
          ? '通常時は鉄道・路線バス等で代表コースの登山口へアクセス可能。最新ダイヤは要確認。'
          : publicTransportAccess === 'none'
            ? '代表コースの登山口へ通常運行の公共交通がなく、自家用車・レンタカー等が必要。'
            : '季節運行・予約・乗換等の制約があるため、出発前に最新の運行情報を確認してください。',
      sourceUrl: HYAKUMEIZAN_COURSE_SOURCE,
      verifiedAt: VERIFIED_AT,
    },
    tags: [],
  };
}

const hyakumeizanAdditions = hyakumeizan.flatMap((tuple, index) =>
  existingHyakumeizan.has(tuple[0]) ? [] : [makeHyakumeizanMountain(tuple, mountainId(index + 1))],
);

const animeOnlyTuples: readonly MountainTuple[] = [
  ['三つ峠山', 'みつとうげやま', '山梨県', 1785, '35.549168', '138.809839'],
  ['愛宕山', 'あたごやま', '東京都', 26, '35.665011', '139.748539'],
  ['武甲山', 'ぶこうざん', '埼玉県', 1304, '35.951572', '139.097765'],
  ['日和田山', 'ひわだやま', '埼玉県', 305, '35.894291', '139.304591'],
  ['御岳山', 'みたけさん', '東京都', 929, '35.782899', '139.149067'],
  ['天覚山', 'てんかくさん', '埼玉県', 445, '35.880665', '139.260839'],
] as const;

interface AnimeMountainResearch {
  roundTripMinutes: number;
  publicTransportAccess: PublicTransportAccess;
  sourceUrl: string;
  tags: MountainTagCode[];
}

const animeMountainResearch: Record<(typeof animeOnlyTuples)[number][0], AnimeMountainResearch> = {
  三つ峠山: {
    roundTripMinutes: 240,
    publicTransportAccess: 'limited',
    sourceUrl: 'https://www.fujikyubus.co.jp/pdf/hikingbus/coursemap/area01_202307.pdf',
    tags: ['scenic_view'],
  },
  愛宕山: {
    roundTripMinutes: 10,
    publicTransportAccess: 'good',
    sourceUrl: 'https://www.city.minato.tokyo.jp/kyouikucenter/kodomo/kids/shizen/yama.html',
    tags: [],
  },
  武甲山: {
    roundTripMinutes: 360,
    publicTransportAccess: 'none',
    sourceUrl: 'https://www.town.yokoze.saitama.jp/yokoze/mayor/57412',
    tags: [],
  },
  日和田山: {
    roundTripMinutes: 130,
    publicTransportAccess: 'good',
    sourceUrl: 'https://www.city.hidaka.lg.jp/material/files/group/14/e-kikaku.pdf',
    tags: ['scenic_view'],
  },
  御岳山: {
    roundTripMinutes: 330,
    publicTransportAccess: 'good',
    sourceUrl: 'https://www.city.ome.tokyo.jp/site/omekanko/20258.html',
    tags: ['autumn_leaves', 'scenic_view'],
  },
  天覚山: {
    roundTripMinutes: 180,
    publicTransportAccess: 'good',
    sourceUrl: 'https://www.yamakei-online.com/yk_map/?latlon=35.880665,139.260839',
    tags: [],
  },
};

const animeOnlyMountains = animeOnlyTuples.map((tuple, index): SeedMountain => {
  const [name, nameKana, prefecture, elevation, latitude, longitude] = tuple;
  const research = animeMountainResearch[name];
  return {
    id: `20000000-0000-4000-8000-${String(1201 + index).padStart(12, '0')}`,
    recommendationEligible: true,
    name,
    nameKana,
    prefecture,
    elevation,
    difficulty: 'beginner',
    recommendedSeason: '春・秋',
    latitude,
    longitude,
    searchAttributes: {
      roundTripMinutes: research.roundTripMinutes,
      dayTripSuitable: true,
      publicTransportAccess: research.publicTransportAccess,
      publicTransportNotes:
        '通常時の代表コース登山口へのアクセス区分。最新の運行情報は交通事業者で要確認。',
      sourceUrl: research.sourceUrl,
      verifiedAt: VERIFIED_AT,
    },
    tags: research.tags.map((tagCode) => ({
      tagCode,
      sourceUrl: research.sourceUrl,
      verifiedAt: VERIFIED_AT,
    })),
  };
});

export const expandedMountains: SeedMountain[] = [...hyakumeizanAdditions, ...animeOnlyMountains];

const existingIds: Record<string, string> = {
  高尾山: '20000000-0000-4000-8000-000000000001',
  天覧山: '20000000-0000-4000-8000-000000000005',
  雲取山: '20000000-0000-4000-8000-000000000006',
  赤城山: '20000000-0000-4000-8000-000000000009',
  筑波山: '20000000-0000-4000-8000-000000000002',
};

const mountainByName = new Map<
  string,
  Pick<SeedMountain, 'id' | 'name' | 'prefecture' | 'latitude' | 'longitude'>
>();
for (const mountain of expandedMountains) mountainByName.set(mountain.name, mountain);
for (const [name, id] of Object.entries(existingIds)) {
  const tuple =
    name === '高尾山'
      ? (['高尾山', '', '東京都', 599, '35.625128', '139.243725'] as const)
      : name === '天覧山'
        ? (['天覧山', '', '埼玉県', 197, '35.862600', '139.300800'] as const)
        : name === '雲取山'
          ? (['雲取山', '', '東京都 埼玉県', 2017, '35.855508', '138.943913'] as const)
          : name === '赤城山'
            ? (['赤城山', '', '群馬県', 1828, '36.560367', '139.193270'] as const)
            : (['筑波山', '', '茨城県', 877, '36.225359', '140.106942'] as const);
  mountainByName.set(name, {
    id,
    name,
    prefecture: tuple[2],
    latitude: tuple[4],
    longitude: tuple[5],
  });
}

const animeAppearances = [
  ['天覧山', 'https://yamanosusume-ns.com/story/', 'Introduction・第5話・第7話・第10話'],
  ['高尾山', 'https://yamanosusume-ns.com/story/07.html', '第7話'],
  ['三つ峠山', 'https://yamanosusume-ns.com/story/', 'Introduction'],
  ['谷川岳', 'https://yamanosusume-ns.com/story/', 'Introduction'],
  ['愛宕山', 'https://yamanosusume-ns.com/story/03.html', '第3話'],
  ['武甲山', 'https://yamanosusume-ns.com/story/05.html', '第5話'],
  ['日和田山', 'https://yamanosusume-ns.com/story/07.html', '第7話'],
  ['御岳山', 'https://yamanosusume-ns.com/story/08.html', '第8話'],
  ['赤城山', 'https://yamanosusume-ns.com/story/08.html', '第8話'],
  ['雲取山', 'https://yamanosusume-ns.com/story/11.html', '第11話'],
  ['富士山', 'https://yamanosusume-ns.com/story/11.html', '第11話・第12話'],
  ['霧ヶ峰', 'https://www.yamanosusume.com/story/second.php', 'セカンドシーズン第14話'],
  ['筑波山', 'https://www.yamanosusume.com/story/', 'サードシーズン第1話'],
  ['天覚山', 'https://www.yamanosusume.com/story/', 'サードシーズン第3話'],
  ['瑞牆山', 'https://www.yamanosusume.com/story/', 'サードシーズン第11話'],
  ['金峰山', 'https://www.yamanosusume.com/story/', 'サードシーズン第11話・第12話'],
] as const;

export const yamanosusumeSacredSites: SeedData['sacredSites'] = animeAppearances.map(
  ([name, , episode], index) => {
    const mountain = mountainByName.get(name);
    if (!mountain) throw new Error(`missing Yama no Susume mountain: ${name}`);
    return {
      id: `30000000-0000-4000-8000-${String(1301 + index).padStart(12, '0')}`,
      mountainId: mountain.id,
      name: `ヤマノススメ公式登場地・${name}`,
      categoryId: NATURAL_CATEGORY_ID,
      description: `テレビアニメ『ヤマノススメ Next Summit』公式サイトで登場が確認できる山（${episode}）。`,
      prefecture: mountain.prefecture,
      latitude: mountain.latitude,
      longitude: mountain.longitude,
      thumbnailUrl: null,
    };
  },
);

export const mountainReferences: SeedData['mountainReferences'] = [
  ...hyakumeizan.map((tuple, index) => {
    const [name] = tuple;
    const existingId =
      name === '筑波山'
        ? '20000000-0000-4000-8000-000000000002'
        : name === '大雪山'
          ? '20000000-0000-4000-8000-000000000003'
          : existingIds[name];
    const extraExisting: Record<string, string> = {
      岩木山: '20000000-0000-4000-8000-000000000007',
      八甲田山: '20000000-0000-4000-8000-000000000008',
      磐梯山: '20000000-0000-4000-8000-000000000010',
      伊吹山: '20000000-0000-4000-8000-000000000012',
      立山: '20000000-0000-4000-8000-000000000016',
    };
    return {
      id: `70000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      mountainId: existingId ?? extraExisting[name] ?? mountainId(index + 1),
      sourceType: 'public_dataset',
      title: `${name}：国土地理院 山岳標高一覧`,
      sourceUrl: GSI_SOURCE,
      note: `日本百名山リストの出典: ${HYAKUMEIZAN_SOURCE}`,
      verifiedAt: VERIFIED_AT,
    };
  }),
  ...hyakumeizan.flatMap((tuple, index) => {
    const [name] = tuple;
    const existingId =
      name === '筑波山'
        ? '20000000-0000-4000-8000-000000000002'
        : name === '大雪山'
          ? '20000000-0000-4000-8000-000000000003'
          : existingIds[name];
    const extraExisting: Record<string, string> = {
      岩木山: '20000000-0000-4000-8000-000000000007',
      八甲田山: '20000000-0000-4000-8000-000000000008',
      磐梯山: '20000000-0000-4000-8000-000000000010',
      伊吹山: '20000000-0000-4000-8000-000000000012',
      立山: '20000000-0000-4000-8000-000000000016',
    };
    const mountainIdValue = existingId ?? extraExisting[name] ?? mountainId(index + 1);
    return [
      {
        id: `71000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
        mountainId: mountainIdValue,
        sourceType: 'course_guide',
        title: `${name}：代表コース時間・参考日程`,
        sourceUrl: HYAKUMEIZAN_COURSE_SOURCE,
        note: '日帰り可否は山行中の宿泊要否で判定し、出発地からの移動時間は含めない。',
        verifiedAt: VERIFIED_AT,
      },
      {
        id: `72000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
        mountainId: mountainIdValue,
        sourceType: 'trailhead_access',
        title: `${name}：登山口アクセス`,
        sourceUrl: HYAKUMEIZAN_ACCESS_SOURCE,
        note: '通常時の登山口アクセス区分。リアルタイム運行を保証しない。',
        verifiedAt: VERIFIED_AT,
      },
    ];
  }),
  ...animeAppearances.map(([name, sourceUrl, episode], index) => ({
    id: `70000000-0000-4000-8000-${String(201 + index).padStart(12, '0')}`,
    mountainId: mountainByName.get(name)!.id,
    sourceType: 'anime_official',
    title: `『ヤマノススメ Next Summit』公式サイト ${episode}`,
    sourceUrl,
    note: `${name}の登場を公式ストーリー本文で確認`,
    verifiedAt: VERIFIED_AT,
  })),
];

export const sacredSiteReferences: SeedData['sacredSiteReferences'] = animeAppearances.map(
  ([name, sourceUrl, episode], index) => ({
    id: `80000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    siteId: yamanosusumeSacredSites[index].id,
    sourceType: 'anime_official',
    title: `『ヤマノススメ Next Summit』公式サイト ${episode}`,
    sourceUrl,
    note: `${name}の登場を公式ストーリー本文で確認`,
    verifiedAt: VERIFIED_AT,
  }),
);

export const expandedMountainEquipment: SeedData['mountainEquipment'] = expandedMountains.flatMap(
  (mountain, mountainIndex) =>
    [BOOTS_ID, RAINWEAR_ID, JACKET_ID].map((equipmentId, equipmentIndex) => ({
      id: `50000000-0000-4000-8000-${String(2000 + mountainIndex * 3 + equipmentIndex).padStart(12, '0')}`,
      mountainId: mountain.id,
      equipmentId,
      requiredLevel: equipmentIndex === 2 ? '推奨' : '必須',
    })),
);
