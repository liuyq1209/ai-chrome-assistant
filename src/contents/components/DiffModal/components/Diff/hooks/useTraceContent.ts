import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchTraceData } from '../api';
import type { TraceData } from '../types';

type TraceResponse = Awaited<ReturnType<typeof fetchTraceData>>;
export type TraceSourceTextBlock = NonNullable<
  TraceResponse['sourceTextList']
>[number];

const ZERO_STATE: TraceSourceTextBlock[] = [];

/**
 * 负责拉取 Trace 数据并维护加载/错误状态。
 * 返回检索结果分块（来自 searchDataList）、润色出话文本（来自 output），以及可供手动触发的 reload 方法。
 */
const useTraceContent = (defaultData?: TraceData) => {
  const [sourceTextBlocks, setSourceTextBlocks] =
    useState<TraceSourceTextBlock[]>(ZERO_STATE);
  const [polishedOutputContent, setPolishedOutputContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>();
  const fetchIdRef = useRef(0);

  const runFetch = useCallback(() => {
    const fetchId = ++fetchIdRef.current;
    setLoading(true);
    setError(undefined);

    fetchTraceData(defaultData)
      .then((data) => {
        if (fetchIdRef.current !== fetchId) {
          return;
        }
        const hasSourceText = data.sourceTextList && data.sourceTextList.length;
        setSourceTextBlocks(hasSourceText ? data.sourceTextList : ZERO_STATE);
        setPolishedOutputContent(data.polishedOutputText ?? '');
      })
      .catch((reason) => {
        if (fetchIdRef.current !== fetchId) {
          return;
        }
        console.error('fetchTraceData failed:', reason);
        setError('内容加载失败，请稍后重试或刷新页面');
        setSourceTextBlocks(ZERO_STATE);
        setPolishedOutputContent('');
      })
      .finally(() => {
        if (fetchIdRef.current === fetchId) {
          setLoading(false);
        }
      });
  }, [defaultData]);

  useEffect(() => {
    runFetch();
  }, [runFetch]);

  return {
    sourceTextBlocks,
    polishedOutputContent,
    loading,
    error,
    reload: runFetch,
  };
};

export default useTraceContent;
