/**
 * `@deepseek-ai/dsh-web-search-searxng`: registers a SearXNG-backed
 * `WebSearchProvider` with `ctx.web`. A function/namespace plugin (NOT a
 * default-export service): a search provider does not own the `ctx.web` key —
 * it registers INTO the seam's provider registry, exactly as
 * `@deepseek-ai/dsh-web-search-deepseek` does. The key is owned by
 * `@deepseek-ai/dsh-web`.
 *
 * SearXNG is a self-hosted metasearch engine (Docker image `searxng/searxng`);
 * this provider lets a local DeepSeek Harness profile run untrusted, live web
 * searches without any third-party search API key.
 *
 * @module @deepseek-ai/dsh-web-search-searxng
 */
import z from '@deepseek-ai/schemastery';
import { SearxngSearchProvider, SEARXNG_DEFAULT_BASE_URL, } from "./provider.js";
export { SEARXNG_DEFAULT_BASE_URL, SEARXNG_PROVIDER_ID, SearxngSearchProvider, } from "./provider.js";
/** Cordis plugin name used by loader diagnostics. */
export const name = 'web-search-searxng';
/** The web seam this provider registers into. */
export const inject = ['web'];
export const Config = z.object({
    baseURL: z.string(),
    numResults: z.number().step(1).min(1),
});
/** Register the SearXNG search provider with `ctx.web`. */
export function apply(ctx, config) {
    ctx.web.registerSearchProvider(new SearxngSearchProvider({
        baseURL: config.baseURL ?? SEARXNG_DEFAULT_BASE_URL,
        ...config.numResults !== undefined ? { numResults: config.numResults } : {},
    }));
}
//# sourceMappingURL=index.js.map