import type { BadgeDefinition, PlayerSaveData } from '../types/game';
import { KANJI_QUESTIONS } from './kanjiQuestions';
import { STAGES } from './stages';

export const BADGES: BadgeDefinition[] = [
  {
    id: 'first-clear',
    name: '初陣突破',
    icon: '⚔️',
    description: 'ソロステージを1つクリアする',
    color: 'from-amber-400 to-orange-500',
  },
  {
    id: 'all-stages',
    name: '全巻制覇',
    icon: '👑',
    description: '全6ステージをすべてクリアする',
    color: 'from-yellow-300 to-rose-500',
  },
  {
    id: 'combo-5',
    name: '五連撃の達人',
    icon: '🔥',
    description: '5コンボを達成する',
    color: 'from-orange-400 to-rose-500',
  },
  {
    id: 'combo-10',
    name: '十連撃の剣豪',
    icon: '⚡',
    description: '10コンボを達成する',
    color: 'from-cyan-300 to-blue-500',
  },
  {
    id: 'revenge-hunter',
    name: 'にがて克服者',
    icon: '🛡️',
    description: 'リベンジ敵を3回ノーミス撃破',
    color: 'from-emerald-400 to-teal-500',
  },
  {
    id: 'collector-15',
    name: '図鑑見習い',
    icon: '📖',
    description: '漢字を15字以上登録する',
    color: 'from-amber-600 to-amber-400',
  },
  {
    id: 'collector-30',
    name: '漢字博士（中級）',
    icon: '📘',
    description: '漢字を30字以上登録する',
    color: 'from-slate-300 to-cyan-300',
  },
  {
    id: 'collector-60',
    name: '漢検5級マスター',
    icon: '🌟',
    description: '全60字をすべて図鑑に登録する',
    color: 'from-rose-400 via-amber-300 to-cyan-400',
  },
  {
    id: 'group-water',
    name: 'さんずい博士',
    icon: '💧',
    description: '「水・氵」グループの漢字を全登録',
    color: 'from-sky-400 to-blue-600',
  },
  {
    id: 'group-word',
    name: 'ごんべん博士',
    icon: '💬',
    description: '「言・ごんべん」グループの漢字を全登録',
    color: 'from-indigo-400 to-violet-500',
  },
  {
    id: 'group-nyo',
    name: 'にょうの達人',
    icon: '🧭',
    description: '「辶・廴・走」グループの漢字を全登録',
    color: 'from-emerald-400 to-cyan-500',
  },
  {
    id: 'p2p-first-win',
    name: '対人戦の勝者',
    icon: '🏆',
    description: 'P2Pふたり対戦で初勝利する',
    color: 'from-amber-300 to-yellow-500',
  },
];

function isGroupComplete(save: PlayerSaveData, groupName: string): boolean {
  const members = KANJI_QUESTIONS.filter((q) => q.radical.group === groupName);
  if (members.length === 0) return false;
  return members.every((q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1);
}

/**
 * 現在のセーブデータから条件を満たした新規称号IDを返す
 */
export function evaluateNewBadges(save: PlayerSaveData): string[] {
  const unlocked = new Set(save.unlockedBadges);
  const newly: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      newly.push(id);
    }
  };

  const clearedStageCount = STAGES.filter((s) => save.stages[s.id]?.cleared).length;
  const collectedCount = KANJI_QUESTIONS.filter(
    (q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1,
  ).length;

  check('first-clear', clearedStageCount >= 1);
  check('all-stages', clearedStageCount >= STAGES.length);
  check('combo-5', save.maxComboEver >= 5);
  check('combo-10', save.maxComboEver >= 10);
  check('revenge-hunter', save.revengeClearedCount >= 3);
  check('collector-15', collectedCount >= 15);
  check('collector-30', collectedCount >= 30);
  check('collector-60', collectedCount >= KANJI_QUESTIONS.length);
  check('group-water', isGroupComplete(save, '水・氵'));
  check('group-word', isGroupComplete(save, '言・ごんべん'));
  check('group-nyo', isGroupComplete(save, '辶・廴・走'));
  check('p2p-first-win', save.p2pStats.wins >= 1);

  return newly;
}
