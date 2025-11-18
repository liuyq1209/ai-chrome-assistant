import { testData } from './test';
import type { TraceData } from './types';

interface Response {
  sourceTextList: {
    title: string;
    resultList: { title?: string; content: string; pubTime?: string }[];
  }[];
  polishedOutputText: string;
}

/**
 * 拉取 Trace 详情，并将接口原始字段转换为组件可直接消费的结构。
 * 返回值包含：
 * - sourceTextList：检索结果分块（标题 + resultList，来自 searchDataList）
 * - polishedOutputText：润色出话文本（来自 output）
 */
export function fetchTraceData(defaultData?: TraceData): Promise<Response> {
  if (defaultData) {
    return Promise.resolve(mapTraceData(defaultData));
  }
  return fetch('http://n8n.fe.htsc/webhook/zhengu-annotation', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      traceId: 'light-3d1fa86e-3026-4fa0-80b7-93373315cb75',
      Cookie:
        'sensorsdata2015jssdkcross=%7B%22distinct_id%22%3A%2219a4d9a3b861823-0f29a648c61f9a8-1f525631-1930176-19a4d9a3b8725f7%22%2C%22first_id%22%3A%22%22%2C%22props%22%3A%7B%7D%2C%22device_id%22%3A%2219a4d9a3b861823-0f29a648c61f9a8-1f525631-1930176-19a4d9a3b8725f7%22%7D; I18nextLngHiagent=zh; _csrf=3nZ3VS7fgHeazauVXI6N0jF8; env=prod; x-csrf-token=jGSqEDCx-m6Vlw_ZbUEGTGXX8RMrydImAYKc; tenant=s%3Ax8L5kTBn2dW7Y1kSAj0hUiMKlFyPT3hI.me4ehmsbqkuK%2BMcG7H6ctrV6KePyv2loSXczxuD8LhE; EIPGW-TOKEN=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJyZXNfaWQiOiIwMDE0NjIiLCJtaWQiOiIwMTk3MDkiLCJleHAiOjE3NjMwMTQzODJ9.bgEAJi4eE1WMTmApJkuk3Wq9IokpAOzDMocANNQo-Kg',
    }),
  })
    .then((v) => v.json())
    .then((responseJson) => mapTraceData(responseJson ?? testData))
    .catch(() => mapTraceData(testData as TraceData));
}

const mapTraceData = (data: TraceData): Response => {
  const source = data.searchDataList ? data : testData;
  return {
    sourceTextList:
      source.searchDataList?.map((item) => ({
        title: `${item.type}-${item.query}`,
        resultList:
          typeof item.result === 'string'
            ? [{ content: item.result }]
            : item.result.map((subItem) => ({
                title: `${subItem?.['文章来源']} | ${subItem?.['文章标题']}`,
                content: subItem['文章片段内容'],
                pubTime: subItem['文章发布时间'],
              })),
      })) ?? [],
    polishedOutputText: source.output ?? '',
  };
};
