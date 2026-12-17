/** 基于官方 Exa 适配器，按 rc.3 的服务接口动态解析凭据。 */
import type { Context } from '@deepseek-ai/cordis'
import { credentialRef } from '@deepseek-ai/dsh-credentials'
import { WebError } from '@deepseek-ai/dsh-web'
import { fetchContents } from './contents.ts'
import {
  ExaSearchProvider, EXA_PROVIDER_ID, EXA_DEFAULT_BASE_URL,
  EXA_DEFAULT_HIGHLIGHTS_PER_RESULT, EXA_DEFAULT_SEARCH_TYPE,
} from './provider.ts'

export * from './provider.ts'
export const name = 'web-search-exa'
export const inject = ['web', 'credentials']

export function apply(ctx: Context): void {
  const ref = credentialRef('EXA_API_KEY')
  async function resolveKey() {
    const key = (await ctx.credentials.resolve(ref))?.value.trim()
    if (!key) throw new WebError('请先在「插件 → 已安装 → Exa 网页搜索与获取」中保存 API Key', 'WEB_PROVIDER_CREDENTIAL_MISSING')
    return key
  }
  function searchProvider(apiKey: string) {
    return new ExaSearchProvider({
      apiKey,
      baseURL: EXA_DEFAULT_BASE_URL,
      searchType: EXA_DEFAULT_SEARCH_TYPE,
      highlightsPerResult: EXA_DEFAULT_HIGHLIGHTS_PER_RESULT,
    })
  }
  // 只在 Web 宿主提供测试入口。密钥由宿主解析，客户端仅收到固定的状态码。
  ctx.inject(['webServer'], host => {
    let testing = false
    host.effect(() => host.webServer.register({
      kind: 'exact', path: '/api/exa-local/test', auth: 'required',
      async handler(req, res, peer) {
        function reply(status: string, code = 200) {
          res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
          res.end(JSON.stringify({ status }))
        }
        if (req.method !== 'POST') return reply('denied', 405)
        if (peer?.principal.kind !== 'owner' || req.headers['x-exa-test'] !== '1') return reply('denied', 403)
        if (testing) return reply('busy', 429)
        testing = true
        const signal = AbortSignal.timeout(12000)
        try {
          const key = (await ctx.credentials.resolve(ref))?.value.trim()
          if (!key) return reply('missing')
          await searchProvider(key).search({ query: 'Exa', maxResults: 1 }, signal)
          reply('ok')
        } catch (error) {
          const code = (error as { exaStatus?: number })?.exaStatus
          if (signal.aborted) return reply('timeout')
          if (code === 401 || code === 403) return reply('unauthorized')
          if (code === 402) return reply('quota')
          if (code === 429) return reply('limited')
          reply('network')
        } finally {
          testing = false
        }
      },
    }), 'Exa 连接测试')
  })
  const common = {
    id: EXA_PROVIDER_ID,
    title: 'Exa',
    available: () => true,
    ready: async () => (await ctx.credentials.describe(ref)).configured,
  }
  ctx.web.registerFetchProvider({
    ...common,
    description: { zh: '将公开网址发送给 Exa Contents 获取正文，使用 Exa 额度。', en: 'Retrieve public pages via Exa Contents using your Exa credits.' },
    async fetch(request, signal) {
      return fetchContents(request.url, await resolveKey(), signal)
    },
  })
  ctx.web.registerSearchProvider({
    ...common,
    description: { zh: '使用 DSH 凭据中心的 EXA_API_KEY 直接搜索 Exa。', en: 'Search Exa with EXA_API_KEY from DSH credentials.' },
    async search(request, signal) {
      return searchProvider(await resolveKey()).search(request, signal)
    },
  })
}
