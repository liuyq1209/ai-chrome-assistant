import type { HighlightRange } from '../types';
import { generateSoftColor } from './color';
import { filterHighlightOverlaps } from './highlight';

/**
 * 数字（或日期时间）在文本中的一次出现，用于做多对多高亮。
 */
type NumberOccurrence = {
  /** 原始文本（已转换为半角后保留原貌） */
  value: string;
  /** 在原文中的起始下标（包含） */
  start: number;
  /** 在原文中的结束下标（不包含） */
  end: number;
  /** 归一化后的字符串（保留正负号） */
  normalized: string;
  /** 去掉正负号后的绝对值字符串，用于多对多匹配 */
  magnitude: string;
  /** 是否属于日期/时间类字段，日期会直接按全文匹配 */
  isDateOrTime: boolean;
  /** 数值符号（无符号视为正） */
  sign: 'positive' | 'negative';
  /** 是否由负数派生出的正数虚拟匹配 */
  isVirtual?: boolean;
};

type SignedNumberGroup = {
  positive: NumberOccurrence[];
  negative: NumberOccurrence[];
  orderIndex: number;
};

/**
 * 统一匹配数字、日期、时间、百分比等结构的正则表达式。
 */
const numberPattern =
  /\d{4}[年/-]\d{1,2}[月/-]\d{1,2}[日号]?(?:[T\s]\d{1,2}[:：]\d{2}(?::\d{2})?)?|\d{1,2}[月/-]\d{1,2}[日号]?|\d{1,2}[:：]\d{2}(?::\d{2})?|[+-]?\d+(?:[.,]\d+)*(?:%|％|‰|‱)?/g;

/** 区分日期/时间的更精确正则，避免误判负数。 */
const fullDateTimePattern =
  /^\d{4}[年/-]\d{1,2}[月/-]\d{1,2}(?:[日号])?(?:[T\s]\d{1,2}[:：]\d{2}(?::\d{2})?)?$/;
const monthDayPattern = /^\d{1,2}[月/-]\d{1,2}[日号]?$/;
const timePattern = /^\d{1,2}[:：]\d{2}(?::\d{2})?$/;

/**
 * 将全角符号转换为半角，确保后续归一化处理的稳定性。
 */
const toHalfWidth = (value: string) =>
  value.replace(/[！-～]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0));

/**
 * 将正则捕获到的数值归一化：
 * - 统一半角符号
 * - 提取正负号、绝对值
 * - 对日期时间直接使用原文
 */
const normalizeNumericValue = (match: RegExpExecArray): NumberOccurrence => {
  const rawValue = match[0];
  const start = match.index;
  const end = match.index + rawValue.length;

  const halfWidthValue = toHalfWidth(rawValue);

  const isDateOrTime =
    fullDateTimePattern.test(halfWidthValue) ||
    monthDayPattern.test(halfWidthValue) ||
    timePattern.test(halfWidthValue);
  if (isDateOrTime) {
    const normalizedValue = halfWidthValue.replace(/\s+/g, '');
    return {
      value: halfWidthValue,
      start,
      end,
      normalized: normalizedValue,
      magnitude: normalizedValue,
      isDateOrTime,
      sign: 'positive',
      isVirtual: false,
    };
  }

  let normalized = halfWidthValue
    .replace(/[﹣－‐‑‒–—−]/g, '-')
    .replace(/[﹢＋]/g, '+')
    .replace(/[％]/g, '%')
    .replace(/[，]/g, ',')
    .replace(/[：]/g, ':');

  normalized = normalized.replace(/[０-９]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0xff10 + 48),
  );

  normalized = normalized.replace(/\s+/g, '');

  const hasSign = /^[+-]/.test(normalized);
  const signChar = hasSign ? normalized[0] : '';
  const body = hasSign ? normalized.slice(1) : normalized;
  const compactBody = body.replace(/,/g, '');
  const finalNormalized = `${signChar}${compactBody}`;
  const magnitude = compactBody;
  const sign: 'positive' | 'negative' = finalNormalized.startsWith('-') ? 'negative' : 'positive';

  return {
    value: halfWidthValue,
    start,
    end,
    normalized: finalNormalized,
    magnitude,
    isDateOrTime,
    sign,
    isVirtual: false,
  };
};

/**
 * 扫描文本中的所有数字/日期时间，统一调用 normalizeNumericValue 做归一化。
 */
const extractNumberOccurrences = (text: string) => {
  const results: NumberOccurrence[] = [];
  numberPattern.lastIndex = 0;
  let match: RegExpExecArray | null = null;
  while ((match = numberPattern.exec(text)) !== null) {
    const occurrence = normalizeNumericValue(match);
    results.push(occurrence);

    if (
      !occurrence.isDateOrTime &&
      occurrence.sign === 'negative' &&
      occurrence.value.startsWith('-')
    ) {
      const absoluteStart = occurrence.start + 1;
      const absoluteValue = text.slice(absoluteStart, occurrence.end);
      const positiveNormalized = occurrence.normalized.replace(/^-/, '');
      results.push({
        value: absoluteValue,
        start: absoluteStart,
        end: occurrence.end,
        normalized: positiveNormalized.startsWith('+')
          ? positiveNormalized
          : `+${positiveNormalized}`,
        magnitude: occurrence.magnitude,
        isDateOrTime: false,
        sign: 'positive',
        isVirtual: true,
      });
    }
  }
  return results;
};

/**
 * 将 occurrence 按绝对值 magnitude 写入对应的正负分组。
 * 在首次写入时创建容器，并维护最早出现的位置用于排序。
 */
const appendToSignedGroup = (
  groups: Map<string, SignedNumberGroup>,
  key: string,
  occurrence: NumberOccurrence,
) => {
  if (!groups.has(key)) {
    groups.set(key, {
      positive: [],
      negative: [],
      orderIndex: occurrence.start,
    });
  }
  const group = groups.get(key)!;
  if (occurrence.sign === 'negative') {
    group.negative.push(occurrence);
  } else {
    group.positive.push(occurrence);
  }
  if (occurrence.start < group.orderIndex) {
    group.orderIndex = occurrence.start;
  }
};

/**
 * 生成数字模式下的高亮范围：
 * - 归一化两侧所有数字
 * - 以绝对值 magnitude 作为 key 聚类
 * - 相同数值的所有出现共享一个颜色/分组，实现多对多联动
 */
export const getNumberHighlightRanges = (
  origin: string,
  target: string,
): { originRanges: HighlightRange[]; targetRanges: HighlightRange[] } => {
  const originNumbers = extractNumberOccurrences(origin);
  const targetNumbers = extractNumberOccurrences(target);

  const originGroups = new Map<string, SignedNumberGroup>();
  originNumbers.forEach((occurrence) => {
    appendToSignedGroup(originGroups, occurrence.magnitude, occurrence);
  });

  const targetGroups = new Map<string, SignedNumberGroup>();
  targetNumbers.forEach((occurrence) => {
    appendToSignedGroup(targetGroups, occurrence.magnitude, occurrence);
  });

  const originRanges: HighlightRange[] = [];
  const targetRanges: HighlightRange[] = [];

  type MatchedGroup = {
    origin: SignedNumberGroup;
    target: SignedNumberGroup;
    signs: ('positive' | 'negative')[];
    orderIndex: number;
  };

  const matchedGroups: MatchedGroup[] = Array.from(targetGroups.entries())
    .map(([key, targetGroup]) => {
      const originGroup = originGroups.get(key);
      if (!originGroup) {
        return null;
      }
      const signs: ('positive' | 'negative')[] = [];

      const hasPositiveMatch =
        originGroup.positive.length > 0 &&
        targetGroup.positive.length > 0 &&
        (originGroup.positive.some((item) => !item.isVirtual) ||
          targetGroup.positive.some((item) => !item.isVirtual));
      if (hasPositiveMatch) {
        signs.push('positive');
      }

      const hasNegativeMatch = originGroup.negative.length > 0 && targetGroup.negative.length > 0;
      if (hasNegativeMatch) {
        signs.push('negative');
      }
      if (!signs.length) {
        return null;
      }
      return {
        origin: originGroup,
        target: targetGroup,
        signs,
        orderIndex: targetGroup.orderIndex,
      };
    })
    .filter((group): group is MatchedGroup => Boolean(group))
    .sort((a, b) => a.orderIndex - b.orderIndex);

  matchedGroups.forEach((group, groupIndex) => {
    const baseMatchId = `number-${groupIndex}`;
    const color = generateSoftColor(groupIndex);

    group.signs.forEach((sign) => {
      const matchId =
        group.signs.length > 1
          ? `${baseMatchId}-${sign === 'positive' ? 'pos' : 'neg'}`
          : baseMatchId;
      const originList = sign === 'negative' ? group.origin.negative : group.origin.positive;
      const targetList = sign === 'negative' ? group.target.negative : group.target.positive;

      originList.forEach((item) => {
        originRanges.push({
          start: item.start,
          end: item.end,
          matchId,
          color,
        });
      });

      targetList.forEach((item) => {
        targetRanges.push({
          start: item.start,
          end: item.end,
          matchId,
          color,
        });
      });
    });
  });

  return {
    originRanges: filterHighlightOverlaps(originRanges),
    targetRanges: filterHighlightOverlaps(targetRanges),
  };
};

