import type { HighlightRange, Segment } from '../types';
import { generateSoftColor } from './color';
import { findAllOccurrences, findTextMatches } from './text';

/**
 * 对同一文本的高亮区间做去重：仅保留按照起点排序后相互不重叠的区间。
 */
export const filterHighlightOverlaps = (ranges: HighlightRange[]) => {
  if (!ranges.length) {
    return [];
  }
  const sorted = [...ranges].sort((a, b) => {
    if (a.start === b.start) {
      return a.end - b.end;
    }
    return a.start - b.start;
  });
  const result: HighlightRange[] = [];
  sorted.forEach((range) => {
    const last = result[result.length - 1];
    if (!last || range.start >= last.end) {
      result.push(range);
    }
  });
  return result;
};

/**
 * 将高亮范围转换为便于渲染的片段列表，保证不同区间交替输出。
 */
type RangeWithOccurrence = HighlightRange & { occurrenceIndex?: number };

export const buildSegments = (
  text: string,
  ranges: RangeWithOccurrence[],
  keyPrefix: string,
): Segment[] => {
  const sortedRanges = [...ranges].sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let cursor = 0;

  sortedRanges.forEach((range, index) => {
    if (cursor < range.start) {
      segments.push({
        id: `${keyPrefix}-plain-${index}-${cursor}`,
        text: text.slice(cursor, range.start),
        highlight: false,
      });
    }

    segments.push({
      id: `${keyPrefix}-highlight-${index}-${range.start}`,
      text: text.slice(range.start, range.end),
      highlight: true,
      color: range.color,
      matchId: range.matchId,
      occurrenceIndex: range.occurrenceIndex,
    });

    cursor = range.end;
  });

  if (cursor < text.length) {
    segments.push({
      id: `${keyPrefix}-plain-final-${cursor}`,
      text: text.slice(cursor),
      highlight: false,
    });
  }

  return segments;
};

/**
 * 生成长文本模式下的高亮范围：
 * - 先根据阈值筛选匹配
 * - 为每个匹配生成独立颜色/分组
 */
export const getTextHighlightRanges = (
  origin: string,
  target: string,
  minLength: number,
): { originRanges: HighlightRange[]; targetRanges: HighlightRange[] } => {
  const matches = findTextMatches(origin, target, minLength);

  const originRanges: HighlightRange[] = [];
  const targetRanges: HighlightRange[] = [];
  const textGroups = new Map<string, { matchId: string; color: string }>();

  matches.forEach((match) => {
    const textContent = match.text;
    if (!textContent.trim()) {
      return;
    }
    if (!textGroups.has(textContent)) {
      const groupIndex = textGroups.size;
      textGroups.set(textContent, {
        matchId: `text-${groupIndex}`,
        color: generateSoftColor(groupIndex),
      });
    }
  });

  textGroups.forEach(({ matchId, color }, textContent) => {
    const originOccurrences = findAllOccurrences(origin, textContent);
    originOccurrences.forEach((start) => {
      originRanges.push({
        start,
        end: start + textContent.length,
        matchId,
        color,
      });
    });

    const targetOccurrences = findAllOccurrences(target, textContent);
    targetOccurrences.forEach((start) => {
      targetRanges.push({
        start,
        end: start + textContent.length,
        matchId,
        color,
      });
    });
  });

  return {
    originRanges: filterHighlightOverlaps(originRanges),
    targetRanges: filterHighlightOverlaps(targetRanges),
  };
};

