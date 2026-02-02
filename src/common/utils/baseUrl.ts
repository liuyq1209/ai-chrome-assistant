const DOMAINS = {
    prod: 'eiplite.htsc.com.cn/webassist',
    test: 'webassist.saassit.htsc.com.cn/webassist'
} as const;

/** getAppKey 接口的域名（与 webassist 不同） */
const GET_APPKEY_DOMAINS = {
    prod: 'eip.htsc.com.cn',
    test: 'eipsit.htsc.com.cn'
} as const;

const GET_APPKEY_PATH = '/HTAI/v2/api/aiAgent/kg-server/app/getApikeyLink';

const CONFIG = {
    // 优先使用 PLASMO_TAG，如果没有则使用 PLASMO_PUBLIC_ENV，最后使用 NODE_ENV
    DOMAIN: (() => {
        const env = process.env.PLASMO_TAG;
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
    return process.env.PLASMO_TAG === 'prod' ? 'https://eiplite.htsc.com.cn/webassist' : 'http://eipsit.htsc.com.cn/webassist';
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
    const domain = process.env.PLASMO_TAG === 'prod' ? GET_APPKEY_DOMAINS.prod : GET_APPKEY_DOMAINS.test;
    return `http://${domain}${GET_APPKEY_PATH}`;
};

/** 智能体配置接口域名 */
const APP_CONFIG_DOMAINS = {
    prod: 'saascore.htsc:7401',
    test: 'hihub.sit.saas.htsc'
} as const;

const APP_CONFIG_PATH = '/llmpf/api/proxy/api/v1/get_app_config_preview';

/**
 * 获取智能体配置接口的完整 URL
 */
export const getAppConfigApiUrl = (): string => {
    const domain = process.env.PLASMO_TAG === 'prod' ? APP_CONFIG_DOMAINS.prod : APP_CONFIG_DOMAINS.test;
    return `http://${domain}${APP_CONFIG_PATH}`;
};