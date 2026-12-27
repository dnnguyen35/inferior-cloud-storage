import { useEffect, useRef } from 'react'
import type { useFileDrop } from '../hooks/useFileDrop'
import { Button } from '@/components/ui/button'
import { fileIcon, fileType } from '../utils/filePresentation'
import { EllipsisVertical, Star } from 'lucide-react'
import { Thumbnail } from './Thumbnail'
import type { Item } from '../api/files'
import { bytes } from '../utils/format'

const date = new Intl.DateTimeFormat('vi-VN')

type Props = {
  items: Item[]
  list: boolean
  trash: boolean
  onOpen: (item: Item) => void
  onFocus: (item: Item) => void
  menuId?: string
  onActions: (item: Item) => void
  transfer: ReturnType<typeof useFileDrop>
  selected: Item[]
  toggle: (file: Item) => void
}

export function FileList({ items, list, trash, onOpen, onFocus, onActions, menuId, transfer, selected, toggle }: Props) {
  const timer = useRef<number | undefined>(undefined)
  const held = useRef(false)
  const stop = () => window.clearTimeout(timer.current)
  useEffect(() => stop, [])
  return (
    <section className={list ? 'rows' : 'file-grid'}>
      {items.map((file) => {
        const checked = selected.includes(file)
        const Icon = fileIcon(file.mimeType, file.isFolder)
        return (
          <article
            key={file.id}
            onContextMenu={(e) => {
              if (e.defaultPrevented || ('pointerType' in e.nativeEvent && e.nativeEvent.pointerType === 'touch')) return
              e.preventDefault()
              e.currentTarget.querySelector<HTMLButtonElement>('button[aria-haspopup]')?.focus()
              onActions(file)
            }}
            data-selected={checked || undefined}
            {...(!trash && transfer.drag(file.id))}
            {...(!trash && file.isFolder && transfer.drop(file.id, file.autoShareNew))}
          >
            <label className={'file-check grid size-11 shrink-0 cursor-pointer place-items-center ' +
              (list ? '' : 'absolute top-11 left-0 z-[1] ') +
              (selected.length ? '' : 'max-md:pointer-events-none max-md:opacity-0 max-md:focus-within:opacity-100')}>
              <input type="checkbox" className="size-4 cursor-pointer accent-primary"
                aria-label={'Chọn ' + file.name} checked={checked} onChange={() => toggle(file)} />
            </label>
            <Button
              className={
                list
                  ? 'min-w-0 flex-1 justify-start text-left'
                  : 'min-w-0 flex-1 flex-col items-stretch justify-start gap-0 px-1 pt-0 pb-1 text-left md:px-2 md:pb-2'
              }
              onFocus={() => onFocus(file)}
              onPointerDown={(e) => {
                held.current = false
                if (e.pointerType !== 'touch' || !e.isPrimary) return
                stop()
                timer.current = window.setTimeout(() => {
                  held.current = true
                  toggle(file)
                }, 480)
              }}
              onPointerUp={stop}
              onPointerCancel={stop}
              onPointerLeave={stop}
              onContextMenu={(e) => { if (held.current) e.preventDefault() }}
              onClick={(e) => {
                if (held.current && e.detail) { held.current = false; return }
                if (selected.length || e.ctrlKey || e.metaKey) toggle(file)
                else onOpen(file)
              }}
              title={file.name}
            >
              <span className={'thumb ' + (file.isFolder ? 'folder' : '')}>
                <Icon style={file.color ? { fill: file.color, stroke: file.color } : undefined} />
                {!list && !trash && file.isFolder && file.coverId && (
                  <Thumbnail key={file.coverId} id={file.coverId} album={file.id} />
                )}
                {!list && !trash && /^(image|video)\//.test(file.mimeType) && (
                  <Thumbnail key={file.id + ':' + file.checksum} id={file.id} />
                )}
              </span>
              <span className={list ? 'filename min-w-0 truncate' : 'contents'}>
                <span className="file-name">
                  {!list && !file.starred && (
                    <Icon aria-hidden="true" className="file-kind text-primary"
                      style={file.color ? { color: file.color } : undefined} />
                  )}
                  {file.starred && <Star aria-hidden="true" className="mr-1 inline size-4 text-amber-500" fill="currentColor" />}
                  <span className="truncate">{file.name}</span>
                </span>
                {file.copies && (
                  <small className="block truncate text-muted-foreground" title={file.path}>
                    {file.copies} bản · {bytes(file.size)} · {file.path}
                  </small>
                )}
                {file.shareToken && (
                  <small className="block truncate text-primary">
                    {file.autoShareNew ? 'Thư mục tự chia sẻ' : 'Có link riêng'}
                  </small>
                )}
                {file.permissionState === 'review' && (
                  <small className="block truncate text-destructive">Kiểm tra trên Drive</small>
                )}
                {file.permissionState === 'revoking' && (
                  <small className="block truncate text-destructive">Chờ thu hồi quyền</small>
                )}
                {file.album && <small className="block truncate text-muted-foreground">Chia sẻ qua thư mục</small>}
              </span>
              {list && (
                <span className="flex shrink-0 gap-3 text-xs text-muted-foreground">
                  <span className="hidden w-20 md:block">{fileType(file)}</span>
                  <span className="text-right md:w-20">{file.isFolder ? '—' : bytes(file.size)}</span>
                  <time className="hidden w-24 text-right md:block" dateTime={file.createdAt}>
                    {Number.isFinite(Date.parse(file.createdAt)) ? date.format(new Date(file.createdAt)) : '—'}
                  </time>
                </span>
              )}
            </Button>
            <Button className="file-options rounded-full text-muted-foreground" aria-haspopup="dialog"
              aria-expanded={menuId === file.id} aria-label={'Tùy chọn ' + file.name}
              onClick={() => onActions(file)}>
              <EllipsisVertical />
            </Button>
          </article>
        )
      })}
    </section>
  )
}
