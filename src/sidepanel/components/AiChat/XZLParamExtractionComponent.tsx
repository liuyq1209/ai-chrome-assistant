import React, { useState } from 'react';
import { Button, message } from 'antd';
import XZLParamTable from './XZLParamTable';

interface XZLParamExtractionComponentProps {
  navbar?: any;
}

const XZLParamExtractionComponent: React.FC<XZLParamExtractionComponentProps> = (props) => {
  const { navbar } = props;
  const [extractionResult, setExtractionResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleExtractParams = async () => {
    setLoading(true);
    try {
      // 发送消息到content script触发参数提取
      const response: any = await chrome.runtime.sendMessage({
        type: 'XZL_PARAM_EXTRACTION_REQUEST_FROM_SIDEPANEL'
      });

      if (response && response.success) {
        setExtractionResult(response.data);
        message.success('参数提取成功');
      } else {
        message.error(response?.error || '参数提取失败');
      }
    } catch (error) {
      console.error('参数提取失败:', error);
      message.error('参数提取失败: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '16px' }}>
      {/* <Navbar {...navbar} /> */}
      <div style={{ marginBottom: '16px' }}>
        <h1>新涨乐参数提取</h1>
        <p>点击下方按钮提取当前页面的参数信息</p>
        <Button 
          type="primary" 
          onClick={handleExtractParams}
          loading={loading}
        >
          提取参数
        </Button>
      </div>

      {/* 显示提取结果 */}
      {extractionResult && extractionResult.extractedFields && (
        <XZLParamTable extractedFields={extractionResult.extractedFields} />
      )}

      {/* 显示错误信息 */}
      {extractionResult && !extractionResult.success && (
        <div style={{ padding: '16px', color: 'red' }}>
          <h3>参数提取失败</h3>
          <p>{extractionResult.error}</p>
        </div>
      )}
    </div>
  );
};

export default XZLParamExtractionComponent;