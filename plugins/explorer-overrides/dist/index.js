import path from "node:path"
import { fileURLToPath } from "node:url"

// Theme CSS loads after custom.scss and uses !important inside @layer quartz-base.
// Layered !important beats unlayered custom.scss, so these resets must ship in a
// stylesheet that loads after the theme, still inside quartz-base.
const css = `@layer quartz-base {
  .explorer .tree-item-self,
  .explorer .folder-container,
  .explorer a.nav-file-title {
    padding: 0 !important;
    padding-inline-start: 0 !important;
    margin: 0 !important;
  }

  .explorer .explorer-content .folder-outer:not(.open) {
    display: grid !important;
  }
}`

const pluginDir = path.dirname(fileURLToPath(import.meta.url))

function rewriteTagIndexCopy(tree) {
  const visit = (node) => {
    if (node && typeof node === "object") {
      if (node.type === "text" && typeof node.value === "string") {
        // tag-page bundles its own zh-CN ("显示前N个标签"), which is wrong for the
        // tag index: that line lists notes, not tags. Quartz core i18n is not used.
        node.value = node.value.replace(/显示前(\d+)个标签。/g, "显示前 $1 篇。")
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) visit(child)
      }
    }
  }
  visit(tree)
}

export default function ExplorerOverrides() {
  return {
    name: "ExplorerOverrides",
    markdownPlugins() {
      return []
    },
    htmlPlugins() {
      return [
        () => {
          return (tree) => {
            rewriteTagIndexCopy(tree)
          }
        },
      ]
    },
    externalResources() {
      return {
        css: [{ content: css, inline: true }],
        js: [
          {
            src: "/static/plugins/explorer-overrides/overlay-scroll.js",
            loadTime: "afterDOMReady",
            contentType: "external",
          },
        ],
        assets: [
          {
            from: path.join(pluginDir, "..", "overlay-scroll.js"),
            to: "explorer-overrides/overlay-scroll.js",
          },
        ],
      }
    },
  }
}
