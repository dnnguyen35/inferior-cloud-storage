import { useConfirmation } from './ui/confirmation'
import { ConflictChoices } from './ConflictChoices'
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { fileIcon } from '../utils/filePresentation'
import { ChevronDown, ChevronUp, CloudUpload, CircleCheck, CircleAlert, Pause, Play, RotateCw, X } from 'lucide-react'
import { Button } from './ui/button'
import { message } from '../api/client'
import { cancelUpload, transfer } from '../services/upload'
import { markStopped, matches, type Job } from '../services/uploadStore'
import { bytes } from '../utils/format'

type Props = {
  queue: Job[]
  setQueue: Dispatch<SetStateAction<Job[]>>
  reload: () => void
}

export default function UploadQueue({ queue, setQueue, reload }: Props) {
  const requestConfirmation = useConfirmation()
  const [expanded, expand] = useState(true)
  const [paused, pause] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [progress, report] = useState<Record<string, { text: string; percent: number }>>({})
  const activeJobs = useRef(new Map<string, { job: Job; controller: AbortController }>())
  const done = queue.filter((job) => job.state === 'done').length

  function change(key: string, patch: Partial<Job>) {
    setQueue((jobs) => jobs.map((job) => {
      if (job.key !== key) return job
      if (job.state === 'cancel' && patch.state !== 'done' && patch.state !== 'cancelError') return job
      return { ...job, ...patch }
    }))
  }
  useEffect(() => {
    function network() {
      setOnline(navigator.onLine)
      if (!navigator.onLine) {
        for (const { job, controller } of activeJobs.current.values())
          if (job.state === 'waiting') controller.abort('offline')
      }
    }
    window.addEventListener('online', network)
    window.addEventListener('offline', network)
    return () => {
      for (const { controller } of activeJobs.current.values()) controller.abort('unmount')
      activeJobs.current.clear()
      window.removeEventListener('online', network)
      window.removeEventListener('offline', network)
    }
  }, [])

  const transferring = Object.keys(progress).length > 0
  useEffect(() => {
    if (!online || !navigator.onLine) return
    const active = activeJobs.current
    if (active.size >= 2) return
    for (const state of ['cancel', 'waiting']) {
      if (paused && state === 'waiting') return
      for (const job of queue) {
        if (active.size >= 2) return
        if (job.state !== state || active.has(job.key)) continue
        // Serialize identical destination names so the next conflict check sees the first upload.
        if (Array.from(active.values()).some(({ job: other }) =>
          job.parentId === other.parentId && job.name === other.name)) continue
        const controller = new AbortController()
        active.set(job.key, { job, controller })
        start(job, controller)
      }
    }
  }, [queue, paused, online])

  useEffect(() => {
    if (!transferring) return
    let mounted = true
    let lock: WakeLockSentinel | undefined
    async function wake() {
      if (!navigator.wakeLock || document.hidden || (lock && !lock.released)) return
      lock = await navigator.wakeLock.request('screen').catch(() => undefined)
      if (!mounted) void lock?.release()
    }
    void wake()
    document.addEventListener('visibilitychange', wake)
    return () => {
      mounted = false
      document.removeEventListener('visibilitychange', wake)
      void lock?.release()
    }
  }, [transferring])

  function start(job: Job, controller: AbortController) {
    const { signal } = controller
    const current = () => activeJobs.current.get(job.key)?.controller === controller
    function update(text: string, percent?: number) {
      if (current()) report((last) => ({
        ...last, [job.key]: { text, percent: percent ?? last[job.key]?.percent ?? 0 },
      }))
    }
    update(job.state === 'cancel' ? 'Đang kiểm tra trước khi hủy…' : 'Đang chuẩn bị…')
    async function work(): Promise<Partial<Job>> {
      if (job.state === 'cancel') {
        const info = await cancelUpload(job.key)
        return { state: 'done', info, file: undefined }
      }
      return transfer(job, signal, update)
    }
    void work().then((result) => {
      if (!current()) return
      if (signal.aborted && result.state !== 'done') throw signal.reason
      change(job.key, result)
      if (result.state === 'done' && result.info !== 'Đã hủy') reload()
      if (result.state === 'conflict' || (result.info && result.info !== 'Đã tải lên')) expand(true)
    }).catch(async (error) => {
      if (!current()) return
      if (job.state === 'cancel') {
        change(job.key, { state: 'cancelError', info: message(error) })
        return
      }
      const reason = signal.reason
      if (signal.aborted || !navigator.onLine) {
        await markStopped(job.key, reason === 'cancel').catch(() => {})
        if (!current()) return
        change(job.key, { state: reason === 'cancel' ? 'cancel' : reason === 'pause' ? 'paused' : 'waiting' })
      } else {
        change(job.key, { state: 'error', info: message(error), choice: undefined })
        expand(true)
      }
    }).finally(() => {
      if (!current()) return
      activeJobs.current.delete(job.key)
      report((last) => {
        const next = { ...last }
        delete next[job.key]
        return next
      })
    })
  }

  async function cancel(target?: Job, skip = false) {
    if (!skip && !await requestConfirmation({
      title: target ? 'Hủy tải tệp?' : 'Hủy tất cả?',
      detail: target ? 'Dừng tải “' + target.name + '” lên kho?' : 'Tất cả tệp chưa tải xong sẽ bị hủy. Các tệp đã tải xong vẫn được giữ lại.',
      action: 'Hủy tải lên', danger: true,
    })) return
    const selected = (j: Job) => (!target || j.key === target.key) && j.state !== 'done'
    for (const job of queue.filter(selected)) {
      const active = activeJobs.current.get(job.key)
      if (active?.job.state === 'waiting') active.controller.abort('cancel')
      void markStopped(job.key, true).catch(() => {})
    }
    setQueue((jobs) => jobs.map((job) => selected(job) ? { ...job, state: 'cancel' } : job))
  }

  const finished = done === queue.length
  const successful = finished && queue.every((job) => job.info === 'Đã tải lên')
  const HeaderIcon = successful ? CircleCheck : CloudUpload
  const title = finished ? 'Đã xử lý' : !online ? 'Mất mạng' : paused ? 'Đã dừng' : 'Tải lên'
  return (
    <section aria-label="Hàng đợi tải lên"
      className="motion-safe:animate-[sheet-rise_220ms_ease-out] fixed right-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 flex max-h-[calc(100dvh-92px-env(safe-area-inset-bottom))] w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl border border-white bg-white shadow-[0_12px_48px_-8px_#153b7540,0_2px_8px_#153b7514] md:right-6 md:bottom-6">
      <header className="shrink-0 gap-1 bg-linear-to-r from-blue-50 to-white p-2">
        <Button className="min-w-0 flex-1 justify-start gap-2 px-1 text-left font-semibold tabular-nums"
          aria-expanded={expanded} onClick={() => expand(!expanded)}>
          <span className={'grid size-9 shrink-0 place-items-center rounded-full text-white ' +
            (successful ? 'bg-emerald-600' : 'bg-primary')}>
            <HeaderIcon />
          </span>
          <span className="min-w-0">{title} {done}/{queue.length} tệp</span>
          {expanded ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
        </Button>
        {finished ? (
          <Button aria-label="Đóng" title="Đóng" className="rounded-full" onClick={() => setQueue([])}><X /></Button>
        ) : (
          <Button className="shrink-0 rounded-full border bg-white text-primary"
            aria-label={paused ? 'Tiếp tục tất cả' : 'Dừng tất cả'}
            title={paused ? 'Tiếp tục tất cả' : 'Dừng tất cả'}
            onClick={() => {
              if (!paused) {
                for (const { controller, job } of activeJobs.current.values())
                  if (job.state === 'waiting') controller.abort('all')
              }
              pause(!paused)
            }}>
            {paused ? <Play /> : <Pause />}
            <span className="max-[420px]:hidden">{paused ? 'Tiếp tục' : 'Dừng tất cả'}</span>
          </Button>
        )}
      </header>
      {expanded && (
        <div className="min-h-0 max-h-[55dvh] divide-y overflow-y-auto overscroll-contain border-t px-4 text-sm">
          {!online && <p role="status" className="py-3 text-amber-800">Đã tạm dừng tải lên. Ứng dụng sẽ thử lại khi có mạng.</p>}
          {queue.map((job) => {
            const active = progress[job.key]
            const cancelling = job.state === 'cancel' || job.state === 'cancelError'
            const retry = job.state === 'error' || job.state === 'cancelError'
            const resume = (patch: Partial<Job> = {}) => change(job.key, {
              state: cancelling ? 'cancel' : 'waiting', info: '', ...patch,
            })
            const Icon = fileIcon(job.mimeType)
            const success = job.state === 'done' && job.info === 'Đã tải lên'
            const attention = retry || job.state === 'conflict' || job.state === 'select'
            return (
              <article key={job.key} className="py-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary">
                    <Icon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground" title={job.name}>{job.name}</p>
                    <div className={'mt-0.5 text-xs leading-5 wrap-anywhere ' +
                      (retry ? 'text-destructive' : success ? 'text-emerald-700' : 'text-muted-foreground')}>
                      {bytes(job.size)} · {active ? active.text :
                        job.state === 'waiting' ? 'Đang chờ' : job.state === 'cancel' ? 'Chờ xác nhận hủy' :
                        job.state === 'conflict' ? 'Trùng tên' : job.info || 'Đã tạm dừng'}
                    </div>
                  </div>
                  {success && <CircleCheck className="text-emerald-600" />}
                  {attention && <CircleAlert className="text-amber-600" />}
                </div>
                {active && <progress className="quota-meter mt-2 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-slate-100"
                  aria-label={job.name} max={100} value={active.percent} />}
                {job.state === 'conflict' && (
                  <ConflictChoices matches={job.conflicts}
                    choose={(choice) => choice ? resume({ choice }) : cancel(job, true)} />
                )}
                {job.state === 'select' && (
                  <label className="block py-2">
                    Chọn lại tệp gốc để tiếp tục từ phần đã tải lên.
                    <input type="file" className="block w-full py-2" onChange={(e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file) return
                      if (matches(job, file)) resume({ file })
                      else change(job.key, { info: 'Tên, dung lượng hoặc thời gian sửa không khớp.' })
                    }} />
                  </label>
                )}
                {job.state !== 'done' && (
                  <div className="mt-2 flex flex-wrap justify-end gap-1 [&>button:first-child:not(:last-child)]:bg-background">
                    {job.state === 'waiting' && <Button onClick={() => {
                      if (active) activeJobs.current.get(job.key)?.controller.abort('pause')
                      else {
                        void markStopped(job.key, false).catch(() => {})
                        change(job.key, { state: 'paused' })
                      }
                    }}><Pause className="size-4" /> Tạm dừng</Button>}
                    {job.state === 'paused' && <Button onClick={() => resume()}><Play className="size-4" /> Tiếp tục</Button>}
                    {retry && <Button onClick={() => resume()}><RotateCw className="size-4" /> {cancelling ? 'Thử hủy lại' : 'Thử lại'}</Button>}
                    {job.state === 'error' && (
                      <Button asChild>
                        <a href={'https://drive.google.com/drive/folders/' + encodeURIComponent(job.parentId)}
                          target="_blank" rel="noopener noreferrer">Mở Drive</a>
                      </Button>
                    )}
                    {!cancelling && <Button variant="destructive" onClick={() => cancel(job)}>Hủy</Button>}
                  </div>
                )}
              </article>
            )
          })}
          {!finished && queue.length > 1 && <div className="py-1 text-center">
            <Button variant="destructive" onClick={() => cancel()}>Hủy tất cả</Button>
          </div>}
        </div>
      )}
    </section>
  )
}
