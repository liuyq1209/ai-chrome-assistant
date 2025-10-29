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
      // 发送消息到background触发参数提取
      const response: any = await chrome.runtime.sendMessage({
        type: 'XZL_PARAM_EXTRACTION_REQUEST_FROM_SIDEPANEL'
      });

      if (response && response.success) {
        setExtractionResult(response);
        message.success('参数提取成功');
      } else {
        setExtractionResult(response);
        // 不显示'document is not defined'错误
        if (!response?.error || !response.error.includes('document is not defined')) {
          message.error(response?.error || '参数提取失败');
        }
      }
    } catch (error) {
      console.error('参数提取失败:', error);
      const errorMessage = (error as Error).message;
      // 不显示'document is not defined'错误
      if (!errorMessage.includes('document is not defined')) {
        message.error('参数提取失败: ' + errorMessage);
      }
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
      {extractionResult && extractionResult.success && extractionResult.data?.extractedFields && (
        <XZLParamTable extractedFields={extractionResult.data.extractedFields} />
      )}

      {/* 显示错误信息，但不显示'document is not defined'错误 */}
      {extractionResult && !extractionResult.success && extractionResult.error && 
        !extractionResult.error.includes('document is not defined') && (
        <div style={{ padding: '16px', color: 'red' }}>
          <h3>参数提取失败</h3>
          <p>{extractionResult.error}</p>
        </div>
      )}
    </div>
  );
};

export default XZLParamExtractionComponent;