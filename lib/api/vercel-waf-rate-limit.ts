import { checkRateLimit } from '@vercel/firewall';

export const QURABIC_PROXY_RATE_LIMIT_ID = 'qurabic-upstream-proxy';

type Environment = Record<string, string | undefined>;
type RateLimitCheck = (
  rateLimitId: string,
  options: { request: Request; timeout: number },
) => Promise<{ rateLimited: boolean; error?: 'not-found' | 'blocked' }>;

export type ProxyRateLimitResult = 'allowed' | 'limited' | 'unavailable';

export async function checkQurabicProxyRateLimit(
  request: Request,
  environment: Environment = process.env,
  check: RateLimitCheck = checkRateLimit,
): Promise<ProxyRateLimitResult> {
  const isProduction = environment.NODE_ENV === 'production' || environment.VERCEL === '1';
  if (!isProduction) return 'allowed';

  try {
    const result = await check(QURABIC_PROXY_RATE_LIMIT_ID, { request, timeout: 1000 });
    if (result.error) return 'unavailable';
    return result.rateLimited ? 'limited' : 'allowed';
  } catch {
    return 'unavailable';
  }
}
