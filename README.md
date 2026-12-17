# DSH Exa 网页搜索与获取

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 `web_search` 和 `web_fetch` 添加 Exa 提供方。两项功能可以分别启用，共用一个 Exa API Key。插件提供独立的密钥设置页，无需修改 DSH 源码。

**[下载 v1.2.0 安装包](https://github.com/maycomayko/dsh-web-search-exa/releases/download/v1.2.0/dsh-web-search-exa-1.2.0.tgz)** · [版本说明与校验文件](https://github.com/maycomayko/dsh-web-search-exa/releases/tag/v1.2.0) · [反馈问题](https://github.com/maycomayko/dsh-web-search-exa/issues)

## 安装

适配 **DSH Web `0.3.0-rc.3`**，需要 **Node.js ≥ 24.22.3** 和 [Exa API Key](https://dashboard.exa.ai/api-keys)。其他 DSH 版本尚未验证。

1. 在 DSH Web 中打开 **插件 → 添加插件**。
2. 将下面的完整链接粘贴到 **包名或地址**，点击 **安装** 并确认。

   ```text
   https://github.com/maycomayko/dsh-web-search-exa/releases/download/v1.2.0/dsh-web-search-exa-1.2.0.tgz
   ```

3. 安装完成后，在 **插件 → 已安装** 中找到 **Exa 网页搜索与获取**，确认开关已启用。如果列表没有刷新，点击右上角的 **刷新**。

<details>
<summary>手动下载安装包，或使用命令行安装</summary>

在 [Release 页面](https://github.com/maycomayko/dsh-web-search-exa/releases/tag/v1.2.0) 的 **Assets** 中下载 `dsh-web-search-exa-1.2.0.tgz`。无需解压。GitHub 自动生成的 `Source code` 压缩包用于阅读源码。

将 `.tgz` 放到运行 DSH 服务的机器上，在 **包名或地址** 中填写该文件的绝对路径。也可在安装包所在目录执行以下命令（macOS / Linux）。

```sh
dsh plugin --profile web add "$PWD/dsh-web-search-exa-1.2.0.tgz"
```

通过文件路径安装时，请保留该文件，以便重新安装依赖。使用命令行安装后，重启 DSH Web 并刷新页面。

</details>

## 配置

### 1. 保存并测试密钥

1. 打开 **插件 → 已安装 → Exa 网页搜索与获取**。
2. 首次使用时粘贴 API Key，点击 **保存密钥**。如果 DSH 已能读取 `EXA_API_KEY`，页面会显示 **已配置**，无需重复填写。
3. 点击 **测试连接**。测试会使用已保存的密钥向 Exa 搜索一次「Exa」，最多请求一条结果，可能消耗额度。连接成功表示搜索接口可用。

### 2. 选择使用 Exa 的功能

打开 **插件 → 内置插件配置 → 网页搜索与获取**，按需选择提供方，然后点击 **保存**。

| 设置项 | 选择 Exa 后的行为 |
| --- | --- |
| 网页搜索提供方 | 用 Exa Search 查找相关网页，返回链接、摘要等信息。 |
| 网页获取提供方 | 用 Exa Contents 读取指定公开网址的正文，最多保留 200,000 个字符。 |

只想用 Exa 获取正文时，仅修改第二项即可。两个选项相互独立，安装插件不会自动切换提供方。

## 使用示例

在新会话中试试以下请求。可以展开工具调用，查看搜索结果或网页正文。

- **搜索** — 用 `web_search` 查找 Exa Contents 的官方文档，列出三个相关链接。
- **获取** — 用 `web_fetch` 读取 https://example.com/ ，概括这个页面的用途。

搜索词或目标网址会发送给 Exa，调用可能消耗 Exa 额度。请勿提交含临时令牌或其他敏感参数的网址。获取功能只接受公开的 HTTP(S) 地址，会拒绝带账号密码的链接和常见内网地址。请求失败时不会自动切换到其他提供方。

## 常见问题

**选中 Exa 后为什么没有密钥输入框？**

内置的「网页搜索与获取」页面负责选择提供方。请到「已安装 → Exa 网页搜索与获取」管理密钥。密钥由 DSH 凭据服务保存，设置页只显示脱敏信息。

**更换或清除密钥后需要重启吗？**

不需要。下一次调用就会读取当前凭据。清除密钥会影响所有使用 `EXA_API_KEY` 的插件。如果环境变量仍提供密钥，页面会继续显示「已配置」。

**连接测试通过，但读取网页失败怎么办？**

测试只检查搜索接口。请确认「网页获取提供方」已选择 Exa 并保存，再用公开、无需登录的网址测试。部分站点可能限制抓取或没有可提取的正文。

**如何停用或卸载？**

先将正在使用 Exa 的提供方切换到其他可用选项并保存，再到「已安装」中停用或卸载插件。

## 从源码构建

```sh
git clone https://github.com/maycomayko/dsh-web-search-exa.git
cd dsh-web-search-exa
git checkout v1.2.0
npm pack
```

`npm pack` 会自动执行 `build.mjs`，使用 Node.js 内置的 TypeScript 转换生成 `lib/`。生成的包名包含历史插件 ID `dsh-web-search-exa-local`。Release 使用简短文件名，内部插件 ID 保持一致。

## 来源与许可

本项目是社区维护的适配插件，基于 DeepSeek Harness [原版 Exa 搜索插件](https://github.com/deepseek-ai/deepseek-harness/tree/66491b05e3f05ad35bcdd4f6cd7ed26041d9e3db/packages/web/web-search-exa) 开发，增加了 Exa Contents 网页获取和独立的凭据设置页。遵循 [MIT 许可证](LICENSE)。
