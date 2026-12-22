import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/works' }),
  schema: z.object({
    title: z.string(),
    category: z.enum(['studio', 'gallery', 'other']).default('other'),
    date: z.date(),
    image: z.string(),
    description: z.string().optional(),
  }),
});

const exhibitions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/exhibitions' }),
  schema: z.object({
    title: z.string(),
    artist: z.string().optional(),
    exhibitionType: z.string().optional(),
    status: z.enum(['current', 'next', 'upcoming', 'past']).default('past'),
    period: z.string().optional(),
    image: z.string().optional(),
    images: z.array(z.string()).optional(),
    description: z.string().optional(),
    note: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: z.object({
    title: z.string(),
    status: z.enum(['upcoming', 'past']).default('past'),
    period: z.string().optional(),
    image: z.string().optional(),
    images: z.array(z.string()).optional(),
    description: z.string().optional(),
    applyUrl: z.string().optional(),
    note: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const contents = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/contents' }),
  schema: z.object({
    title: z.string(),
    series: z.enum(['sigotobito', 'photolife']).default('sigotobito'),
    date: z.date(),
    thumbnail: z.string(),
    note: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

// みんなのZINE。scripts/import-zine.mjs が作る（手で書かない）。題名・作者名・ひとこと・draft は直してよい
const zinePhoto = z.object({
  ref: z.number().int(), zoom: z.number(), fx: z.number(), fy: z.number(),
  fs: z.number(), fh: z.number(), py: z.number(), fw: z.number(), px: z.number(),
}).nullable();
const zines = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/zines' }),
  schema: z.object({
    title: z.string(),
    author: z.string(),
    comment: z.string().default(''),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    settings: z.object({
      format: z.enum(['a6', 'a5']), template: z.enum(['std', 'wa']),
      toji: z.number(), tojiGap: z.number(), margin: z.number(), height: z.number(),
      stitch: z.enum(['yotsume', 'koki']).default('yotsume'), thread: z.enum(['ivory', 'kuro', 'shiro', 'khaki', 'kon']).default('kuro'),
    }),
    photos: z.array(z.object({ src: z.string(), w: z.number(), h: z.number() })),
    cover: z.object({ layout: z.string(), photos: z.array(zinePhoto) }),
    spreads: z.array(z.object({ layout: z.string(), photos: z.array(zinePhoto) })),
  }),
});

export const collections = { works, exhibitions, events, contents, zines };
