import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const cases = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/cases' }),
  schema: z.object({
    caseId: z.string(),
    order: z.number(),
    codename: z.string(),
    title: z.string(),
    titleEn: z.string(),
    domain: z.string(),
    domainEn: z.string(),
    publishedAt: z.string(),
    updatedAt: z.string(),
    readingMinutes: z.number(),
    math: z.boolean().default(false),
    diagramKey: z.enum(['quant-spine', 'agent-control', 'multiplatform-matrix']),
    summaryZh: z.string(),
    summaryEn: z.string(),
    constraints: z.array(z.string()),
    invariants: z.array(z.string()),
    nonGoals: z.array(z.string()),
    stack: z.array(z.string()),
  }),
});

export const collections = { cases };
