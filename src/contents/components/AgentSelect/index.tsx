import React, { useState, useEffect } from 'react';
import { Select, Space, Tooltip, message, Popconfirm } from 'antd';
import { PushpinFilled, PushpinOutlined, DeleteOutlined, CompassOutlined, PlusOutlined } from '@ant-design/icons';
import { getUserId } from '@src/common/utils/userConfigApi';
import {
  getExperienceListApiUrl,
  getSaveExperienceApiUrl,
  getDeleteExperienceApiUrl,
  getExternalBaseUrl
} from '@src/common/utils/baseUrl';
import { ImgIcon } from '@src/common/Icons';
import './style.less';

interface AgentItem {
  key: string;
  disabled: boolean;
  icon?: React.ReactNode;
  label: string;
  question: string;
  agentId?: string;
  skillId?: string;
  fileId?: string;
  showUpload: boolean;
  onClick?: () => void;
  top?: number; // 1 表示置顶，0 表示非置顶
  id?: string; // 对应experienceList中的id
}

interface AgentSelectProps {
  onChange?: (value: string) => void;
  value?: string;
  /** 支持 string 或带图标的 ReactNode */
  placeholder?: React.ReactNode;
  style?: React.CSSProperties;
  /** 删除智能体成功后通知父组件，便于同步更新 storedAgents */
  onAgentDeleted?: (agent: AgentItem) => void;
}

const MAX_AGENT_LIST_SIZE = 20;

const AgentSelect: React.FC<AgentSelectProps> = ({
  onChange,
  value,
  placeholder = 'web助手',
  style,
  onAgentDeleted,
}) => {
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    try {
      setLoading(true);

      const userId = await getUserId();
      if (!userId) {
        console.warn('[AgentSelect] 无法获取用户工号，无法加载智能体列表');
        return;
      }

      const response = await fetch(getExperienceListApiUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        console.warn('[AgentSelect] 获取智能体列表失败，HTTP状态码:', response.status);
        return;
      }

      const data = await response.json();

      if (data.code !== '0') {
        console.warn('[AgentSelect] 获取智能体列表失败，业务错误:', data.msg);
        return;
      }

      // 处理返回的数据：合并置顶列表和非置顶列表
      const { topExperienceList = [], experienceList = [] } = data.resultData || {};

      // 将接口返回的数据转换为组件所需的格式
      const allExperiences = [
        ...topExperienceList.map((exp: any) => ({ ...exp, top: 1 })),
        ...experienceList.map((exp: any) => ({ ...exp, top: 0 }))
      ];

      const list = allExperiences.map((exp: any) => {
        return {
          key: 'customize',
          disabled: false,
          icon: exp.image ? <ImgIcon src={exp.image} /> : null,
          label: exp.name,
          question: exp.name || '',
          agentId: exp.appId,
          skillId: exp.id?.toString(),
          fileId: null, // 接口没有提供fileId信息
          showUpload: false, // 默认不显示上传
          onClick: () => {
            console.log('clicked experience agent', exp);
          },
          top: exp.top,
          id: exp.id?.toString(),
        };
      }).filter(Boolean);

      setAgents(list.slice(0, MAX_AGENT_LIST_SIZE));
    } catch (e) {
      console.warn('[AgentSelect] loadAgents failed', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleTopStatus = async (agent: AgentItem, e: React.MouseEvent) => {
    e.stopPropagation(); // 阻止事件冒泡，防止触发选择选项

    try {
      const userId = await getUserId();
      if (!userId) {
        messageApi.error('无法获取用户信息，请重新登录');
        return;
      }

      // 准备请求数据
      const requestBody = {
        appid: agent.agentId,
        userid: userId,
        name: agent.label,
        image: (agent.icon as React.ReactElement<{ src?: string }>)?.props?.src ?? null,
        top: agent.top === 1 ? 0 : 1, // 切换置顶状态
      };

      const response = await fetch(getSaveExperienceApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        console.warn('[AgentSelect] 更新智能体置顶状态失败，HTTP状态码:', response.status);
        messageApi.error('更新置顶状态失败');
        return;
      }

      const result = await response.json();
      if (result.code === '0') {
        // 成功更新，刷新列表
        messageApi.success(agent.top === 1 ? '已取消置顶' : '已置顶');
        loadAgents(); // 重新加载列表
      } else {
        console.warn('[AgentSelect] 更新智能体置顶状态失败，业务错误:', result.msg);
        messageApi.error(result.msg || '更新置顶状态失败');
      }
    } catch (error) {
      console.error('[AgentSelect] 更新智能体置顶状态异常:', error);
      messageApi.error('更新置顶状态失败');
    }
  };

  const handleDelete = async (agent: AgentItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!agent.id) {
      messageApi.error('无法获取该智能体信息');
      return;
    }
    try {
      const response = await fetch(getDeleteExperienceApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(agent.id) }),
      });

      if (!response.ok) {
        console.warn('[AgentSelect] 删除智能体失败，HTTP状态码:', response.status);
        messageApi.error('删除失败');
        return;
      }

      const result = await response.json();
      if (result.code === '0' && result.resultData) {
        messageApi.success('已删除');
        onAgentDeleted?.(agent);
        loadAgents();
      } else {
        messageApi.error(result.msg || '删除失败');
      }
    } catch (error) {
      console.error('[AgentSelect] 删除智能体异常:', error);
      messageApi.error('删除失败');
    }
  };

  // 下拉项：label 带置顶/删除（仅在下拉中展示）；displayLabel 仅文案，用于选中后在 input 中展示
  const handleExploreClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${getExternalBaseUrl()}/webAssistant/index.html#/skillsmarket?tab=agent`;
    chrome.tabs.create({ url });
  };

  const handleNewClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = 'http:xxx';
    chrome.tabs.create({ url });
  };

  const optionsWithPin = agents.map((agent) => ({
    label: (
      <Space className="agent-select-option-row" style={{ width: '100%', justifyContent: 'space-between' }}>
        <span className="agent-select-option-label" title={agent.label}>{agent.label}</span>
        <Space size={4} className="agent-select-option-actions" onClick={(e) => e.stopPropagation()}>
          <Tooltip title={agent.top === 1 ? '取消置顶' : '置顶'}>
            <span
              onClick={(e) => toggleTopStatus(agent, e)}
              style={{ cursor: 'pointer', color: agent.top === 1 ? '#1890ff' : 'inherit' }}
            >
              {agent.top === 1 ? <PushpinFilled /> : <PushpinOutlined />}
            </span>
          </Tooltip>
          <Popconfirm
            title="确定删除该智能体？"
            onConfirm={() => handleDelete(agent)}
            okText="确定"
            cancelText="取消"
          >
            <Tooltip title="删除">
              <span style={{ cursor: 'pointer', color: 'inherit' }}>
                <DeleteOutlined />
              </span>
            </Tooltip>
          </Popconfirm>
        </Space>
      </Space>
    ),
    displayLabel: agent.label,
    value: agent.agentId || agent.skillId,
    key: agent.skillId,
  }));

  const dropdownHeader = (
    <div className="agent-select-dropdown-header">
      <span className="agent-select-dropdown-title">智能体</span>
      <Space size={8} className="agent-select-dropdown-actions">
        <span className="agent-select-dropdown-link" onClick={handleExploreClick}>
          <CompassOutlined />
          <span>探索</span>
        </span>
        <span className="agent-select-dropdown-link" onClick={handleNewClick}>
          <PlusOutlined />
          <span>新建</span>
        </span>
      </Space>
    </div>
  );

  return (
    <>
      {contextHolder}
      <Select
        className="agent-select"
        dropdownClassName="agent-select-dropdown"
        options={optionsWithPin}
        placeholder={placeholder}
        onChange={onChange}
        style={style || { width: 180 }}
        value={value}
        loading={loading}
        showSearch
        optionLabelProp="displayLabel"
        optionFilterProp="displayLabel"
        filterOption={(input, option: any) =>
          (option?.displayLabel ?? '').toLowerCase().includes(input.toLowerCase())
        }
        dropdownRender={(menu) => (
          <>
            {dropdownHeader}
            {menu}
          </>
        )}
      />
    </>
  );
};

export default AgentSelect;