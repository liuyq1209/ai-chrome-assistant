import { htmlToLLMMarkdown } from './html-to-llm-markdown';

export function convertHtmlToLlmMarkdown(html: string): string {
    return htmlToLLMMarkdown(html, {
        useGfm: true,
        headingStyle: 'setext',
        removeImages: 'src',
    });
}

export default convertHtmlToLlmMarkdown;
