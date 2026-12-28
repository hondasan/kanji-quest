import type { BadgeDefinition, PlayerSaveData } from '../types/game';
import { KANJI_QUESTIONS } from './kanjiQuestions';
import { STAGES } from './stages';

export const BADGES: BadgeDefinition[] = [
  { id: 'first-clear', name: '初陣突破', icon: '⚔️', description: 'ソロステージを1つクリアする', color: 'from-amber-400 to-orange-500' },
  { id: 'part1-clear', name: '基礎構造制覇', icon: '🔰', description: '第1部（壱〜肆ノ巻）を全クリア', color: 'from-emerald-400 to-cyan-500' },
  { id: 'part2-clear', name: '小5マスター', icon: '📘', description: '第2部（伍〜捌ノ巻）を全クリア', color: 'from-sky-400 to-indigo-500' },
  { id: 'part3-clear', name: '小6マスター', icon: '📕', description: '第3部（玖〜終ノ巻）を全クリア', color: 'from-rose-400 to-amber-500' },
  { id: 'all-stages', name: '全十二巻制覇', icon: '👑', description: '全12ステージをすべてクリアする', color: 'from-yellow-300 to-rose-500' },
  { id: 'combo-5', name: '五連撃の達人', icon: '🔥', description: '5コンボを達成（炎オーラ解放）', color: 'from-orange-400 to-rose-500' },
  { id: 'combo-10', name: '十連撃の雷神', icon: '⚡', description: '10コンボを達成（雷オーラ解放）', color: 'from-cyan-300 to-yellow-300' },
  { id: 'revenge-hunter', name: 'にがて克服者', icon: '🛡️', description: 'リベンジ敵を3回ノーミス撃破', color: 'from-emerald-400 to-teal-500' },
  { id: 'collector-30', name: '図鑑見習い', icon: '📖', description: '漢字を30字以上登録する', color: 'from-amber-600 to-amber-400' },
  { id: 'collector-100', name: '百字の賢者', icon: '📚', description: '漢字を100字以上登録する', color: 'from-slate-300 to-cyan-300' },
  { id: 'collector-200', name: '二百字の剣豪', icon: '💎', description: '漢字を200字以上登録する', color: 'from-cyan-300 to-violet-400' },
  { id: 'collector-300', name: '漢検5級大博士', icon: '🌟', description: `全${KANJI_QUESTIONS.length}字をすべて図鑑に登録する`, color: 'from-rose-400 via-amber-300 to-cyan-400' },
  { id: 'group-water', name: 'さんずい博士', icon: '💧', description: '「水・氵」グループの漢字を全登録', color: 'from-sky-400 to-blue-600' },
  { id: 'group-word', name: 'ごんべん博士', icon: '💬', description: '「言・ごんべん」グループの漢字を全登録', color: 'from-indigo-400 to-violet-500' },
  { id: 'group-nyo', name: 'にょうの達人', icon: '🧭', description: '「辶・廴・走」グループの漢字を全登録', color: 'from-emerald-400 to-cyan-500' },
  { id: 'endless-10', name: '無限十番勝負', icon: '♾️', description: 'エンドレスで10問連続撃破', color: 'from-violet-400 to-fuchsia-500' },
  { id: 'endless-30', name: '無限三十番勝負', icon: '🐉', description: 'エンドレスで30問連続撃破', color: 'from-amber-300 via-orange-400 to-rose-500' },
  { id: 'p2p-first-win', name: '対人戦の勝者', icon: '🏆', description: 'P2Pふたり対戦で初勝利する', color: 'from-amber-300 to-yellow-500' },
];

function isGroupComplete(save: PlayerSaveData, groupName: string): boolean {
  const members = KANJI_QUESTIONS.filter((q) => q.radical.group === groupName);
  if (members.length === 0) return false;
  return members.every((q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1);
}

function isPartComplete(save: PlayerSaveData, part: 1 | 2 | 3): boolean {
  const stages = STAGES.filter((s) => s.part === part);
  return stages.length > 0 && stages.every((s) => save.stages[s.id]?.cleared);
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
  check('part1-clear', isPartComplete(save, 1));
  check('part2-clear', isPartComplete(save, 2));
  check('part3-clear', isPartComplete(save, 3));
  check('all-stages', clearedStageCount >= STAGES.length);
  check('combo-5', save.maxComboEver >= 5);
  check('combo-10', save.maxComboEver >= 10);
  check('revenge-hunter', save.revengeClearedCount >= 3);
  check('collector-30', collectedCount >= 30);
  check('collector-100', collectedCount >= 100);
  check('collector-200', collectedCount >= 200);
  check('collector-300', collectedCount >= KANJI_QUESTIONS.length);
  check('group-water', isGroupComplete(save, '水・氵'));
  check('group-word', isGroupComplete(save, '言・ごんべん'));
  check('group-nyo', isGroupComplete(save, '辶・廴・走'));
  check('endless-10', save.endlessBestCleared >= 10);
  check('endless-30', save.endlessBestCleared >= 30);
  check('p2p-first-win', save.p2pStats.wins >= 1);

  return newly;
}
