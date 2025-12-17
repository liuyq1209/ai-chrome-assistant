const DOMAINS = {
    prod: 'eiplite.htsc.com.cn/webassist',
    test: 'webassist.saassit.htsc.com.cn/webassist'
} as const;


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
};