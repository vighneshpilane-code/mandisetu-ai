import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://mandisetu-ai.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/crop-guide', '/finance', '/dairy', '/login'];
  const now = new Date();
  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : 0.8,
  }));
}
