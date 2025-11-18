import { useMemo } from 'react';

import { mapTraceData } from '../utils/sourceText';
import type { TraceData } from '../types';

export type TraceSourceTextBlock = {
  title: string;
  resultList: { title?: string; content: string; pubTime?: string }[];
};

const ZERO_STATE: TraceSourceTextBlock[] = [];

/**
 * 从 Trace 数据中提取检索结果分块和润色出话文本。
 * 返回检索结果分块（来自 searchDataList）、润色出话文本（来自 output）。
 */
const useTraceContent = (data: TraceData | undefined) => {
  const result = useMemo(() => {
    const mappedData = mapTraceData(data);
    const hasSourceText = mappedData.sourceTextList && mappedData.sourceTextList.length;
    return {
      sourceTextBlocks: hasSourceText ? mappedData.sourceTextList : ZERO_STATE,
      polishedOutputContent: mappedData.polishedOutputText ?? '',
    };
  }, [data]);

  return {
    sourceTextBlocks: result.sourceTextBlocks,
    polishedOutputContent: result.polishedOutputContent,
    loading: false,
    error: undefined,
  };
};

export default useTraceContent;
