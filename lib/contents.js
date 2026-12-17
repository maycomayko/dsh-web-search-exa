import { BlockList, isIP } from 'node:net'
import { WebError,                     } from '@deepseek-ai/dsh-web'

const limit = 200_000
const blocked = new BlockList()
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3],
]         ) blocked.addSubnet(address, prefix)
blocked.addAddress('::', 'ipv6')
blocked.addAddress('::1', 'ipv6')
blocked.addSubnet('fc00::', 7, 'ipv6')
blocked.addSubnet('fe80::', 10, 'ipv6')
blocked.addSubnet('ff00::', 8, 'ipv6')

// 只做本地字符串检查，不向目标网站发请求。
function publicURL(input        )         {
  const url = URL.parse(input)
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new WebError('Exa 仅支持无内嵌凭据的 HTTP(S) 网址', 'WEB_INVALID_URL')
  }
  const host = url.hostname.replace(/^\[|\]$|\.$/g, '')
  const ip = isIP(host)
  if (ip ? blocked.check(host, ip === 6 ? 'ipv6' : 'ipv4')
         : !host.includes('.') || /\.(localhost|local|lan|internal|home\.arpa)$/.test(host)) {
    throw new WebError('Exa 无法获取本机或内网地址', 'WEB_BLOCKED_URL')
  }
  url.hash = ''
  return url.href
}

export async function fetchContents(input        , key        , signal              )                          {
  const url = publicURL(input)
  try {
    const response = await fetch('https://api.exa.ai/contents', {
      method: 'POST', redirect: 'error', signal,
      headers: { 'x-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ urls: [url], text: { maxCharacters: limit + 1 } }),
    })
    if (!response.ok) {
      await response.body?.cancel()
      throw new WebError(`Exa Contents 请求失败 (HTTP ${response.status})`, 'WEB_PROVIDER_ERROR')
    }
    const data = await response.json()
    const status = data?.statuses?.[0]
    if (status && status.status !== 'success') {
      const code = status.error?.httpStatusCode
      throw new WebError('Exa 无法获取网页' + (Number.isInteger(code) ? ` (HTTP ${code})` : ''), 'WEB_PROVIDER_ERROR')
    }
    const result = data?.results?.[0]
    const text = result?.text
    if (typeof text !== 'string' || !text.trim()) {
      throw new WebError('Exa 未返回网页正文', 'WEB_PROVIDER_ERROR')
    }
    return {
      url: result.url ? publicURL(result.url) : url,
      statusCode: 200,
      body: { kind: 'text', content: text.slice(0, limit).toWellFormed() },
      truncated: text.length > limit,
    }
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw new WebError('Exa 获取已取消', 'WEB_ABORTED')
    }
    if (error instanceof WebError) throw error
    throw new WebError('Exa Contents 请求失败或响应无效', 'WEB_PROVIDER_ERROR')
  }
}
