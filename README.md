# DSH Exa 网页搜索与获取（本机适配版）

以 [DeepSeek Harness 0.2.2-rc.1 源码](https://github.com/deepseek-ai/deepseek-harness/tree/66491b05e3f05ad35bcdd4f6cd7ed26041d9e3db/packages/web/web-search-exa) 为基础，保留 MIT 许可。适配目标为 DSH 0.3.0-rc.3，Node 24.22.3。插件由本地维护，不随 DeepSeek 官方发布更新。

## 运行方式

- 1.2.0 在「插件 → 已安装 → Exa 网页搜索与获取」添加密钥管理。首次粘贴并保存 Exa API Key；已有密钥只显示 DSH 的脱敏提示。保存后直接生效。清除会影响所有引用 `EXA_API_KEY` 的插件，环境变量仍可能提供密钥。
- 「测试连接」仅供 Web 服务所有者使用，按一次会用已保存的密钥向 Exa 搜索一次「Exa」，最多取一条结果，可能消耗额度。它验证搜索接口的可用性，不检测每个网址能否获取正文。

- 通过 DSH 组合包注册 `exa`，可在「插件 → 网页搜索与获取」选择 Exa。其他提供方仍可切换。
- 每次搜索和获取通过 `ctx.credentials.resolve` 读取 `EXA_API_KEY`。无需将密钥写入源码、安装包或配置。缺少凭据时，DSH 可以隐藏搜索工具。
- 保留原版自动搜索、结果条数限制、高亮片段和发布日期映射。向 `https://api.exa.ai/search` 直接发送查询，禁止重定向。错误信息不回显 Exa 返回的错误正文。没有匿名 MCP 和多引擎兜底。
- 1.1.0 新增 `web_fetch` 提供方，使用 Exa Contents 的 `/contents` 接口读取公开网页正文，最多保留 200,000 个字符。网址会发送给 Exa，使用 Exa 额度。插件会拒绝含账号密码的网址、常见内网 IP 和本机名，不做 DNS 探测。失败直接报错，不切回本机或其他提供方。停用插件前，先为搜索与获取选择其他可用提供方并保存。

## 构建和验证

运行 `npm pack` 调用 Node 内置 TypeScript 转换，生成仅依赖宿主的安装包。已安装的包来自 Web profile 内的 `local-plugins/`，请保留该 tarball 供 pnpm 重装。升级插件请更新版本号并生成新包。

2026-12-17 使用独立 DSH profile 和已有凭据，调用内置 `web_search` 的执行函数，提供模拟的 Agent 会话路由和真实的 Exa API，未调用对话模型。查询 `DeepSeek Harness GitHub deepseek-ai deepseek-harness`，上限 3 条，收到 HTTP 200 和 3 条带网址、摘要的来源。部署后已在实际 DSH Web 页面确认提供方。

复测时，使用隔离的 DSH_HOME，在基础组合包上加载本包，凭据服务只引用原凭据文件。将搜索提供方设为 `exa`，使用 `web_search` 执行上述查询，并检查网络目标与结果。真实搜索会使用 Exa 额度。
