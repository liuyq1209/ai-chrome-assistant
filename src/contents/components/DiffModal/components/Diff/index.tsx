import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

import DiffToolbar from './components/DiffToolbar';
import { collectSelectionRanges, tryAddSelectionGroup } from './utils/free';
import OriginViewer from './components/OriginViewer';
import TargetViewer, {
  type ActiveOccurrence,
  type TargetViewerHandle,
} from './components/TargetViewer';
import { message } from 'antd';
import {
  lightenHighlightColor,
  buildSegments,
  getNumberHighlightRanges,
  getTextHighlightRanges,
} from './utils';
import { composeOriginContent } from './utils/origin';
import useTraceContent from './hooks/useTraceContent';
import type {
  FreeSelectionMode,
  FreeSelectionPayload,
  HighlightMode,
  HighlightRange,
  TextRange,
  SelectionGroup as FreeSelectionGroup,
  TraceData,
} from './types';
import styles from './index.module.less';

/** 为 matchId + 范围组合生成唯一 key，用于 occurrence 映射。 */
const getOccurrenceKey = (matchId: string, start: number, end: number) =>
  `${matchId}-${start}-${end}`;

export interface DiffProps {
  data: TraceData;
}

/**
 * Diff 主组件，汇总原文与目标文的展示，同时负责高亮模式、自由选区以及左右联动逻辑。
 * 页面构成：
 * 1. 工具栏：切换高亮模式、阈值、自由选择子模式。
 * 2. 原文区域：按照 Trace 返回的分块渲染结构化内容。
 * 3. 目标区域：通过 `TargetViewer` 呈现目标文本，并与原文实现交互同步。
 */
const Diff = ({ data }: DiffProps) => {
  /** 长文本高亮的最小匹配长度，默认 12 个字符，且不小于 2 */
  const [minLength, setMinLength] = useState<number>(12);
  /** 当前所处的高亮模式（数字模式 / 文本模式） */
  const [mode, setMode] = useState<HighlightMode>('numbers');
  /** 自由选择模式下的子模式（点选 / 阅读） */
  const [freeMode, setFreeMode] = useState<FreeSelectionMode>('pick');
  /** 自由选择模式下的高亮分组 */
  const [freeGroups, setFreeGroups] = useState<FreeSelectionGroup[]>([]);
  /** 当前选中的高亮分组 id，用于左右联动 */
  const [selectedMatchId, setSelectedMatchId] = useState<string>();
  /** Trace 数据状态 */
  const { originBlocks, targetContent, loading, error } = useTraceContent(data);

  /** 存储原文高亮节点引用，支持滚动与聚焦。 */
  const originHighlightRefs = useRef<Record<string, HTMLElement[]>>({});
  /** 缓存目标区域的操作句柄，用于跨区域聚焦。 */
  const targetViewerRef = useRef<TargetViewerHandle | null>(null);
  /** 记录原文侧循环索引，实现多 occurrence 轮询。 */
  const originCycleIndexRef = useRef<Record<string, number>>({});
  /** 记录目标侧循环索引，实现多 occurrence 轮询。 */
  const targetCycleIndexRef = useRef<Record<string, number>>({});
  /** 跟踪最近一次交互来源（原文/目标），辅助判断是否重置索引。 */
  const lastInteractionSourceRef = useRef<Record<string, 'origin' | 'target'>>(
    {}
  );
  const [originActiveOccurrence, setOriginActiveOccurrence] =
    useState<ActiveOccurrence>();
  const [targetActiveOccurrence, setTargetActiveOccurrence] =
    useState<ActiveOccurrence>();
  /** 自由模式新增高亮后，等待高亮数据同步完成再执行的自动点击任务。 */
  const pendingAutoSelectRef = useRef<ActiveOccurrence | null>(null);

  /** 处理阈值输入框变化（限制最小值为 2） */
  const handleMinLengthChange = useCallback((value: number) => {
    setMinLength(Number.isNaN(value) ? 2 : Math.max(2, value));
  }, []);

  /** 切换高亮模式 */
  const handleModeChange = useCallback((nextMode: HighlightMode) => {
    setMode(nextMode);
    setSelectedMatchId(undefined);
    setOriginActiveOccurrence(undefined);
    setTargetActiveOccurrence(undefined);
  }, []);

  /** 切换自由选择模式下的子模式 */
  const handleFreeModeChange = useCallback((nextMode: FreeSelectionMode) => {
    setFreeMode(nextMode);
  }, []);

  /** 清除自由选择模式下的所有高亮与状态联动信息。 */
  const handleFreeClear = () => {
    setFreeGroups([]);
    setSelectedMatchId(undefined);
    setOriginActiveOccurrence(undefined);
    setTargetActiveOccurrence(undefined);
    window.getSelection()?.removeAllRanges();
  };

  /** 当数据加载完成后，重置自由选择模式下的所有临时高亮。 */
  useEffect(() => {
    if (!loading) {
      setFreeGroups([]);
    }
  }, [loading, originBlocks, targetContent]);

  const originComposition = useMemo(
    () => composeOriginContent(originBlocks),
    [originBlocks]
  );
  const composedOriginText = originComposition.text;
  const originViewBlocks = originComposition.blocks;
  const composedTargetText = useMemo(
    () => targetContent ?? '',
    [targetContent]
  );

  /**
   * 根据当前模式计算原文与目标文的高亮范围。
   * - numbers 模式：按数值归一化结果匹配。
   * - text 模式：按最长公共子串匹配，受阈值限制。
   * - free 模式：使用自由选择模块返回的结果。
   */
  const highlightRanges = useMemo(() => {
    if (mode === 'numbers') {
      return getNumberHighlightRanges(composedOriginText, composedTargetText);
    }
    if (mode === 'text') {
      return getTextHighlightRanges(
        composedOriginText,
        composedTargetText,
        minLength
      );
    }
    return collectSelectionRanges(freeGroups);
  }, [composedOriginText, composedTargetText, freeGroups, minLength, mode]);

  const originHighlightRanges = highlightRanges.originRanges;
  const targetHighlightRanges = highlightRanges.targetRanges;

  const originOccurrenceIndexMap = useMemo(() => {
    const indexMap = new Map<string, number>();
    const counters = new Map<string, number>();
    const sortedRanges = [...originHighlightRanges].sort(
      (a, b) => a.start - b.start || a.end - b.end
    );
    sortedRanges.forEach((range) => {
      const nextIndex = counters.get(range.matchId) ?? 0;
      counters.set(range.matchId, nextIndex + 1);
      indexMap.set(
        getOccurrenceKey(range.matchId, range.start, range.end),
        nextIndex
      );
    });
    return indexMap;
  }, [originHighlightRanges]);

  /**
   * 计算原文侧当前聚焦 occurrence 的序号与总数，用于 UI 提示。
   * - 当不存在聚焦项或对应 matchId 无高亮时返回 undefined。
   */
  const originOccurrenceSummary = useMemo(() => {
    if (!originActiveOccurrence) {
      return undefined;
    }
    const { matchId, occurrenceIndex } = originActiveOccurrence;
    if (!matchId) {
      return undefined;
    }
    const ranges = originHighlightRanges
      .filter((range) => range.matchId === matchId)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    const total = ranges.length;
    if (!total) {
      return undefined;
    }
    const safeIndex = Math.min(Math.max(occurrenceIndex, 0), total - 1);
    const currentRange = ranges[safeIndex];
    const matchedText = currentRange
      ? composedOriginText.slice(currentRange.start, currentRange.end)
      : '';
    return {
      current: safeIndex + 1,
      total,
      text: matchedText,
    };
  }, [composedOriginText, originActiveOccurrence, originHighlightRanges]);

  const hasFreeSelections = freeGroups.length > 0;
  const enableTargetSelection = mode === 'free' && freeMode === 'pick';

  /**
   * 监听高亮范围变化，清理已失效的循环索引，以及同步当前聚焦的匹配项。
   * 该副作用确保在切换模式或重新加载数据时，不会保留过期的引用。
   */
  useEffect(() => {
    const activeMatchIds = new Set<string>();
    originHighlightRanges.forEach((range) => activeMatchIds.add(range.matchId));
    targetHighlightRanges.forEach((range) => activeMatchIds.add(range.matchId));

    Object.keys(originCycleIndexRef.current).forEach((key) => {
      if (!activeMatchIds.has(key)) {
        delete originCycleIndexRef.current[key];
      }
    });
    Object.keys(targetCycleIndexRef.current).forEach((key) => {
      if (!activeMatchIds.has(key)) {
        delete targetCycleIndexRef.current[key];
      }
    });
    Object.keys(lastInteractionSourceRef.current).forEach((key) => {
      if (!activeMatchIds.has(key)) {
        delete lastInteractionSourceRef.current[key];
      }
    });
    if (
      originActiveOccurrence &&
      !activeMatchIds.has(originActiveOccurrence.matchId)
    ) {
      setOriginActiveOccurrence(undefined);
    }
    if (
      targetActiveOccurrence &&
      !activeMatchIds.has(targetActiveOccurrence.matchId)
    ) {
      setTargetActiveOccurrence(undefined);
    }
  }, [
    originActiveOccurrence,
    originHighlightRanges,
    targetActiveOccurrence,
    targetHighlightRanges,
  ]);

  /**
   * 维护原文区域中每个高亮片段对应的 DOM 引用。
   * 在元素挂载与卸载时分别写入/清理，保证后续可以滚动或聚焦到指定 occurrence。
   */
  const registerOriginHighlightRef = useCallback(
    (
      matchId: string | undefined,
      element: HTMLElement | null,
      occurrenceIndex = 0
    ) => {
      if (!matchId) {
        return;
      }
      if (element) {
        if (!originHighlightRefs.current[matchId]) {
          originHighlightRefs.current[matchId] = [];
        }
        originHighlightRefs.current[matchId][occurrenceIndex] = element;
        return;
      }
      const list = originHighlightRefs.current[matchId];
      if (!list) {
        return;
      }
      const filtered = list.filter(
        (node) => node?.isConnected
      ) as HTMLElement[];
      if (filtered.length) {
        originHighlightRefs.current[matchId] = filtered;
      } else {
        delete originHighlightRefs.current[matchId];
      }
    },
    []
  );

  /**
   * 聚焦原文中指定匹配的第 N 次出现，若当前节点已被移除则尝试回退到仍存在的节点。
   */
  const focusOriginMatch = useCallback(
    (matchId: string, occurrenceIndex = 0) => {
      const nodes = originHighlightRefs.current[matchId];
      if (!nodes || !nodes.length) {
        return;
      }
      const connected = nodes.filter((node) => node?.isConnected);
      if (!connected.length) {
        delete originHighlightRefs.current[matchId];
        return;
      }
      originHighlightRefs.current[matchId] = connected as HTMLElement[];
      const element = connected[occurrenceIndex] ?? connected[0];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      element?.scrollIntoView({ behavior: 'instant' as any, block: 'center' });
      element?.focus?.({ preventScroll: true });
    },
    []
  );

  /**
   * 处理原文或目标文的高亮点击/键盘选择：
   * - 记录最近互动来源，用于决定下一次循环的起点。
   * - 同步另一侧的高亮状态，实现左右联动。
   * - 支持循环遍历同一 matchId 下的多个 occurrence。
   */
  const handleMatchSelect = useCallback(
    (matchId: string, source: 'origin' | 'target', occurrenceIndex = 0) => {
      console.log(matchId, source, occurrenceIndex);
      if (!matchId) {
        return;
      }
      // 标记当前 matchId 已被选中：
      // - `isSameMatch` 用于判断是否仍在操作同一组高亮，从而决定是否重置循环游标。
      // - `previousSource` 读取上一次触发该 matchId 的来源区域（原文 / 目标），
      //   便于后续判断是否需要重新从第 0 个 occurrence 开始遍历。
      const isSameMatch = selectedMatchId === matchId;
      const previousSource = lastInteractionSourceRef.current[matchId];
      setSelectedMatchId(matchId);
      if (!isSameMatch) {
        // 当切换到新的 matchId 时，清空两侧的循环游标，避免保留旧状态。
        originCycleIndexRef.current[matchId] = 0;
        targetCycleIndexRef.current[matchId] = 0;
      }
      if (source === 'origin') {
        /**
         * 处理“原文”区域的点击/键盘选择：
         * 1. 将 `originActiveOccurrence` 更新为当前 occurrence，控制原文高亮的聚焦状态。
         * 2. 统计原文中该 matchId 仍然挂载的节点数量，用于计算下一次循环时的 occurrence 索引。
         *    - 通过 `originCycleIndexRef` 储存下一次应聚焦的 occurrence，支持用户连续点击同一高亮，实现循环切换。
         * 3. 计算目标区域的 occurrence 总数：
         *    - 若目标中没有对应高亮（通常意味着该匹配已被删除），则仅记录互动来源并清空目标聚焦。
         *    - 若存在匹配，则根据是否切换 matchId 或来源区，决定是否重置目标循环游标。
         * 4. 通过 `targetViewerRef` 主动滚动/聚焦目标区域的指定 occurrence，实现左右联动。
         */
        setOriginActiveOccurrence({ matchId, occurrenceIndex });
        const originList = originHighlightRefs.current[matchId];
        const originTotal = originList
          ? originList.filter((node) => node?.isConnected).length
          : 0;
        originCycleIndexRef.current[matchId] = originTotal
          ? (occurrenceIndex + 1) % originTotal
          : 0;

        const total = targetViewerRef.current?.getOccurrenceCount(matchId) ?? 0;
        if (!total) {
          lastInteractionSourceRef.current[matchId] = source;
          setTargetActiveOccurrence(undefined);
          return;
        }
        const shouldResetTargetCycle =
          !isSameMatch || previousSource !== 'origin';
        const nextIndex = shouldResetTargetCycle
          ? 0
          : targetCycleIndexRef.current[matchId] ?? 0;
        targetViewerRef.current?.focusMatch(matchId, nextIndex);
        targetCycleIndexRef.current[matchId] = (nextIndex + 1) % total;
        setTargetActiveOccurrence({ matchId, occurrenceIndex: nextIndex });
      } else {
        /**
         * 处理“目标”区域的点击/键盘选择，流程与原文区域对称：
         * 1. 更新目标侧的聚焦 occurrence，并维护 `targetCycleIndexRef`。
         * 2. 若原文中不存在对应节点，则只记录来源并清空原文聚焦（可能是本地高亮消失的情况）。
         * 3. 当原文存在匹配时，根据是否切换 matchId / 来源来决定是否从第 0 个 occurrence 重新开始循环。
         * 4. 调用 `focusOriginMatch` 将原文滚动至对应 occurrence，保持左右视图同步。
         */
        setTargetActiveOccurrence({ matchId, occurrenceIndex });
        const originList = originHighlightRefs.current[matchId];
        const connectedOriginCount = originList
          ? originList.filter((node) => node?.isConnected).length
          : 0;
        const originTotal = originHighlightRanges.filter(
          (range) => range.matchId === matchId
        ).length;
        targetCycleIndexRef.current[matchId] = originTotal
          ? (occurrenceIndex + 1) % originTotal
          : 0;

        if (!originTotal || !connectedOriginCount) {
          lastInteractionSourceRef.current[matchId] = source;
          setOriginActiveOccurrence(undefined);
          return;
        }
        const shouldResetOriginCycle =
          !isSameMatch || previousSource !== 'target';
        const nextIndex = shouldResetOriginCycle
          ? 0
          : originCycleIndexRef.current[matchId] ?? 0;
        focusOriginMatch(matchId, nextIndex);
        originCycleIndexRef.current[matchId] = (nextIndex + 1) % originTotal;
        setOriginActiveOccurrence({ matchId, occurrenceIndex: nextIndex });
      }
      lastInteractionSourceRef.current[matchId] = source;
    },
    [
      focusOriginMatch,
      originHighlightRanges,
      selectedMatchId,
      setOriginActiveOccurrence,
      setTargetActiveOccurrence,
    ]
  );

  /**
   * 根据原文卡片（标题/内容）的局部范围，裁剪出实际需要渲染的高亮区间。
   * 通过转换为相对位置，保证 `buildSegments` 渲染时不会越界。
   */
  const getLocalRanges = useCallback(
    (range?: TextRange): (HighlightRange & { occurrenceIndex?: number })[] => {
      if (!range) {
        return [];
      }
      const { start, end } = range;
      if (start === end) {
        return [];
      }
      return originHighlightRanges
        .filter((highlight) => highlight.start < end && highlight.end > start)
        .map((highlight) => {
          const globalStart = highlight.start;
          const globalEnd = highlight.end;
          const occurrenceIndex =
            originOccurrenceIndexMap.get(
              getOccurrenceKey(highlight.matchId, globalStart, globalEnd)
            ) ?? 0;
          return {
            ...highlight,
            start: Math.max(globalStart, start) - start,
            end: Math.min(globalEnd, end) - start,
            occurrenceIndex,
          };
        });
    },
    [originHighlightRanges, originOccurrenceIndexMap]
  );

  /**
   * 按照传入文本拆分出普通片段与高亮片段，渲染为 `span/mark`。
   * 该函数注入到 `OriginViewer` 中，保证局部渲染与主组件状态保持一致。
   */
  const renderSegments = useMemo(() => {
    return (text: string, range: TextRange | undefined, keyPrefix: string) => {
      if (!text) {
        return null;
      }
      const localRanges = getLocalRanges(range);
      if (!localRanges.length) {
        return text;
      }
      const segments = buildSegments(text, localRanges, keyPrefix);
      const isNumbersMode = mode === 'numbers';
      const isFreeMode = mode === 'free';

      return segments.map((segment) => {
        if (!segment.text) {
          return null;
        }
        if (!segment.highlight || !segment.matchId) {
          return (
            <span key={segment.id} style={{ display: 'inline' }}>
              {segment.text}
            </span>
          );
        }
        const matchId = segment.matchId;
        const occurrenceIndex = segment.occurrenceIndex ?? 0;
        const isActiveMatch = !isNumbersMode || selectedMatchId === matchId;
        const isFocusedOccurrence =
          originActiveOccurrence?.matchId === matchId &&
          originActiveOccurrence.occurrenceIndex === occurrenceIndex;
        const commonProps = {
          ref: (element: HTMLElement | null) =>
            registerOriginHighlightRef(matchId, element, occurrenceIndex),
          'data-match-id': matchId,
          'data-match-index': occurrenceIndex,
          tabIndex: 0,
          onClick: () => handleMatchSelect(matchId, 'origin', occurrenceIndex),
          onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleMatchSelect(matchId, 'origin', occurrenceIndex);
            }
          },
        };

        const outlineStyle = isFocusedOccurrence
          ? '2px solid rgba(0, 0, 0, 0.4)'
          : 'none';

        if (!isActiveMatch) {
          return (
            <span
              key={segment.id}
              {...commonProps}
              style={{
                cursor: 'pointer',
                outline: outlineStyle,
              }}
            >
              {segment.text}
            </span>
          );
        }

        return (
          <mark
            {...commonProps}
            style={{
              backgroundColor:
                isNumbersMode || isFreeMode
                  ? lightenHighlightColor(segment.color)
                  : segment.color,
              display: 'inline',
              cursor: 'pointer',
              outline: outlineStyle,
              transition: 'outline 0.2s ease',
            }}
          >
            {segment.text}
          </mark>
        );
      });
    };
  }, [
    getLocalRanges,
    handleMatchSelect,
    mode,
    originActiveOccurrence,
    registerOriginHighlightRef,
    selectedMatchId,
  ]);

  /**
   * 处理目标区域的自由选择回调：
   * - 在 pick 模式下尝试新增自由高亮分组。
   * - 成功后重置浏览器自带的 selection，避免残留高亮。
   */
  const handleTargetSelection = useCallback(
    (selection?: FreeSelectionPayload) => {
      if (!enableTargetSelection) {
        return;
      }
      const result = tryAddSelectionGroup({
        selection,
        groups: freeGroups,
        originText: composedOriginText,
        targetText: composedTargetText,
      });
      if (result.type === 'warning' && result.message) {
        message.warning(result.message);
      }
      if (result.type === 'success') {
        setFreeGroups(result.groups);
        /**
         * 在自由模式下，匹配成功后默认触发一次目标侧点击，
         * 以便立即同步 occurrence 状态与左右联动。
         */
        const addedGroup = result.groups[result.groups.length - 1];
        if (addedGroup?.matchId) {
          const targetRanges = addedGroup.targetRanges ?? [];
          const anchorStart = addedGroup.anchor.start;
          const anchorEnd = addedGroup.anchor.end;
          const matchedIndex = targetRanges.findIndex(
            (range) => range.start === anchorStart && range.end === anchorEnd
          );
          pendingAutoSelectRef.current = {
            matchId: addedGroup.matchId,
            occurrenceIndex: matchedIndex >= 0 ? matchedIndex : 0,
          };
        }
      }
      if (selection) {
        window.getSelection()?.removeAllRanges();
      }
    },
    [
      enableTargetSelection,
      freeGroups,
      composedOriginText,
      composedTargetText,
      setFreeGroups,
    ]
  );

  /**
   * 当当前选中 matchId 对应的高亮被清除时（例如切换模式），自动重置选中状态。
   */
  useEffect(() => {
    if (!selectedMatchId) {
      return;
    }
    const exists =
      originHighlightRanges.some(
        (range) => range.matchId === selectedMatchId
      ) ||
      targetHighlightRanges.some((range) => range.matchId === selectedMatchId);
    if (!exists) {
      setSelectedMatchId(undefined);
      setOriginActiveOccurrence(undefined);
      setTargetActiveOccurrence(undefined);
    }
  }, [originHighlightRanges, selectedMatchId, targetHighlightRanges]);

  useEffect(() => {
    const pending = pendingAutoSelectRef.current;
    if (!pending) {
      return;
    }
    const hasOriginMatch = originHighlightRanges.some(
      (range) => range.matchId === pending.matchId
    );
    const hasTargetMatch = targetHighlightRanges.some(
      (range) => range.matchId === pending.matchId
    );
    if (!hasOriginMatch && !hasTargetMatch) {
      return;
    }
    pendingAutoSelectRef.current = null;
    handleMatchSelect(pending.matchId, 'target', pending.occurrenceIndex);
  }, [handleMatchSelect, originHighlightRanges, targetHighlightRanges]);

  return (
    <div className={styles.diffPage}>
      <div>
        <DiffToolbar
          mode={mode}
          minLength={minLength}
          freeMode={freeMode}
          hasFreeSelections={hasFreeSelections}
          onModeChange={handleModeChange}
          onMinLengthChange={handleMinLengthChange}
          onFreeModeChange={handleFreeModeChange}
          onFreeClear={handleFreeClear}
        />
        <div className={styles.viewer}>
          {loading ? (
            <div>正在加载中...</div>
          ) : error ? (
            <div className={styles.errorState}>
              <div className={styles.errorIcon}>⚠️</div>
              <h3 className={styles.errorTitle}>内容加载失败</h3>
              <p className={styles.errorDescription}>
                我们暂时无法获取对比内容，可能是网络波动或服务异常。请稍后重试或刷新页面。
              </p>
            </div>
          ) : (
            <div className={styles.viewerContent}>
              <div className={styles.viewerHighlight}>
                <section className={styles.targetCard}>
                  <h3 className={styles.targetCardHeader}>输入</h3>
                  {originOccurrenceSummary ? (
                    <div className={styles.matchIndicator}>
                      当前第 {originOccurrenceSummary.current}/
                      {originOccurrenceSummary.total} 个 （匹配内容：
                      {originOccurrenceSummary.text || '无'}）
                    </div>
                  ) : null}
                  <div className={styles.targetCardBody}>
                    <OriginViewer
                      blocks={originViewBlocks}
                      renderSegments={renderSegments}
                    />
                  </div>
                </section>
              </div>
              <div className={styles.viewerHighlight}>
                <section className={styles.targetCard}>
                  <h3 className={styles.targetCardHeader}>输出</h3>
                  <TargetViewer
                    ref={targetViewerRef}
                    targetText={composedTargetText}
                    targetRanges={targetHighlightRanges}
                    selectedMatchId={selectedMatchId}
                    activeOccurrence={targetActiveOccurrence}
                    onMatchSelect={(matchId, occurrenceIndex) =>
                      handleMatchSelect(matchId, 'target', occurrenceIndex)
                    }
                    enableTargetSelection={enableTargetSelection}
                    onTargetSelection={handleTargetSelection}
                    highlightMode={mode}
                  />
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Diff;
