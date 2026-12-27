import Highlight from '@tiptap/extension-highlight'
import StarterKit from '@tiptap/starter-kit'
import { flip, offset, shift, useFloating } from '@floating-ui/react'
import { EditorContent, Node, useEditor } from '@tiptap/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { formatInlineText, textToHtml } from '../utils/textFormatting'

const COLORS = [
  ['#fde68a', 'vàng'],
  ['#86efac', 'xanh lá'],
  ['#f9a8d4', 'hồng'],
]

/** Giữ ảnh trong đề khi bật tô màu; không khai báo thì trình soạn thảo tự bỏ mọi thẻ ảnh. */
const ExamImage = Node.create({
  name: 'examImage',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: false,
  addAttributes: () => ({ src: { default: '' }, alt: { default: '' }, class: { default: 'exam-image' } }),
  parseHTML: () => [{ tag: 'img.exam-image' }],
  renderHTML: ({ HTMLAttributes }) => ['img', HTMLAttributes],
})

function HighlightEditor({ content, className, savedContent, onContentChange }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const selectionRef = useRef(null)
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ history: false }),
      Highlight.configure({ multicolor: true }),
      ExamImage,
    ],
    content: savedContent || content,
    editable: false,
    immediatelyRender: false,
    onUpdate: ({ editor: currentEditor }) => {
      onContentChange?.(currentEditor.getJSON())
    },
  })
  const { refs, floatingStyles } = useFloating({
    open: menuOpen,
    placement: 'bottom-start',
    middleware: [offset(12), flip(), shift({ padding: 8 })],
  })
  const setFloatingRef = useCallback((node) => refs.setFloating(node), [refs])

  useEffect(() => {
    if (!menuOpen) return undefined

    function handlePointerDown(event) {
      if (refs.floating.current?.contains(event.target)) return
      setMenuOpen(false)
      selectionRef.current = null
    }

    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => document.removeEventListener('pointerdown', handlePointerDown, true)
  }, [menuOpen, refs.floating])

  function applyToSelection(command) {
    if (editor && selectionRef.current) {
      editor.commands.setTextSelection(selectionRef.current)
      command(editor.chain()).run()
    }
    setMenuOpen(false)
    selectionRef.current = null
  }

  function openMenu({ clientX, clientY }) {
    const selection = editor?.state.selection
    if (!selection || selection.empty) return false
    selectionRef.current = { from: selection.from, to: selection.to }
    refs.setPositionReference({
      getBoundingClientRect: () => ({
        top: clientY, bottom: clientY, left: clientX, right: clientX,
        width: 0, height: 0, x: clientX, y: clientY, toJSON: () => {},
      }),
    })
    setMenuOpen(true)
    return true
  }

  return (
    <div
      className={className}
      onContextMenu={(event) => { if (openMenu(event)) event.preventDefault() }}
      onPointerUp={(event) => {
        // Bôi đen bằng chuột là hiện bảng màu ngay; chờ một nhịp để trình soạn thảo nhận vùng chọn.
        if (event.pointerType !== 'mouse' || event.button !== 0) return
        const point = { clientX: event.clientX, clientY: event.clientY }
        window.setTimeout(() => openMenu(point), 20)
      }}
    >
      <EditorContent className="exam-text" editor={editor} />
      {menuOpen && (
        <div
          aria-label="Tô màu đoạn đã chọn"
          className="animate-fade fixed z-50 flex items-center gap-1 rounded-xl bg-ice-navy p-1.5 font-sans shadow-[0_1rem_2rem_-0.5rem_rgb(5_15_48/0.5)]"
          data-highlight-menu
          onClick={(event) => event.preventDefault()}
          ref={setFloatingRef}
          role="toolbar"
          style={floatingStyles}
        >
          {COLORS.map(([color, label]) => (
            <button
              aria-label={`Tô màu ${label}`}
              className="grid size-9 place-items-center rounded-lg hover:bg-white/15"
              key={color}
              onClick={() => applyToSelection((chain) => chain.setHighlight({ color }))}
              title={`Tô màu ${label}`}
              type="button"
            >
              <span className="size-5.5 rounded-full" style={{ backgroundColor: color }} />
            </button>
          ))}
          <button
            className="h-9 rounded-lg px-3 text-sm font-semibold text-white hover:bg-white/15"
            onClick={() => applyToSelection((chain) => chain.unsetHighlight())}
            type="button"
          >
            Xóa màu
          </button>
        </div>
      )}
    </div>
  )
}

/** Nội dung đề. `content` luôn đi qua textFormatting (đã thoát ký tự HTML) nên an toàn để chèn thẳng. */
export function HighlightableContent({ content, className = '', allowHighlight = true, savedContent, onContentChange }) {
  return allowHighlight
    ? <HighlightEditor className={className} content={content} onContentChange={onContentChange} savedContent={savedContent} />
    : <div className={className}><div className="exam-text" dangerouslySetInnerHTML={{ __html: content }} /></div>
}

export function PassageViewer({ text, title, allowHighlight = true, savedContent, onContentChange }) {
  return (
    <article className="px-5 py-6 text-[#17171c] sm:px-9 sm:py-8" lang="en">
      {title && (
        <h2
          className="mb-5 font-paper text-[1.12rem] font-bold leading-relaxed text-[#17171c]"
          dangerouslySetInnerHTML={{ __html: formatInlineText(title) }}
        />
      )}
      <HighlightableContent
        allowHighlight={allowHighlight}
        className="max-w-[44rem] font-paper text-[1.12rem] leading-[1.75]"
        content={textToHtml(text)}
        onContentChange={onContentChange}
        savedContent={savedContent}
      />
    </article>
  )
}
