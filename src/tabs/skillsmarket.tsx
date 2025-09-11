import { useState, useEffect } from 'react'
import {
  Button,
  Badge,
  Modal,
  Form,
  Input,
  Radio,
  Upload,
  message,
} from 'antd/es'
import { PlusOutlined, LeftOutlined } from '@ant-design/icons'
import { ImgIcon } from '@/src/common/Icons'
import {
  saveUserSkills,
  getUserId,
  selectUserKills,
  type SaveUserSkillsParams,
} from '@/src/common/utils/userConfigApi'
import { createSkillConfig } from '@/src/config/aiChatConfig'
import images from '@/src/common/skillIcon/icon'
import logo from '@/src/common/skillIcon/marketLogo.png'
import deleteIcon from '@/src/common/skillIcon/deleteIcon.png'
import addIcon from '@/src/common/skillIcon/addIcon.png'
import spaceIcon from '@/src/common/skillIcon/spaceIocn.png'
import marketSkill from '@/src/common/skillIcon/marketSkill.png'
import prompt from '@/src/common/skillIcon/prompt.png'
import './skillsmarket.less'
const getRandomIcon = () => {
  return `img${Math.floor(Math.random() * 24) + 1}`
}
export default () => {
  const [form] = Form.useForm()
  const [activeTab, setActiveTab] = useState('market')
  const [hasSkills, setHasSkills] = useState([])
  const [noSkills, setNoSkills] = useState([])
  const [open, setOpen] = useState(false)
  const [id, setId] = useState<string>()
  const [fileId, setFileId] = useState<string>('')
  const [tempFileId, setTempFileId] = useState<string>(getRandomIcon())

  const [loading, setLoading] = useState(false)

  const [openIcon, setOpenIcon] = useState(false)

  // 获取用户技能配置数据
  const fetchData = async () => {
    try {
      const userId = await getUserId()
      const response = await selectUserKills({ createUserId: userId })
      setId(userId || '')
      // 确保响应是成功的
      if (
        !response ||
        typeof response !== 'object' ||
        'code' in response === false
      ) {
        throw new Error('无效的API响应')
      }

      if (response.code !== '0') {
        throw new Error(response.msg || '获取配置失败')
      }
      const config = response.resultData || []
      const commonSkills = config.filter((item) => item.isConfig === 0)
      const selectedSkills = config.filter((item) => item.isConfig === 1)
      setHasSkills(selectedSkills)
      setNoSkills(commonSkills)
    } catch (error) {
    } finally {
    }
  }
  useEffect(() => {
    fetchData()
  }, [])

  // 添加技能到已选列表
  const handleAddSkill = (skill) => {
    setNoSkills((prev) => prev.filter((item) => item.id !== skill.id))
    setHasSkills((prev) => [...prev, skill])
  }

  // 从已选列表中移除技能
  const handleRemoveSkill = (skill) => {
    setHasSkills((prev) => prev.filter((item) => item.id !== skill.id))
    setNoSkills((prev) => [...prev, skill])
  }

  // 渲染技能市场主界面
  const renderAccountTab = () => {
    return (
      <div className="market">
        <div className="market-header">
          <span className="header-title">技能市场</span>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            style={{
              height: 32,
              borderRadius: 4,
              backgroundColor: '#1677FF',
              fontSize: 14,
              lineHeight: '22px',
            }}
            onClick={() => setOpen(true)}
          >
            新建技能
          </Button>
        </div>
        <div className="skills">通用技能</div>
        <div className="common-skills">
          {createSkillConfig().map((item, index) => {
            return (
              <div className="skill-item" key={item.label}>
                <div>{item.icon}</div>
                <div className="skill-item-title">{item.label}</div>
              </div>
            )
          })}
        </div>
        <div className="skills">已选配技能</div>
        <div className="common-skills">
          {hasSkills.length > 0 ? (
            hasSkills.map((item, index) => {
              return (
                <a href="#" key={item.id}>
                  <Badge
                    count={
                      <>
                        <img
                          src={deleteIcon}
                          alt=""
                          className="skill-badge"
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            handleRemoveSkill(item)
                          }}
                        />
                      </>
                    }
                  >
                    <div className="skill-item">
                      <div>
                        <ImgIcon src={images[item.fileId]} />
                      </div>
                      <div className="skill-item-title">{item.name}</div>
                    </div>
                  </Badge>
                </a>
              )
            })
          ) : (
            <div className="noData">暂无数据</div>
          )}
        </div>
        <div className="skills">可选配技能</div>
        <div className="common-skills">
          {noSkills.length > 0 ? (
            noSkills.map((item, index) => {
              return (
                <a href="#" key={item.id}>
                  <Badge
                    count={
                      <>
                        <img
                          src={addIcon}
                          alt=""
                          className="skill-badge"
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            handleAddSkill(item)
                          }}
                        />
                      </>
                    }
                  >
                    <div className="skill-item">
                      <div>
                        <ImgIcon src={images[item.fileId]} />
                      </div>
                      <div className="skill-item-title">{item.name}</div>
                    </div>
                  </Badge>{' '}
                </a>
              )
            })
          ) : (
            <div className="noData">暂无数据</div>
          )}
        </div>
      </div>
    )
  }

  // 关闭新建技能弹窗并重置表单
  const handleCancel = () => {
    setOpen(false)
    setFileId('')
    setTempFileId('')
    form.resetFields()
  }
  const uploadButton = (
    <button
      style={{ border: 0, background: 'none', cursor: 'pointer' }}
      type="button"
      onClick={() => setOpenIcon(true)}
    >
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>技能图像</div>
    </button>
  )

  // 提交新建技能表单
  const onFinish = async (values: SaveUserSkillsParams) => {
    if (fileId === '') {
      message.error('请选择技能图像')
      return
    }
    setLoading(true)
    const params = {
      ...values,
      allowUploadFile: values.allowUploadFile === '1' ? true : false,
      createUserId: id,
      fileId: fileId,
      isConfig: 0,
      status: 0,
    }
    try {
      const response = await saveUserSkills({ skillConfigInfos: [params] })
      // 确保响应是成功的
      if (
        !response ||
        typeof response !== 'object' ||
        'code' in response === false
      ) {
        throw new Error('无效的API响应')
      }

      if (response.code !== '0') {
        throw new Error(response.msg || '获取配置失败')
      }
      if (response.code === '0') {
        message.success('新建成功')
        setNoSkills((prev) => [...prev, response.resultData[0]])
        handleCancel()
      }
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        allowUploadFile: '2',
      })
    }
  }, [open])

  // 应用已选技能配置
  const handleApply = async () => {
    setLoading(true)
    const data = hasSkills.map((item) => ({
      ...item,
      isConfig: 1,
    }))
    const noData = noSkills.map((item) => ({
      ...item,
      isConfig: 0,
    }))
    try {
      const response = await saveUserSkills({
        skillConfigInfos: data.concat(noData),
      })
      // 确保响应是成功的
      if (
        !response ||
        typeof response !== 'object' ||
        'code' in response === false
      ) {
        throw new Error('无效的API响应')
      }

      if (response.code !== '0') {
        throw new Error(response.msg || '获取配置失败')
      }
      if (response.code === '0') {
        message.success('应用成功！')
      }
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }

  const handleIconCancel = () => {
    setOpenIcon(false)
    setTempFileId(getRandomIcon())
  }

  const confirmIcon = () => {
    if (tempFileId === '') {
      message.error('请选择技能图像')
      return
    }
    setFileId(tempFileId)
    setOpenIcon(false)
  }

  const handleIconSelect = (item) => {
    setTempFileId(item)
  }
  return (
    <>
      <div className="settings-tab-page">
        <div className="settings-sidebar">
          <div className="sidebar-logo">
            <img src={logo} alt="logo" />
          </div>
          <div className="sidebar-nav">
            <div className="nav-item">
              <ImgIcon src={marketSkill} width={20} height={20} />
              技能市场
            </div>
          </div>
        </div>
        <div className="settings-main">
          <div className="main-content">
            {activeTab === 'market' && renderAccountTab()}
            <div>
              <Button
                type="primary"
                style={{
                  height: 54,
                  borderRadius: 8,
                  backgroundColor: '#1677FF',
                  width: '100%',
                  fontSize: 24,
                  lineHeight: '22px',
                }}
                onClick={handleApply}
                loading={loading}
              >
                应用
              </Button>
            </div>
          </div>
        </div>
      </div>
      <Modal
        open={open}
        title="新建技能"
        onCancel={handleCancel}
        style={{ width: 640 }}
        footer={null}
        wrapClassName="skillModal"
      >
        <Upload
          name="file"
          listType="picture-card"
          className="avatar-uploader"
          showUploadList={false}
          beforeUpload={() => false}
          disabled
        >
          {fileId ? (
            <img
              src={images[fileId]}
              alt="avatar"
              style={{ width: 24, height: 24 }}
              onClick={() => {
                setOpenIcon(true)
                if (fileId) {
                  setTempFileId(fileId)
                }
              }}
            />
          ) : (
            uploadButton
          )}
        </Upload>
        <Form
          layout="vertical"
          form={form}
          className="formModal"
          onFinish={onFinish}
          initialValues={{
            allowUploadFile: '2',
          }}
          requiredMark={false}
        >
          <Form.Item
            name="name"
            label="技能名字"
            rules={[{ required: true, message: '请输入技能名字' }]}
          >
            <Input
              placeholder="请输入技能名字"
              style={{ width: 200, height: 40 }}
              size="large"
              maxLength={15}
            />
          </Form.Item>
          <Form.Item
            name="description"
            label="技能描述"
            rules={[{ required: true, message: '请输入技能描述' }]}
          >
            <Input
              placeholder="请输入技能描述"
              size="large"
              style={{ height: 40 }}
              maxLength={200}
            />
          </Form.Item>
          <Form.Item name="allowUploadFile" label="文件上传">
            <Radio.Group>
              <Radio value="1" style={{ flexDirection: 'row-reverse' }}>
                是否允许附件上传：是
              </Radio>
              <Radio value="2" style={{ flexDirection: 'row-reverse' }}>
                否
              </Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="prompt"
            label={
              <div className="skillPrompt">
                <span>技能prompt</span>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ImgIcon src={prompt} width={14} height={14} />
                  <span className="skillPrompt-desc">一键优化</span>
                </span>
              </div>
            }
            rules={[{ required: true, message: '请输入技能prompt' }]}
          >
            <Input.TextArea rows={5} placeholder="请输入技能prompt" />
          </Form.Item>
        </Form>
        <div className="modal-footer">
          <Button
            style={{
              height: 40,
              borderRadius: 8,
              fontSize: 14,
              lineHeight: '22px',
            }}
            onClick={handleCancel}
          >
            取消
          </Button>
          <Button
            style={{
              height: 40,
              borderRadius: 8,
              background: '#1677FF',
              color: '#fff',
              fontSize: 14,
              lineHeight: '22px',
            }}
            onClick={() => form.submit()}
            loading={loading}
          >
            确定
          </Button>
        </div>
      </Modal>
      <Modal
        open={openIcon}
        title={
          <>
            <LeftOutlined onClick={handleIconCancel} />
            <span style={{ paddingLeft: 24 }}>技能图像选择</span>
          </>
        }
        onCancel={handleIconCancel}
        style={{ width: 460 }}
        footer={null}
        wrapClassName="skillModal"
      >
        <div className="selectIcon">
          {tempFileId ? (
            <div className="selectIcon-icon">
              <ImgIcon className="icon-item" src={images[tempFileId]} />
            </div>
          ) : (
            <ImgIcon src={spaceIcon} width={58} height={59}></ImgIcon>
          )}
          <div className="selectIcon-title">技能图像</div>
        </div>
        <div className="iconList">
          {Object.entries(images)?.map(([iconName, url]) => (
            <ImgIcon
              className="icon-item"
              src={url}
              key={iconName}
              onClick={() => handleIconSelect(iconName)}
            />
          ))}
        </div>
        <div className="modal-footer">
          <Button
            style={{
              height: 40,
              borderRadius: 8,
              fontSize: 14,
              lineHeight: '22px',
            }}
            onClick={handleIconCancel}
          >
            取消
          </Button>
          <Button
            style={{
              height: 40,
              borderRadius: 8,
              background: '#1677FF',
              color: '#fff',
              fontSize: 14,
              lineHeight: '22px',
            }}
            onClick={confirmIcon}
            loading={loading}
          >
            确定
          </Button>
        </div>
      </Modal>
    </>
  )
}
