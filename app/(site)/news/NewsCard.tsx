import Image from 'next/image';
import Link from 'next/link';
import type { SanityArticleListItem } from '@/lib/sanity/queries';
import styles from './news.module.css';

export const categoryLabels = {
  riot: 'Riot Games',
  esports: 'Esports',
  streamers: 'Streamers',
  patches: 'Patches',
};

export function NewsCard({ article, lead = false, related = false }: {
  article: SanityArticleListItem;
  lead?: boolean;
  related?: boolean;
}) {
  const Heading = related ? 'h3' : 'h2';
  const date = new Date(article.publishedAt).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
  return (
    <Link href={'/news/' + article.slug} className={styles.card} data-lead={lead}>
      <div className={styles.image}>
        <Image src={article.heroImage.url} alt={article.heroImage.alt || article.title}
          fill loading={lead ? 'eager' : 'lazy'} sizes="(max-width: 760px) 100vw, (max-width: 1120px) 50vw, 540px" />
      </div>
      <div className={styles.copy}>
        <div className={styles.byline}>
          <span className={styles.category}>{categoryLabels[article.category]}</span>
          <time dateTime={article.publishedAt}>{date}</time>
        </div>
        <Heading>{article.title}</Heading>
        {!related && <p>{article.excerpt}</p>}
        <span className={styles.more}>Read more →</span>
      </div>
    </Link>
  );
}
