import React from 'react';
import {CalculateMetadataFunction, Composition, Still} from 'remotion';
import {
  CompareTalkCover,
  CompareTalkReel,
  SafeZoneCompareTalk,
} from './CompareTalkReel';
import {
  DailyTalkCover,
  DailyTalkReel,
  SafeZoneDailyTalkDialogue,
  SafeZoneDailyTalkHook,
  SafeZoneDailyTalkScore,
} from './DailyTalkReel';
import {
  DailyCover,
  DailyReel,
  SafeZoneDaily,
  SafeZoneDailyCaution,
  SafeZoneDailyHook,
  resolveDailyAudio,
} from './DailyReel';
import {
  WEEKLY_WARN_MAX_FRAMES,
  dailyTalkTiming,
  dailyTalkTotalFrames,
  dailyTiming,
  dailyTotalFrames,
  probeAudioDuration,
  weeklyTiming,
  weeklyTotalFrames,
} from './timing';
import {CompareTalkReelProps, DailyReelProps, DailyTalkReelProps, FPS, WeeklyReelProps} from './types';
import {
  SafeZoneClosing,
  SafeZoneWeekly,
  SafeZoneWeeklyHook,
  WeeklyCover,
  WeeklyReel,
} from './WeeklyReel';

const dailyMetadata: CalculateMetadataFunction<DailyReelProps> = async ({
  props,
}) => {
  const resolved = resolveDailyAudio(props);
  const probeOrFallback = async (
    file: string | undefined,
    fallback: number | null,
  ) => (file ? ((await probeAudioDuration(file)) ?? fallback) : fallback);

  const [hookSec, reasonSec, cautionSec, questionSec, closingSec] =
    await Promise.all([
      probeOrFallback(resolved.hookAudio, resolved.slots.hookSec),
      probeOrFallback(resolved.reasonAudio, resolved.slots.reasonSec),
      probeOrFallback(resolved.cautionAudio, resolved.slots.cautionSec),
      probeOrFallback(resolved.questionAudio, resolved.slots.questionSec ?? null),
      probeOrFallback(resolved.closingAudio, resolved.slots.closingSec),
    ]);
  const pointSecs =
    resolved.pointAudios.length > 1
      ? await Promise.all(
          resolved.pointAudios.map((audio, i) =>
            probeOrFallback(audio, resolved.slots.pointSecs?.[i] ?? null),
          ),
        )
      : undefined;

  const timing = dailyTiming(
    resolved.hasHook,
    resolved.hasCaution,
    {
      hookSec,
      reasonSec,
      pointSecs,
      cautionSec,
      questionSec,
      closingSec,
    },
    resolved.hasQuestion,
  );
  return {
    durationInFrames: props.durationInFrames ?? dailyTotalFrames(timing),
    props: {...props, _timing: timing},
  };
};

const weeklyMetadata: CalculateMetadataFunction<WeeklyReelProps> = async ({
  props,
}) => {
  const segments = props.narrationSegments ?? [];
  const durations: (number | null)[] = [];
  for (let i = 0; i < props.products.length + 2; i++) {
    if (segments[i]) {
      const probed = await probeAudioDuration(segments[i]);
      durations.push(probed ?? props.segmentDurations?.[i] ?? null);
    } else if (props.segmentDurations?.[i] != null) {
      durations.push(props.segmentDurations[i]);
    } else {
      durations.push(null);
    }
  }
  const timing = weeklyTiming(props.products.length, durations);
  const total = weeklyTotalFrames(timing);
  if (total > WEEKLY_WARN_MAX_FRAMES) {
    console.warn(
      `[WeeklyReel] Computed duration ${(total / FPS).toFixed(1)}s exceeds ${WEEKLY_WARN_MAX_FRAMES / FPS}s advisory threshold.`,
    );
  }
  return {
    durationInFrames: props.durationInFrames ?? total,
    props: {...props, _timing: timing},
  };
};

const sampleProduct: DailyReelProps = {
  category: 'アクションカメラ',
  hook: '3万円以下で夜でもキレイに撮れるアクションカメラは？',
  name1: 'DJI Osmo Action 4',
  name2: 'スタンダードコンボ',
  score: 89,
  price: '28,709',
  illustration: 'sample-illustration.webp',
  reason: '1/1.3型センサーで夕暮れでもノイズ少なめ',
  caution: 'ただし本体バッテリーは標準的。長時間の撮影は予備があると安心',
};

const sampleWeeklyProps: WeeklyReelProps = {
  periodLabel: '11/30〜12/5',
  products: Array.from({length: 5}, (_, i) => ({
    ...sampleProduct,
    rank: i + 1,
  })),
};


const dailyTalkMetadata: CalculateMetadataFunction<DailyTalkReelProps> = async ({
  props,
}) => {
  const probedDialogue = await Promise.all(
    props.dialogue.map(async (turn) => {
      if (turn.audio && !(turn.durationSec && turn.durationSec > 0)) {
        const dur = await probeAudioDuration(turn.audio);
        return dur ? {...turn, durationSec: dur} : turn;
      }
      return turn;
    }),
  );
  let ctaSec = props.ctaDurationSec ?? null;
  if (props.ctaAudio && !(ctaSec && ctaSec > 0)) {
    ctaSec = await probeAudioDuration(props.ctaAudio);
  }
  const timing = dailyTalkTiming(probedDialogue, Boolean(props.ctaAudio), ctaSec);
  return {
    durationInFrames: props.durationInFrames ?? dailyTalkTotalFrames(timing),
    props: {...props, dialogue: probedDialogue, _timing: timing},
  };
};

const sampleDailyTalk: DailyTalkReelProps = {
  category: '水筒・マグボトル',
  name1: 'タイガー魔法瓶 スクリューマグ 500ml',
  name2: 'MMZ-W050（パッキン一体型）',
  score: 92,
  price: '2,980',
  hookHeadline: '水筒のパッキン洗い、まだ手で外してるの！？',
  hookBadge: '食洗機まるごとOKの92点モデル',
  listenerName: '聞き手',
  dialogue: [
    {
      speaker: 'pochi',
      text: '水筒のパッキンを毎回外して洗うの、正直めんどくさくないですか！？',
      pose: 'point',
    },
    {
      speaker: 'listener',
      text: 'めちゃくちゃ面倒！しかも付け忘れてカバンの中で漏れたことあります…',
      boardTitle: '毎日使う水筒の最大の悩み',
      boardValue: 'パッキン洗い＆紛失',
      pose: 'search',
    },
    {
      speaker: 'pochi',
      text: 'そこでこれ！せんとパッキンが一体型だから、外さずそのまま食洗機にポイで完了！',
      boardTitle: 'タイガー独自「らくらくキャップ」',
      boardValue: 'パッキン一体型',
      boardSub: 'パーツは本体とフタの2点だけ・食洗機OK',
      pose: 'point',
      tone: 'emphasis',
    },
    {
      speaker: 'listener',
      text: 'でも500mlって持ち歩くと結構重くないですか？',
      boardTitle: '持ち運びやすさはどう？',
      boardValue: '500mlの重さチェック',
      pose: 'search',
    },
    {
      speaker: 'pochi',
      text: 'なんと約190グラム！スマホ1台分とほぼ同じ軽さ！ただし広口だけど氷は小さめ推奨です。',
      boardTitle: '500mlクラス最軽量級',
      boardValue: '約190g',
      boardSub: '※注意点：直飲み専用・大きめの氷は入りにくい',
      pose: 'check',
      tone: 'caution',
    },
    {
      speaker: 'pochi',
      text: '調査スコアは堂々の92点！比較表と採点内訳はプロフィールのリンクからチェックしてね！',
      pose: 'check',
      tone: 'score',
    },
  ],
  question: '水筒は「軽さ重視」？「洗いやすさ重視」？コメントで教えて！',
};

const compareTalkMetadata: CalculateMetadataFunction<CompareTalkReelProps> = async ({
  props,
}) => {
  const probedDialogue = await Promise.all(
    props.dialogue.map(async (turn) => {
      if (turn.audio && !(turn.durationSec && turn.durationSec > 0)) {
        const dur = await probeAudioDuration(turn.audio);
        return dur ? {...turn, durationSec: dur} : turn;
      }
      return turn;
    }),
  );
  let ctaSec = props.ctaDurationSec ?? null;
  if (props.ctaAudio && !(ctaSec && ctaSec > 0)) {
    ctaSec = await probeAudioDuration(props.ctaAudio);
  }
  const timing = dailyTalkTiming(probedDialogue, Boolean(props.ctaAudio), ctaSec);
  return {
    durationInFrames: props.durationInFrames ?? dailyTalkTotalFrames(timing),
    props: {...props, dialogue: probedDialogue, _timing: timing},
  };
};

const sampleCompareTalk: CompareTalkReelProps = {
  category: 'ワイヤレスイヤホン',
  headline: '人気2モデル、結局どっちが買い？',
  badge: '2商品ガチ比較',
  coverCategoryLabel: 'ワイヤレスイヤホン',
  coverIcon: 'earbuds',
  coverKeyword: '失敗しない違いを30秒で整理！',
  coverIntro: true,
  items: [
    {
      id: 'a',
      badge: 'バランス重視',
      name1: 'Anker Soundcore Liberty 5',
      name2: 'LDAC・マルチポイント対応',
      score: 86,
      price: '14,990',
      point: '最大48時間再生と強力ノイキャン',
      caution: 'aptX Adaptive系は非対応',
    },
    {
      id: 'b',
      badge: 'コンパクト派',
      name1: 'Sony WF-C710N',
      name2: '軽量設計・自然外音取り込み',
      score: 84,
      price: '16,500',
      point: '軽い着け心地と通話の聞きやすさ',
      caution: 'ワイヤレス充電は非対応',
    },
  ],
  dialogue: [
    {
      speaker: 'pochi',
      text: '人気の完全ワイヤレスイヤホン2機種、結局どっちがいいかスコアで白黒つけます！',
      focus: 'all',
      pose: 'point',
    },
    {
      speaker: 'pochi',
      text: 'まずはAnker！最大の強みはロングバッテリーとノイキャン性能！',
      focus: 'a',
      highlightLabel: 'ここが強い',
      highlightValue: '最大48時間再生',
      highlightSub: 'LDAC対応・通勤や長旅でも充電切れしにくい',
      pose: 'point',
      popup: '最大48時間！',
    },
    {
      speaker: 'pochi',
      text: 'ただし注意点！高音質のLDACには対応してますが、aptX系重視の人は要確認です！',
      focus: 'a',
      highlightLabel: 'ここだけは注意',
      highlightValue: 'aptX系は非対応',
      highlightSub: 'AndroidでaptX目当ての人は購入前に確認',
      tone: 'caution',
      pose: 'check',
      popup: '待って待って！',
    },
    {
      speaker: 'pochi',
      text: '続いてSony！軽くて耳に収まりやすく、自然な外音取り込みが魅力です！',
      focus: 'b',
      highlightLabel: 'ここが強い',
      highlightValue: '軽量＆快適フィット',
      highlightSub: '長時間の作業や通話メインの人にも人気',
      pose: 'point',
    },
    {
      speaker: 'pochi',
      text: '機能てんこ盛りならAnker、軽さと通話重視ならSony！詳しい比較表はプロフィールリンクからチェックしてね！',
      focus: 'verdict',
      tone: 'score',
      pose: 'check',
      popup: 'チェックしてね！',
    },
  ],
  verdictLabel: '迷ったらこの選び方！',
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DailyReel"
      component={DailyReel}
      durationInFrames={459}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
      calculateMetadata={dailyMetadata}
    />
    <Composition
      id="WeeklyReel"
      component={WeeklyReel}
      durationInFrames={900}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={sampleWeeklyProps}
      calculateMetadata={weeklyMetadata}
    />
    <Still
      id="DailyCover"
      component={DailyCover}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
    />
    <Still
      id="WeeklyCover"
      component={WeeklyCover}
      width={1080}
      height={1920}
      defaultProps={sampleWeeklyProps}
    />
    <Still
      id="SafeZoneDaily"
      component={SafeZoneDaily}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
    />
    <Still
      id="SafeZoneDailyHook"
      component={SafeZoneDailyHook}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
    />
    <Still
      id="SafeZoneDailyCaution"
      component={SafeZoneDailyCaution}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
    />
    <Still
      id="SafeZoneWeekly"
      component={SafeZoneWeekly}
      width={1080}
      height={1920}
      defaultProps={sampleWeeklyProps}
    />
    <Still
      id="SafeZoneWeeklyHook"
      component={SafeZoneWeeklyHook}
      width={1080}
      height={1920}
      defaultProps={sampleWeeklyProps}
    />
    <Still
      id="SafeZoneClosing"
      component={SafeZoneClosing}
      width={1080}
      height={1920}
      defaultProps={{}}
    />
    <Composition
      id="DailyTalkReel"
      component={DailyTalkReel}
      durationInFrames={900}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={sampleDailyTalk}
      calculateMetadata={dailyTalkMetadata}
    />
    <Still
      id="DailyTalkCover"
      component={DailyTalkCover}
      width={1080}
      height={1920}
      defaultProps={sampleDailyTalk}
    />
    <Still
      id="SafeZoneDailyTalkHook"
      component={SafeZoneDailyTalkHook}
      width={1080}
      height={1920}
      defaultProps={sampleDailyTalk}
    />
    <Still
      id="SafeZoneDailyTalkDialogue"
      component={SafeZoneDailyTalkDialogue}
      width={1080}
      height={1920}
      defaultProps={sampleDailyTalk}
    />
    <Still
      id="SafeZoneDailyTalkScore"
      component={SafeZoneDailyTalkScore}
      width={1080}
      height={1920}
      defaultProps={sampleDailyTalk}
    />
    <Composition
      id="CompareTalkReel"
      component={CompareTalkReel}
      durationInFrames={900}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={sampleCompareTalk}
      calculateMetadata={compareTalkMetadata}
    />
    <Still
      id="CompareTalkCover"
      component={CompareTalkCover}
      width={1080}
      height={1920}
      defaultProps={sampleCompareTalk}
    />
    <Still
      id="SafeZoneCompareTalk"
      component={SafeZoneCompareTalk}
      width={1080}
      height={1920}
      defaultProps={sampleCompareTalk}
    />
  </>
);
