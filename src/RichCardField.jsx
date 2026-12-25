import { createContext, useContext, useEffect, useRef } from 'react'
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import Image from '@tiptap/extension-image'
import CardImage from './CardImage.jsx'
import { imageId, imageSource, initialCardContent, markdownMarker } from './cardMarkup.js'
import { clipboardImages } from './useCardImages.js'

const ImagesContext = createContext(null)

function InlineImage({ node }) {
  const { images, disabled, remove, update } = useContext(ImagesContext)
  const placement = useRef(null)
  const description = useRef(null)
  const image = images.find(({ id }) => String(id) === imageId(node.attrs.src))
  if (!image) return <NodeViewWrapper contentEditable={false} hidden />

  return (
    <NodeViewWrapper className="rich-card-image" contentEditable={false}>
      <CardImage image={image} />
      <button type="button" className="rich-image-remove icon-btn"
        aria-label={`Remove image ${image.id}`} title="Remove image" disabled={disabled}
        onClick={() => { if (confirm('Remove this image from the card?')) remove(image) }}>×</button>
      <details className="rich-image-settings">
        <summary>Image details</summary>
        <div className="image-details-form">
          <label className="field">Display
            <select ref={placement} defaultValue={image.placement} disabled={disabled}>
              <option value="question">With question</option>
              <option value="answer">With answer</option>
            </select>
          </label>
          <label className="field">Description
            <input ref={description} maxLength={200} defaultValue={image.alt || ''} disabled={disabled} />
          </label>
          <button type="button" className="btn-compact" disabled={disabled}
            onClick={() => update(image, placement.current.value, description.current.value)}>Save image details</button>
        </div>
      </details>
    </NodeViewWrapper>
  )
}

const CardImageNode = Image.extend({
  parseHTML: () => [{ tag: 'img[src^="studybot-image:"]' }],
  addInputRules: () => [],
  renderMarkdown: (node) => imageId(node.attrs?.src) ? `![Card image](${node.attrs.src})` : '',
  addNodeView: () => ReactNodeViewRenderer(InlineImage),
})

const extensions = [StarterKit.configure({ heading: { levels: [3, 4] }, link: { openOnClick: false } }), Markdown, CardImageNode]
const formats = [
  ['Bold', 'B', 'bold', 'toggleBold'],
  ['Italic', 'I', 'italic', 'toggleItalic'],
  ['Strikethrough', 'S', 'strike', 'toggleStrike'],
  ['Heading', 'H', 'heading', 'toggleHeading', { level: 3 }],
  ['Bulleted list', '• List', 'bulletList', 'toggleBulletList'],
  ['Numbered list', '1. List', 'orderedList', 'toggleOrderedList'],
  ['Inline code', '< >', 'code', 'toggleCode'],
  ['Code block', 'Code block', 'codeBlock', 'toggleCodeBlock'],
  ['Quote', 'Quote', 'blockquote', 'toggleBlockquote'],
]

function imageNode(image) {
  return { type: 'image', attrs: { src: imageSource(image.id), alt: 'Card image' } }
}

function reconcileImages(editor, images) {
  const { state, view } = editor
  const allowed = new Set(images.map(({ id }) => String(id)))
  const present = new Set()
  const stale = []
  state.doc.descendants((node, position) => {
    if (node.type.name !== 'image') return
    const id = imageId(node.attrs.src)
    if (!allowed.has(id) || present.has(id)) stale.push([position, position + node.nodeSize])
    else present.add(id)
  })
  const transaction = state.tr
  for (const [from, to] of stale.reverse()) transaction.delete(from, to)
  for (const image of images) {
    if (present.has(String(image.id))) continue
    transaction.insert(transaction.doc.content.size, state.schema.nodeFromJSON(imageNode(image)))
  }
  if (transaction.docChanged) view.dispatch(transaction.setMeta('preventUpdate', true).setMeta('addToHistory', false))
}

export default function RichCardField({ title, side, value, onChange, media, disabled, autoFocus }) {
  const picker = useRef(null)
  const options = useRef(null)
  const editor = useEditor({
    extensions,
    ...initialCardContent(value),
    editorProps: { attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': title } },
    onUpdate: ({ editor }) => {
      const markdown = editor.getMarkdown()
      onChange(markdown ? markdownMarker + markdown : '')
    },
  })

  useEffect(() => {
    if (!editor) return
    editor.setEditable(!disabled, false)
    if (!disabled) reconcileImages(editor, media.images.filter((image) => image.placement === side))
  }, [editor, disabled, media.images, side])

  useEffect(() => {
    if (autoFocus) options.current?.focus()
  }, [autoFocus])

  const active = useEditorState({
    editor,
    selector: ({ editor }) => formats.map(([, , mark]) => editor.isActive(mark)),
  })

  function add(files) {
    if (!editor || !files.length || disabled) return
    const position = editor.state.selection.from
    media.add(files, side, (images) => {
      if (editor.isDestroyed) return
      editor.commands.insertContentAt(position, images.map(imageNode))
    })
  }

  return (
    <section className="rich-card-field" aria-label={title} onPasteCapture={(event) => {
      const files = clipboardImages(event.clipboardData)
      if (!files.length) return
      event.preventDefault()
      add(files)
    }}>
      <h3>{title}</h3>
      <div role="group" className="rich-card-tools" aria-label={`${title} formatting`}>
        {formats.map(([label, text, , command, argument], index) =>
          <button type="button" className="btn-compact" key={label} aria-label={label} title={label}
            aria-pressed={active?.[index] ?? false} disabled={disabled || !editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor.chain().focus()[command](argument).run()}>{text}</button>)}
        <button ref={options} type="button" className="btn-compact" disabled={disabled || !editor}
          onClick={() => picker.current?.click()}>Add image</button>
        <input ref={picker} type="file" hidden multiple accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files)
            event.currentTarget.value = ''
            add(files)
          }} />
      </div>
      <ImagesContext.Provider value={{ ...media, disabled }}>
        <EditorContent className="rich-card-editor" editor={editor} />
      </ImagesContext.Provider>
    </section>
  )
}
