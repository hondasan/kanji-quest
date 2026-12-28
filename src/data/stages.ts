import type { StageDefinition } from '../types/game';

/**
 * 全6ステージ定義（最初からすべて挑戦可能）
 */
export const STAGES: StageDefinition[] = [
  {
    id: 'stage-1',
    numeral: '壱',
    title: 'へん・つくりの道',
    subtitle: '基本の左右パーツで腕ならし',
    themeColor: 'from-rose-500 to-amber-500',
    accentColor: '#f43f5e',
    enemies: [
      { name: '提灯こぞう', monster: 'lantern', maxHp: 60, attackIntervalMs: 8500, attackDamage: 12, questionId: 'q04' }, // 保
      { name: '墨ぎつね', monster: 'fox', maxHp: 65, attackIntervalMs: 8500, attackDamage: 12, questionId: 'q09' }, // 演
      { name: '古書ゴーレム', monster: 'golem', maxHp: 70, attackIntervalMs: 8000, attackDamage: 14, questionId: 'q10' }, // 証
    ],
    boss: {
      name: '筆頭からくり武者',
      monster: 'samurai',
      maxHp: 170,
      attackIntervalMs: 8000,
      attackDamage: 16,
      questionIds: ['q12', 'q16', 'q20'], // 効・際・統
    },
  },
  {
    id: 'stage-2',
    numeral: '弐',
    title: 'かんむり・あしの谷',
    subtitle: '上下に積み上げて合体させろ',
    themeColor: 'from-amber-500 to-emerald-500',
    accentColor: '#f59e0b',
    enemies: [
      { name: '提灯おやじ', monster: 'lantern', maxHp: 65, attackIntervalMs: 8000, attackDamage: 13, questionId: 'q27' }, // 賞
      { name: '炎の灯狐', monster: 'fox', maxHp: 70, attackIntervalMs: 8000, attackDamage: 13, questionId: 'q28' }, // 照
      { name: '岩書ゴーレム', monster: 'golem', maxHp: 75, attackIntervalMs: 7800, attackDamage: 14, questionId: 'q30' }, // 案
    ],
    boss: {
      name: '雷太鼓の鬼',
      monster: 'oni',
      maxHp: 190,
      attackIntervalMs: 7500,
      attackDamage: 17,
      questionIds: ['q25', 'q26', 'q31'], // 製・導・禁
    },
  },
  {
    id: 'stage-3',
    numeral: '参',
    title: 'たれ・にょう・かまえの砦',
    subtitle: '包みこむ・支える構造を見きわめろ',
    themeColor: 'from-cyan-500 to-indigo-500',
    accentColor: '#22d3ee',
    enemies: [
      { name: '迷いの提灯', monster: 'lantern', maxHp: 70, attackIntervalMs: 8000, attackDamage: 13, questionId: 'q43' }, // 広
      { name: '道しるべ狐', monster: 'fox', maxHp: 70, attackIntervalMs: 7800, attackDamage: 14, questionId: 'q49' }, // 道
      { name: '石門ゴーレム', monster: 'golem', maxHp: 75, attackIntervalMs: 7800, attackDamage: 14, questionId: 'q55' }, // 国
    ],
    boss: {
      name: '城門の般若武者',
      monster: 'hannya',
      maxHp: 195,
      attackIntervalMs: 7500,
      attackDamage: 17,
      questionIds: ['q50', 'q46', 'q57'], // 建・病・園
    },
  },
  {
    id: 'stage-4',
    numeral: '肆',
    title: '同音異義語の迷宮',
    subtitle: '文脈で正しく書き分けろ！',
    themeColor: 'from-violet-500 to-fuchsia-500',
    accentColor: '#a78bfa',
    enemies: [
      { name: 'まやかし狐', monster: 'fox', maxHp: 70, attackIntervalMs: 7800, attackDamage: 14, questionId: 'q02' }, // 復
      { name: 'かさね提灯', monster: 'lantern', maxHp: 70, attackIntervalMs: 7600, attackDamage: 14, questionId: 'q03' }, // 複
      { name: 'おぎない侍', monster: 'samurai', maxHp: 75, attackIntervalMs: 7600, attackDamage: 15, questionId: 'q05' }, // 補
      { name: 'うつし絵ゴーレム', monster: 'golem', maxHp: 75, attackIntervalMs: 7600, attackDamage: 15, questionId: 'q11' }, // 像
    ],
    boss: {
      name: '双面の幻影鬼',
      monster: 'oni',
      maxHp: 210,
      attackIntervalMs: 7200,
      attackDamage: 18,
      questionIds: ['q14', 'q15', 'q01'], // 確・拡・制
    },
  },
  {
    id: 'stage-5',
    numeral: '伍',
    title: '三位一体・熟語の決戦',
    subtitle: '3パーツ漢字と四字熟語に挑め',
    themeColor: 'from-emerald-500 to-cyan-500',
    accentColor: '#34d399',
    enemies: [
      { name: '湖畔の提灯', monster: 'lantern', maxHp: 75, attackIntervalMs: 8000, attackDamage: 14, questionId: 'q36' }, // 湖
      { name: '街かどの侍', monster: 'samurai', maxHp: 75, attackIntervalMs: 7800, attackDamage: 15, questionId: 'q39' }, // 街
      { name: '古木のゴーレム', monster: 'golem', maxHp: 80, attackIntervalMs: 7800, attackDamage: 15, questionId: 'q41' }, // 樹
      { name: 'ことばの狐', monster: 'fox', maxHp: 80, attackIntervalMs: 7500, attackDamage: 15, questionId: 'q22' }, // 論
    ],
    boss: {
      name: '三連撃の般若',
      monster: 'hannya',
      maxHp: 220,
      attackIntervalMs: 7200,
      attackDamage: 18,
      questionIds: ['q37', 'q40', 'q35'], // 謝・衛・測
    },
  },
  {
    id: 'stage-6',
    numeral: '終',
    title: '漢字大将軍の城',
    subtitle: '漢検5級 全構造総力バトル！',
    themeColor: 'from-amber-400 via-rose-500 to-violet-600',
    accentColor: '#fcd34d',
    enemies: [
      { name: '近衛からくり侍', monster: 'samurai', maxHp: 80, attackIntervalMs: 7400, attackDamage: 15, questionId: 'q07' }, // 織
      { name: '守護の雷鬼', monster: 'oni', maxHp: 85, attackIntervalMs: 7400, attackDamage: 16, questionId: 'q08' }, // 護
      { name: '歴史のゴーレム', monster: 'golem', maxHp: 85, attackIntervalMs: 7400, attackDamage: 16, questionId: 'q47' }, // 歴
      { name: '時空の迷狐', monster: 'fox', maxHp: 85, attackIntervalMs: 7200, attackDamage: 16, questionId: 'q53' }, // 適
      { name: '門番の般若', monster: 'hannya', maxHp: 90, attackIntervalMs: 7200, attackDamage: 17, questionId: 'q60' }, // 閉
    ],
    boss: {
      name: '漢字大将軍・墨王',
      monster: 'shogun',
      maxHp: 280,
      attackIntervalMs: 6800,
      attackDamage: 20,
      questionIds: ['q24', 'q18', 'q38'], // 識・雑・術
    },
  },
];

export const STAGE_MAP: Record<string, StageDefinition> = Object.fromEntries(
  STAGES.map((s) => [s.id, s]),
);
