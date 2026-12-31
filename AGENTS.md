# Xu's Notes · Quartz v5 维护说明

这份文档给后续 AI / 维护者用。目标是：保留本站改动，同时让 `npx quartz upgrade` 还能顺利拿到上游更新。

先读完再改代码。默认用简体中文回复用户。

## 仓库边界

同时存在两个目录，不要混用：

| 路径 | 角色 | 当前状态 |
| --- | --- | --- |
| `/Users/kingen/code/quartz-v5-site` | Quartz v5 站点，后续主战场 | 分支 `v5`，基于官方 Quartz 5.6.0，线上地址 https://xus-notes.kingenxrd.workers.dev/ |
| `/Users/kingen/code/xurenda.github.io` | 仍在运行的 Quartz v4 站点 | 分支 `main`，对应 https://xurenda.github.io/ |
| `/Users/kingen/code/my-notes` | Obsidian 笔记库 | `content` 以 git submodule 引用 https://github.com/xurenda/my-notes |
| `/Users/kingen/code/quartz-plugins/*` | 三个本地插件 fork | 站点配置指向 GitHub fork 分支，方便 Cloudflare 构建；上游 PR 合并后再切回官方包 |

v5 仓库当前远程：

- `origin` = `git@github.com:xurenda/quartz-v5-site.git`
- `upstream` = `https://github.com/jackyzha0/quartz.git`

- 本站提交推到 `origin` 的 `v5` 分支。
- **不要** push 到 `upstream`，那是官方 Quartz。
- **不要**改 git remote、不要改 git config，除非用户明确要求。
- 拉上游用 `npx quartz upgrade`，或 `git pull upstream v5`。`npx quartz upgrade` 固定拉 `upstream` 的 `v5` 分支。

`content` 是 submodule，指向 `my-notes` 的某个提交。不要把笔记文件直接提交进本站仓库。更新笔记后：

```bash
git -C content pull origin main
git add content
```

本机如果还在改 `/Users/kingen/code/my-notes`，那些改动不会自动出现在 `content` 里。submodule 是另一份检出，不是软链接。

## 升级策略：只保留覆盖层

Quartz 5 的官方做法是：

- `quartz.config.default.yaml` 由上游维护
- 本站用 `quartz.config.yaml` 且 `extends: default`，只写差异
- 样式覆盖写在 `quartz/styles/custom.scss`
- YAML 写不了的回调写在 `quartz.ts`，并且必须放在 `loadQuartzConfig()` **之前**

因此，相对上游，本站只应改这些文件：

- `quartz.config.yaml`
- `quartz.lock.json`
- `quartz.ts`
- `quartz/styles/custom.scss`
- `plugins/explorer-overrides/**`
- `wrangler.jsonc`
- `.gitmodules`
- 本说明 `AGENTS.md`

禁止为了省事去改：

- `quartz/` 下除 `custom.scss` 以外的核心代码
- `quartz.config.default.yaml`
- `node_modules/`、`.quartz/plugins/`
- 已发布的社区插件源码副本（应改本地 fork，或等上游合并）

如果某项能力官方已经提供，删掉本站覆盖，改回官方配置。不要为了“和旧代码一样”而保留重复实现。

## 配置怎么写

`quartz.config.yaml` 只保留站点差异。插件按名字匹配：`github:xurenda/explorer#feat/show-file-count` 会替换默认的 `@quartz-community/explorer`，不会装两份。

写配置时：

- 不要把 `quartz.config.default.yaml` 整份复制过来。复制后，上游改默认值就不会再生效。
- 不要把插件默认值再写一遍。例如 OFM 的 `comments: true` 已是插件默认；本站真正不同于默认的是 `foldHeadings: true`、`foldLists: true`。默认配置里的 `enableCheckbox: true` 会继承下来。
- 新增插件如果默认配置里没有，必须写 `enabled: true`。
- 回调（`filterFn` / `mapFn` / `sort`）只能放 `quartz.ts`。

当前站点关键差异：

- 标题 `Xu's Notes`，语言 `zh-CN`，`baseUrl: xus-notes.kingenxrd.workers.dev`
- 日期用 `created`
- 文件夹页 / 标签页不加「文件夹:」「标签:」前缀
- Explorer 标题「全部文章」，显示文件数，按文件夹 + 文件名排序
- 评论用原来的 giscus
- 页脚保留原来的版权说明
- 文件夹页 / 标签页去掉 graph 和 backlinks

## 本站功能分别落在哪

| 需求 | 实现位置 | 升级时注意 |
| --- | --- | --- |
| 站点配置、插件开关 | `quartz.config.yaml` | 保持 `extends: default` |
| Explorer 隐藏 `drawing`、显示带序号的文件名 | `quartz.ts` 的 `Explorer({ filterFn, mapFn })` | 只隐藏导航，不删页面、嵌入、搜索 |
| 文件夹列表按 `000.` / `001.` 排序 | `quartz.ts` 的 `FolderPage({ sort })` | 按路径排序，不要按无序号 title |
| 旧站 Explorer / 列表页外观、标题色、日期不折行 | `quartz/styles/custom.scss` | 主题 CSS 在 `@layer quartz-base` 且带 `!important`，普通覆盖可能不够 |
| 主题 `!important` 盖不住的 Explorer 内边距 | `plugins/explorer-overrides` 在主题之后再输出一层 CSS | 这是本地插件，不要改主题包 |
| Explorer 悬浮滚动条、文件夹列表补日期 / 斜杠 / 「项」 | `plugins/explorer-overrides/overlay-scroll.js` | 这是对上游插件缺口的页面修补 |
| Explorer 文件数 | GitHub fork `github:xurenda/explorer#feat/show-file-count`，PR [quartz-community/explorer#65](https://github.com/quartz-community/explorer/pull/65) | 合并后改回 `@quartz-community/explorer`，并打开 `showFileCount` |
| PDF 指定页码和样式 | GitHub fork `github:xurenda/obsidian-flavored-markdown#feat/pdf-embed-page-style`，PR [quartz-community/obsidian-flavored-markdown#75](https://github.com/quartz-community/obsidian-flavored-markdown/pull/75) | 合并后改回官方包 |
| OG 图中文字体 | GitHub fork `github:xurenda/og-image#feat/cjk-og-fonts`，PR [quartz-community/og-image#30](https://github.com/quartz-community/og-image/pull/30) | 合并后改回官方包 |

`overlay-scroll.js` 里这些逻辑，上游一旦原生支持就删掉对应修补：

- 文件夹列表隐藏 `drawing`
- 「此文件夹下有 N 条笔记。」改成「N 项。」
- 子文件夹只有下级目录时，用该文件夹最新笔记日期补上空日期
- 文件夹名后面加 `/`

改这个 `.js` 文件后，`npx quartz build --serve` **不会**自动重建，因为它只监视 `*.ts` / `*.tsx` / `*.scss` 等。需要再触发一次重建，例如改一个已被监视的文件，或重新执行 build。

## 以后怎么改

按这个顺序选实现，越靠前越好：

1. `quartz.config.yaml` 的现成选项
2. `quartz.ts` 的官方 TS override
3. `quartz/styles/custom.scss`
4. 本仓库自己的小插件，例如 `plugins/explorer-overrides`
5. 本地 fork 某个社区插件，并向上游提 PR
6. 最后才考虑改 Quartz 核心文件

每次改动都要问：上游更新这个文件时，会不会和我们冲突？如果会，把改动挪到上面更靠前的位置。

样式冲突的判断：

- 普通 CSS：`custom.scss` 通常够用
- 主题写在 `@layer quartz-base` 里的 `!important`：必须用后加载、且仍在 `quartz-base` 层里的插件 CSS 覆盖
- 不要为了样式去改 `@quartz-themes/core` 或 Explorer 插件源码

## 获取上游更新

在 `/Users/kingen/code/quartz-v5-site`：

```bash
npx quartz upgrade
npx quartz plugin install --latest
```

然后检查：

1. 冲突优先看 `quartz.ts` 和 `quartz/styles/custom.scss`。`quartz.lock.json` 的冲突官方会先备份再恢复。
2. `quartz.config.yaml` 仍是 `extends: default`，没有被换成完整默认配置。
3. `content` 仍是 `my-notes` submodule。升级后执行 `git submodule update --init --recursive`。不要把笔记文件直接提交进本站仓库。
4. 插件来源仍可用：
   - `github:xurenda/explorer#feat/show-file-count`
   - `github:xurenda/obsidian-flavored-markdown#feat/pdf-embed-page-style`
   - `github:xurenda/og-image#feat/cjk-og-fonts`
   - `./plugins/explorer-overrides`
   本地 fork 目录仍在 `../quartz-plugins/`，改完后先推到对应分支，再执行 `npx quartz plugin install --latest`。
5. 跑预览，核对 Explorer、文件夹页、标签页、PDF 嵌入、标题颜色。

本地预览：

```bash
CHOKIDAR_USEPOLLING=true npx quartz build --serve
```

v5 线上：https://xus-notes.kingenxrd.workers.dev/  
对照旧站（v4）：https://xurenda.github.io/  
本地预览：http://localhost:8080/

用户默认不要求用 Chrome 做页面验证。

## 本地插件 fork 怎么跟

三个 fork 的远程都是：

- `origin`：官方 `quartz-community/*`
- `fork`：`xurenda/*`

在对应 PR 合并前，v5 站点用 GitHub fork 分支，这样 Cloudflare 云端构建也能装到这些插件。本地改 fork 后：

1. 在 `/Users/kingen/code/quartz-plugins/<name>` 提交并推到 `fork` 的功能分支
2. 在站点仓库执行 `npx quartz plugin install --latest`
3. 提交更新后的 `quartz.lock.json`

合并后：

1. 把 `quartz.config.yaml` 的 `source` 改回 `@quartz-community/...`
2. 删掉不再需要的 GitHub fork 依赖
3. 执行 `npx quartz plugin install`
4. 确认功能还在，再考虑删除本地 fork 依赖

不要在站点仓库里直接改 `.quartz/plugins` 或 `node_modules` 里的插件代码。

## 明确不要做的事

- 不要把 v4 仓库 `xurenda.github.io` 的核心改动直接搬进 v5 的 `quartz/`。
- 不要把 `content` 里的笔记文件直接提交进本站仓库，只更新 submodule 指针。也不要提交 `public/`、`node_modules/`、`.quartz/`。
- 不要在用户没要求时 commit / push。
- 不要切换分支，除非用户明确要求。
- 不要为了“恢复旧站”而整文件覆盖上游组件。旧站只是验收标准，实现用 v5 覆盖层。
