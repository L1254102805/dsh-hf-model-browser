# Hugging Face 模型浏览与下载

一个 DeepSeek Harness（DSH）左侧边栏插件：直接调用 `huggingface.co` 的公开 JSON API 浏览模型、查看模型卡简介和文件列表，并把勾选的文件下载到本机。

## 功能

- 按关键词搜索公开模型，可按下载量、点赞数或最近更新时间排序，支持「加载更多」分页。
- 每张卡片显示下载量、点赞数、更新时间与一句简短介绍；简介从模型卡 README 提取，读不到时用模型元数据或任务类型兜底。
- 模型详情显示任务类型、库、许可、语言、数据集、创建时间与完整文件列表（含大小）。
- 勾选文件后下载到所选文件夹下的 `<所有者>/<模型名>/<文件路径>`，默认保存在 `<用户目录>/Downloads/HuggingFace`。
- 下载先由浏览器从 `huggingface.co` 读取，再分块（8 MB）写入本机；支持中断后断点续传（HTTP Range），进度条显示已保存字节数。
- 超过 7 天未修改的 `.part` 半成品会被自动清理；完成的文件和选中的目录不受影响。
- 页面顶部「模型源」可在 Hugging Face 官方与 hf-mirror.com 镜像之间切换：官方直连不可用时切到镜像即可；镜像同样支持 API 搜索/详情/README 读取与文件下载（Range 续传已实测可用）。
- 收藏模型、搜索条件、简介缓存、模型源选择和保存位置保存在本机 `localStorage`。

## 安装

在 DeepSeek Harness 的插件市场搜索本插件并安装，或直接添加本仓库：

```
dsh plugin add github:L1254102805/dsh-hf-model-browser
```

也可以下载 GitHub Release 里的 `.tgz` 安装包。安装后在 **插件** 中确认已启用，左侧边栏会出现 **Hugging Face 模型** 入口。

## 使用

1. 点击左侧 **Hugging Face 模型** 打开页面。
2. 输入关键词并搜索（留空浏览默认排序）；切换排序；点卡片进入详情。
3. 在详情页确认「保存到」目录，勾选文件后点「下载所选」。页面底部的下载任务面板显示进度、保存路径与失败原因，可取消、重试或清除记录。
4. 中断（网络断开、取消、关闭页面）后再下载同一文件，会从已有的 `.part` 半成品继续。

## 网络与数据

- 模型搜索、详情、文件列表、模型卡读取和文件内容读取全部由浏览器直接请求当前选择的模型源（`https://huggingface.co` 官方或 `https://hf-mirror.com` 第三方镜像），使用浏览器当前网络与系统代理；开发者不会代收这些请求。hf-mirror.com 由第三方维护，其可用性不由本项目保证。
- 本机 Host 只注册 `GET /api/hf-model-viewer/info`（默认目录/已有进度）和 `POST /api/hf-model-viewer/download`（接收浏览器已取得的字节并写入所选文件夹），不会自行访问 Hugging Face。
- 除写入所选文件夹外，不写其他文件；不保存 Hugging Face 账号令牌；没有遥测或账号系统。
- 插件需要 `engines.dsh: ^0.4.0-rc.1`（在 DSH 0.4.0-rc.1 上开发验证）。

## 限制

- 仅支持可匿名访问的公开模型；gated 或私有模型会失败，插件不提供登录或授权流程。
- 文件列表与下载使用仓库 `main` 分支；没有 `main` 分支的仓库无法列出/下载。
- 下载需要目标目录可写；同名文件会被覆盖。Windows 不允许的路径字符（`\ < > : " | ? *`）会替换为 `_`。
- 同名文件的后台写入以浏览器→本机 Host 的本地接口完成，单个 8 MB 分块可能因本地 HTTP 超时失败，但已写入的字节会保留，重试会续传。
- 每页 30 条搜索结果，以 Hugging Face API 返回为准。
- 插件不注册 Agent 工具，不会自动搜索或下载。

## 许可

MIT © 2026 L1254102805。详见 `LICENSE`。

## English

A DeepSeek Harness sidebar plugin that browses public models on `huggingface.co` through its JSON API, shows a one-sentence summary and file list, and downloads selected files into a chosen local folder.

- Search, model cards, file lists and file reads are fetched directly by the browser through its current network and system proxy. The local Host only writes received bytes to the chosen folder and never contacts Hugging Face.
- Transfers are chunked in 8 MB pieces; interrupted downloads resume from a `.part` file using HTTP Range requests. Stale partial files older than 7 days are removed automatically.
- Default destination: `<home>/Downloads/HuggingFace/<owner>/<model>/...`; preferences, favorites and caches use local `localStorage`. No telemetry or account tokens are stored.
- Limitations: public/anonymous models only, `main` branch only, writable destination required, Windows-invalid filename characters are replaced with `_`.
- Install from the DeepSeek Harness plugin marketplace, or `dsh plugin add github:L1254102805/dsh-hf-model-browser`. Requires DSH `^0.4.0-rc.1`. MIT licensed.
