(() => {
  const HIDE_MS = 900

  function bindExplorer(explorer) {
    const ul = explorer.querySelector(".explorer-ul")
    const host = explorer.querySelector(".explorer-content")
    if (!ul || !host || ul.dataset.overlayScroll === "1") return
    ul.dataset.overlayScroll = "1"

    let thumb = host.querySelector(".explorer-scroll-thumb")
    if (!thumb) {
      thumb = document.createElement("div")
      thumb.className = "explorer-scroll-thumb"
      host.appendChild(thumb)
    }

    let hideTimer = 0
    let dragging = false

    const metrics = () => {
      const track = ul.clientHeight
      const overflow = ul.scrollHeight - ul.clientHeight
      const thumbH = overflow > 1 ? Math.max(28, (track * ul.clientHeight) / ul.scrollHeight) : 0
      const maxTop = Math.max(0, track - thumbH)
      const top = overflow > 1 ? maxTop * (ul.scrollTop / overflow) : 0
      return { overflow, thumbH, top }
    }

    const paint = () => {
      const { overflow, thumbH, top } = metrics()
      if (overflow <= 1) {
        thumb.classList.remove("is-visible")
        thumb.hidden = true
        return
      }
      thumb.hidden = false
      thumb.style.height = thumbH + "px"
      thumb.style.transform = "translateY(" + top + "px)"
    }

    const show = () => {
      paint()
      if (thumb.hidden) return
      thumb.classList.add("is-visible")
      window.clearTimeout(hideTimer)
      if (!dragging) {
        hideTimer = window.setTimeout(() => thumb.classList.remove("is-visible"), HIDE_MS)
      }
    }

    ul.addEventListener("scroll", show, { passive: true })
    thumb.addEventListener("pointerenter", () => {
      window.clearTimeout(hideTimer)
      thumb.classList.add("is-visible")
    })
    thumb.addEventListener("pointerleave", () => {
      if (!dragging) show()
    })
    thumb.addEventListener("pointerdown", (event) => {
      event.preventDefault()
      dragging = true
      thumb.setPointerCapture(event.pointerId)
      const startY = event.clientY
      const startScroll = ul.scrollTop
      const onMove = (moveEvent) => {
        const { overflow, thumbH } = metrics()
        const track = ul.clientHeight - thumbH
        if (track <= 0 || overflow <= 0) return
        ul.scrollTop = startScroll + ((moveEvent.clientY - startY) / track) * overflow
      }
      const onUp = () => {
        dragging = false
        thumb.removeEventListener("pointermove", onMove)
        thumb.removeEventListener("pointerup", onUp)
        show()
      }
      thumb.addEventListener("pointermove", onMove)
      thumb.addEventListener("pointerup", onUp)
    })

    const observer = new ResizeObserver(paint)
    observer.observe(ul)
    paint()

    window.addCleanup?.(() => {
      observer.disconnect()
      window.clearTimeout(hideTimer)
      delete ul.dataset.overlayScroll
    })
  }

  function slugifyFilePath(filePath) {
    return filePath
      .replace(/\.[^.]+$/, "")
      .split("/")
      .map((segment) =>
        segment
          .replace(/\s/g, "-")
          .replace(/&/g, "-and-")
          .replace(/%/g, "-percent")
          .replace(/\?/g, "")
          .replace(/#/g, "")
          .replace(/[<>:"|*]/g, "")
          .toLowerCase(),
      )
      .join("/")
  }

  function formatListingDate(iso) {
    return new Date(iso).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    })
  }

  async function loadContentIndex() {
    if (typeof fetchData !== "undefined") return fetchData
    const response = await fetch("/static/contentIndex.json")
    return response.ok ? response.json() : {}
  }

  function newestDateForFolder(index, folderSlug) {
    const prefix = folderSlug.replace(/\/+$/, "") + "/"
    let newest = 0
    let newestIso = ""
    for (const entry of Object.values(index)) {
      const filePath = typeof entry?.filePath === "string" ? entry.filePath : ""
      if (!filePath || !entry.date) continue
      if (!slugifyFilePath(filePath).startsWith(prefix)) continue
      const time = Date.parse(entry.date)
      if (Number.isFinite(time) && time > newest) {
        newest = time
        newestIso = entry.date
      }
    }
    return newestIso
  }

  async function decorateFolderListing() {
    const listing = document.querySelector(".page-listing")
    if (!listing) return

    let removed = 0
    listing.querySelectorAll(".section-li").forEach((item) => {
      const href = item.querySelector(".desc a")?.getAttribute("href") || ""
      if (/(^|\/)drawing\/?$/.test(href) || href.includes("/drawing/")) {
        item.remove()
        removed += 1
      }
    })

    const summary = listing.querySelector(":scope > p")
    if (summary) {
      if (removed) {
        summary.textContent = summary.textContent.replace(/(\d+)/, (count) =>
          String(Math.max(0, Number(count) - removed)),
        )
      }
      // 插件文案写的是「笔记」，列表里经常是子文件夹。旧站用「项」。
      if (summary.textContent.includes("此文件夹")) {
        summary.textContent = summary.textContent.replace("条笔记", "项")
      }
    }

    const missingDates = []
    listing.querySelectorAll(".section-li").forEach((item) => {
      const link = item.querySelector(".desc a")
      const href = link?.getAttribute("href") || ""
      if (!href.endsWith("/")) return
      if (link && !link.textContent.endsWith("/")) link.textContent += "/"
      const meta = item.querySelector(".meta")
      if (meta && !meta.querySelector("time")) missingDates.push({ link, meta })
    })
    if (!missingDates.length) return

    // folder-page 只看子文件夹的直接子页面。下面全是子目录时，日期会空着。
    const index = await loadContentIndex()
    for (const { link, meta } of missingDates) {
      const folderSlug = decodeURIComponent(new URL(link.href, location.href).pathname).replace(
        /^\/+|\/+$/g,
        "",
      )
      const iso = newestDateForFolder(index, folderSlug)
      if (!iso) continue
      const time = document.createElement("time")
      time.dateTime = iso
      time.textContent = formatListingDate(iso)
      meta.replaceChildren(time)
    }
  }

  document.addEventListener("nav", () => {
    document.querySelectorAll(".explorer").forEach(bindExplorer)
    decorateFolderListing()
  })
})()

;
// site-copy-fix-tag-index: tag-page bundles zh-CN copy that says tags on the tag index.
// Re-run /workspace/quartz-audit/patch-tagpage-i18n.py after npm i for SSR HTML.
(() => {
  const fix = () => {
    const re = /显示前(\d+)个标签。/g
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const v = node.nodeValue
        if (v && /显示前\d+个标签。/.test(v)) node.nodeValue = v.replace(re, '显示前 $1 篇。')
        return
      }
      for (const child of node.childNodes || []) walk(child)
    }
    if (document.body) walk(document.body)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fix)
  else fix()
})()
