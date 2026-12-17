import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/env.js';
import { crawl4ai } from '../src/providers/crawl/crawl4ai.js';
import { CrawlRequestSchema } from '../src/types.js';

const originalToken = env.crawl4aiApiToken;
const originalUrl = env.crawl4aiUrl;
const context = { getKey: async () => undefined };

afterEach(() => {
  env.crawl4aiApiToken = originalToken;
  env.crawl4aiUrl = originalUrl;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Crawl4AI authentication', () => {
  it.each([
    ['client-token', 'server-token', 'client-token'],
    ['', 'server-token', 'server-token'],
    ['', '', ''],
  ])('resolves client token %j with server token %j', async (clientToken, serverToken, expected) => {
    vi.stubEnv('HDSEARCH_CRAWL4AI_API_TOKEN', clientToken);
    vi.stubEnv('CRAWL4AI_API_TOKEN', serverToken);
    vi.resetModules();

    const { env: config } = await import('../src/env.js');
    expect(config.crawl4aiApiToken).toBe(expected);
  });

  it.each(['operator-test-token', ''])('sends a bearer header only when configured (%j)', async (token) => {
    env.crawl4aiApiToken = token;
    env.crawl4aiUrl = 'http://crawler:11235/';
    const fetchMock = vi.fn().mockResolvedValue(Response.json({
      success: true,
      results: [{ success: true, url: 'https://example.com/', status_code: 200, markdown: { raw_markdown: '# Example' } }],
    }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await crawl4ai.crawl(CrawlRequestSchema.parse({ url: 'https://example.com/', noCache: true }), context);

    const [url, options] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://crawler:11235/crawl');
    const headers = new Headers(options.headers);
    expect(headers.get('authorization')).toBe(token ? `Bearer ${token}` : null);
    expect(headers.get('content-type')).toBe('application/json');
    expect(JSON.parse(options.body).urls).toEqual(['https://example.com/']);
    expect(result.markdown).toBe('# Example');
    expect(result.source).toBe('crawl4ai');
  });

  it('surfaces authentication rejection without retrying anonymously', async () => {
    env.crawl4aiApiToken = 'wrong-test-token';
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ detail: 'Unauthorized' }, { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(crawl4ai.crawl(CrawlRequestSchema.parse({ url: 'https://example.com/' }), context))
      .rejects.toMatchObject({ name: 'ProviderError', provider: 'crawl4ai', status: 401, retryable: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('surfaces failed crawl results even when the server returns HTTP 200', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      success: true,
      results: [{ success: false, error_message: 'Navigation failed', status_code: 0 }],
    })));

    await expect(crawl4ai.crawl(CrawlRequestSchema.parse({ url: 'https://example.com/' }), context))
      .rejects.toMatchObject({ name: 'ProviderError', provider: 'crawl4ai', message: 'Navigation failed' });
  });
});
