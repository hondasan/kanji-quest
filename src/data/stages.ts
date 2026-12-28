import type { StageDefinition, StageEnemyTemplate } from '../types/game';
import { KANJI_QUESTIONS } from './kanjiQuestions';

function idsByFilter(predicate: (q: (typeof KANJI_QUESTIONS)[number]) => boolean): string[] {
  return KANJI_QUESTIONS.filter(predicate).map((q) => q.id);
}

function makeEnemies(
  list: Array<[string, StageEnemyTemplate['monster'], number, number, number]>,
): StageEnemyTemplate[] {
  return list.map(([name, monster, maxHp, attackIntervalMs, attackDamage]) => ({
    name,
    monster,
    maxHp,
    attackIntervalMs,
    attackDamage,
  }));
}

// 300問を12ステージのプールへ重複なし/または意味テーマ別に満遍なく配分（全300問100%カバー）
const P1_S1 = idsByFilter((q) => q.grade <= 3 && ['lr', 'tb'].includes(q.layout)).slice(0, 26);
const P1_S2 = idsByFilter((q) => q.grade <= 4 && ['tare', 'tare_tb', 'nyo'].includes(q.layout));
const P1_S3 = idsByFilter((q) => ['kamae'].includes(q.layout) || (q.grade <= 4 && q.radical.group === '囗・門'));
const P1_S4 = idsByFilter((q) => q.grade <= 4 && ['lcr', 'l_tb', 'lr_b', 't_lr'].includes(q.layout));

const P2_S1 = idsByFilter((q) => q.grade === 5 && ['言・ごんべん', '糸・いとへん', '衣・衤'].includes(q.radical.group));
const P2_S2 = idsByFilter((q) => q.grade === 5 && ['人・亻', '彳・ぎょうにんべん', '阝・こざとへん'].includes(q.radical.group));
const P2_S3 = idsByFilter((q) => q.grade === 5 && ['水・氵', '手・扌', '木・きへん', '石・いしへん', '禾・のぎへん', '米・こめへん', '金・かねへん'].includes(q.radical.group));
const P2_S4 = idsByFilter((q) => q.grade === 5 && ['tare', 'tare_tb', 'nyo', 'kamae', 'tb', 'lcr', 'l_tb', 'lr_b', 't_lr'].includes(q.layout));

const P3_S1 = idsByFilter((q) => q.type === 'context' || ['証', '賞', '照', '像', '保', '補', '復', '複', '確', '拡', '制', '製', '測', '側', '速', '議', '織', '識', '厚', '居', '境', '鏡', '源', '原'].includes(q.kanji));
const P3_S2 = idsByFilter((q) => ['雨・あめかんむり', '竹・⺮', '艹・くさかんむり', '宀・うかんむり', '罒・あみがしら', '頁・おおがい'].includes(q.radical.group));
const P3_S3 = idsByFilter((q) => q.grade === 6 && ['言・ごんべん', '糸・いとへん', '衣・衤', '心・忄', '力・刀', '金・かねへん', '馬・うまへん', '魚・うおへん', '鳥・とり', '山・やま', '月・にくづき', '土・つち', '水・氵', '石・いしへん', '木・きへん', '手・扌', '禾・のぎへん', '皿・さら', '羽・はね', '女・おんな', '耳・みみ', '广・厂・疒', '辶・廴・走', '囗・門', '火・灬'].includes(q.radical.group));
const P3_S4 = idsByFilter((q) => q.slots.length === 3);

// どのステージにも入っていない取りこぼしIDを確実に終ノ巻へ追加して全300問カバーを保証
const coveredSet = new Set([
  ...P1_S1, ...P1_S2, ...P1_S3, ...P1_S4,
  ...P2_S1, ...P2_S2, ...P2_S3, ...P2_S4,
  ...P3_S1, ...P3_S2, ...P3_S3, ...P3_S4,
]);
const uncoveredIds = KANJI_QUESTIONS.map((q) => q.id).filter((id) => !coveredSet.has(id));
const P3_S4_FULL = Array.from(new Set([...P3_S4, ...uncoveredIds]));

/**
 * 全12ステージ（3部構成：第1部 基礎構造 / 第2部 小5重要 / 第3部 小6・総仕上げ）
 * すべて最初から挑戦可能。各ステージのプールから未登録・にがて漢字を優先選出。
 */
export const STAGES: StageDefinition[] = [
  // ===== 第1部：基礎構造（小3〜4・漢検5級の土台） =====
  {
    id: 'stage-1',
    part: 1,
    partLabel: '第1部：基礎構造',
    numeral: '壱',
    title: 'へん・つくりの道',
    subtitle: '基本の左右・上下パーツで腕ならし',
    themeColor: 'from-emerald-500 to-cyan-500',
    accentColor: '#34d399',
    questionPool: P1_S1,
    bossPool: P1_S1,
    enemies: makeEnemies([
      ['提灯こぞう', 'lantern', 60, 8800, 12],
      ['墨ぎつね', 'fox', 65, 8600, 12],
      ['古書ゴーレム', 'golem', 70, 8400, 13],
    ]),
    boss: { name: '筆頭からくり侍', monster: 'samurai', maxHp: 170, attackIntervalMs: 8200, attackDamage: 15, questionsCount: 3 },
  },
  {
    id: 'stage-2',
    part: 1,
    partLabel: '第1部：基礎構造',
    numeral: '弐',
    title: 'たれ・にょうの谷',
    subtitle: '歴・原・度・道・建を見きわめろ',
    themeColor: 'from-cyan-500 to-blue-500',
    accentColor: '#22d3ee',
    questionPool: P1_S2,
    bossPool: P1_S2.filter((id) => ['q001', 'q002', 'q004', 'q005', 'q016', 'q017'].includes(id)).length >= 3
      ? P1_S2.filter((id) => ['q001', 'q002', 'q004', 'q005', 'q016', 'q017'].includes(id))
      : P1_S2,
    enemies: makeEnemies([
      ['迷いの提灯', 'lantern', 65, 8400, 12],
      ['道しるべ狐', 'fox', 70, 8200, 13],
      ['石垣ゴーレム', 'golem', 70, 8200, 13],
    ]),
    boss: { name: 'がけ守りの鬼', monster: 'oni', maxHp: 185, attackIntervalMs: 8000, attackDamage: 16, questionsCount: 3 },
  },
  {
    id: 'stage-3',
    part: 1,
    partLabel: '第1部：基礎構造',
    numeral: '参',
    title: 'かまえの城門',
    subtitle: '国・問・間・聞・園・閉を攻略せよ',
    themeColor: 'from-amber-500 to-orange-500',
    accentColor: '#f59e0b',
    questionPool: P1_S3,
    bossPool: P1_S3,
    enemies: makeEnemies([
      ['門番こぞう', 'lantern', 65, 8400, 12],
      ['鍵まもり狐', 'fox', 70, 8200, 13],
      ['石門ゴーレム', 'golem', 75, 8000, 14],
    ]),
    boss: { name: '城門の般若武者', monster: 'hannya', maxHp: 190, attackIntervalMs: 7800, attackDamage: 16, questionsCount: 3 },
  },
  {
    id: 'stage-4',
    part: 1,
    partLabel: '第1部：基礎構造',
    numeral: '肆',
    title: '三部品の道場',
    subtitle: '想・照・箱・落・語・温の3パーツ！',
    themeColor: 'from-teal-500 to-emerald-500',
    accentColor: '#14b8a6',
    questionPool: P1_S4,
    bossPool: P1_S4,
    enemies: makeEnemies([
      ['三つ目提灯', 'lantern', 70, 8500, 13],
      ['木の葉ぎつね', 'fox', 70, 8400, 13],
      ['竹書ゴーレム', 'golem', 75, 8200, 14],
    ]),
    boss: { name: '三位一体の武者', monster: 'samurai', maxHp: 200, attackIntervalMs: 8000, attackDamage: 16, questionsCount: 3 },
  },

  // ===== 第2部：小5重要漢字 =====
  {
    id: 'stage-5',
    part: 2,
    partLabel: '第2部：小5重要',
    numeral: '伍',
    title: '言・糸・衣の里',
    subtitle: 'ごんべん・いとへん・ころもへん特訓',
    themeColor: 'from-rose-500 to-pink-500',
    accentColor: '#f43f5e',
    questionPool: P2_S1,
    bossPool: P2_S1,
    enemies: makeEnemies([
      ['おしゃべり提灯', 'lantern', 70, 7800, 14],
      ['つむぎ狐', 'fox', 75, 7800, 14],
      ['おりもの侍', 'samurai', 75, 7600, 15],
    ]),
    boss: { name: '巻物の雷鬼', monster: 'oni', maxHp: 210, attackIntervalMs: 7400, attackDamage: 17, questionsCount: 3 },
  },
  {
    id: 'stage-6',
    part: 2,
    partLabel: '第2部：小5重要',
    numeral: '陸',
    title: '人・道・坂の宿場',
    subtitle: 'にんべん・ぎょうにんべん・こざとへん',
    themeColor: 'from-indigo-500 to-violet-500',
    accentColor: '#818cf8',
    questionPool: P2_S2,
    bossPool: P2_S2,
    enemies: makeEnemies([
      ['旅人こぞう', 'lantern', 70, 7800, 14],
      ['かげの狐', 'fox', 75, 7600, 14],
      ['堤まもり侍', 'samurai', 80, 7600, 15],
    ]),
    boss: { name: '双影の般若', monster: 'hannya', maxHp: 215, attackIntervalMs: 7400, attackDamage: 17, questionsCount: 3 },
  },
  {
    id: 'stage-7',
    part: 2,
    partLabel: '第2部：小5重要',
    numeral: '漆',
    title: '水・手・金・稲の街',
    subtitle: '暮らしと産業を支える頻出漢字群',
    themeColor: 'from-sky-500 to-cyan-500',
    accentColor: '#38bdf8',
    questionPool: P2_S3,
    bossPool: P2_S3,
    enemies: makeEnemies([
      ['水車の提灯', 'lantern', 75, 7800, 14],
      ['鍛冶のゴーレム', 'golem', 80, 7600, 15],
      ['黄金ぎつね', 'fox', 80, 7600, 15],
    ]),
    boss: { name: '鉄槌の鬼将', monster: 'oni', maxHp: 220, attackIntervalMs: 7300, attackDamage: 18, questionsCount: 3 },
  },
  {
    id: 'stage-8',
    part: 2,
    partLabel: '第2部：小5重要',
    numeral: '捌',
    title: '小5・構造の砦',
    subtitle: '編・総・綿・測・謝・術・衛の決戦！',
    themeColor: 'from-amber-400 to-rose-500',
    accentColor: '#fbbf24',
    questionPool: P2_S4,
    bossPool: P2_S4,
    enemies: makeEnemies([
      ['からくり忍者', 'samurai', 80, 7600, 15],
      ['三層ゴーレム', 'golem', 80, 7600, 15],
      ['幻惑の妖狐', 'fox', 85, 7500, 16],
    ]),
    boss: { name: '五ノ巻・覇王侍', monster: 'shogun', maxHp: 235, attackIntervalMs: 7200, attackDamage: 18, questionsCount: 3 },
  },

  // ===== 第3部：小6・漢検5級総仕上げ =====
  {
    id: 'stage-9',
    part: 3,
    partLabel: '第3部：小6・総仕上げ',
    numeral: '玖',
    title: '同音異義語の迷宮',
    subtitle: '製/制・復/複・保/補・確/拡・証/賞/照',
    themeColor: 'from-violet-500 to-fuchsia-500',
    accentColor: '#c084fc',
    questionPool: P3_S1,
    bossPool: P3_S1,
    enemies: makeEnemies([
      ['まやかし提灯', 'lantern', 80, 7400, 15],
      ['鏡うつし狐', 'fox', 80, 7400, 15],
      ['双子ゴーレム', 'golem', 85, 7300, 16],
      ['言葉の侍', 'samurai', 85, 7200, 16],
    ]),
    boss: { name: '双面の幻影鬼', monster: 'oni', maxHp: 240, attackIntervalMs: 7000, attackDamage: 18, questionsCount: 3 },
  },
  {
    id: 'stage-10',
    part: 3,
    partLabel: '第3部：小6・総仕上げ',
    numeral: '拾',
    title: 'かんむり・大貝の峰',
    subtitle: '雨・竹・艹・宀・罒・頁を完全制覇',
    themeColor: 'from-blue-500 to-indigo-600',
    accentColor: '#60a5fa',
    questionPool: P3_S2,
    bossPool: P3_S2,
    enemies: makeEnemies([
      ['雨雲こぞう', 'lantern', 80, 7400, 15],
      ['霜ふり狐', 'fox', 85, 7300, 16],
      ['竹林ゴーレム', 'golem', 85, 7200, 16],
    ]),
    boss: { name: '雷雲の般若王', monster: 'hannya', maxHp: 245, attackIntervalMs: 7000, attackDamage: 18, questionsCount: 3 },
  },
  {
    id: 'stage-11',
    part: 3,
    partLabel: '第3部：小6・総仕上げ',
    numeral: '拾壱',
    title: '卒業漢字の試練',
    subtitle: '小6配当の重要漢字で最終特訓！',
    themeColor: 'from-rose-600 to-amber-500',
    accentColor: '#fb7185',
    questionPool: P3_S3,
    bossPool: P3_S3,
    enemies: makeEnemies([
      ['近衛からくり侍', 'samurai', 85, 7200, 16],
      ['守護の雷鬼', 'oni', 85, 7200, 16],
      ['駿馬の妖狐', 'fox', 85, 7100, 16],
      ['岩山のゴーレム', 'golem', 90, 7100, 17],
    ]),
    boss: { name: '試練の赤鬼大将', monster: 'oni', maxHp: 260, attackIntervalMs: 6800, attackDamage: 19, questionsCount: 3 },
  },
  {
    id: 'stage-12',
    part: 3,
    partLabel: '第3部：小6・総仕上げ',
    numeral: '終',
    title: '漢字大将軍の城',
    subtitle: '3パーツ難関＆全構造の最終決戦！',
    themeColor: 'from-amber-400 via-rose-500 to-violet-600',
    accentColor: '#fcd34d',
    questionPool: P3_S4_FULL,
    bossPool: P3_S4_FULL,
    enemies: makeEnemies([
      ['右大臣・侍', 'samurai', 90, 7000, 16],
      ['左大臣・般若', 'hannya', 90, 7000, 17],
      ['墨炎ゴーレム', 'golem', 95, 6900, 17],
      ['妖狐・九尾影', 'fox', 95, 6900, 17],
    ]),
    boss: { name: '漢字大将軍・墨王', monster: 'shogun', maxHp: 300, attackIntervalMs: 6500, attackDamage: 20, questionsCount: 3 },
  },
];

export const STAGE_MAP: Record<string, StageDefinition> = Object.fromEntries(
  STAGES.map((s) => [s.id, s]),
);

export const STAGE_PARTS: Array<{ part: 1 | 2 | 3; label: string; desc: string }> = [
  { part: 1, label: '第1部：基礎構造', desc: '小3〜4・全10レイアウト入門' },
  { part: 2, label: '第2部：小5重要', desc: '偏・旁・熟語・3パーツ応用' },
  { part: 3, label: '第3部：小6・総仕上げ', desc: '同音異義語・難関漢字決戦' },
];
