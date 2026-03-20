const DOMAINS = {
    prod: 'eiplite.htsc.com.cn/webassist',
    test: 'webassist.saassit.htsc.com.cn/webassist',
    eiplite: 'eiplite.htsc.com.cn/webassist'
} as const;



const CONFIG = {
    // 优先使用 PLASMO_TAG，如果没有则使用 PLASMO_PUBLIC_ENV，最后使用 NODE_ENV
    DOMAIN: (() => {
        const env = process.env.PLASMO_TAG;
        if (env === 'eiplite') {
            return DOMAINS.eiplite;
        }
        return env === 'prod' ? DOMAINS.prod : DOMAINS.test;
    })(),
    PROTOCOL: 'https'
} as const;

console.log('Environment check:', {
    PLASMO_TAG: process.env.PLASMO_TAG,
    selectedDomain: CONFIG.DOMAIN
});

/**
 * Get base URL based on current environment
 */
export const getBaseUrl = (): string => {
    return `${CONFIG.PROTOCOL}://${CONFIG.DOMAIN}`;
};

/**
 * 根据环境表示，获取外部页面的 base URL，用于跳转外部页面
 */
export const getExternalBaseUrl = (): string => {
    const env = process.env.PLASMO_TAG;
    if (env === 'eiplite') {
        return 'https://eiplite.htsc.com.cn/webassist';
    }
    return env === 'prod' ? 'http://eip.htsc.com.cn/webassist' : 'http://eipsit.htsc.com.cn/webassist';
};
export const getToAgentPath = (): string => {
    const env = process.env.PLASMO_TAG;
    if (env === 'eiplite' || env === 'prod') {
        return 'http://eip.htsc.com.cn/webassist';
    }
    return 'http://eipsit.htsc.com.cn/webassist';
}

/**
 * 外部资源（如图片）URL 前缀
 */
export const getExternalAssetBaseUrl = (): string => {
    const env = process.env.PLASMO_TAG;
    if (env === 'eiplite') {
        return 'https://eiplite.htsc.com.cn';
    }
    return env === 'prod' ? 'http://eip.htsc.com.cn' : 'http://eipsit.htsc.com.cn';
};

/**
 * 将图片路径补全为完整 URL
 */
export const buildExternalAssetUrl = (path?: string | null): string | null => {
    if (!path) return null;
    if (/^https?:\/\//i.test(path)) return path;
    const base = getExternalAssetBaseUrl().replace(/\/+$/, '');
    const cleanPath = String(path).replace(/^\/+/, '');
    return `${base}/${cleanPath}`;
};

/**
 * Build full API URL with given path
 */
export const buildApiUrl = (path: string): string => {
    return `${getBaseUrl()}${path}`;
};

/**
 * Get WebSocket URL for Browser Tool service
 */
export const getBrowserToolWebSocketUrl = (): string => {
    const protocol = CONFIG.PROTOCOL === 'https' ? 'wss' : 'ws';
    return `${protocol}://${CONFIG.DOMAIN}/ws/browser-tool`;
    // return `ws://127.0.0.1:80/ws/browser-tool`;
};

/**
 * getAppKey 接口完整 URL，统一在此管理
 */
export const getAppKeyApiUrl = (): string => {
    const env = process.env.PLASMO_TAG;
    if (env === 'prod' || env === 'eiplite' || env === 'eip') {
        return 'http://eip.htsc.com.cn/webassist/agent-market-backend/kg-server/app/getApikey';
    } else {
        // 默认为测试环境
        return 'http://eipsit.htsc.com.cn/HTAI/v2/api/aiAgent/kg-server/app/getApikey';
    }
};

/** 智能体配置接口域名 */
const APP_CONFIG_DOMAINS = {
    prod: 'eip.htsc.com.cn/webassist/config-backend',
    eiplite: 'eip.htsc.com.cn/webassist/config-backend',
    test: 'hiagenthub.sit.saas.htsc'
} as const;

const APP_CONFIG_PATH = '/llmpf/api/proxy/api/v1/get_app_config_preview';

const UPDATE_CONVERSATION_PATH = '/llmpf/api/proxy/api/v1/update_conversation';

const SAVE_EXPERIENCE_PATH = '/web/assistant/experience/saveExperience';

const GET_EXPERIENCE_LIST_PATH = '/web/assistant/experience/getExperienceList';

const DELETE_EXPERIENCE_PATH = '/web/assistant/experience/deleteExperience';

/**
 * 获取智能体配置接口的完整 URL
 */
export const getAppConfigApiUrl = (): string => {
    const domain = process.env.PLASMO_TAG === 'prod' || process.env.PLASMO_TAG === 'eiplite' || process.env.PLASMO_TAG === 'eip' ? APP_CONFIG_DOMAINS.prod : APP_CONFIG_DOMAINS.test;
    return `http://${domain}${APP_CONFIG_PATH}`;
};

/**
 * 获取更新会话接口的完整 URL（智能体模式下 send 使用）
 */
export const getUpdateConversationApiUrl = (): string => {
    const domain = process.env.PLASMO_TAG === 'prod' || process.env.PLASMO_TAG === 'eiplite' || process.env.PLASMO_TAG === 'eip' ? APP_CONFIG_DOMAINS.prod : APP_CONFIG_DOMAINS.test;
    return `http://${domain}${UPDATE_CONVERSATION_PATH}`;
};

/**
 * 获取保存体验接口的完整 URL
 */
export const getSaveExperienceApiUrl = (): string => {
    const baseUrl = getExternalBaseUrl();
    // 移除末尾可能的斜杠，然后拼接路径
    const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
    return `${cleanBaseUrl}${SAVE_EXPERIENCE_PATH}`;
};

/**
 * 获取体验列表接口的完整 URL
 */
export const getExperienceListApiUrl = (): string => {
    const baseUrl = getExternalBaseUrl();
    // 移除末尾可能的斜杠，然后拼接路径
    const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
    return `${cleanBaseUrl}${GET_EXPERIENCE_LIST_PATH}`;
};

/**
 * 获取删除体验接口的完整 URL
 */
export const getDeleteExperienceApiUrl = (): string => {
    const baseUrl = getExternalBaseUrl();
    const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
    return `${cleanBaseUrl}${DELETE_EXPERIENCE_PATH}`;
};

export const NEW_AGENT_PATH = process.env.PLASMO_TAG === 'test' ? 'http://eipuat.htsc.com.cn/llmpf/product/llm/' : 'http://eiplite.htsc.com.cn/llmpf/product/llm/';