import { useState } from 'react'
import { Copy, Ellipsis, FolderInput, ListChecks, RotateCcw, Star, Trash2, X } from 'lucide-react'
import type { useFileActions } from '../hooks/useFileActions'
import { Button } from './ui/button'
import { Dialog } from './ui/dialog'

export function SelectionBar({ actions, trash, ids, owner }: {
  owner: string
  actions: ReturnType<typeof useFileActions>
  trash: boolean
  ids: string[]
}) {
  const { selected, check, change, stage, working } = actions
  const hintKey = 'ics.selection.' + owner
  const [hint, setHint] = useState(() => {
    try { return !localStorage.getItem(hintKey) } catch { return false }
  })
  const [more, setMore] = useState(false)
  const starred = selected.every((f) => f.starred)
  const all = ids.length === selected.length
  const togglePage = all ? 'Bỏ chọn hết' : 'Chọn cả trang'
  const primary = trash ? 'Khôi phục' : 'Di chuyển'
  const PrimaryIcon = trash ? RotateCcw : FolderInput
  const remove = trash ? 'Xóa vĩnh viễn' : 'Chuyển vào thùng rác'
  return (
    <>
      <fieldset disabled={working} aria-label="Thao tác với mục đã chọn"
        className="@container sticky top-2 z-10 mb-3 flex min-w-0 items-center gap-1 rounded-2xl border border-blue-100 bg-white p-1 shadow-[0_3px_14px_#153b7512] sm:gap-2 sm:px-2 [&>button]:shrink-0">
        <Button aria-label="Bỏ chọn" title="Bỏ chọn" className="rounded-full text-muted-foreground"
          onClick={() => check([])}><X /></Button>
        <strong role="status" className="mr-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium">
          <span className="sr-only @min-[400px]:not-sr-only">Đã chọn</span>
          <span className="rounded-full bg-accent px-2.5 py-1 font-bold tabular-nums text-primary">{selected.length}</span>
          <span className="sr-only @min-[350px]:not-sr-only">mục</span>
        </strong>
        <Button aria-label={togglePage} title={togglePage} aria-pressed={all}
          className="px-2 text-primary aria-pressed:bg-accent" onClick={() => check(all ? [] : ids)}>
          <ListChecks /><span className="hidden @min-[580px]:inline">{togglePage}</span>
        </Button>
        <span className="hidden h-5 w-px bg-input sm:block" />
        <Button variant="default" aria-label={primary} title={primary} className="gap-1.5 px-2 sm:px-4"
          onClick={() => trash ? change('restore') : stage(selected, false)}>
          <PrimaryIcon /><span className="hidden @min-[310px]:inline">{primary}</span>
        </Button>
        <Button aria-label="Thêm" aria-haspopup="dialog" aria-expanded={more} title="Thêm"
          className="px-2" onClick={() => setMore(true)}>
          <Ellipsis /><span className="hidden @min-[470px]:inline">Thêm</span>
        </Button>
      </fieldset>
      {hint && (
        <div className="-mt-2 mb-1 flex items-center gap-2 px-2 text-xs text-muted-foreground">
          <span>Chọn thêm bằng cách tích vào ô vuông.</span>
          <Button className="ml-auto shrink-0 px-1.5 text-xs text-primary" onClick={() => {
            setHint(false)
            try { localStorage.setItem(hintKey, '1') } catch { /* Storage is optional. */ }
          }}>Đã hiểu</Button>
        </div>
      )}
      {more && (
        <Dialog title={'Đã chọn ' + selected.length + ' mục'} icon={ListChecks} close={() => setMore(false)}
          className="item-actions w-[min(92vw,376px)] p-4 [&>header]:mb-3">
          {!trash && (
            <>
              <Button disabled={working} onClick={() => { setMore(false); stage(selected, true) }}>
                <Copy /> Sao chép
              </Button>
              <Button disabled={working} onClick={() => { setMore(false); change(starred ? 'unstar' : 'star') }}>
                <Star className={starred ? 'fill-amber-400 text-amber-600' : ''} />
                {starred ? 'Bỏ gắn sao' : 'Gắn sao'}
              </Button>
              <hr className="my-2" />
            </>
          )}
          <Button disabled={working} variant="destructive" onClick={() => {
            setMore(false)
            change(trash ? 'delete_permanent' : 'trash')
          }}>
            <Trash2 /> {remove}
          </Button>
        </Dialog>
      )}
    </>
  )
}
