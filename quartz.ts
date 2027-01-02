import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import * as ExternalPlugin from "./.quartz/plugins"

// 只从 Explorer 隐藏 drawing 文件夹。页面、嵌入和搜索不受影响。
// filterFn 只能写在 quartz.ts 里，YAML 表达不了回调。保留默认的 tags 过滤。
ExternalPlugin.Explorer({
  filterFn: (node) => node.slugSegment !== "tags" && node.slugSegment !== "drawing",
  // 笔记 title 不含 001 这类序号，Explorer 改显示文件名，顺序才能和旧站一致。
  // mapFn 会被序列化到浏览器端 eval：不要写嵌套具名函数（打包会插入 __name）。
  mapFn: (node) => {
    const item = node
    if (item.isFolder) {
      const slugSeg = item.slugSegment
      const depth = item.slugSegments ? item.slugSegments.length : 0
      let best
      const stack = [item]
      while (stack.length) {
        const n = stack.pop()
        const fp = n.data && typeof n.data.filePath === "string" ? n.data.filePath : ""
        if (fp && depth > 0) {
          const parts = fp.split("/")
          if (parts.length >= depth) {
            const seg = parts[depth - 1]
            if (seg && slugSeg && seg.toLowerCase() === slugSeg.toLowerCase()) {
              if (!best || (/[A-Z]/.test(seg) && !/[A-Z]/.test(best))) best = seg
            }
          }
        }
        const children = n.children || []
        for (let i = 0; i < children.length; i++) stack.push(children[i])
      }
      item.displayName = best || item.fileSegmentHint || item.slugSegment || item.displayName
      return node
    }
    const filePath = item.data && typeof item.data.filePath === "string" ? item.data.filePath : ""
    const base = filePath.split("/").pop()
    const name = base ? base.replace(/\.[^.]+$/, "") : ""
    if (name) item.displayName = name
    return node
  },
})

ExternalPlugin.FolderPage({
  sort: (a, b) => {
    const key = (file) =>
      file.relativePath || file.filePath || (file.frontmatter && file.frontmatter.title) || file.slug || ""
    return key(a).localeCompare(key(b), undefined, {
      numeric: true,
      sensitivity: "base",
    })
  },
})

ExternalPlugin.CustomOgImages({
  readingTimeText: (minutes) => minutes + " 分钟阅读",
})

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()
