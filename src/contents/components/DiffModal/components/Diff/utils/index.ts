// Diff 工具函数出口，统一聚合颜色、高亮与数值匹配的辅助方法。
export { generateSoftColor, lightenHighlightColor } from './color';
export { buildSegments, getTextHighlightRanges, filterHighlightOverlaps } from './highlight';
export { getNumberHighlightRanges } from './number';
export {
  getOccurrenceKey,
  buildSourceTextOccurrenceIndexMap,
  buildOccurrenceSummary,
} from './occurrence';
