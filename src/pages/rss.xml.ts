import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { CANONICAL_ORIGIN, SITE_SLOGAN_ZH, SITE_TITLE } from '../consts';

export async function GET(context: APIContext) {
  const cases = (await getCollection('cases')).sort((a, b) => a.data.order - b.data.order);
  return rss({
    title: SITE_TITLE,
    description: SITE_SLOGAN_ZH,
    site: context.site || CANONICAL_ORIGIN,
    items: cases.map((entry) => ({
      title: `${entry.data.caseId} · ${entry.data.title}`,
      pubDate: new Date(entry.data.publishedAt),
      description: `${entry.data.summaryZh} (${entry.data.summaryEn})`,
      link: `/cases/${entry.id}/`,
    })),
    customData: `<language>zh-cn</language>`,
  });
}
