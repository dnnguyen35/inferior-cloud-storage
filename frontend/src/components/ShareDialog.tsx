import { useConfirmation } from './ui/confirmation'
import { fileIcon } from '../utils/filePresentation'
import { Share2, Copy, RefreshCw, Link2, Link2Off, LoaderCircle, ShieldCheck, CircleAlert, ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { api, message } from '../api/client'
import type { Item } from '../api/files'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Dialog } from './ui/dialog'

const summary = z.object({
  shareToken: z.string().nullable(),
  album: z.string().nullable(),
  status: z.string(),
  total: z.number(),
  succeeded: z.number(),
  pending: z.number(),
  failed: z.number(),
})

type Props = { file: Item; close: () => void; reload: () => void; process: () => Promise<void> }

export default function ShareDialog({ file, close, reload, process }: Props) {
  const requestConfirmation = useConfirmation()
  const path = '/files/' + file.id + '/share'
  const [data, show] = useState<z.infer<typeof summary>>()
  const [busy, setBusy] = useState(false)
  const [notice, notify] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api(path, summary, undefined, 'GET', controller.signal)
      .then(show)
      .catch((error) => { if (!controller.signal.aborted) notify(message(error)) })
    return () => controller.abort()
  }, [path])

  async function change(enabled: boolean, regenerate = false) {
    if (regenerate && !await requestConfirmation({
      title: 'Đổi liên kết?', action: 'Đổi liên kết',
      detail: 'Liên kết My Cloud cũ sẽ ngừng hoạt động. Địa chỉ Google Drive đã sao chép có thể vẫn dùng được.',
    })) return
    setBusy(true)
    notify('')
    let disabled = false
    try {
      const result = await api(path, summary, { enabled, regenerate })
      show(result)
      disabled = !result.shareToken
      reload()
      if (!regenerate) {
        await process()
        show(await api(path, summary))
        reload()
      }
    } catch (error) {
      notify(disabled ? 'Đã tắt link ứng dụng, link Drive có thể vẫn truy cập được.' : message(error))
    } finally {
      setBusy(false)
    }
  }

  const link = data?.shareToken && location.origin + '/s/' + data.shareToken
  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      notify('Đã sao chép liên kết.')
    } catch {
      notify('Hãy chọn và sao chép liên kết trong ô bên trên.')
    }
  }
  const drivePath = file.isFolder ? 'drive/folders/' : 'file/d/'
  const Icon = fileIcon(file.mimeType, file.isFolder)
  const active = !!link && data?.status === 'active'
  const review = data && (data.failed > 0 || data.pending > 0 || data.status === 'review')
  return (
    <Dialog icon={Share2} title="Quản lý chia sẻ" close={close} className="flex w-[min(94vw,492px)] flex-col overflow-hidden p-0 [&>header]:mb-0 [&>header]:shrink-0 [&>header]:px-5 [&>header]:py-3">
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-4">
        <div className="dialog-context">
          <Icon />
          <span className="min-w-0 flex-1 truncate" title={file.name}>{file.name}</span>
          {data && (
            <span className={'shrink-0 rounded-full px-2 py-1 text-xs font-semibold ' +
              (busy || review ? 'bg-amber-100 text-amber-900' : active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700')}>
              {busy ? 'Đang xử lý' : review ? 'Cần kiểm tra' : active ? 'Chỉ xem' : link ? 'Chờ xác minh' : 'Đã tắt liên kết'}
            </span>
          )}
        </div>
        <div className="mt-3 space-y-3 text-sm leading-5">
          {(!data && !notice || busy) && (
            <p role="status" className="flex items-center gap-2">
              <LoaderCircle className="size-4 motion-safe:animate-spin" /> Đang kiểm tra quyền trên Drive…
            </p>
          )}
          {active && link && (
            <div className="flex gap-2">
              <Input className="flex-1" readOnly aria-label="Liên kết" value={link} onFocus={(e) => e.target.select()} />
              <Button aria-label="Sao chép liên kết" className="min-h-12 shrink-0" variant="default" disabled={busy} onClick={copy}>
                <Copy className="size-4" /> Sao chép
              </Button>
            </div>
          )}
          {notice && <p role="status" className="rounded-xl bg-accent px-3 py-2 text-primary">{notice}</p>}
          {data && (
            <>
              <div>
                <h3 className="font-semibold">Ai có liên kết cũng có thể xem và chuyển tiếp.</h3>
                {file.isFolder && (
                  <p className="mt-1">
                    Có {data.total} ảnh và video trực tiếp trong thư mục. Khi bật liên kết, ảnh và video thêm sau cũng được chia sẻ tự động, trừ tệp trong thư mục con.
                  </p>
                )}
                {data.album && <p className="mt-1">Tệp còn được chia sẻ qua thư mục, kể cả khi tắt liên kết riêng.</p>}
                {file.isFolder && link && (
                  <p className="mt-2 font-medium text-primary">{data.succeeded} đang chia sẻ · {data.pending} đang xử lý · {data.failed} cần kiểm tra</p>
                )}
              </div>
              <div className="flex gap-2.5 rounded-2xl bg-blue-50/70 p-3">
                <ShieldCheck className="mt-0.5 size-[18px] text-primary" />
                <p>Drive hạn chế người xem và người nhận xét tải xuống, sao chép và in. Họ vẫn có thể ghi màn hình. Đổi liên kết My Cloud không thu hồi đường dẫn Drive đã sao chép.</p>
              </div>
              {!busy && review && (
                <div className="rounded-2xl bg-amber-50 p-3">
                  <p role="alert" className="flex gap-2 text-amber-950">
                    <CircleAlert className="mt-0.5 size-[18px]" />
                    {link || data.album ? 'Một số quyền chưa được xác minh. Hãy kiểm tra trên Drive.'
                      : 'Đã tắt link ứng dụng, link Drive có thể vẫn truy cập được.'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button className="border bg-white" onClick={() => change(!!link)}>Thử lại</Button>
                    <Button asChild>
                      <a href={'https://drive.google.com/' + drivePath + encodeURIComponent(file.id)}
                        target="_blank" rel="noreferrer">Kiểm tra trên Drive <ExternalLink className="size-4" /></a>
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {data && (
        <footer className="mt-0 shrink-0 flex-wrap justify-end border-t px-4 py-3 [&>button]:grow [&>button]:px-2 [&_svg]:size-4">
          {active && (
            <Button className="border" disabled={busy} onClick={() => change(true, true)}>
              <RefreshCw /> Đổi liên kết
            </Button>
          )}
          {link ? (
            <Button variant="destructive" className="bg-red-50 hover:bg-red-100" disabled={busy} onClick={() => change(false)}>
              <Link2Off /> Tắt chia sẻ
            </Button>
          ) : (
            <Button variant="default" disabled={busy} onClick={() => change(true)}><Link2 /> Bật liên kết chỉ xem</Button>
          )}
        </footer>
      )}
    </Dialog>
  )
}
