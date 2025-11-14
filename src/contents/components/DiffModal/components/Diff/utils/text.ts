import type { Match } from '../types';

/**
 * 计算文本去除所有空白后的长度，用于判断长文本高亮阈值。
 */
export const getNormalizedLength = (value: string) => value.replace(/\s+/g, '').length;

/**
 * 经典的最长公共子串算法，返回匹配长度与在两段文本中的起始位置。
 */
const findLongestCommonSubstring = (a: string, b: string) => {
  if (!a.length || !b.length) {
    return { length: 0, indexA: 0, indexB: 0 };
  }

  const cols = b.length;
  let longestLength = 0;
  let endIndexA = 0;
  let endIndexB = 0;

  let previous = new Array(cols + 1).fill(0);
  let current = new Array(cols + 1).fill(0);

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= cols; j += 1) {
      if (a[i - 1] === b[j - 1]) {
        current[j] = previous[j - 1] + 1;
        if (current[j] > longestLength) {
          longestLength = current[j];
          endIndexA = i;
          endIndexB = j;
        }
      } else {
        current[j] = 0;
      }
    }
    // 复用数组，降低空间复杂度
    [previous, current] = [current, previous];
  }

  return {
    length: longestLength,
    indexA: endIndexA - longestLength,
    indexB: endIndexB - longestLength,
  };
};

/**
 * 递归地收集两段文本之间的所有最长公共子串匹配。
 * 会将当前最长公共子串左右两侧的文本继续拆解，直到无法匹配。
 */
const collectMatches = (
  origin: string,
  target: string,
  minLength: number,
  originOffset = 0,
  targetOffset = 0,
): Match[] => {
  const longest = findLongestCommonSubstring(origin, target);
  if (!longest.length) {
    return [];
  }

  const { length, indexA, indexB } = longest;
  const matchedText = origin.slice(indexA, indexA + length);
  const normalizedLength = getNormalizedLength(matchedText);

  const matches: Match[] = [];

  if (normalizedLength >= minLength) {
    matches.push({
      origin: {
        start: originOffset + indexA,
        end: originOffset + indexA + length,
      },
      target: {
        start: targetOffset + indexB,
        end: targetOffset + indexB + length,
      },
      text: matchedText,
    });
  }

  const leftMatches = collectMatches(
    origin.slice(0, indexA),
    target.slice(0, indexB),
    minLength,
    originOffset,
    targetOffset,
  );

  const rightMatches = collectMatches(
    origin.slice(indexA + length),
    target.slice(indexB + length),
    minLength,
    originOffset + indexA + length,
    targetOffset + indexB + length,
  );

  return [...leftMatches, ...matches, ...rightMatches];
};

/**
 * 基于最长公共子串集合，返回排序后的匹配列表，供长文本模式使用。
 */
export const findTextMatches = (
  origin: string,
  target: string,
  minLength: number,
): Match[] => {
  const baseMatches = collectMatches(origin, target, minLength);
  return baseMatches.sort((a, b) => a.origin.start - b.origin.start);
};

/**
 * 查找子串在文本中的所有出现位置（非重叠）。
 * 通过固定步长为 `needle.length`，避免出现重叠匹配导致的无限循环。
 */
export const findAllOccurrences = (haystack: string, needle: string) => {
  if (!needle.length) {
    return [];
  }
  const positions: number[] = [];
  let index = 0;
  const step = Math.max(needle.length, 1);
  while (index <= haystack.length - needle.length) {
    const found = haystack.indexOf(needle, index);
    if (found === -1) {
      break;
    }
    positions.push(found);
    index = found + step;
  }
  return positions;
};

