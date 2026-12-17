// 与 DSH Web 共用 React 和凭据服务。设置页只读取宿主提供的脱敏信息。
window.__ModuleLoader__.load({
  id: 'dsh-web-search-exa-local',
  factory(require) {
    const { createElement: h, useEffect, useRef, useState } = require('react')
    const ref = 'EXA_API_KEY'
    const messages = {
      ok: '连接成功，Exa 已接受当前密钥。',
      missing: '尚未配置密钥，请先保存。',
      unauthorized: 'Exa 拒绝了当前密钥，请检查密钥或访问权限。',
      quota: '请检查 Exa 账户余额和可用额度。',
      limited: '请求过于频繁，请稍后重试。',
      busy: '已有连接测试正在进行。',
      timeout: '连接超时，请检查网络后重试。',
      network: '未收到有效的 Exa 响应，请检查网络或稍后重试。',
    }
    const styles = `
      .exa-settings {padding:20px;border-radius:14px;background:var(--dsw-alias-bg-module-platform,rgba(128,128,128,.07));display:grid;gap:14px;font-size:14px;line-height:1.6}
      .exa-settings .exa-line {display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      .exa-settings .exa-hint {color:var(--dsw-alias-label-tertiary,#858991);font-size:13px}
      .exa-settings .exa-danger {color:var(--dsw-alias-state-error-primary,#d34640)}
      .exa-settings button,.exa-settings input {font:inherit;color:inherit;border-radius:9px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.32));background:transparent;padding:7px 14px}
      .exa-settings input {width:100%;box-sizing:border-box;background:var(--dsw-alias-bg-layer-3,transparent)}
      .exa-settings button {cursor:pointer}
      .exa-settings button:hover {opacity:.8}
      .exa-settings button:disabled {opacity:.45;cursor:default}
      .exa-settings .exa-primary {background:var(--dsw-alias-label-primary,#15171a);color:var(--dsw-alias-bg-layer-3,#fff)}
      .exa-settings a {color:inherit;text-decoration:underline;text-underline-offset:3px}
    `
    function Settings({ remote }) {
      const [info, setInfo] = useState(null)
      const [mode, setMode] = useState('view')
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const input = useRef(null)
      const version = useRef(0)
      const active = useRef(false)
      const show = (text, error = false) => setNotice({ text, error })
      async function refresh() {
        const ticket = ++version.current
        try {
          const result = await remote.credentials.describe([ref])
          if (ticket !== version.current) return
          const data = result.ok && result.value[ref]
          if (!data) throw new Error()
          setInfo(data)
          return data
        } catch {
          if (ticket === version.current) {
            setInfo(null)
            show('无法读取凭据状态，请重试。', true)
          }
        }
      }
      useEffect(() => {
        refresh()
        const off = remote.$on('credentials/reference-updated', name => {
          if (name !== ref || active.current) return
          setNotice(null)
          setMode('view')
          if (input.current) input.current.value = ''
          refresh()
        })
        return () => { version.current++; off() }
      }, [remote])
      function change(next) {
        setMode(next)
        setNotice(null)
      }
      async function run(action) {
        if (active.current) return
        const draft = action === 'save' ? input.current?.value.trim() : ''
        if (action === 'save' && (!draft || /\s/.test(draft))) return show('请输入不含空格的 Exa API Key。', true)
        active.current = true
        setBusy(action)
        setNotice(null)
        try {
          if (action === 'test') {
            const response = await fetch('/api/exa-local/test', {
              method: 'POST', headers: { 'X-Exa-Test': '1' }, credentials: 'same-origin',
              signal: AbortSignal.timeout(16000), redirect: 'error',
            })
            const { status } = await response.json()
            if (!Object.hasOwn(messages, status)) throw new Error()
            show(messages[status], status !== 'ok')
            return
          }
          const saving = action === 'save'
          const result = saving ? await remote.credentials.set(ref, draft) : await remote.credentials.unset(ref)
          if (!result.ok) throw new Error()
          if (input.current) input.current.value = ''
          setMode('view')
          const fresh = await refresh()
          if (!fresh) return
          if (saving && fresh.source === 'file') show('密钥已保存，下一次搜索和获取即可使用。')
          else if (!saving && fresh.source !== 'file') show(fresh.configured ? '已清除本地密钥，当前使用环境变量。' : '已清除密钥。')
          else show('凭据状态与预期不符，请刷新后检查。', true)
        } catch {
          show(action === 'test' ? '连接测试未完成，请检查 DSH 服务。' : '操作未确认，请重新打开设置检查凭据状态。', true)
        } finally {
          setBusy('')
          active.current = false
        }
      }
      const button = (label, onClick, className = '') => h('button', { type: 'button', disabled: !!busy, className, onClick }, label)
      const line = (...children) => h('div', { className: 'exa-line' }, ...children)
      const hint = (...children) => h('div', { className: 'exa-hint' }, ...children)
      const editing = info && info.writable && (!info.configured || mode === 'edit')
      const stored = info?.source === 'file'
      return h('section', { className: 'exa-settings', 'aria-label': 'Exa 凭据' },
        h('style', null, styles),
        line(h('strong', { style: { marginRight: 'auto' } }, 'Exa API Key'),
          info ? info.configured ? '已配置' : '未配置' : notice ? '状态未知' : '正在读取…',
          info?.configured && (stored ? h('code', null, info.masked || '••••••••') : '（环境变量）')),
        hint('网页搜索和网页获取共用这把密钥。密钥由 DSH 凭据中心管理。'),
        !info && notice && line(button('重新读取', () => { setNotice(null); refresh() })),
        info && !info.writable && hint('当前凭据为只读。'),
        editing && h('input', {
          ref: input, disabled: !!busy, type: 'password', autoComplete: 'new-password', spellCheck: false,
          'aria-label': 'Exa API Key', placeholder: info.configured ? '输入新的 Exa API Key' : '粘贴 Exa API Key',
          onKeyDown: e => { if (e.key === 'Enter') { e.preventDefault(); run('save') } },
        }),
        editing && line(button(busy === 'save' ? '保存中…' : '保存密钥', () => run('save'), 'exa-primary'),
          info.configured && button('取消', () => change('view')),
          h('a', { href: 'https://dashboard.exa.ai/api-keys', target: '_blank', rel: 'noopener noreferrer' }, '获取 API Key ↗')),
        info?.configured && mode === 'view' && line(
          button(busy === 'test' ? '测试中…' : '测试连接', () => run('test'), 'exa-primary'),
          info.writable && button('更换密钥', () => change('edit')),
          info.writable && stored && button('清除密钥', () => change('clear'), 'exa-danger')),
        info?.configured && mode === 'view' && hint('测试会向 Exa 搜索一次「Exa」，仅请求 1 条结果，可能消耗额度。'),
        info?.configured && mode === 'clear' && h('div', null, '确认清除 DSH 保存的 EXA_API_KEY？所有共用此密钥的功能都会受影响。'),
        info?.configured && mode === 'clear' && line(button('取消', () => change('view')),
          button(busy === 'clear' ? '清除中…' : '确认清除', () => run('clear'), 'exa-danger')),
        notice && h('div', { role: notice.error ? 'alert' : 'status', className: notice.error ? 'exa-danger' : '' }, notice.text),
      )
    }
    function apply(ctx) {
      for (const [name, key] of [
        ['plugins.bundle.config', 'dsh-web-search-exa-local'],
        ['plugins.row.config', 'dsh-web-search-exa-local#web-search-exa'],
      ]) {
        ctx.slots.inject(name, () => ctx.slots.register({ name, key }, props =>
          props?.view === 'summary' ? '管理 Exa API Key 并测试连接' : h(Settings, { remote: ctx.remote })))
      }
    }
    return { inject: ['slots', 'remote', 'remote.credentials'], apply }
  },
})
