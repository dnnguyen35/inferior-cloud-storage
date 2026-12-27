import { useRef, type ReactNode } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { LoaderCircle, X, type LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from './button'

type DialogProps = {
  className?: string
  danger?: boolean
  icon?: LucideIcon
  title: string
  children: ReactNode
  close: () => void
}

export function Dialog({ className, title, danger, icon: Icon, children, close }: DialogProps) {
  const opener = useRef<HTMLElement | null>(null)
  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-40 bg-[#102341]/35 backdrop-blur-[4px]" />
        <DialogPrimitive.Content
          data-slot="dialog-content"
          onOpenAutoFocus={() => {
            opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (document.activeElement === document.body) opener.current?.focus()
          }}
          aria-describedby={undefined}
          className={cn("fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[min(92vw,460px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[26px] bg-white p-5 shadow-[0_20px_70px_-16px_#102d5952,0_3px_12px_#102d5912] ring-1 ring-black/5 outline-none [&>button]:w-full [&>button:not(.bg-primary)]:justify-start [&>p]:mb-4", className)}
        >
          <header className="mb-4">
            <DialogPrimitive.Title className="flex min-w-0 items-center gap-3 text-lg font-bold tracking-tight">
              {Icon && <span className={cn('grid size-10 shrink-0 place-items-center rounded-[14px] ring-1 ring-inset',
                danger ? 'bg-red-50 text-destructive ring-red-100' : 'bg-linear-to-br from-blue-50 to-accent text-primary ring-blue-100')}>
                <Icon aria-hidden="true" />
              </span>}
              <span className="min-w-0" title={title}>{title}</span>
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <Button aria-label="Đóng" className="shrink-0 rounded-full bg-background p-0 text-muted-foreground [&_svg]:size-[18px] focus-visible:outline-2 focus-visible:outline-offset-0">
                <X />
              </Button>
            </DialogPrimitive.Close>
          </header>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export function LoadingDialog({ title, close }: Pick<DialogProps, 'title' | 'close'>) {
  return (
    <Dialog title={title} close={close}>
      <p role="status" className="flex items-center gap-2">
        <LoaderCircle className="size-4 text-primary motion-safe:animate-spin" /> Đang tải…
      </p>
    </Dialog>
  )
}
