import type { ReactNode } from 'react';

import type { OriginBlockView, OriginItemView, TextRange } from '../types';
import styles from '../index.module.less';

/**
 * OriginViewer 属性：
 * - blocks: 经过 `composeOriginContent` 处理后的原文区块结构。
 * - renderSegments: 由父组件传入的渲染函数，用于接入高亮逻辑。
 */
type OriginViewerProps = {
  blocks: OriginBlockView[];
  renderSegments: (text: string, range: TextRange | undefined, keyPrefix: string) => ReactNode;
};

/**
 * 展示原文区块列表，根据 renderSegments 的渲染策略高亮内容。
 * 组件不关心高亮状态本身，仅负责将结构化文本与渲染函数组合输出。
 */
const OriginViewer = ({ blocks, renderSegments }: OriginViewerProps) => {
  return (
    <div className={styles.originCardStack}>
      {blocks.map((block, blockIndex) => (
        <section key={block.key ?? `block-${blockIndex}`} className={styles.originCard}>
          {block.title?.text && (
            <header className={styles.originCardHeader} style={{ whiteSpace: 'pre-wrap' }}>
              {renderSegments(
                block.title.text,
                block.title.range,
                `origin-block-${blockIndex}-title`,
              )}
              {block.title?.pubTime && (
                <time className={styles.originCardMeta}>{block.title.pubTime}</time>
              )}
            </header>
          )}
          {block.items.length > 0 && (
            <div className={styles.originCardBody}>
              {block.items.map((item: OriginItemView, itemIndex: number) => (
                <article key={item.key ?? `item-${itemIndex}`} className={styles.originResult}>
                  {item.title?.text && (
                    <h4 className={styles.originResultTitle} style={{ whiteSpace: 'pre-wrap' }}>
                      <span className={styles.originResultTitleText}>
                        {renderSegments(
                          item.title.text,
                          item.title.range,
                          `origin-block-${blockIndex}-item-${itemIndex}-title`,
                        )}
                      </span>
                      {item.title?.pubTime && (
                        <time className={styles.originResultMeta}>{item.title.pubTime}</time>
                      )}
                    </h4>
                  )}
                  {item.content?.text && (
                    <p className={styles.originResultContent}>
                      {renderSegments(
                        item.content.text,
                        item.content.range,
                        `origin-block-${blockIndex}-item-${itemIndex}-content`,
                      )}
                    </p>
                  )}
                  {!item.title?.pubTime && item.content?.pubTime && (
                    <time className={styles.originResultMeta}>{item.content.pubTime}</time>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
};

export default OriginViewer;

