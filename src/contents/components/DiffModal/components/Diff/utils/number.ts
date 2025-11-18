import type { HighlightRange } from '../types';
import { generateSoftColor } from './color';
import { filterHighlightOverlaps } from './highlight';

/**
 * 数字（或日期时间）在文本中的一次出现，用于做多对多高亮。
 */
type NumberOccurrence = {
  /** 原始文本（已转换为半角后保留原貌） */
  value: string;
  /** 在右侧文本（检索结果或召回信息）中的起始下标（包含） */
  start: number;
  /** 在右侧文本（检索结果或召回信息）中的结束下标（不包含） */
  end: number;
  /** 归一化后的字符串（用于匹配，只做基本的全角转半角和空格处理） */
  normalized: string;
};

/**
 * 统一匹配数字、日期、时间、百分比等结构的正则表达式。
 */
const numberPattern =
  /\d{4}[年/-]\d{1,2}[月/-]\d{1,2}[日号]?(?:[T\s]\d{1,2}[:：]\d{2}(?::\d{2})?)?|\d{1,2}[月/-]\d{1,2}[日号]?|\d{1,2}[:：]\d{2}(?::\d{2})?|[+-]?\d+(?:[.,]\d+)*(?:%|％|‰|‱)?/g;

/**
 * 将全角符号转换为半角，确保后续归一化处理的稳定性。
 */
const toHalfWidth = (value: string) =>
  value.replace(/[！-～]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0));

/**
 * 将正则捕获到的数值归一化：
 * - 统一半角符号（全角转半角）
 * - 统一空格（移除多余空格）
 * - 保持原始格式（不统一千分位、百分比等）
 */
const normalizeNumericValue = (match: RegExpExecArray): NumberOccurrence => {
  const rawValue = match[0];
  const start = match.index;
  const end = match.index + rawValue.length;

  const halfWidthValue = toHalfWidth(rawValue);

  // 统一全角符号为半角
  let normalized = halfWidthValue
    .replace(/[﹣－‐‑‒–—−]/g, '-')
    .replace(/[﹢＋]/g, '+')
    .replace(/[％]/g, '%')
    .replace(/[，]/g, ',')
    .replace(/[：]/g, ':');

  // 统一全角数字为半角
  normalized = normalized.replace(/[０-９]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0xff10 + 48),
  );

  // 移除多余空格
  normalized = normalized.replace(/\s+/g, '');

  return {
    value: halfWidthValue,
    start,
    end,
    normalized,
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
  }
  return results;
};

/**
 * 检查两个范围是否重叠
 */
const isOverlapping = (range1: { start: number; end: number }, range2: { start: number; end: number }): boolean => {
  return range1.start < range2.end && range2.start < range1.end;
};

/**
 * 在文本中查找与指定数字匹配的所有出现位置，排除已占用的位置
 * 直接使用归一化后的字符串进行完全匹配
 */
const findMatchingOccurrences = (
  searchText: string,
  polishedOutputOccurrence: NumberOccurrence,
  excludedRanges: Array<{ start: number; end: number }> = [],
): NumberOccurrence[] => {
  const searchNumbers = extractNumberOccurrences(searchText);
  const matches: NumberOccurrence[] = [];

  for (const searchOccurrence of searchNumbers) {
    // 检查是否与已占用的位置重叠
    const isExcluded = excludedRanges.some((excluded) =>
      isOverlapping(excluded, { start: searchOccurrence.start, end: searchOccurrence.end }),
    );
    if (isExcluded) {
      continue;
    }

    // 直接比较归一化后的字符串
    if (searchOccurrence.normalized === polishedOutputOccurrence.normalized) {
      matches.push(searchOccurrence);
    }
  }

  return matches;
};

/**
 * 生成数字模式下的高亮范围：
 * 1. 先从润色出话（polishedOutput）中提取所有数字（包含格式化后的日期和数字，处理小数、负数和百分比）
 * 2. 按长度排序，优先处理更长的数字（避免重叠时短数字覆盖长数字）
 * 3. 然后在来源文本（sourceText）中查找是否有对应值
 * 4. 如果找到匹配，则高亮显示来源文本和润色出话中所有相同的数字
 */
export const getNumberHighlightRanges = (
  sourceText: string,
  polishedOutput: string,
): { sourceTextRanges: HighlightRange[]; polishedOutputRanges: HighlightRange[] } => {
  // 步骤1：从润色出话中提取所有数字
  let polishedOutputNumbers = extractNumberOccurrences(polishedOutput);

  // 步骤2：按长度排序（从长到短），优先处理更长的数字
  polishedOutputNumbers = polishedOutputNumbers.sort((a, b) => {
    const lengthA = a.end - a.start;
    const lengthB = b.end - b.start;
    return lengthB - lengthA; // 降序排列
  });

  const sourceTextRanges: HighlightRange[] = [];
  const polishedOutputRanges: HighlightRange[] = [];
  
  // 跟踪已占用的位置，避免重叠
  const usedSourceTextRanges: Array<{ start: number; end: number }> = [];
  const usedPolishedOutputRanges: Array<{ start: number; end: number }> = [];

  // 步骤3：对每个润色出话中的数字，在来源文本中查找匹配
  polishedOutputNumbers.forEach((polishedOutputOccurrence, index) => {
    // 检查润色出话中的位置是否已被占用
    const isPolishedOutputUsed = usedPolishedOutputRanges.some((used) =>
      isOverlapping(used, { start: polishedOutputOccurrence.start, end: polishedOutputOccurrence.end }),
    );
    if (isPolishedOutputUsed) {
      return; // 跳过已被更长的数字占用的位置
    }

    // 在来源文本中查找匹配，排除已占用的位置
    const sourceTextMatches = findMatchingOccurrences(sourceText, polishedOutputOccurrence, usedSourceTextRanges);

    // 如果找到匹配，则生成高亮范围
    if (sourceTextMatches.length > 0) {
      const matchId = `number-${index}`;
      const color = generateSoftColor(index);

      // 高亮来源文本中所有匹配的位置
      sourceTextMatches.forEach((match) => {
        sourceTextRanges.push({
          start: match.start,
          end: match.end,
          matchId,
          color,
        });
        // 记录已占用的位置
        usedSourceTextRanges.push({ start: match.start, end: match.end });
      });

      // 在润色出话中查找所有相同的数字（包括当前这个），排除已占用的位置
      const polishedOutputMatches = findMatchingOccurrences(polishedOutput, polishedOutputOccurrence, usedPolishedOutputRanges);
      
      // 高亮润色出话中所有匹配的位置
      polishedOutputMatches.forEach((match) => {
        polishedOutputRanges.push({
          start: match.start,
          end: match.end,
          matchId,
          color,
        });
        // 记录已占用的位置
        usedPolishedOutputRanges.push({ start: match.start, end: match.end });
      });
    }
  });

  return {
    sourceTextRanges: filterHighlightOverlaps(sourceTextRanges),
    polishedOutputRanges: filterHighlightOverlaps(polishedOutputRanges),
  };
};

