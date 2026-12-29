// Shared behaviour for anything that opens over the page (filters, event
// pop-up, confirm dialogs): Escape closes it, the page behind doesn't scroll,
// Tab stays inside, and focus goes back to where it was on closing.
import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)'

export function useOverlay(ref, onClose) {
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })

  useEffect(() => {
    const box = ref.current
    const before = document.activeElement
    const { overflow, paddingRight } = document.body.style
    // Keep the page from jumping sideways when its scrollbar goes away.
    const bar = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (bar > 0) document.body.style.paddingRight = `${bar}px`
    if (!box.contains(document.activeElement)) box.focus({ preventScroll: true })

    const onKey = (e) => {
      if (e.key === 'Escape') return close.current()
      if (e.key !== 'Tab') return
      const items = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length)
      if (!items.length) return e.preventDefault()
      const first = items[0]
      const last = items[items.length - 1]
      const at = document.activeElement
      if (e.shiftKey && (at === first || at === box || !box.contains(at))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (at === last || !box.contains(at))) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      Object.assign(document.body.style, { overflow, paddingRight })
      before?.focus?.({ preventScroll: true })
    }
  }, [ref])
}
