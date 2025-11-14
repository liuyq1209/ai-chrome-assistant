import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchTraceData } from '../api';
import type { TraceData } from '../types';

type TraceResponse = Awaited<ReturnType<typeof fetchTraceData>>;
export type TraceOriginBlock = NonNullable<
  TraceResponse['originTextList']
>[number];

const ZERO_STATE: TraceOriginBlock[] = [];

/**
 * 负责拉取 Trace 数据并维护加载/错误状态。
 * 返回原文分块、目标文本，以及可供手动触发的 reload 方法。
 */
const useTraceContent = (defaultData?: TraceData) => {
  const [originBlocks, setOriginBlocks] =
    useState<TraceOriginBlock[]>(ZERO_STATE);
  const [targetContent, setTargetContent] = useState<string>('');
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
        const hasOrigin = data.originTextList && data.originTextList.length;
        setOriginBlocks(hasOrigin ? data.originTextList : ZERO_STATE);
        setTargetContent(data.targetText ?? '');
      })
      .catch((reason) => {
        if (fetchIdRef.current !== fetchId) {
          return;
        }
        console.error('fetchTraceData failed:', reason);
        setError('内容加载失败，请稍后重试或刷新页面');
        setOriginBlocks(ZERO_STATE);
        setTargetContent('');
      })
      .finally(() => {
        if (fetchIdRef.current === fetchId) {
          setLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    runFetch();
  }, [runFetch]);

  return {
    originBlocks,
    targetContent,
    loading,
    error,
    reload: runFetch,
  };
};

export default useTraceContent;
