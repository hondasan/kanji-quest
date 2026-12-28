import { describe, expect, it } from 'vitest';
import { KANJI_QUESTION_MAP, KANJI_QUESTIONS } from '../data/kanjiQuestions';
import { STAGES } from '../data/stages';
import type { KanjiLayout, QuestionType } from '../types/game';
import { getExpectedSlotCount } from '../utils/gameLogic';

// 文部科学省 公式 小学校5年生 配当漢字 全193字
const OFFICIAL_GRADE5 =
  '圧囲移因永営衛易益液演応往桜可仮価河過快解格確額刊幹慣眼紀基寄規喜技義逆久旧救居許境均禁句型経潔件険検限現減故個護効厚耕航鉱構興講告混査再災妻採際在財罪殺雑酸賛士支史志枝師資飼示似識質舎謝授修述術準序招証象賞条状常情織職制性政勢精製税責績接設絶祖素総造像増則測属率損貸態団断築貯張停提程適統堂銅導得毒独任燃能破犯判版比肥非費備評貧布婦武復複仏粉編弁保墓報豊防貿暴脈務夢迷綿輸余容略留領歴';

// 文部科学省 公式 小学校6年生 配当漢字 全191字
const OFFICIAL_GRADE6 =
  '胃異遺域宇映延沿恩我灰拡革閣割株干巻看簡危机揮貴疑吸供胸郷勤筋系敬警劇激穴券絹権憲源厳己呼誤后孝皇紅降鋼刻穀骨困砂座済裁策冊蚕至私姿視詞誌磁射捨尺若樹収宗就衆従縦縮熟純処署諸除承将傷障蒸針仁垂推寸盛聖誠舌宣専泉洗染銭善奏窓創装層操蔵臓存尊退宅担探誕段暖値宙忠著庁頂腸潮賃痛敵展討党糖届難乳認納脳派拝背肺俳班晩否批秘俵腹奮並陛閉片補暮宝訪亡忘棒枚幕密盟模訳郵優預幼欲翌乱卵覧裏律臨朗論';

describe('kanjiQuestions v4 (全450問・小5全193字＆小6全191字完全網羅)', () => {
  it('contains exactly 450 unique questions with zero duplicate ids or kanji', () => {
    expect(KANJI_QUESTIONS.length).toBe(450);

    const idSeen = new Map<string, string>();
    const dupIds: string[] = [];
    const kanjiSeen = new Map<string, string>();
    const dupKanji: string[] = [];

    for (const q of KANJI_QUESTIONS) {
      if (idSeen.has(q.id)) dupIds.push(`${q.id}(${q.kanji} vs ${idSeen.get(q.id)})`);
      idSeen.set(q.id, q.kanji);

      if (kanjiSeen.has(q.kanji)) dupKanji.push(`${q.kanji}(${q.id} vs ${kanjiSeen.get(q.kanji)})`);
      kanjiSeen.set(q.kanji, q.id);
    }

    expect(dupIds, `Duplicate IDs: ${dupIds.join(', ')}`).toEqual([]);
    expect(dupKanji, `Duplicate Kanji: ${dupKanji.join(', ')}`).toEqual([]);
  });

  it('matches official MEXT Grade 5 (193 kanji) and Grade 6 (191 kanji) sets exactly', () => {
    const officialG5 = new Set([...OFFICIAL_GRADE5]);
    const officialG6 = new Set([...OFFICIAL_GRADE6]);
    expect(officialG5.size).toBe(193);
    expect(officialG6.size).toBe(191);

    const actualG5 = new Set(KANJI_QUESTIONS.filter((q) => q.grade === 5).map((q) => q.kanji));
    const actualG6 = new Set(KANJI_QUESTIONS.filter((q) => q.grade === 6).map((q) => q.kanji));

    const missingG5 = [...officialG5].filter((c) => !actualG5.has(c));
    const extraG5 = [...actualG5].filter((c) => !officialG5.has(c));
    const missingG6 = [...officialG6].filter((c) => !actualG6.has(c));
    const extraG6 = [...actualG6].filter((c) => !officialG6.has(c));

    expect(missingG5, `Missing G5: ${missingG5.join('')}`).toEqual([]);
    expect(extraG5, `Extra G5: ${extraG5.join('')}`).toEqual([]);
    expect(missingG6, `Missing G6: ${missingG6.join('')}`).toEqual([]);
    expect(extraG6, `Extra G6: ${extraG6.join('')}`).toEqual([]);
  });

  it('covers all 11 layout types (single + 10 puzzle layouts) and all 3 question types', () => {
    const layouts = new Set<KanjiLayout>(KANJI_QUESTIONS.map((q) => q.layout));
    expect(layouts).toEqual(
      new Set([
        'single',
        'lr',
        'tb',
        'lcr',
        'tare',
        'nyo',
        'kamae',
        'tare_tb',
        'l_tb',
        'lr_b',
        't_lr',
      ]),
    );

    const types = new Set<QuestionType>(KANJI_QUESTIONS.map((q) => q.type));
    expect(types).toEqual(new Set(['context', 'idiom', 'radical']));
  });

  it('has valid slot counts, non-overlapping dummies, prompt blank, and no forbidden simplified parts', () => {
    const forbidden = new Set([
      '戋',
      '僉',
      '寉',
      '戠',
      '肙',
      '制左',
      '杂',
      '𡗗',
      '𤰇',
      '𠬝',
      '𠀠',
      '𠳿',
      '※',
    ]);

    for (const q of KANJI_QUESTIONS) {
      const expectedSlots = getExpectedSlotCount(q.layout);
      expect(q.slots.length, `${q.id} (${q.kanji}) slot count`).toBe(expectedSlots);
      if (q.layout === 'single') {
        expect(q.slots[0], `${q.id} (${q.kanji}) single slot must equal kanji`).toBe(q.kanji);
        expect(q.dummies.length, `${q.id} (${q.kanji}) single needs >=3 dummies`).toBeGreaterThanOrEqual(3);
      } else {
        expect(q.dummies.length, `${q.id} (${q.kanji}) dummy count`).toBeGreaterThanOrEqual(2);
      }

      expect(q.prompt.includes('［ ］'), `${q.id} (${q.kanji}) prompt missing blank`).toBe(true);
      expect(q.prompt.includes('※'), `${q.id} (${q.kanji}) has draft memo in prompt`).toBe(false);
      expect(q.reading.includes('※'), `${q.id} (${q.kanji}) has draft memo in reading`).toBe(false);
      expect(q.etymology.includes('※'), `${q.id} (${q.kanji}) has draft memo in etymology`).toBe(false);
      expect(q.radical.meaning.includes('※'), `${q.id} (${q.kanji}) has draft memo in radical.meaning`).toBe(false);
      if (q.confusable) {
        expect(q.confusable.includes('※'), `${q.id} (${q.kanji}) has draft memo in confusable`).toBe(false);
      }

      const dummySet = new Set(q.dummies);
      expect(dummySet.size, `${q.id} (${q.kanji}) unique dummies`).toBe(q.dummies.length);

      for (const s of q.slots) {
        expect(forbidden.has(s), `${q.id} (${q.kanji}) uses forbidden part "${s}"`).toBe(false);
        expect(dummySet.has(s), `${q.id} (${q.kanji}) dummy overlaps slot "${s}"`).toBe(false);
      }

      expect(q.targetReading.length, `${q.id} (${q.kanji}) targetReading missing`).toBeGreaterThan(0);
      expect(q.radical.name.length).toBeGreaterThan(0);
      expect(q.radical.group.length).toBeGreaterThan(0);
      expect(q.radical.meaning.length).toBeGreaterThan(0);
      expect(q.etymology.length).toBeGreaterThan(0);
    }
  });

  it('decomposes key shinjitai kanji accurately using Japanese SVG glyph parts', () => {
    const cases: Array<[string, KanjiLayout, string[]]> = [
      ['銭', 'lr', ['金', '㦮']],
      ['浅', 'lr', ['氵', '㦮']],
      ['残', 'lr', ['歹', '㦮']],
      ['検', 'lr', ['木', '㑒']],
      ['険', 'lr', ['阝', '㑒']],
      ['確', 'l_tb', ['石', '冖', '隹']],
      ['織', 'lcr', ['糸', '音', '戈']],
      ['歴', 'tare_tb', ['厂', '林', '止']],
      ['均', 'lr', ['土', '匀']],
      ['構', 'lr', ['木', '冓']],
      ['講', 'lr', ['言', '冓']],
      ['復', 'lr', ['彳', '复']],
      ['複', 'lr', ['衤', '复']],
      ['腹', 'lr', ['月', '复']],
    ];

    for (const [kanji, layout, slots] of cases) {
      const q = KANJI_QUESTIONS.find((item) => item.kanji === kanji);
      expect(q, `${kanji} not found`).toBeDefined();
      expect(q?.layout, `${kanji} layout`).toBe(layout);
      expect(q?.slots, `${kanji} slots`).toEqual(slots);
    }
  });

  it('has all 12 stages referencing valid question pools covering all 450 questions', () => {
    expect(STAGES.length).toBe(12);
    const covered = new Set<string>();

    for (const stage of STAGES) {
      expect(stage.questionPool.length, `${stage.id} questionPool`).toBeGreaterThanOrEqual(4);
      expect(stage.bossPool.length, `${stage.id} bossPool`).toBeGreaterThanOrEqual(3);
      for (const id of stage.questionPool) {
        expect(KANJI_QUESTION_MAP[id], `${stage.id} invalid id ${id}`).toBeDefined();
        covered.add(id);
      }
      for (const id of stage.bossPool) {
        expect(KANJI_QUESTION_MAP[id], `${stage.id} invalid boss id ${id}`).toBeDefined();
        covered.add(id);
      }
    }

    expect(covered.size).toBe(450);
  });
});
