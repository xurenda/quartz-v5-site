import { TableOfContents } from "@quartz-community/table-of-contents"

// 两个目录实例共用 file.data.collapseToc，所以只让正文上方这一份默认收起，
// 桌面右侧目录保持原样。
export const MobileTableOfContents = () => {
  const Legacy = TableOfContents({ layout: "legacy" })
  const MobileTableOfContents = (props) => {
    if (!props.fileData?.toc) return null
    return Legacy({
      ...props,
      fileData: { ...props.fileData, collapseToc: true },
    })
  }
  MobileTableOfContents.css = Legacy.css
  return MobileTableOfContents
}
