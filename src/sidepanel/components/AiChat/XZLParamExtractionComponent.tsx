import React, { useState, useEffect } from 'react';
import { Button, message, Table, Spin } from 'antd';
import ReactMarkdown from 'react-markdown';

interface XZLParamExtractionComponentProps {
  navbar?: any;
  xzlParamData: any
}

const XZLParamExtractionComponent: React.FC<XZLParamExtractionComponentProps> = (props) => {
  const { navbar, xzlParamData } = props;
  const [extractionResult, setExtractionResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // 当 dataSource 获取到值时，将 loading 设置为 false
  useEffect(() => {
    // 将对象转换为表格数据
    const dataSource = xzlParamData?.extractedFields ?
      Object.entries(xzlParamData.extractedFields).map(([key, value], index) => ({
        key: index,
        fieldName: key,
        fieldValue: typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value),
      })) : [];

    if (dataSource.length > 0) {
      setLoading(false);
    }
  }, [xzlParamData]);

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
        console.error(response?.error || '参数提取失败');

      }
    } catch (error) {
      console.error('参数提取失败:', error);
      const errorMessage = (error as Error).message;
      // 不显示'document is not defined'错误
      if (!errorMessage.includes('document is not defined')) {
        message.error('参数提取失败: ' + errorMessage);
      }
    }
  };

  // 将对象转换为表格数据
  const dataSource = xzlParamData?.extractedFields ?
    Object.entries(xzlParamData.extractedFields).map(([key, value], index) => ({
      key: index,
      fieldName: key,
      fieldValue: typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value),
    })) : [];

  const columns = [
    {
      title: '字段路径',
      dataIndex: 'fieldName',
      key: 'fieldName',
    },
    {
      title: '字段值',
      dataIndex: 'fieldValue',
      key: 'fieldValue',
      render: (text: string) => (
        <ReactMarkdown>{text}</ReactMarkdown>
      )
    },
  ];

  return (
    <div style={{ padding: '16px', flex: 1 }}>
      {/* <Navbar {...navbar} /> */}
      <div style={{ marginBottom: '16px' }}>
        <h1>新涨乐参数提取</h1>
        <p>点击下方按钮提取当前页面的参数信息</p>
        <Button
          type="primary"
          onClick={handleExtractParams}
          disabled={loading}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: '120px'
          }}
        >
          {loading ? (
            <>
              <Spin size="small" style={{ marginRight: 8 }} />
              <span>提取中...</span>
            </>
          ) : (
            '提取参数'
          )}
        </Button>
      </div>

      {/* 显示提取结果 */}
      {xzlParamData && xzlParamData.success && xzlParamData.extractedFields && (
        <div style={{ padding: '16px' }}>
          <h3>新涨乐标注参数提取结果</h3>
          <Table
            dataSource={dataSource}
            columns={columns}
            pagination={false}
            scroll={{ y: 400 }}
            size="small"
          />
        </div>
      )}
    </div>
  );
};

export default XZLParamExtractionComponent;