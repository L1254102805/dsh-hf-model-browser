window.__ModuleLoader__.load({
  id: '@dsh-local/hf-model-browser',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } = React

    const NS = 'hf-model-viewer'
    // The package's unique unscoped name, so this panel and sidebar row cannot collide with another plugin.
    const PANEL_ID = 'view-64bb18a2-7669-45fe-bcc8-a5c55b69acce'
    const HF_ORIGIN = 'https://huggingface.co'
    const HF_MIRROR = 'https://hf-mirror.com'
    let CURRENT_ORIGIN = HF_ORIGIN
    function originForSource(source) {
      return source === 'mirror' ? HF_MIRROR : HF_ORIGIN
    }
    function applySource(source) {
      CURRENT_ORIGIN = originForSource(source)
    }
    const HOST_INFO_PATH = 'api/hf-model-viewer/info'
    const HOST_DOWNLOAD_PATH = 'api/hf-model-viewer/download'
    const PREFS_STORAGE_KEY = 'dsh.hfModelViewer.prefs.v1'
    const INTRO_STORAGE_KEY = 'dsh.hfModelViewer.intros.v1'
    const PAGE_SIZE = 30
    const MAX_INTRO_ENTRIES = 500
    const MAX_CONCURRENT_DOWNLOADS = 2
    const MAX_INTRO_CONCURRENCY = 4
    const SORT_VALUES = ['downloads', 'likes', 'lastModified']

    // ------------------------------------------------------------------ locales

    const zh = {
      'nav': 'Hugging Face 模型',
      'title': 'Hugging Face 模型',
      'subtitle': '搜索公开模型，查看文件列表，勾选后直接下载到本机。',
      'backToChat': '返回对话',
      'searchPlaceholder': '搜索模型，例如 bert、qwen、llama',
      'search': '搜索',
      'sortLabel': '排序',
      'sort.downloads': '下载最多',
      'sort.likes': '点赞最多',
      'sort.lastModified': '最近更新',
      'sourceLabel': '模型源',
      'source.official': 'Hugging Face 官方',
      'source.mirror': 'hf-mirror.com 镜像（国内免加速）',
      'favoritesOnly': '仅看收藏',
      'favoritesEmpty': '还没有收藏模型。点击模型卡片右上角的星标即可收藏。',
      'favoritesEmptyHint': '换个关键词试试，或关闭“仅看收藏”。',
      'status.searching': '正在搜索模型…',
      'status.results': '显示 {count} 个模型',
      'loadMore': '加载更多',
      'status.loadingMore': '正在加载…',
      'emptyTitle': '没有找到匹配的模型',
      'emptyHint': '换个关键词试试，或关闭“仅看收藏”。',
      'retry': '重试',
      'error.search': '加载模型失败：{message}',
      'error.unauthorized': 'Hugging Face 拒绝了请求（HTTP {status}），请稍后重试。',
      'favorite.add': '收藏模型',
      'favorite.remove': '取消收藏',
      'intro.loading': '正在读取模型介绍…',
      'intro.metaTaskLibrary': '由 {author} 发布、可配合 {library} 使用的{task}模型。',
      'intro.metaTask': '由 {author} 发布的{task}模型。',
      'intro.metaLibrary': '由 {author} 发布、面向 {library} 的模型。',
      'intro.authorOnly': '由 {author} 发布的模型。',
      'intro.taskOnly': '这是一个{task}模型。',
      'intro.unknown': '暂无模型介绍。',
      'stats.downloads': '下载',
      'stats.likes': '点赞',
      'stats.updated': '更新于',
      'gated': '需授权',
      'private': '私有',
      'detail.backToList': '返回列表',
      'detail.loading': '正在加载模型详情…',
      'detail.error': '加载模型详情失败：{message}',
      'detail.openOnHub': '在 Hugging Face 查看',
      'detail.files': '文件',
      'detail.filesCount': '{count} 个文件',
      'detail.filesLoading': '正在读取文件列表…',
      'detail.filesError': '读取文件列表失败：{message}',
      'detail.filesEmpty': '此仓库没有可下载的文件。',
      'detail.selectAll': '全选',
      'detail.clearSelection': '清除选择',
      'detail.selectedSummary': '已选 {count} 个文件，共 {size}',
      'detail.noSelection': '勾选要下载的文件',
      'detail.downloadSelected': '下载所选',
      'detail.unknownSize': '大小未知',
      'detail.destination': '保存到',
      'detail.pathPlaceholder': '本机绝对路径，例如 D:\\models',
      'detail.chooseFolder': '更改文件夹',
      'detail.destinationHint': '文件将保存到该文件夹下的“模型所有者/模型名”目录中，同名文件会被覆盖；留空时使用默认下载文件夹。',
      'detail.invalidDir': '请输入本机绝对路径，例如 D:\\models 或 /Users/you/models。',
      'detail.pickerUnavailable': '当前环境无法打开文件夹选择器，请直接输入路径。',
      'detail.gatedNotice': '该模型需要授权，匿名请求可能下载失败。',
      'meta.library': '库',
      'meta.license': '许可',
      'meta.language': '语言',
      'meta.datasets': '数据集',
      'meta.created': '创建于',
      'downloads.title': '下载任务',
      'downloads.clearFinished': '清除已完成',
      'downloads.cancel': '取消',
      'downloads.retry': '重试',
      'downloads.remove': '移除',
      'downloads.done': '已完成',
      'downloads.failed': '失败',
      'downloads.cancelled': '已取消',
      'downloads.queued': '等待中',
      'downloads.downloading': '下载中',
      'downloads.savedTo': '已保存到 {path}',
      'downloads.error.http': '下载失败（HTTP {status}）。',
      'downloads.error.gated': '该模型需要授权或未公开（HTTP {status}）。',
      'downloads.error.network': '网络请求失败：{message}',
      'downloads.error.host': '写入本机失败：{message}',
      'downloads.error.nobody': '服务器没有返回文件内容。',
      'downloads.error.size': '文件大小与预期不符，文件可能不完整。',
      'downloads.error.targetDir': '目标位置已存在同名文件夹，无法写入该文件。',
      'downloads.error.unknown': '下载失败：{message}',
      'downloads.running': '{count} 个进行中',
      'downloads.completed': '{count} 个已完成',
      'downloads.sizeUnknown': '大小未知',
      'task.text-generation': '文本生成',
      'task.text-to-image': '文生图',
      'task.image-to-text': '图像描述',
      'task.image-to-image': '图像生成',
      'task.fill-mask': '文本填空',
      'task.question-answering': '问答',
      'task.summarization': '摘要',
      'task.translation': '翻译',
      'task.sentence-similarity': '句子相似度',
      'task.feature-extraction': '特征提取',
      'task.text-classification': '文本分类',
      'task.token-classification': '词元分类',
      'task.automatic-speech-recognition': '语音识别',
      'task.text-to-speech': '语音合成',
      'task.audio-classification': '音频分类',
      'task.zero-shot-classification': '零样本分类',
      'task.object-detection': '目标检测',
      'task.image-segmentation': '图像分割',
      'task.image-classification': '图像分类',
      'task.depth-estimation': '深度估计',
      'task.video-classification': '视频分类',
      'task.text-to-video': '文生视频',
      'task.image-feature-extraction': '图像特征提取',
      'task.visual-question-answering': '视觉问答',
      'task.document-question-answering': '文档问答',
      'task.table-question-answering': '表格问答',
      'task.conversational': '对话',
      'task.code-generation': '代码生成',
      'task.reinforcement-learning': '强化学习',
      'task.robotics': '机器人',
    }

    const en = {
      'nav': 'Hugging Face models',
      'title': 'Hugging Face models',
      'subtitle': 'Search public models, inspect their files, and download selected files to this machine.',
      'backToChat': 'Back to chat',
      'searchPlaceholder': 'Search models, e.g. bert, qwen, llama',
      'search': 'Search',
      'sortLabel': 'Sort',
      'sort.downloads': 'Most downloaded',
      'sort.likes': 'Most liked',
      'sort.lastModified': 'Recently updated',
      'sourceLabel': 'Source',
      'source.official': 'Hugging Face',
      'source.mirror': 'hf-mirror.com mirror',
      'favoritesOnly': 'Favorites only',
      'favoritesEmpty': 'No favorite models yet. Use the star at the top right of a model card to add one.',
      'favoritesEmptyHint': 'Try another keyword or turn off “Favorites only”.',
      'status.searching': 'Searching models…',
      'status.results': '{count} models shown',
      'loadMore': 'Load more',
      'status.loadingMore': 'Loading…',
      'emptyTitle': 'No matching models',
      'emptyHint': 'Try another keyword or turn off “Favorites only”.',
      'retry': 'Retry',
      'error.search': 'Could not load models: {message}',
      'error.unauthorized': 'Hugging Face refused the request (HTTP {status}). Please try again later.',
      'favorite.add': 'Add to favorites',
      'favorite.remove': 'Remove from favorites',
      'intro.loading': 'Reading the model description…',
      'intro.metaTaskLibrary': 'A {task} model published by {author} for use with {library}.',
      'intro.metaTask': 'A {task} model published by {author}.',
      'intro.metaLibrary': 'A model published by {author} for {library}.',
      'intro.authorOnly': 'A model published by {author}.',
      'intro.taskOnly': 'A {task} model.',
      'intro.unknown': 'No model description available.',
      'stats.downloads': 'Downloads',
      'stats.likes': 'Likes',
      'stats.updated': 'Updated',
      'gated': 'Gated',
      'private': 'Private',
      'detail.backToList': 'Back to list',
      'detail.loading': 'Loading model details…',
      'detail.error': 'Could not load model details: {message}',
      'detail.openOnHub': 'View on Hugging Face',
      'detail.files': 'Files',
      'detail.filesCount': '{count} files',
      'detail.filesLoading': 'Reading the file list…',
      'detail.filesError': 'Could not read the file list: {message}',
      'detail.filesEmpty': 'This repository has no downloadable files.',
      'detail.selectAll': 'Select all',
      'detail.clearSelection': 'Clear',
      'detail.selectedSummary': '{count} selected, {size} total',
      'detail.noSelection': 'Check the files you want to download',
      'detail.downloadSelected': 'Download selected',
      'detail.unknownSize': 'Unknown size',
      'detail.destination': 'Save to',
      'detail.pathPlaceholder': 'Absolute local path, e.g. C:\\models',
      'detail.chooseFolder': 'Change folder',
      'detail.destinationHint': 'Files are saved under “owner/model” inside this folder; existing files with the same name are replaced. Leave empty to use the default Downloads folder.',
      'detail.invalidDir': 'Enter an absolute local path, e.g. C:\\models or /Users/you/models.',
      'detail.pickerUnavailable': 'The folder picker is unavailable here; type the path instead.',
      'detail.gatedNotice': 'This model is gated; anonymous requests may fail to download it.',
      'meta.library': 'Library',
      'meta.license': 'License',
      'meta.language': 'Language',
      'meta.datasets': 'Datasets',
      'meta.created': 'Created',
      'downloads.title': 'Downloads',
      'downloads.clearFinished': 'Clear finished',
      'downloads.cancel': 'Cancel',
      'downloads.retry': 'Retry',
      'downloads.remove': 'Remove',
      'downloads.done': 'Done',
      'downloads.failed': 'Failed',
      'downloads.cancelled': 'Cancelled',
      'downloads.queued': 'Queued',
      'downloads.downloading': 'Downloading',
      'downloads.savedTo': 'Saved to {path}',
      'downloads.error.http': 'Download failed (HTTP {status}).',
      'downloads.error.gated': 'This model is gated or not public (HTTP {status}).',
      'downloads.error.network': 'Network request failed: {message}',
      'downloads.error.host': 'Could not write the file locally: {message}',
      'downloads.error.nobody': 'The server returned no file content.',
      'downloads.error.size': 'The file size did not match the expected size; the file may be incomplete.',
      'downloads.error.targetDir': 'A folder already exists at the destination path, so this file cannot be written.',
      'downloads.error.unknown': 'Download failed: {message}',
      'downloads.running': '{count} in progress',
      'downloads.completed': '{count} completed',
      'downloads.sizeUnknown': 'Unknown size',
      'task.text-generation': 'text generation',
      'task.text-to-image': 'text-to-image',
      'task.image-to-text': 'image captioning',
      'task.image-to-image': 'image generation',
      'task.fill-mask': 'fill-mask',
      'task.question-answering': 'question answering',
      'task.summarization': 'summarization',
      'task.translation': 'translation',
      'task.sentence-similarity': 'sentence similarity',
      'task.feature-extraction': 'feature extraction',
      'task.text-classification': 'text classification',
      'task.token-classification': 'token classification',
      'task.automatic-speech-recognition': 'speech recognition',
      'task.text-to-speech': 'text to speech',
      'task.audio-classification': 'audio classification',
      'task.zero-shot-classification': 'zero-shot classification',
      'task.object-detection': 'object detection',
      'task.image-segmentation': 'image segmentation',
      'task.image-classification': 'image classification',
      'task.depth-estimation': 'depth estimation',
      'task.video-classification': 'video classification',
      'task.text-to-video': 'text to video',
      'task.image-feature-extraction': 'image feature extraction',
      'task.visual-question-answering': 'visual question answering',
      'task.document-question-answering': 'document question answering',
      'task.table-question-answering': 'table question answering',
      'task.conversational': 'conversational',
      'task.code-generation': 'code generation',
      'task.reinforcement-learning': 'reinforcement learning',
      'task.robotics': 'robotics',
    }

    // ------------------------------------------------------------------ helpers

    function encodeModelId(id) {
      return String(id).split('/').map(encodeURIComponent).join('/')
    }

    function introKey(model) {
      return `${model.id}|${model.lastModified || ''}`
    }

    class HttpError extends Error {
      constructor(status) {
        super(`HTTP ${status}`)
        this.name = 'HttpError'
        this.status = status
      }
    }

    class DownloadFailure extends Error {
      constructor(code, detail, status) {
        super(detail || code)
        this.name = 'DownloadFailure'
        this.code = code
        this.detail = detail || ''
        this.status = status
      }
    }

    async function fetchJson(url, signal) {
      const response = await fetch(url, {
        signal,
        credentials: 'omit',
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) throw new HttpError(response.status)
      return response.json()
    }

    function toCount(value) {
      const number = Number(value)
      return Number.isFinite(number) && number > 0 ? number : 0
    }

    function normalizeModel(raw) {
      const source = raw && typeof raw === 'object' ? raw : {}
      const id = typeof source.id === 'string' ? source.id : (typeof source.modelId === 'string' ? source.modelId : '')
      const author = typeof source.author === 'string' ? source.author : (id.includes('/') ? id.split('/')[0] : '')
      const cardData = source.cardData && typeof source.cardData === 'object' && !Array.isArray(source.cardData) ? source.cardData : {}
      return {
        id,
        author,
        likes: toCount(source.likes),
        downloads: toCount(source.downloads),
        lastModified: typeof source.lastModified === 'string' ? source.lastModified : '',
        createdAt: typeof source.createdAt === 'string' ? source.createdAt : '',
        pipelineTag: typeof source.pipeline_tag === 'string' ? source.pipeline_tag : '',
        libraryName: typeof source.library_name === 'string' ? source.library_name : '',
        tags: Array.isArray(source.tags) ? source.tags.filter(tag => typeof tag === 'string') : [],
        cardData,
        gated: source.gated === true || (typeof source.gated === 'string' && source.gated !== '' && source.gated !== 'false'),
        private: source.private === true,
      }
    }

    function favoriteSnapshot(model) {
      const source = model.cardData && typeof model.cardData === 'object' && !Array.isArray(model.cardData) ? model.cardData : {}
      return {
        id: model.id,
        author: model.author || '',
        likes: toCount(model.likes),
        downloads: toCount(model.downloads),
        lastModified: typeof model.lastModified === 'string' ? model.lastModified : '',
        createdAt: typeof model.createdAt === 'string' ? model.createdAt : '',
        pipelineTag: typeof model.pipelineTag === 'string' ? model.pipelineTag : '',
        libraryName: typeof model.libraryName === 'string' ? model.libraryName : '',
        tags: Array.isArray(model.tags) ? model.tags.slice(0, 40) : [],
        cardData: {
          ...(source.license === undefined ? {} : { license: source.license }),
          ...(source.language === undefined ? {} : { language: source.language }),
          ...(Array.isArray(source.datasets) ? { datasets: source.datasets.slice(0, 8) } : {}),
        },
        gated: model.gated === true,
        private: model.private === true,
      }
    }

    function buildSearchUrl({ query, sort, skip, limit }) {
      const params = new URLSearchParams()
      const text = typeof query === 'string' ? query.trim() : ''
      if (text !== '') params.set('search', text)
      params.set('sort', SORT_VALUES.includes(sort) ? sort : 'downloads')
      params.set('direction', '-1')
      params.set('limit', String(limit))
      if (skip > 0) params.set('skip', String(skip))
      for (const field of ['likes', 'lastModified', 'pipeline_tag', 'library_name', 'cardData', 'gated', 'tags', 'downloads', 'author', 'createdAt']) {
        params.append('expand[]', field)
      }
      return `${CURRENT_ORIGIN}/api/models?${params.toString()}`
    }

    const compactNumber = (() => {
      try {
        return new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })
      } catch {
        return null
      }
    })()

    function formatCount(value) {
      const number = Number(value)
      if (!Number.isFinite(number) || number <= 0) return '0'
      return compactNumber ? compactNumber.format(number) : String(number)
    }

    function formatBytes(value) {
      const number = Number(value)
      if (!Number.isFinite(number) || number < 0) return '—'
      if (number < 1024) return `${Math.round(number)} B`
      const units = ['KB', 'MB', 'GB', 'TB']
      let scaled = number
      let index = -1
      do {
        scaled /= 1024
        index += 1
      } while (scaled >= 1024 && index < units.length - 1)
      const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2
      return `${scaled.toFixed(digits)} ${units[index]}`
    }

    function formatDate(value) {
      if (typeof value !== 'string' || value === '') return '—'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return '—'
      try {
        return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
      } catch {
        return date.toISOString().slice(0, 10)
      }
    }

    function isAbsoluteLocalPath(value) {
      if (typeof value !== 'string') return false
      const text = value.trim()
      if (text === '') return false
      return /^[A-Za-z]:[\\/]/.test(text) || /^\\\\[^\\]/.test(text) || text.startsWith('/')
    }

    function cleanInlineText(value) {
      return String(value)
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[`*_~]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    }

    function firstSentence(value) {
      const text = String(value || '').replace(/\s+/g, ' ').trim()
      if (text === '') return ''
      const match = /^(.{20,}?[.!?。！？])(?:\s|$)/.exec(text)
      let sentence = match ? match[1].trim() : text
      if (sentence.length > 180) sentence = `${sentence.slice(0, 177).trimEnd()}…`
      return sentence
    }

    /** Pull one short description out of a model-card README. */
    function extractIntroFromReadme(markdown) {
      if (typeof markdown !== 'string' || markdown.trim() === '') return ''
      let text = markdown.replace(/\r\n?/g, '\n')
      let frontmatter = ''
      if (text.startsWith('---\n')) {
        const end = text.indexOf('\n---', 4)
        if (end !== -1) {
          frontmatter = text.slice(4, end)
          text = text.slice(end + 4)
        }
      }
      const frontMatch = /^description:\s*(.+)$/m.exec(frontmatter)
      const frontIntro = frontMatch
        ? firstSentence(cleanInlineText(frontMatch[1].replace(/^["']|["']$/g, '')))
        : ''
      text = text.replace(/<!--[\s\S]*?-->/g, ' ')
      text = text.replace(/^```[\s\S]*?^```/gm, ' ')
      const blocks = text.split(/\n\s*\n/)
      for (const rawBlock of blocks) {
        const lines = rawBlock.split('\n').map(line => line.trim()).filter(Boolean)
        const content = lines.filter(line =>
          !/^#{1,6}\s/.test(line) &&
          !/^([-*+]|\d+\.)\s+/.test(line) &&
          !line.startsWith('>') &&
          !line.startsWith('|') &&
          !line.startsWith('![') &&
          !line.startsWith('[![') &&
          !/^<\/?[a-zA-Z]/.test(line)
        )
        if (content.length === 0) continue
        const candidate = cleanInlineText(content.join(' '))
        if (candidate.length < 24) continue
        if (!/[A-Za-z\u4e00-\u9fff]/.test(candidate)) continue
        if (/^(https?:\/\/|www\.)/i.test(candidate)) continue
        return firstSentence(candidate)
      }
      return frontIntro
    }

    async function fetchReadmeIntro(model, signal) {
      const response = await fetch(`${CURRENT_ORIGIN}/${encodeModelId(model.id)}/raw/main/README.md`, {
        signal,
        credentials: 'omit',
        headers: { Accept: 'text/plain, text/markdown;q=0.9, */*;q=0.5' },
      })
      if (!response.ok) return ''
      const text = await response.text()
      return extractIntroFromReadme(text)
    }

    function taskLabel(tag, t) {
      if (typeof tag !== 'string' || tag === '') return ''
      const key = `task.${tag}`
      const label = t(key)
      return label === key ? tag.replace(/-/g, ' ') : label
    }

    /** Metadata sentence first; when metadata cannot say anything, fall back by task type. */
    function fallbackIntro(model, t) {
      const author = model.author || (typeof model.id === 'string' && model.id.includes('/') ? model.id.split('/')[0] : '')
      const task = model.pipelineTag ? taskLabel(model.pipelineTag, t) : ''
      const library = typeof model.libraryName === 'string' ? model.libraryName : ''
      if (task !== '' && library !== '' && author !== '') return t('intro.metaTaskLibrary', { author, task, library })
      if (task !== '' && author !== '') return t('intro.metaTask', { author, task })
      if (library !== '' && author !== '') return t('intro.metaLibrary', { author, library })
      if (task !== '') return t('intro.taskOnly', { task })
      if (author !== '') return t('intro.authorOnly', { author })
      return t('intro.unknown')
    }

    function timeValue(value) {
      const time = Date.parse(typeof value === 'string' ? value : '')
      return Number.isFinite(time) ? time : 0
    }

    function filterAndSortFavorites(favorites, query, sort) {
      const needle = typeof query === 'string' ? query.trim().toLowerCase() : ''
      const filtered = favorites.filter(item => {
        if (needle === '') return true
        if (typeof item.id === 'string' && item.id.toLowerCase().includes(needle)) return true
        if (typeof item.pipelineTag === 'string' && item.pipelineTag.toLowerCase().includes(needle)) return true
        if (Array.isArray(item.tags) && item.tags.some(tag => String(tag).toLowerCase().includes(needle))) return true
        return false
      })
      return filtered.slice().sort((left, right) => {
        if (sort === 'likes') return toCount(right.likes) - toCount(left.likes)
        if (sort === 'lastModified') return timeValue(right.lastModified) - timeValue(left.lastModified)
        return toCount(right.downloads) - toCount(left.downloads)
      })
    }

    function cardLicense(model) {
      const license = model.cardData && model.cardData.license
      if (typeof license === 'string' && license !== '') return license
      if (Array.isArray(license)) return license.filter(item => typeof item === 'string').join(', ')
      if (Array.isArray(model.tags)) {
        const tag = model.tags.find(item => typeof item === 'string' && item.startsWith('license:'))
        if (tag) return tag.slice('license:'.length)
      }
      return ''
    }

    function cardLanguages(model) {
      const language = model.cardData && model.cardData.language
      if (typeof language === 'string' && language !== '') return language
      if (Array.isArray(language)) return language.filter(item => typeof item === 'string').join(', ')
      return ''
    }

    function cardDatasets(model) {
      const datasets = model.cardData && model.cardData.datasets
      if (!Array.isArray(datasets)) return ''
      return datasets.filter(item => typeof item === 'string').slice(0, 4).join(', ')
    }

    function downloadErrorText(error, t) {
      if (!error || typeof error !== 'object') return t('downloads.error.unknown', { message: '' })
      const detail = typeof error.detail === 'string' ? error.detail : ''
      switch (error.code) {
        case 'http': return t('downloads.error.http', { status: String(error.status || detail) })
        case 'gated': return t('downloads.error.gated', { status: String(error.status || detail) })
        case 'network': return t('downloads.error.network', { message: detail })
        case 'host': return t('downloads.error.host', { message: detail })
        case 'nobody': return t('downloads.error.nobody')
        case 'size': return t('downloads.error.size')
        case 'targetDir': return t('downloads.error.targetDir')
        default: return t('downloads.error.unknown', { message: detail })
      }
    }

    // ------------------------------------------------------------------ persistence

    function defaultPrefs() {
      return { query: '', sort: 'downloads', favoritesOnly: false, favorites: [], dir: '', source: 'official' }
    }

    function loadPrefs() {
      const base = defaultPrefs()
      applySource(base.source)
      try {
        const raw = JSON.parse(window.localStorage.getItem(PREFS_STORAGE_KEY) || 'null')
        if (!raw || typeof raw !== 'object') return base
        const favorites = Array.isArray(raw.favorites)
          ? raw.favorites.filter(item => item && typeof item.id === 'string').map(item => ({
              id: item.id,
              author: typeof item.author === 'string' ? item.author : item.id.split('/')[0],
              likes: toCount(item.likes),
              downloads: toCount(item.downloads),
              lastModified: typeof item.lastModified === 'string' ? item.lastModified : '',
              createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
              pipelineTag: typeof item.pipelineTag === 'string' ? item.pipelineTag : '',
              libraryName: typeof item.libraryName === 'string' ? item.libraryName : '',
              tags: Array.isArray(item.tags) ? item.tags.filter(tag => typeof tag === 'string') : [],
              cardData: item.cardData && typeof item.cardData === 'object' && !Array.isArray(item.cardData) ? item.cardData : {},
              gated: item.gated === true,
              private: item.private === true,
            }))
          : []
        const source = raw.source === 'mirror' ? 'mirror' : 'official'
        applySource(source)
        return {
          query: typeof raw.query === 'string' ? raw.query : '',
          sort: SORT_VALUES.includes(raw.sort) ? raw.sort : 'downloads',
          favoritesOnly: raw.favoritesOnly === true,
          favorites,
          dir: typeof raw.dir === 'string' ? raw.dir : '',
          source,
        }
      } catch {
        return base
      }
    }

    function savePrefs(prefs) {
      applySource(prefs.source)
      try {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs))
      } catch {}
    }

    function pruneIntroCache(cache) {
      const keys = Object.keys(cache)
      if (keys.length <= MAX_INTRO_ENTRIES) return cache
      keys.sort((left, right) => (cache[left]?.at || 0) - (cache[right]?.at || 0))
      const drop = new Set(keys.slice(0, keys.length - MAX_INTRO_ENTRIES))
      const next = {}
      for (const key of keys) {
        if (!drop.has(key)) next[key] = cache[key]
      }
      return next
    }

    function loadIntroCache() {
      try {
        const raw = JSON.parse(window.localStorage.getItem(INTRO_STORAGE_KEY) || 'null')
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
        const out = {}
        let count = 0
        for (const [key, value] of Object.entries(raw)) {
          if (count >= MAX_INTRO_ENTRIES) break
          if (value && typeof value === 'object' && typeof value.text === 'string') {
            out[key] = { text: value.text.slice(0, 400), at: Number(value.at) || 0 }
            count += 1
          }
        }
        return out
      } catch {
        return {}
      }
    }

    function saveIntroCache(cache) {
      try {
        window.localStorage.setItem(INTRO_STORAGE_KEY, JSON.stringify(cache))
      } catch {}
    }

    // ------------------------------------------------------------------ download store

        const CHUNK_BYTES = 8 * 1024 * 1024

    function randomUploadId() {
      const bytes = new Uint8Array(8)
      crypto.getRandomValues(bytes)
      return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
    }

    function concatBytes(a, b) {
      const out = new Uint8Array(a.byteLength + b.byteLength)
      out.set(a, 0)
      out.set(b, a.byteLength)
      return out
    }

    async function postHostChunk(params, chunk, signal) {
      let hostResponse
      try {
        const body = chunk === null
          ? undefined
          : new ReadableStream({ start(controller) { controller.enqueue(chunk); controller.close() } })
        hostResponse = await fetch(`${HOST_DOWNLOAD_PATH}?${params.toString()}`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'content-type': 'application/octet-stream' },
          ...(body === undefined ? {} : { body, duplex: 'half' }),
          signal,
        })
      } catch (error) {
        if (signal.aborted || error?.name === 'AbortError') throw error
        throw new DownloadFailure('host', error?.message || String(error))
      }
      let payload = null
      try { payload = await hostResponse.json() } catch {}
      if (!hostResponse.ok || !payload || payload.ok !== true) {
        const reason = payload && typeof payload.error === 'string' ? payload.error : `HTTP ${hostResponse.status}`
        if (reason === 'size-mismatch') throw new DownloadFailure('size', reason)
        if (reason === 'target-is-directory') throw new DownloadFailure('targetDir', reason)
        throw new DownloadFailure('host', reason)
      }
      return payload
    }

    async function runDownload(job, signal, onProgress) {
      const remote = `${CURRENT_ORIGIN}/${encodeModelId(job.modelId)}/resolve/main/${job.path.split('/').map(encodeURIComponent).join('/')}?download=true`
      let total = job.size > 0 ? job.size : 0
      const baseParams = new URLSearchParams({ model: job.modelId, path: job.path, dir: job.dir || '' })
      if (total > 0) baseParams.set('size', String(total))
      let offset = 0
      try {
        const infoResponse = await fetch(`${HOST_INFO_PATH}?${baseParams.toString()}`, {
          signal,
          credentials: 'include',
          headers: { Accept: 'application/json' },
        })
        if (infoResponse.ok) {
          const info = await infoResponse.json()
          if (info && typeof info.partialBytes === 'number' && info.partialBytes > 0 && (total === 0 || info.partialBytes <= total)) {
            offset = info.partialBytes
          }
        }
      } catch (error) {
        if (signal.aborted || error?.name === 'AbortError') throw error
      }
      const fetchRemote = async (rangeStart) => {
        try {
          return await fetch(remote, {
            signal,
            credentials: 'omit',
            ...(rangeStart > 0 ? { headers: { Range: `bytes=${rangeStart}-` } } : {}),
          })
        } catch (error) {
          if (signal.aborted || error?.name === 'AbortError') throw error
          throw new DownloadFailure('network', error?.message || String(error))
        }
      }
      let response = await fetchRemote(offset)
      if (offset > 0 && response.status === 416 && total > 0 && offset >= total) {
        // The partial file is already complete; ask the host to verify and publish it.
        const params = new URLSearchParams(baseParams)
        params.set('offset', String(offset))
        params.set('last', '1')
        const payload = await postHostChunk(params, null, signal)
        job.loaded = typeof payload.bytes === 'number' ? payload.bytes : offset
        onProgress()
        return payload
      }
      if (offset > 0 && (response.status === 200 || response.status === 416)) {
        // The remote ignored the Range header (or refused it): restart from byte 0.
        if (response.status === 416) response = await fetchRemote(0)
        offset = 0
        total = job.size > 0 ? job.size : 0
        if (response.ok) {
          const header = Number(response.headers.get('content-length'))
          if (total === 0 && Number.isFinite(header) && header > 0) total = header
        }
      }
      if (!response.ok) {
        const status = response.status
        if (status === 401 || status === 403) throw new DownloadFailure('gated', String(status), status)
        throw new DownloadFailure('http', String(status), status)
      }
      if (!response.body) throw new DownloadFailure('nobody', '')
      if (total === 0) {
        const contentRange = response.headers.get('content-range')
        const match = contentRange ? /bytes \d+-\d+\/(\d+)/.exec(contentRange) : null
        const header = Number(response.headers.get('content-length'))
        if (match) total = Number(match[1])
        else if (Number.isFinite(header) && header > 0) total = offset + header
      }
      if (total > 0) baseParams.set('size', String(total))
      const reader = response.body.getReader()
      let loaded = offset
      let lastReport = 0
      job.loaded = offset
      onProgress()
      let pending = null
      const sendChunk = async (chunk, last) => {
        const params = new URLSearchParams(baseParams)
        params.set('offset', String(offset))
        params.set('last', last ? '1' : '0')
        const payload = await postHostChunk(params, chunk, signal)
        offset += chunk === null ? 0 : chunk.byteLength
        return payload
      }
      try {
        for (;;) {
          if (signal.aborted) throw new Object.assign(new Error('aborted'), { name: 'AbortError' })
          const { done, value } = await reader.read()
          if (done) break
          if (!value || value.byteLength === 0) continue
          loaded += value.byteLength
          job.loaded = loaded
          const now = Date.now()
          if (now - lastReport >= 100 || (total > 0 && loaded >= total)) {
            lastReport = now
            onProgress()
          }
          pending = pending === null ? value : concatBytes(pending, value)
          while (pending !== null && pending.byteLength >= CHUNK_BYTES) {
            const chunk = pending.subarray(0, CHUNK_BYTES)
            pending = pending.byteLength === CHUNK_BYTES ? null : pending.subarray(CHUNK_BYTES)
            await sendChunk(chunk, false)
          }
        }
        const lastPayload = pending !== null && pending.byteLength > 0
          ? await sendChunk(pending, true)
          : await sendChunk(null, true)
        job.loaded = typeof lastPayload.bytes === 'number' ? lastPayload.bytes : loaded
        onProgress()
        return lastPayload
      } catch (error) {
        try { await reader.cancel(error) } catch {}
        if (signal.aborted || error?.name === 'AbortError') throw error
        if (error instanceof DownloadFailure) throw error
        throw new DownloadFailure('network', error?.message || String(error))
      }
    }

    function createDownloadsStore() {
      let jobs = []
      let snapshot = { jobs: [], running: 0, finished: 0 }
      const listeners = new Set()
      const controllers = new Map()
      const queue = []
      let nextId = 1
      let disposed = false

      function publish() {
        const copy = jobs.map(job => ({ ...job }))
        let running = 0
        let finished = 0
        for (const job of copy) {
          if (job.status === 'running' || job.status === 'queued') running += 1
          if (job.status === 'done' || job.status === 'error' || job.status === 'cancelled') finished += 1
        }
        snapshot = { jobs: copy, running, finished }
        for (const listener of [...listeners]) {
          try { listener() } catch {}
        }
      }

      function findJob(id) {
        return jobs.find(job => job.id === id)
      }

      function pump() {
        if (disposed) return
        while (queue.length > 0 && controllers.size < MAX_CONCURRENT_DOWNLOADS) {
          const id = queue.shift()
          const job = findJob(id)
          if (!job || job.status !== 'queued') continue
          start(job)
        }
      }

      function start(job) {
        const controller = new AbortController()
        controllers.set(job.id, controller)
        job.status = 'running'
        job.loaded = 0
        job.error = null
        publish()
        runDownload(job, controller.signal, publish).then(result => {
          controllers.delete(job.id)
          job.status = 'done'
          job.loaded = typeof result.bytes === 'number' ? result.bytes : job.loaded
          job.savedPath = typeof result.path === 'string' ? result.path : ''
          publish()
          pump()
        }, error => {
          controllers.delete(job.id)
          if (controller.signal.aborted || error?.name === 'AbortError') {
            job.status = 'cancelled'
          } else {
            job.status = 'error'
            job.error = error instanceof DownloadFailure
              ? { code: error.code, detail: error.detail, status: error.status }
              : { code: 'unknown', detail: error?.message || String(error) }
          }
          publish()
          pump()
        })
      }

      function enqueue({ modelId, filePath, size, dir }) {
        const active = jobs.find(job => job.modelId === modelId && job.path === filePath && (job.status === 'running' || job.status === 'queued'))
        if (active) return active.id
        const job = {
          id: `hf-download-${nextId++}`,
          modelId,
          path: filePath,
          size: Number.isFinite(size) && size > 0 ? size : 0,
          dir: typeof dir === 'string' ? dir : '',
          loaded: 0,
          status: 'queued',
          savedPath: '',
          error: null,
        }
        // Newest first, so a freshly started download stays visible while older rows remain.
        jobs = [job, ...jobs]
        publish()
        queue.push(job.id)
        pump()
        return job.id
      }

      function cancel(id) {
        const controller = controllers.get(id)
        if (controller) {
          controller.abort()
          return
        }
        const job = findJob(id)
        if (job && job.status === 'queued') {
          job.status = 'cancelled'
          const index = queue.indexOf(id)
          if (index >= 0) queue.splice(index, 1)
          publish()
        }
      }

      function retry(id) {
        const job = findJob(id)
        if (!job || (job.status !== 'error' && job.status !== 'cancelled')) return false
        job.status = 'queued'
        job.error = null
        job.loaded = 0
        publish()
        queue.push(id)
        pump()
        return true
      }

      function remove(id) {
        if (controllers.has(id)) return false
        const job = findJob(id)
        if (!job) return false
        if (job.status === 'queued') {
          const index = queue.indexOf(id)
          if (index >= 0) queue.splice(index, 1)
        }
        jobs = jobs.filter(item => item.id !== id)
        publish()
        return true
      }

      function clearFinished() {
        jobs = jobs.filter(job => job.status === 'running' || job.status === 'queued')
        publish()
      }

      function dispose() {
        disposed = true
        queue.length = 0
        for (const controller of [...controllers.values()]) controller.abort()
        controllers.clear()
      }

      function subscribe(listener) {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      }

      function getSnapshot() {
        return snapshot
      }

      return { enqueue, cancel, retry, remove, clearFinished, dispose, subscribe, getSnapshot }
    }

    // ------------------------------------------------------------------ icons

    function SvgIcon({ size = 14, children, filled = false }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: filled ? 'currentColor' : 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        style: { flex: 'none' },
      }, children)
    }

    function IconDownload({ size = 14 }) {
      return h(SvgIcon, { size },
        h('path', { key: 'a', d: 'M12 4v11' }),
        h('path', { key: 'b', d: 'm7.5 10.5 4.5 4.5 4.5-4.5' }),
        h('path', { key: 'c', d: 'M5 19h14' }),
      )
    }

    function IconHeart({ size = 14, filled = false }) {
      return h(SvgIcon, { size, filled },
        h('path', { key: 'a', d: 'M12 20.3S4.8 15.9 4.8 10.5A4 4 0 0 1 12 7.7a4 4 0 0 1 7.2 2.8c0 5.4-7.2 9.8-7.2 9.8Z' }),
      )
    }

    function IconStar({ size = 14, filled = false }) {
      return h(SvgIcon, { size, filled },
        h('path', { key: 'a', d: 'M12 3.4l2.7 5.5 6 .9-4.35 4.2 1.03 6L12 17.15 6.62 20l1.03-6L3.3 9.8l6-.9L12 3.4Z' }),
      )
    }

    function IconClock({ size = 14 }) {
      return h(SvgIcon, { size },
        h('circle', { key: 'a', cx: 12, cy: 12, r: 8.5 }),
        h('path', { key: 'b', d: 'M12 7.5V12l3 1.8' }),
      )
    }

    function IconSearch({ size = 14 }) {
      return h(SvgIcon, { size },
        h('circle', { key: 'a', cx: 11, cy: 11, r: 6.5 }),
        h('path', { key: 'b', d: 'm16 16 4.2 4.2' }),
      )
    }

    function IconArrowLeft({ size = 14 }) {
      return h(SvgIcon, { size },
        h('path', { key: 'a', d: 'M19 12H5' }),
        h('path', { key: 'b', d: 'm11 6-6 6 6 6' }),
      )
    }

    function IconFolder({ size = 14 }) {
      return h(SvgIcon, { size },
        h('path', { key: 'a', d: 'M3.5 7.2c0-1 .8-1.7 1.7-1.7h4l2 2.2h7.6c1 0 1.7.8 1.7 1.7v6.9c0 1-.8 1.7-1.7 1.7H5.2c-1 0-1.7-.8-1.7-1.7V7.2Z' }),
      )
    }

    function IconExternal({ size = 14 }) {
      return h(SvgIcon, { size },
        h('path', { key: 'a', d: 'M13 5h6v6' }),
        h('path', { key: 'b', d: 'M19 5l-8.5 8.5' }),
        h('path', { key: 'c', d: 'M11 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V13' }),
      )
    }

    function IconFile({ size = 14 }) {
      return h(SvgIcon, { size },
        h('path', { key: 'a', d: 'M6.5 3.5h7l4 4v13h-11v-17Z' }),
        h('path', { key: 'b', d: 'M13.5 3.5v4h4' }),
      )
    }

    // ------------------------------------------------------------------ styles

    const CSS = `
    .hf-viewer-root, .hf-viewer-root * { box-sizing: border-box; }
    .hf-viewer-root { display: flex; flex-direction: column; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 1.55; }
    .hf-viewer-root :where(button, input, select) { font: inherit; }
    .hf-viewer-root button:focus-visible, .hf-viewer-root input:focus-visible, .hf-viewer-root select:focus-visible, .hf-viewer-root a:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
    .hf-viewer-scroll { flex: 1; min-height: 0; overflow: auto; scrollbar-gutter: stable; }
    .hf-viewer-content { max-width: 1080px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 40px) 32px; display: flex; flex-direction: column; gap: 14px; }
    .hf-viewer-heading { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; padding-top: 26px; }
    [data-platform='darwin'] .hf-viewer-heading { padding-top: calc(26px + var(--dsh-frame-top-clearance, 0px)); }
    .hf-viewer-heading h1 { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; }
    .hf-viewer-subtitle { margin: 2px 0 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
    .hf-viewer-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .hf-viewer-search { display: flex; flex: 1 1 340px; flex-wrap: wrap; gap: 8px; min-width: 0; }
    .hf-viewer-input, .hf-viewer-select { height: 32px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); padding: 0 10px; min-width: 0; font-size: 13px; }
    .hf-viewer-input { flex: 1 1 200px; }
    .hf-viewer-input::placeholder { color: var(--dsw-alias-label-secondary); }
    .hf-viewer-select { padding-right: 8px; }
    .hf-viewer-sort { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
    .hf-viewer-sort-label { font-size: 12px; white-space: nowrap; }
    .hf-viewer-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; cursor: pointer; white-space: nowrap; text-decoration: none; }
    .hf-viewer-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
    .hf-viewer-btn:disabled { opacity: .45; cursor: not-allowed; }
    .hf-viewer-btn-primary { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
    .hf-viewer-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent); }
    .hf-viewer-btn-quiet { border-color: transparent; background: transparent; }
    .hf-viewer-btn-quiet:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
    .hf-viewer-btn[aria-pressed='true'] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
    .hf-viewer-chip { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 18px; white-space: nowrap; }
    .hf-viewer-chip-warn { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent); }
    .hf-viewer-muted { color: var(--dsw-alias-label-secondary); }
    .hf-viewer-results-meta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); min-height: 18px; }
    .hf-viewer-grid, .hf-viewer-skeleton-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
    @media (max-width: 520px) { .hf-viewer-grid, .hf-viewer-skeleton-grid { grid-template-columns: 1fr; } }
    .hf-viewer-card-wrap { position: relative; display: flex; min-width: 0; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); transition: border-color .15s ease, background .15s ease; }
    .hf-viewer-card-wrap:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
    .hf-viewer-card { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 14px 40px 13px 14px; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; border-radius: 12px; }
    .hf-viewer-card:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
    .hf-viewer-card-top { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .hf-viewer-card-title { font-size: 14px; line-height: 20px; font-weight: 600; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .hf-viewer-card-intro { font-size: 12.5px; line-height: 19px; color: var(--dsw-alias-label-secondary); min-height: 38px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
    .hf-viewer-card-intro-loading { font-style: italic; opacity: .75; }
    .hf-viewer-card-stats { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); margin-top: auto; }
    .hf-viewer-stat { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
    .hf-viewer-star { position: absolute; top: 8px; right: 8px; width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
    .hf-viewer-star:hover { background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); }
    .hf-viewer-star[aria-pressed='true'] { color: var(--dsw-alias-state-warn-primary); }
    .hf-viewer-alert { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); font-size: 13px; }
    .hf-viewer-alert-text { color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
    .hf-viewer-skeleton-card { height: 148px; border-radius: 12px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); overflow: hidden; position: relative; }
    .hf-viewer-skeleton-card::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent), transparent); transform: translateX(-100%); animation: hf-viewer-shimmer 1.4s ease-in-out infinite; }
    @keyframes hf-viewer-shimmer { 100% { transform: translateX(100%); } }
    .hf-viewer-empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 48px 16px; text-align: center; border-radius: 12px; border: 1px dashed var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
    .hf-viewer-empty strong { color: var(--dsw-alias-label-primary); font-weight: 500; font-size: 14px; }
    .hf-viewer-more { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 4px 0 8px; }
    .hf-viewer-hint { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
    .hf-viewer-hint-error { color: var(--dsw-alias-state-error-primary); }
    .hf-viewer-detail { display: flex; flex-direction: column; gap: 14px; }
    .hf-viewer-detail-head { display: flex; flex-direction: column; gap: 10px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); border-radius: 12px; padding: 14px 16px 16px; }
    .hf-viewer-detail-top { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .hf-viewer-detail-title { margin: 4px 0 0; font-size: 18px; line-height: 26px; font-weight: 600; overflow-wrap: anywhere; }
    .hf-viewer-detail-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .hf-viewer-detail-intro { margin: 0; font-size: 13px; line-height: 21px; overflow-wrap: anywhere; }
    .hf-viewer-meta-list { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
    .hf-viewer-meta-item { overflow-wrap: anywhere; }
    .hf-viewer-dest { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
    .hf-viewer-dest-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
    .hf-viewer-dest-input { flex: 1 1 260px; }
    .hf-viewer-files { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); border-radius: 12px; overflow: hidden; }
    .hf-viewer-files-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 14px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
    .hf-viewer-files-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; }
    .hf-viewer-files-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .hf-viewer-files-list { max-height: 380px; overflow: auto; margin: 0; padding: 0; list-style: none; }
    .hf-viewer-file { display: flex; align-items: center; gap: 10px; padding: 8px 14px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 12.5px; cursor: pointer; }
    .hf-viewer-file:last-child { border-bottom: 0; }
    .hf-viewer-file:hover { background: var(--dsw-alias-bg-layer-2); }
    .hf-viewer-file-check { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-brand-primary); flex: none; }
    .hf-viewer-file-path { flex: 1; min-width: 0; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    .hf-viewer-file-size { flex: none; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
    .hf-viewer-files-note { padding: 14px; font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
    .hf-viewer-downloads { flex: none; border-top: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); max-height: 40vh; display: flex; flex-direction: column; }
    .hf-viewer-downloads-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px clamp(16px, 4vw, 40px); width: 100%; max-width: 1080px; margin: 0 auto; }
    .hf-viewer-downloads-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; }
    .hf-viewer-downloads-count { font-weight: 400; font-size: 12px; color: var(--dsw-alias-label-secondary); }
    .hf-viewer-downloads-list { overflow: auto; padding: 0 clamp(16px, 4vw, 40px) 10px; display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 1080px; margin: 0 auto; }
    .hf-viewer-job { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 8px 10px; background: var(--dsw-alias-bg-base); display: flex; flex-direction: column; gap: 6px; }
    .hf-viewer-job-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; font-size: 12.5px; }
    .hf-viewer-job-name { min-width: 0; overflow-wrap: anywhere; font-weight: 500; }
    .hf-viewer-job-actions { display: flex; gap: 4px; flex: none; }
    .hf-viewer-job-actions .hf-viewer-btn { height: 26px; padding: 0 8px; font-size: 12px; }
    .hf-viewer-job-meta { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
    .hf-viewer-progress { height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; position: relative; }
    .hf-viewer-progress-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); transition: width .2s ease; }
    .hf-viewer-progress-fill[data-status='done'] { background: var(--dsw-alias-state-success-primary); }
    .hf-viewer-progress-fill[data-status='error'] { background: var(--dsw-alias-state-error-primary); }
    .hf-viewer-progress-fill[data-status='cancelled'] { background: var(--dsw-alias-state-idle-primary); }
    .hf-viewer-progress-indeterminate { width: 35%; position: absolute; left: 0; top: 0; bottom: 0; background: var(--dsw-alias-brand-primary); border-radius: 999px; animation: hf-viewer-indeterminate 1.2s ease-in-out infinite; }
    @keyframes hf-viewer-indeterminate { 0% { left: -35%; } 100% { left: 100%; } }
    .hf-viewer-job-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
    .hf-viewer-job-path { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
    @media (prefers-reduced-motion: reduce) {
      .hf-viewer-skeleton-card::after { animation: none; }
      .hf-viewer-progress-indeterminate { animation: none; width: 100%; opacity: .5; }
      .hf-viewer-progress-fill { transition: none; }
      .hf-viewer-card-wrap { transition: none; }
    }
    `

    // ------------------------------------------------------------------ components

    function ModelCard({ model, t, favorite, intro, onOpen, onToggleFavorite }) {
      const chips = []
      if (model.pipelineTag) chips.push(h('span', { key: 'task', className: 'hf-viewer-chip' }, taskLabel(model.pipelineTag, t)))
      if (model.libraryName) chips.push(h('span', { key: 'library', className: 'hf-viewer-chip' }, model.libraryName))
      if (model.gated) chips.push(h('span', { key: 'gated', className: 'hf-viewer-chip hf-viewer-chip-warn' }, t('gated')))
      if (model.private) chips.push(h('span', { key: 'private', className: 'hf-viewer-chip' }, t('private')))
      return h('div', { className: 'hf-viewer-card-wrap' },
        h('button', {
          type: 'button',
          className: 'hf-viewer-card',
          onClick: () => onOpen(model),
        },
          chips.length > 0 ? h('span', { className: 'hf-viewer-card-top' }, chips) : null,
          h('span', { className: 'hf-viewer-card-title' }, model.id),
          h('span', { className: `hf-viewer-card-intro${intro.loading ? ' hf-viewer-card-intro-loading' : ''}` }, intro.text),
          h('span', { className: 'hf-viewer-card-stats' },
            h('span', { className: 'hf-viewer-stat', title: String(model.downloads) },
              h(IconDownload, { size: 13 }),
              h('span', null, `${t('stats.downloads')} ${formatCount(model.downloads)}`),
            ),
            h('span', { className: 'hf-viewer-stat', title: String(model.likes) },
              h(IconHeart, { size: 13 }),
              h('span', null, `${t('stats.likes')} ${formatCount(model.likes)}`),
            ),
            h('span', { className: 'hf-viewer-stat' },
              h(IconClock, { size: 13 }),
              h('span', null, t('stats.updated')),
              h('time', { dateTime: model.lastModified || undefined }, formatDate(model.lastModified)),
            ),
          ),
        ),
        h('button', {
          type: 'button',
          className: 'hf-viewer-star',
          'aria-pressed': favorite ? 'true' : 'false',
          'aria-label': favorite ? t('favorite.remove') : t('favorite.add'),
          title: favorite ? t('favorite.remove') : t('favorite.add'),
          onClick: () => onToggleFavorite(model),
        }, h(IconStar, { size: 16, filled: favorite })),
      )
    }

    function DownloadJobRow({ t, job, downloads }) {
      const total = job.size > 0 ? job.size : 0
      const percent = total > 0 ? Math.min(100, Math.round((job.loaded / total) * 100)) : null
      let statusText
      if (job.status === 'queued') statusText = t('downloads.queued')
      else if (job.status === 'running') statusText = percent !== null ? `${t('downloads.downloading')} ${percent}%` : t('downloads.downloading')
      else if (job.status === 'done') statusText = t('downloads.done')
      else if (job.status === 'error') statusText = t('downloads.failed')
      else statusText = t('downloads.cancelled')
      const errorText = job.status === 'error' ? downloadErrorText(job.error, t) : ''
      const active = job.status === 'running' || job.status === 'queued'
      const progress = job.status === 'running' || job.status === 'queued' || job.status === 'done'
      return h('div', { className: 'hf-viewer-job' },
        h('div', { className: 'hf-viewer-job-top' },
          h('span', { className: 'hf-viewer-job-name' }, `${job.modelId} · ${job.path}`),
          h('span', { className: 'hf-viewer-job-actions' },
            active ? h('button', {
              type: 'button', className: 'hf-viewer-btn hf-viewer-btn-quiet',
              onClick: () => downloads.cancel(job.id),
            }, t('downloads.cancel')) : null,
            (!active && (job.status === 'error' || job.status === 'cancelled')) ? h('button', {
              type: 'button', className: 'hf-viewer-btn hf-viewer-btn-quiet',
              onClick: () => downloads.retry(job.id),
            }, t('downloads.retry')) : null,
            !active ? h('button', {
              type: 'button', className: 'hf-viewer-btn hf-viewer-btn-quiet',
              onClick: () => downloads.remove(job.id),
            }, t('downloads.remove')) : null,
          ),
        ),
        progress ? h('div', {
          className: 'hf-viewer-progress',
          role: 'progressbar',
          'aria-label': `${job.modelId} ${job.path}`,
          ...(percent !== null ? { 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': job.status === 'done' ? 100 : percent } : {}),
        },
          percent !== null
            ? h('div', {
                className: 'hf-viewer-progress-fill',
                'data-status': job.status,
                style: { width: `${job.status === 'done' ? 100 : percent}%` },
              })
            : h('div', { className: 'hf-viewer-progress-indeterminate' }),
        ) : null,
        h('div', { className: 'hf-viewer-job-meta' },
          h('span', null, statusText),
          total > 0 ? h('span', null, `${formatBytes(job.loaded)} / ${formatBytes(total)}`) : (job.loaded > 0 ? h('span', null, formatBytes(job.loaded)) : null),
        ),
        job.status === 'done' && job.savedPath
          ? h('div', { className: 'hf-viewer-job-path' }, t('downloads.savedTo', { path: job.savedPath }))
          : null,
        errorText !== '' ? h('div', { className: 'hf-viewer-job-error', role: 'alert' }, errorText) : null,
      )
    }

    function DownloadsTray({ t, downloads, jobs }) {
      if (!Array.isArray(jobs) || jobs.length === 0) return null
      let running = 0
      let finished = 0
      let removable = false
      for (const job of jobs) {
        if (job.status === 'running' || job.status === 'queued') running += 1
        else {
          finished += 1
          removable = true
        }
      }
      return h('section', { className: 'hf-viewer-downloads', 'aria-label': t('downloads.title') },
        h('div', { className: 'hf-viewer-downloads-head' },
          h('div', { className: 'hf-viewer-downloads-title' },
            h(IconDownload, { size: 15 }),
            h('span', null, t('downloads.title')),
            h('span', { className: 'hf-viewer-downloads-count', 'aria-live': 'polite' },
              running > 0 ? t('downloads.running', { count: running }) : t('downloads.completed', { count: finished }),
            ),
          ),
          removable
            ? h('button', {
                type: 'button', className: 'hf-viewer-btn hf-viewer-btn-quiet',
                style: { height: 28, fontSize: 12, padding: '0 8px' },
                onClick: () => downloads.clearFinished(),
              }, t('downloads.clearFinished'))
            : null,
        ),
        h('div', { className: 'hf-viewer-downloads-list' },
          jobs.map(job => h(DownloadJobRow, { key: job.id, t, job, downloads })),
        ),
      )
    }

    function ModelDetail(props) {
      const { t, model, favorite, onToggleFavorite, onBack, dir, onDirChange, pickFolder, onDownload, getIntro } = props
      const [detail, setDetail] = useState(null)
      const [detailLoading, setDetailLoading] = useState(true)
      const [detailError, setDetailError] = useState('')
      const [detailRetry, setDetailRetry] = useState(0)
      const [files, setFiles] = useState([])
      const [filesLoading, setFilesLoading] = useState(true)
      const [filesError, setFilesError] = useState('')
      const [filesRetry, setFilesRetry] = useState(0)
      const [selected, setSelected] = useState(() => new Set())
      const [dirDraft, setDirDraft] = useState(typeof dir === 'string' ? dir : '')
      const [dirError, setDirError] = useState('')
      const [pickerNotice, setPickerNotice] = useState('')

      useEffect(() => {
        const controller = new AbortController()
        setDetail(null)
        setDetailLoading(true)
        setDetailError('')
        fetchJson(`${CURRENT_ORIGIN}/api/models/${encodeModelId(model.id)}`, controller.signal)
          .then(raw => {
            if (controller.signal.aborted) return
            setDetail(normalizeModel(raw))
            setDetailLoading(false)
          })
          .catch(error => {
            if (controller.signal.aborted) return
            setDetailError(error instanceof HttpError ? `HTTP ${error.status}` : (error?.message || String(error)))
            setDetailLoading(false)
          })
        return () => controller.abort()
      }, [model.id, detailRetry])

      useEffect(() => {
        const controller = new AbortController()
        setFiles([])
        setSelected(new Set())
        setFilesLoading(true)
        setFilesError('')
        fetchJson(`${CURRENT_ORIGIN}/api/models/${encodeModelId(model.id)}/tree/main?recursive=true`, controller.signal)
          .then(raw => {
            if (controller.signal.aborted) return
            const list = Array.isArray(raw) ? raw : []
            const onlyFiles = []
            for (const entry of list) {
              if (!entry || entry.type !== 'file' || typeof entry.path !== 'string') continue
              const size = typeof entry.size === 'number' && entry.size > 0
                ? entry.size
                : (entry.lfs && typeof entry.lfs.size === 'number' ? entry.lfs.size : 0)
              onlyFiles.push({ path: entry.path, size })
            }
            onlyFiles.sort((left, right) => left.path.localeCompare(right.path))
            setFiles(onlyFiles)
            setFilesLoading(false)
          })
          .catch(error => {
            if (controller.signal.aborted) return
            setFilesError(error instanceof HttpError ? `HTTP ${error.status}` : (error?.message || String(error)))
            setFilesLoading(false)
          })
        return () => controller.abort()
      }, [model.id, filesRetry])

      useEffect(() => {
        setDirDraft(prev => (prev === '' ? (typeof dir === 'string' ? dir : '') : prev))
      }, [dir])

      const effective = detail || model
      const intro = getIntro(model)
      const dirValue = dirDraft.trim()
      const dirInvalid = dirValue !== '' && !isAbsoluteLocalPath(dirValue)

      const commitDir = () => {
        const value = dirDraft.trim()
        if (value !== '' && !isAbsoluteLocalPath(value)) {
          setDirError(t('detail.invalidDir'))
          return false
        }
        setDirError('')
        setPickerNotice('')
        if (value !== (typeof dir === 'string' ? dir : '')) onDirChange(value)
        return true
      }

      const handlePick = async () => {
        try {
          const result = await pickFolder()
          if (result && result.available && typeof result.path === 'string' && result.path !== '') {
            setDirDraft(result.path)
            setDirError('')
            setPickerNotice('')
            onDirChange(result.path)
          } else if (result && result.available === false) {
            setPickerNotice(t('detail.pickerUnavailable'))
          }
        } catch {
          setPickerNotice(t('detail.pickerUnavailable'))
        }
      }

      const selectedFiles = files.filter(file => selected.has(file.path))
      const selectedBytes = selectedFiles.reduce((sum, file) => sum + (file.size || 0), 0)
      const allSelected = files.length > 0 && selected.size === files.length
      const canDownload = selectedFiles.length > 0 && !dirInvalid

      const toggleFile = (path, checked) => {
        setSelected(prev => {
          const next = new Set(prev)
          if (checked) next.add(path)
          else next.delete(path)
          return next
        })
      }

      const downloadSelected = () => {
        if (!canDownload) return
        if (!commitDir()) return
        onDownload({ modelId: model.id, files: selectedFiles, dir: dirValue })
        setSelected(new Set())
      }

      const metaItems = []
      if (effective.libraryName) metaItems.push([t('meta.library'), effective.libraryName])
      const license = cardLicense(effective)
      if (license !== '') metaItems.push([t('meta.license'), license])
      const languages = cardLanguages(effective)
      if (languages !== '') metaItems.push([t('meta.language'), languages])
      const datasets = cardDatasets(effective)
      if (datasets !== '') metaItems.push([t('meta.datasets'), datasets])
      if (effective.createdAt) metaItems.push([t('meta.created'), formatDate(effective.createdAt)])

      const headerChips = []
      if (effective.pipelineTag) headerChips.push(h('span', { key: 'task', className: 'hf-viewer-chip' }, taskLabel(effective.pipelineTag, t)))
      if (effective.libraryName) headerChips.push(h('span', { key: 'library', className: 'hf-viewer-chip' }, effective.libraryName))
      if (effective.gated) headerChips.push(h('span', { key: 'gated', className: 'hf-viewer-chip hf-viewer-chip-warn' }, t('gated')))
      if (effective.private) headerChips.push(h('span', { key: 'private', className: 'hf-viewer-chip' }, t('private')))

      let filesBody
      if (filesLoading) {
        filesBody = h('p', { className: 'hf-viewer-files-note', style: { margin: 0 } }, t('detail.filesLoading'))
      } else if (filesError !== '') {
        filesBody = h('div', { className: 'hf-viewer-alert', role: 'alert', style: { margin: 12 } },
          h('span', { className: 'hf-viewer-alert-text' }, t('detail.filesError', { message: filesError })),
          h('button', { type: 'button', className: 'hf-viewer-btn', onClick: () => setFilesRetry(value => value + 1) }, t('retry')),
        )
      } else if (files.length === 0) {
        filesBody = h('p', { className: 'hf-viewer-files-note', style: { margin: 0 } }, t('detail.filesEmpty'))
      } else {
        filesBody = h('ul', { className: 'hf-viewer-files-list' },
          files.map(file => h('li', { key: file.path },
            h('label', { className: 'hf-viewer-file' },
              h('input', {
                type: 'checkbox',
                className: 'hf-viewer-file-check',
                checked: selected.has(file.path),
                'aria-label': file.path,
                onChange: event => toggleFile(file.path, event.target.checked),
              }),
              h('span', { className: 'hf-viewer-file-path' }, file.path),
              h('span', { className: 'hf-viewer-file-size' }, file.size > 0 ? formatBytes(file.size) : t('detail.unknownSize')),
            ),
          )),
        )
      }

      return h('div', { className: 'hf-viewer-detail' },
        h('div', { className: 'hf-viewer-detail-head' },
          h('div', { className: 'hf-viewer-detail-top' },
            h('div', { style: { minWidth: 0, flex: '1 1 260px' } },
              h('button', {
                type: 'button', className: 'hf-viewer-btn hf-viewer-btn-quiet',
                style: { marginLeft: -8, height: 28, padding: '0 8px' },
                onClick: onBack,
              }, h(IconArrowLeft, { size: 14 }), t('detail.backToList')),
              h('h2', { className: 'hf-viewer-detail-title' }, effective.id),
              headerChips.length > 0 ? h('div', { className: 'hf-viewer-card-top', style: { marginTop: 6 } }, headerChips) : null,
            ),
            h('div', { className: 'hf-viewer-detail-actions' },
              h('button', {
                type: 'button', className: 'hf-viewer-btn',
                'aria-pressed': favorite ? 'true' : 'false',
                onClick: () => onToggleFavorite(effective),
              }, h(IconStar, { size: 14, filled: favorite }), favorite ? t('favorite.remove') : t('favorite.add')),
              h('a', {
                className: 'hf-viewer-btn',
                href: `${CURRENT_ORIGIN}/${encodeModelId(effective.id)}`,
                target: '_blank',
                rel: 'noopener noreferrer',
              }, h(IconExternal, { size: 14 }), t('detail.openOnHub')),
            ),
          ),
          h('div', { className: 'hf-viewer-card-stats' },
            h('span', { className: 'hf-viewer-stat', title: String(effective.downloads) },
              h(IconDownload, { size: 13 }),
              h('span', null, `${t('stats.downloads')} ${formatCount(effective.downloads)}`),
            ),
            h('span', { className: 'hf-viewer-stat', title: String(effective.likes) },
              h(IconHeart, { size: 13 }),
              h('span', null, `${t('stats.likes')} ${formatCount(effective.likes)}`),
            ),
            h('span', { className: 'hf-viewer-stat' },
              h(IconClock, { size: 13 }),
              h('span', null, t('stats.updated')),
              h('time', { dateTime: effective.lastModified || undefined }, formatDate(effective.lastModified)),
            ),
          ),
          h('p', { className: 'hf-viewer-detail-intro' }, intro.loading ? t('intro.loading') : intro.text),
          detailError !== ''
            ? h('div', { className: 'hf-viewer-alert', role: 'alert' },
                h('span', { className: 'hf-viewer-alert-text' }, t('detail.error', { message: detailError })),
                h('button', { type: 'button', className: 'hf-viewer-btn', onClick: () => setDetailRetry(value => value + 1) }, t('retry')),
              )
            : null,
          detailLoading
            ? h('p', { className: 'hf-viewer-hint' }, t('detail.loading'))
            : null,
          metaItems.length > 0
            ? h('div', { className: 'hf-viewer-meta-list' },
                metaItems.map(([label, value]) => h('span', { key: label, className: 'hf-viewer-meta-item' },
                  h('span', { className: 'hf-viewer-muted' }, `${label}: `),
                  value,
                )),
              )
            : null,
          effective.gated ? h('p', { className: 'hf-viewer-hint' }, t('detail.gatedNotice')) : null,
          h('div', { className: 'hf-viewer-dest' },
            h('span', { className: 'hf-viewer-dest-label' }, t('detail.destination')),
            h('input', {
              type: 'text',
              className: 'hf-viewer-input hf-viewer-dest-input',
              value: dirDraft,
              spellCheck: false,
              placeholder: t('detail.pathPlaceholder'),
              'aria-label': t('detail.destination'),
              'aria-invalid': dirInvalid ? 'true' : 'false',
              onChange: event => {
                setDirDraft(event.target.value)
                if (dirError !== '') setDirError('')
              },
              onBlur: () => {
                const value = dirDraft.trim()
                if (value !== '' && !isAbsoluteLocalPath(value)) setDirError(t('detail.invalidDir'))
                else {
                  setDirError('')
                  if (value !== (typeof dir === 'string' ? dir : '')) onDirChange(value)
                }
              },
              onKeyDown: event => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  commitDir()
                }
              },
            }),
            h('button', { type: 'button', className: 'hf-viewer-btn', onClick: handlePick }, h(IconFolder, { size: 14 }), t('detail.chooseFolder')),
          ),
          h('p', {
            className: dirError !== '' ? 'hf-viewer-hint hf-viewer-hint-error' : 'hf-viewer-hint',
            role: dirError !== '' ? 'alert' : undefined,
          }, dirError !== '' ? dirError : (pickerNotice !== '' ? pickerNotice : t('detail.destinationHint'))),
        ),
        h('div', { className: 'hf-viewer-files' },
          h('div', { className: 'hf-viewer-files-head' },
            h('div', { className: 'hf-viewer-files-title' },
              h(IconFile, { size: 15 }),
              h('span', null, t('detail.files')),
              h('span', { className: 'hf-viewer-muted', style: { fontWeight: 400, fontSize: 12 } }, t('detail.filesCount', { count: files.length })),
            ),
            h('div', { className: 'hf-viewer-files-actions' },
              h('span', { className: 'hf-viewer-hint' },
                selected.size === 0 ? t('detail.noSelection') : t('detail.selectedSummary', { count: selected.size, size: formatBytes(selectedBytes) }),
              ),
              h('button', {
                type: 'button', className: 'hf-viewer-btn hf-viewer-btn-quiet',
                disabled: files.length === 0 || allSelected,
                onClick: () => setSelected(new Set(files.map(file => file.path))),
              }, t('detail.selectAll')),
              h('button', {
                type: 'button', className: 'hf-viewer-btn hf-viewer-btn-quiet',
                disabled: selected.size === 0,
                onClick: () => setSelected(new Set()),
              }, t('detail.clearSelection')),
              h('button', {
                type: 'button', className: 'hf-viewer-btn hf-viewer-btn-primary',
                disabled: !canDownload,
                onClick: downloadSelected,
              }, h(IconDownload, { size: 14 }), selectedFiles.length > 0 ? `${t('detail.downloadSelected')} (${selectedFiles.length})` : t('detail.downloadSelected')),
            ),
          ),
          filesBody,
        ),
      )
    }

    function SidebarEntryIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 16
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('path', { key: 'a', d: 'M12 2.6 20 7.3v9.4L12 21.4 4 16.7V7.3L12 2.6Z' }),
        h('path', { key: 'b', d: 'M12 8v7.2' }),
        h('path', { key: 'c', d: 'm8.9 12.4 3.1 3.1 3.1-3.1' }),
      )
    }

    function ModelBrowserPage(props) {
      const { t, onBack, downloads, pickFolder } = props
      const [prefs, setPrefs] = useState(loadPrefs)
      const [draftQuery, setDraftQuery] = useState(prefs.query)
      const [remoteModels, setRemoteModels] = useState([])
      const [status, setStatus] = useState('loading')
      const [error, setError] = useState('')
      const [hasMore, setHasMore] = useState(false)
      const [loadingMore, setLoadingMore] = useState(false)
      const [loadMoreError, setLoadMoreError] = useState('')
      const [searchToken, setSearchToken] = useState(0)
      const [selectedModel, setSelectedModel] = useState(null)
      const [introCache, setIntroCache] = useState(loadIntroCache)
      const introCacheRef = useRef(introCache)
      const loadMoreController = useRef(null)

      useEffect(() => {
        savePrefs(prefs)
      }, [prefs])

      useEffect(() => {
        introCacheRef.current = introCache
      }, [introCache])

      useEffect(() => {
        const timer = setTimeout(() => saveIntroCache(introCache), 400)
        return () => clearTimeout(timer)
      }, [introCache])

      useEffect(() => {
        const controller = new AbortController()
        fetch(HOST_INFO_PATH, {
          signal: controller.signal,
          credentials: 'include',
          headers: { Accept: 'application/json' },
        })
          .then(response => (response.ok ? response.json() : null))
          .then(info => {
            if (controller.signal.aborted) return
            if (!info || info.ok !== true || typeof info.defaultDir !== 'string') return
            setPrefs(prev => (prev.dir ? prev : { ...prev, dir: info.defaultDir }))
          })
          .catch(() => {})
        return () => controller.abort()
      }, [])

      useEffect(() => {
        if (loadMoreController.current) loadMoreController.current.abort()
        if (prefs.favoritesOnly) {
          setStatus('ready')
          setError('')
          return undefined
        }
        const controller = new AbortController()
        setStatus('loading')
        setError('')
        setHasMore(false)
        setLoadMoreError('')
        fetchJson(buildSearchUrl({ query: prefs.query, sort: prefs.sort, skip: 0, limit: PAGE_SIZE }), controller.signal)
          .then(list => {
            if (controller.signal.aborted) return
            const models = Array.isArray(list) ? list.map(normalizeModel).filter(model => model.id !== '') : []
            setRemoteModels(models)
            setHasMore(models.length >= PAGE_SIZE)
            setStatus('ready')
          })
          .catch(err => {
            if (controller.signal.aborted) return
            setStatus('error')
            setError(err instanceof HttpError ? `HTTP ${err.status}` : (err?.message || String(err)))
          })
        return () => controller.abort()
      }, [prefs.query, prefs.sort, prefs.favoritesOnly, prefs.source, searchToken])

      useEffect(() => () => {
        if (loadMoreController.current) loadMoreController.current.abort()
      }, [])

      const favoriteModels = useMemo(
        () => filterAndSortFavorites(prefs.favorites, prefs.query, prefs.sort),
        [prefs.favorites, prefs.query, prefs.sort],
      )
      const displayedModels = prefs.favoritesOnly ? favoriteModels : remoteModels
      const favoriteIds = useMemo(() => new Set(prefs.favorites.map(item => item.id)), [prefs.favorites])

      useEffect(() => {
        const cache = introCacheRef.current
        const pending = displayedModels.filter(model => !(introKey(model) in cache))
        if (pending.length === 0) return undefined
        const controller = new AbortController()
        let cancelled = false
        let nextIndex = 0
        const worker = async () => {
          while (!cancelled) {
            const index = nextIndex
            nextIndex += 1
            if (index >= pending.length) return
            const model = pending[index]
            const key = introKey(model)
            if (key in introCacheRef.current) continue
            let text = ''
            try {
              text = await fetchReadmeIntro(model, controller.signal)
            } catch {
              if (controller.signal.aborted) return
              text = ''
            }
            if (cancelled) return
            const next = pruneIntroCache({ ...introCacheRef.current, [key]: { text: typeof text === 'string' ? text : '', at: Date.now() } })
            introCacheRef.current = next
            setIntroCache(next)
          }
        }
        const workers = []
        for (let i = 0; i < Math.min(MAX_INTRO_CONCURRENCY, pending.length); i += 1) workers.push(worker())
        Promise.allSettled(workers)
        return () => {
          cancelled = true
          controller.abort()
        }
      }, [displayedModels])

      const toggleFavorite = useCallback(model => {
        setPrefs(prev => {
          const exists = prev.favorites.some(item => item.id === model.id)
          return {
            ...prev,
            favorites: exists
              ? prev.favorites.filter(item => item.id !== model.id)
              : [favoriteSnapshot(model), ...prev.favorites],
          }
        })
      }, [])

      const submitSearch = event => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        setPrefs(prev => ({ ...prev, query: draftQuery.trim() }))
        setSearchToken(value => value + 1)
      }

      const retrySearch = () => setSearchToken(value => value + 1)

      const loadMore = async () => {
        if (loadingMore || !hasMore || prefs.favoritesOnly) return
        if (loadMoreController.current) loadMoreController.current.abort()
        const controller = new AbortController()
        loadMoreController.current = controller
        setLoadingMore(true)
        setLoadMoreError('')
        try {
          const list = await fetchJson(buildSearchUrl({
            query: prefs.query,
            sort: prefs.sort,
            skip: remoteModels.length,
            limit: PAGE_SIZE,
          }), controller.signal)
          if (controller.signal.aborted) return
          const more = Array.isArray(list) ? list.map(normalizeModel).filter(model => model.id !== '') : []
          setRemoteModels(prev => {
            const seen = new Set(prev.map(model => model.id))
            return prev.concat(more.filter(model => !seen.has(model.id)))
          })
          setHasMore(more.length >= PAGE_SIZE)
        } catch (err) {
          if (controller.signal.aborted) return
          setLoadMoreError(err instanceof HttpError ? `HTTP ${err.status}` : (err?.message || String(err)))
        } finally {
          setLoadingMore(false)
        }
      }

      const handleDownload = useCallback(({ modelId, files, dir }) => {
        for (const file of files) {
          downloads.enqueue({ modelId, filePath: file.path, size: file.size, dir })
        }
      }, [downloads])

      const downloadSnapshot = useSyncExternalStore(downloads.subscribe, downloads.getSnapshot, downloads.getSnapshot)

      const introFor = model => {
        const entry = introCache[introKey(model)]
        if (!entry) return { text: t('intro.loading'), loading: true }
        return { text: entry.text || fallbackIntro(model, t), loading: false }
      }

      const searching = !prefs.favoritesOnly && status === 'loading'

      let listBody
      if (searching) {
        listBody = h('div', { className: 'hf-viewer-skeleton-grid', 'aria-hidden': 'true' },
          Array.from({ length: 6 }, (_, index) => h('div', { key: index, className: 'hf-viewer-skeleton-card' })),
        )
      } else if (!prefs.favoritesOnly && status === 'error') {
        const httpMatch = /^HTTP (\d+)$/.exec(error)
        const message = httpMatch && (httpMatch[1] === '401' || httpMatch[1] === '403')
          ? t('error.unauthorized', { status: httpMatch[1] })
          : t('error.search', { message: error })
        listBody = h('div', { className: 'hf-viewer-alert', role: 'alert' },
          h('span', { className: 'hf-viewer-alert-text' }, message),
          h('button', { type: 'button', className: 'hf-viewer-btn', onClick: retrySearch }, t('retry')),
        )
      } else if (displayedModels.length === 0) {
        const noFavorites = prefs.favoritesOnly && prefs.favorites.length === 0
        listBody = h('div', { className: 'hf-viewer-empty' },
          h(IconSearch, { size: 22 }),
          h('strong', null, noFavorites ? t('favoritesEmpty') : t('emptyTitle')),
          h('span', { className: 'hf-viewer-muted' }, noFavorites ? t('favoritesEmptyHint') : t('emptyHint')),
        )
      } else {
        listBody = h(React.Fragment, null,
          h('div', { className: 'hf-viewer-grid' },
            displayedModels.map(model => h(ModelCard, {
              key: model.id,
              model,
              t,
              favorite: favoriteIds.has(model.id),
              intro: introFor(model),
              onOpen: setSelectedModel,
              onToggleFavorite: toggleFavorite,
            })),
          ),
          !prefs.favoritesOnly && hasMore
            ? h('div', { className: 'hf-viewer-more' },
                loadMoreError !== ''
                  ? h('span', { className: 'hf-viewer-hint hf-viewer-hint-error', role: 'alert' }, t('error.search', { message: loadMoreError }))
                  : null,
                h('button', { type: 'button', className: 'hf-viewer-btn', onClick: loadMore, disabled: loadingMore },
                  loadingMore ? t('status.loadingMore') : t('loadMore')),
              )
            : null,
        )
      }

      const listView = h(React.Fragment, null,
        h('div', { className: 'hf-viewer-toolbar' },
          h('form', { className: 'hf-viewer-search', role: 'search', onSubmit: submitSearch },
            h('input', {
              type: 'search',
              className: 'hf-viewer-input',
              value: draftQuery,
              onChange: event => setDraftQuery(event.target.value),
              placeholder: t('searchPlaceholder'),
              'aria-label': t('searchPlaceholder'),
              autoComplete: 'off',
              spellCheck: false,
            }),
            h('button', { type: 'submit', className: 'hf-viewer-btn hf-viewer-btn-primary' }, h(IconSearch, { size: 14 }), t('search')),
          ),
          h('label', { className: 'hf-viewer-sort' },
            h('span', { className: 'hf-viewer-muted hf-viewer-sort-label' }, t('sortLabel')),
            h('select', {
              className: 'hf-viewer-select',
              value: prefs.sort,
              'aria-label': t('sortLabel'),
              onChange: event => setPrefs(prev => ({ ...prev, sort: event.target.value })),
            },
              h('option', { value: 'downloads' }, t('sort.downloads')),
              h('option', { value: 'likes' }, t('sort.likes')),
              h('option', { value: 'lastModified' }, t('sort.lastModified')),
            ),
          ),
          h('label', { className: 'hf-viewer-sort' },
            h('span', { className: 'hf-viewer-muted hf-viewer-sort-label' }, t('sourceLabel')),
            h('select', {
              className: 'hf-viewer-select',
              value: prefs.source,
              'aria-label': t('sourceLabel'),
              onChange: event => setPrefs(prev => ({ ...prev, source: event.target.value === 'mirror' ? 'mirror' : 'official' })),
            },
              h('option', { value: 'official' }, t('source.official')),
              h('option', { value: 'mirror' }, t('source.mirror')),
            ),
          ),
          h('button', {
            type: 'button',
            className: 'hf-viewer-btn',
            'aria-pressed': prefs.favoritesOnly ? 'true' : 'false',
            onClick: () => setPrefs(prev => ({ ...prev, favoritesOnly: !prev.favoritesOnly })),
          }, h(IconStar, { size: 14, filled: prefs.favoritesOnly }), `${t('favoritesOnly')} (${prefs.favorites.length})`),
        ),
        h('div', { className: 'hf-viewer-results-meta' },
          h('span', { 'aria-live': 'polite' },
            searching
              ? t('status.searching')
              : status === 'ready' || prefs.favoritesOnly
                ? t('status.results', { count: displayedModels.length })
                : '',
          ),
        ),
        listBody,
      )

      const detailView = selectedModel !== null
        ? h(ModelDetail, {
            key: selectedModel.id,
            t,
            model: selectedModel,
            favorite: favoriteIds.has(selectedModel.id),
            onToggleFavorite: toggleFavorite,
            onBack: () => setSelectedModel(null),
            dir: prefs.dir,
            onDirChange: value => setPrefs(prev => ({ ...prev, dir: value })),
            pickFolder,
            onDownload: handleDownload,
            getIntro: introFor,
          })
        : null

      return h('div', { className: 'hf-viewer-root' },
        h('style', null, CSS),
        h('div', { className: 'hf-viewer-scroll' },
          h('div', { className: 'hf-viewer-content' },
            h('header', { className: 'hf-viewer-heading' },
              h('div', { style: { minWidth: 0 } },
                h('h1', null, t('title')),
                h('p', { className: 'hf-viewer-subtitle' }, t('subtitle')),
              ),
              h('button', { type: 'button', className: 'hf-viewer-btn', onClick: onBack }, h(IconArrowLeft, { size: 14 }), t('backToChat')),
            ),
            detailView !== null ? detailView : listView,
          ),
        ),
        h(DownloadsTray, { t, downloads, jobs: downloadSnapshot.jobs }),
      )
    }

    // ------------------------------------------------------------------ plugin

    const internals = {
      NS,
      PANEL_ID,
      HF_ORIGIN,
      HF_MIRROR,
      originForSource,
      applySource,
      HOST_INFO_PATH,
      HOST_DOWNLOAD_PATH,
      PREFS_STORAGE_KEY,
      INTRO_STORAGE_KEY,
      buildSearchUrl,
      normalizeModel,
      favoriteSnapshot,
      extractIntroFromReadme,
      firstSentence,
      fallbackIntro,
      taskLabel,
      formatBytes,
      formatCount,
      formatDate,
      isAbsoluteLocalPath,
      filterAndSortFavorites,
      defaultPrefs,
      loadPrefs,
      savePrefs,
      downloadErrorText,
      createDownloadsStore,
      ModelBrowserPage,
      ModelDetail,
      ModelCard,
      DownloadsTray,
      CSS,
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'hf-model-viewer: dictionaries')
        const t = ctx.locale.bind(NS)
        const layout = ctx.layout
        const downloads = createDownloadsStore()
        ctx.effect(() => () => downloads.dispose(), 'hf-model-viewer: downloads')

        const pickFolder = async () => {
          const service = ctx.get('uiWorkspace')
          if (!service || typeof service.pickDirectory !== 'function') return { available: false, path: null }
          try {
            const path = await service.pickDirectory()
            return { available: true, path: typeof path === 'string' ? path : null }
          } catch {
            return { available: false, path: null }
          }
        }

        const shared = {
          downloads,
          pickFolder,
          onBack: () => layout.selectPanel(null),
        }

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => shared,
        }, ModelBrowserPage))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          locale: NS,
          label: () => t('nav'),
        }, SidebarEntryIcon))

        // Leave the page only when this plugin owns the current selection.
        ctx.effect(() => () => {
          try {
            const info = layout.panelInfo && typeof layout.panelInfo.getSnapshot === 'function'
              ? layout.panelInfo.getSnapshot()
              : null
            if (info && info.activePanelId === PANEL_ID) layout.selectPanel(null)
          } catch {}
        }, 'hf-model-viewer: leave panel')
      },
      __hfViewer: internals,
    }
  },
})
