/**
 * `SearxngSearchProvider`: a `WebSearchProvider` backed by a self-hosted
 * SearXNG metasearch instance (`GET /search?q=...&format=json`). It maps each
 * result's `url`, `title`, `content` (snippet) and optional `publishedDate` to
 * the normalized source shape. No generated answer is returned (SearXNG
 * aggregates upstream results, it does not synthesize text), so `content` is
 * omitted.
 *
 * Unlike credential-bearing providers, SearXNG carries no secret in the
 * request, so HTTP redirects are still rejected (`redirect: 'error'`) purely
 * as defense-in-depth against an unexpected redirect to an unintended origin.
 *
 * @module @deepseek-ai/dsh-web-search-searxng/provider
 */
import type { WebSearchProvider, WebSearchRequest, WebSearchResult, WebSearchSource } from '@deepseek-ai/dsh-web';
import type { SearxngResponse, SearxngResult } from './types.ts';
/** Stable id this provider registers under. */
export declare const SEARXNG_PROVIDER_ID = "searxng";
/** Default SearXNG instance URL; `/search` is the operation. */
export declare const SEARXNG_DEFAULT_BASE_URL = "http://127.0.0.1:8888";
/** Resolved provider options (the plugin's `apply` supplies constant defaults). */
export interface SearxngSearchProviderOptions {
    /** SearXNG root URL; `/search` is appended. */
    baseURL: string;
    /** Default result count when a request carries no `maxResults`. */
    numResults?: number;
}
/**
 * Map one SearXNG result to a normalized source. A result without a real URL
 * is dropped (there is no citeable target to return). Title, snippet
 * (`content`) and `publishedDate` are optional per the seam contract.
 *
 * @param result - one entry of SearXNG's `results[]`.
 * @returns the normalized source, or `undefined` when the entry has no URL.
 */
export declare function mapSearxngResult(result: SearxngResult): WebSearchSource | undefined;
/**
 * Map a SearXNG response envelope to a normalized search result. Entries
 * without a citeable URL are dropped ({@link mapSearxngResult}).
 *
 * @param response - the parsed `GET /search?format=json` response body.
 * @returns the normalized result.
 */
export declare function mapSearxngResponse(response: SearxngResponse): WebSearchResult;
/** The SearXNG-backed search provider; HTTP redirects fail as `WEB_PROVIDER_ERROR`. */
export declare class SearxngSearchProvider implements WebSearchProvider {
    private readonly options;
    readonly id = "searxng";
    constructor(options: SearxngSearchProviderOptions);
    available(): boolean;
    search(request: WebSearchRequest, signal?: AbortSignal): Promise<WebSearchResult>;
}
//# sourceMappingURL=provider.d.ts.map