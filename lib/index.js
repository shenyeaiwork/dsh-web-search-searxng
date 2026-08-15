import z from "@deepseek-ai/schemastery";
import { WebError } from "@deepseek-ai/dsh-web";
//#region lib/types/provider.js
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
/** Stable id this provider registers under. */
const SEARXNG_PROVIDER_ID = "searxng";
/** Default SearXNG instance URL; `/search` is the operation. */
const SEARXNG_DEFAULT_BASE_URL = "http://127.0.0.1:8888";
/** Attribution header sent on every request. Bump with the package version. */
const USER_AGENT = "deepseek-harness/0.1.0";
/**
* Map one SearXNG result to a normalized source. A result without a real URL
* is dropped (there is no citeable target to return). Title, snippet
* (`content`) and `publishedDate` are optional per the seam contract.
*
* @param result - one entry of SearXNG's `results[]`.
* @returns the normalized source, or `undefined` when the entry has no URL.
*/
function mapSearxngResult(result) {
	const url = result.url?.trim();
	if (url === void 0 || url.length === 0) return void 0;
	const snippet = result.content?.trim();
	return {
		url,
		...result.title != null && result.title.trim().length > 0 ? { title: result.title } : {},
		...snippet !== void 0 && snippet.length > 0 ? { snippet } : {},
		...result.publishedDate != null && result.publishedDate.length > 0 ? { publishedAt: result.publishedDate } : {}
	};
}
/**
* Map a SearXNG response envelope to a normalized search result. Entries
* without a citeable URL are dropped ({@link mapSearxngResult}).
*
* @param response - the parsed `GET /search?format=json` response body.
* @returns the normalized result.
*/
function mapSearxngResponse(response) {
	return {
		sources: (response.results ?? []).map(mapSearxngResult).filter((source) => source !== void 0),
		truncated: false
	};
}
/** The SearXNG-backed search provider; HTTP redirects fail as `WEB_PROVIDER_ERROR`. */
var SearxngSearchProvider = class {
	options;
	id = SEARXNG_PROVIDER_ID;
	constructor(options) {
		this.options = options;
	}
	available() {
		return isValidBaseUrl(this.options.baseURL) && (this.options.numResults === void 0 || isPositiveInteger(this.options.numResults));
	}
	async search(request, signal) {
		const url = new URL(`${this.options.baseURL}/search`);
		url.searchParams.set("q", request.query);
		url.searchParams.set("format", "json");
		let response;
		try {
			response = await fetch(url, {
				method: "GET",
				redirect: "error",
				headers: {
					"accept": "application/json",
					"user-agent": USER_AGENT
				},
				...signal !== void 0 ? { signal } : {}
			});
		} catch (error) {
			if (isAbortError(error)) throw new WebError("SearXNG search aborted", "WEB_ABORTED", { cause: error });
			throw new WebError(`SearXNG search request failed: ${String(error)}`, "WEB_PROVIDER_ERROR", { cause: error });
		}
		if (!response.ok) {
			let message = `SearXNG API error (HTTP ${response.status})`;
			try {
				const parsed = await response.json();
				const detail = parsed.error ?? parsed.message;
				if (detail !== void 0 && detail.length > 0) message = detail;
			} catch (error) {
				if (isAbortError(error)) throw new WebError("SearXNG search aborted", "WEB_ABORTED", { cause: error });
			}
			throw new WebError(message, "WEB_PROVIDER_ERROR");
		}
		try {
			return mapSearxngResponse(await response.json());
		} catch (error) {
			if (isAbortError(error)) throw new WebError("SearXNG search aborted", "WEB_ABORTED", { cause: error });
			throw new WebError(`SearXNG returned an unprocessable response body: ${String(error)}`, "WEB_PROVIDER_ERROR", { cause: error });
		}
	}
};
/** True when `baseURL` parses as an absolute URL (a cheap local config check). */
function isValidBaseUrl(baseURL) {
	return URL.canParse(baseURL);
}
/** True for a request limit that can be honored (a positive whole number). */
function isPositiveInteger(value) {
	return Number.isInteger(value) && value > 0;
}
/** True for a fetch/`AbortSignal` abort, surfaced as `WEB_ABORTED`. */
function isAbortError(error) {
	return error instanceof DOMException && error.name === "AbortError";
}
//#endregion
//#region lib/types/index.js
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
/** Cordis plugin name used by loader diagnostics. */
const name = "web-search-searxng";
/** The web seam this provider registers into. */
const inject = ["web"];
const Config = z.object({
	baseURL: z.string(),
	numResults: z.number().step(1).min(1)
});
/** Register the SearXNG search provider with `ctx.web`. */
function apply(ctx, config) {
	ctx.web.registerSearchProvider(new SearxngSearchProvider({
		baseURL: config.baseURL ?? "http://127.0.0.1:8888",
		...config.numResults !== void 0 ? { numResults: config.numResults } : {}
	}));
}
//#endregion
export { Config, SEARXNG_DEFAULT_BASE_URL, SEARXNG_PROVIDER_ID, SearxngSearchProvider, apply, inject, name };
