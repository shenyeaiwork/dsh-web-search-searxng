# dsh-web-search-searxng

**SearXNG-backed web search provider for the DeepSeek Harness (`ctx.web`)** / DeepSeek Harness 的 SearXNG 联网搜索 Provider

`dsh-web-search-searxng` 让**完全本地化**的 Harness Profile 也能跑实时、不受信任的网页搜索——通过自托管的
[SearXNG](https://docs.searxng.org/) 元搜索实例,**无需任何第三方搜索 API Key**。

This package adds a self-hosted, keyless search route for DeepSeek Harness profiles that run a **local** model.

---

## 为什么 / Why

Harness 自带的 DeepSeek / Perplexity / Exa 搜索 Provider 都走**外部付费后端**。当你的部署跑的是**本地模型**
（例如本地 vLLM 上的 DeepSeek-V4 / GLM 等，OpenAI 兼容端点）时，没有现成的服务端检索路径——模型只能生成，
不能做服务端搜索。

The shipped DeepSeek / Perplexity / Exa search providers all talk to external, paid backends. A deployment running a
**local** model (e.g. behind a local vLLM) has no out-of-the-box search route: the model only generates, it cannot perform
server-side retrieval.

SearXNG 正是自托管答案：它把几十个上游引擎聚合成一个 JSON API（`GET /search?q=...&format=json`）。本插件把该 API
映射到 Harness 标准化的 `WebSearchSource` 结构（url / title / snippet / publishedAt）。

SearXNG is the self-hosted answer: one JSON API in front of dozens of upstream engines. This provider maps that API onto
the harness's normalized `WebSearchSource` shape.

---

## 特性 / Features

- 🔒 **Zero external API key** —— 无任何第三方搜索凭据 / no third-party search credential
- 🏠 **Fully local** —— 搜索流量在你的自托管实例内闭环 / search stays inside your self-hosted instance
- 🔌 **Additive & opt-in** —— 不改 Harness 基础 bundle 默认值 / base bundle defaults untouched
- ✅ **100% 覆盖率单元测试** / 100% line/branch/function/statement coverage

---

## 安装 / Install

### 方式 1：从 npm（推荐使用者方式）/ From npm (for users)

```bash
npm install @shenyeaiwork/dsh-web-search-searxng
```

> ⚠️ **独立安装需注意 / Standalone-install gotcha**：目前 `@deepseek-ai/*` 公开的运行时包（`dsh-web`→`dsh-llm`→…）
> 在各自 `package.json` 里**漏声明了部分内部依赖**，导致仅 `npm i 本包` 时运行时链可能断（如缺 `@deepseek-ai/dsh-timeout`）。
> 在官方修复前，请用一条命令把运行时链补齐再运行：
>
> ```bash
> npm install --legacy-peer-deps @shenyeaiwork/dsh-web-search-searxng \
>   @deepseek-ai/cordis@4.0.1 @deepseek-ai/schemastery@3.18.1 \
>   @deepseek-ai/dsh-web@0.0.1-rc.1 @deepseek-ai/dsh-llm@0.0.1-rc.1 \
>   @deepseek-ai/dsh-timeout@0.0.1-rc.1 @deepseek-ai/dsh-launch-environment@0.0.1-rc.3 \
>   @deepseek-ai/dsh-invariants@0.0.1-rc.1
> ```
>
> 本插件的发布逻辑已验证通过（导入 + `apply()` 注册 provider 正常）；此注意事项只针对上游运行时。

Peer 依赖（Harness 运行时）来自 npm 公开包：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-web`、
`@deepseek-ai/dsh-launch-environment`、`@deepseek-ai/dsh-invariants`。

### 方式 2：从源码 / From source

```bash
git clone https://github.com/shenyeaiwork/dsh-web-search-searxng.git
```

### 跑一个 SearXNG 实例 / Run a SearXNG instance

```yaml
# docker-compose.yml
globals:
  - searxng
```

在 SearXNG 配置中开启 JSON 输出（本插件依赖它）：

```yaml
# settings.yml
search:
  formats:
    - html
    - json
```

> 提示 / Tips：本地无 Docker 环境时，也可用 Python venv 运行 SearXNG，监听 `127.0.0.1` 上一个端口即可。

---

## 配置 / Config

| Key | 默认 / Default | 含义 / Meaning |
|---|---|---|
| `baseURL` | `http://127.0.0.1:8888` | SearXNG 根地址，自动追加 `/search` / SearXNG root URL; `/search` is appended. |
| `numResults` | *(无)* | 默认结果上限；SearXNG 无按请求的控制，由 seam 用 `maxResults` 在返回时截断 / default result cap; the seam enforces `maxResults`. |

```yaml
# $DSH_HOME/settings.yaml
llm-deepseek:          # your local model, unchanged
  baseURL: http://127.0.0.1:8012/v1
web:
  searchProvider: searxng
web-search-searxng:
  baseURL: http://127.0.0.1:8888
```

---

## 行为 / Behavior

- 发送 `GET {baseURL}/search?q=<query>&format=json`，带 `redirect: 'error'`（纵深防御；请求不携带任何凭据）。
- 把 `url`、`title`、`content`→snippet、可选 `publishedDate`→`publishedAt` 映射到 `WebSearchSource`。
- 丢弃没有可引用 URL 的结果；仅 URL 的结果保留（title/snippet 按 seam 契约为可选）。
- 不生成答复内容（SearXNG 是聚合，不做合成回答）。
- HTTP/网络/解析失败 → `WEB_PROVIDER_ERROR`；abort → `WEB_ABORTED`。

---

## 已知限制 / Known Limitations and Deferred Work

- **无按请求的结果数控制**：SearXNG JSON API 没有 `count` 参数，`numResults` 不向上游强制；由 harness `ctx.web`
  seam 通过 `maxResults` 返回时截断。提供一个按查询封顶结果的专用引擎/插件为待办。
- **仅聚合、不合成回答**：本插件只返回原始 `url/title/snippet`，绝不拼装答复；答案生成属于 agent 循环，不在本插件。
- **`publishedAt` 依赖上游引擎**：许多引擎不提供发布日期，映射结果常为 `undefined`，消费方应视其为可选。
- **结果质量取决于配置的上游引擎集**：插件把查询透传给 SearXNG 启用的引擎；Google/DDG 等的反机器人/CAPTCHA 策略
  会静默降低召回，调优引擎集属于运维职责。
- **需要一个自托管 SearXNG 实例**：本包不内置 SearXNG，运维方须自跑一个并把 JSON API 暴露在 `baseURL`。

---

## 安全说明 / Security note

这是一个**搜索** provider：模型从不挑选请求目标，因此不具备 `@deepseek-ai/dsh-web-fetch-http`（基础 bundle 中刻意不挂载）
的 SSRF 攻击面。请把 SearXNG 绑定到受信接口（如 `127.0.0.1`），并把其上游流量纳入你的网络策略。

This is a **search** provider: the model never chooses the request target, so it does not carry the SSRF surface of the
(by design unmounted) fetch plugin. Keep SearXNG bound to trusted interfaces and route its upstream traffic through your
network policy.

---

## 开发 / Development

```bash
npm install         # install deps (needs the @deepseek-ai/* peers)
npm run build
npm test
npm run lint
```

- 单元测试：23 个，`src/` 覆盖率 **100%**（行/分支/函数/语句）。
- 类型 `tsc -b`、lint `oxlint` 干净。

---

## 许可 / License

MIT
