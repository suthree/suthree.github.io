export const SITE_AUTHOR = 'suthree';
export const SITE_TITLE = 'suthree · 系统架构与确定性工程';
export const SITE_ROLE_ZH = '系统架构师 · 量化数据底座 / 多智能体控制面 / 多端工程体系';
export const SITE_ROLE_EN =
  'Systems Architect — Quantitative Infrastructure & Deterministic AI Engineering';

export const SITE_SLOGAN_ZH =
  '构建无未来函数的量化数据底座、零轮询确定性 AI 研发控制面与反膨胀多端系统。';
export const SITE_SLOGAN_EN =
  'Designing point-in-time market data spines, zero-polling AI engineering control planes, and zero-bloat multi-platform systems.';

export const GITHUB_URL = 'https://github.com/suthree';
export const CANONICAL_ORIGIN = (
  import.meta.env.PUBLIC_SITE_URL || 'https://suthree.github.io'
).replace(/\/+$/, '');

export const MEDIA_BASE_URL = (import.meta.env.PUBLIC_MEDIA_BASE_URL || '').replace(/\/+$/, '');
export const CF_BEACON_TOKEN = import.meta.env.PUBLIC_CF_BEACON_TOKEN || '';

export const IS_CF_PREVIEW =
  process.env.CF_PAGES === '1' &&
  Boolean(process.env.CF_PAGES_BRANCH) &&
  process.env.CF_PAGES_BRANCH !== 'main';

export function resolveMediaUrl(assetPath: string): string {
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return MEDIA_BASE_URL ? `${MEDIA_BASE_URL}${normalized}` : normalized;
}
