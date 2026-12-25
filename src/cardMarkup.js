export const markdownMarker = '<!-- studybot:markdown -->\n'
export const imageSource = (id) => `studybot-image:${id}`
export const imageId = (source) => /^studybot-image:(\d+)$/.exec(source || '')?.[1]

export function cardPreview(text) {
  if (!text?.startsWith(markdownMarker)) return text
  return text.slice(markdownMarker.length)
    .replace(/!\[Card image\]\(studybot-image:\d+\)/g, '')
    .replace(/^\s*(?:#{1,6}|>|[-*+] |\d+\. )\s*/gm, '')
    .replace(/(\*\*|__|~~|`+)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim()
}

export function initialCardContent(text) {
  if (text?.startsWith(markdownMarker)) return { content: text.slice(markdownMarker.length), contentType: 'markdown' }
  return { content: { type: 'doc', content: (text || '').split(/\r?\n/).map((line) => ({
    type: 'paragraph',
    content: line ? [{ type: 'text', text: line }] : [],
  })) } }
}

export function keepAttachedImages(text, images, side) {
  if (!text?.startsWith(markdownMarker)) return text
  const ids = new Set(images.filter((image) => image.placement === side).map(({ id }) => String(id)))
  return text.replace(/!\[Card image\]\(studybot-image:(\d+)\)/g, (reference, id) => ids.has(id) ? reference : '')
}
