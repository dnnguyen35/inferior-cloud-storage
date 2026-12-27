import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { CircleAlert, Share2 } from 'lucide-react'
import { Dialog } from './dialog'
import { Button } from './button'

type Prompt = { title: string; detail: string; action: string; danger?: boolean }
const Confirmation = createContext<(prompt: Prompt) => Promise<boolean>>(async () => false)

export function useConfirmation() {
  return useContext(Confirmation)
}

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const [prompt, show] = useState<Prompt>()
  const pending = useRef<((accepted: boolean) => void) | null>(null)
  const ask = useCallback((next: Prompt) => new Promise<boolean>((resolve) => {
    if (pending.current) return resolve(false)
    pending.current = resolve
    show(next)
  }), [])
  useEffect(() => () => { pending.current?.(false) }, [])

  function finish(accepted: boolean) {
    pending.current?.(accepted)
    pending.current = null
    show(undefined)
  }

  return (
    <Confirmation.Provider value={ask}>
      {children}
      {prompt && (
        <Dialog title={prompt.title} icon={prompt.danger ? CircleAlert : Share2}
          danger={prompt.danger} close={() => finish(false)} className="w-[min(92vw,420px)]">
          <p className="wrap-anywhere">{prompt.detail}</p>
          <footer className="dialog-actions">
            <Button onClick={() => finish(false)}>Quay lại</Button>
            <Button variant={prompt.danger ? 'danger' : 'default'} onClick={() => finish(true)}>
              {prompt.action}
            </Button>
          </footer>
        </Dialog>
      )}
    </Confirmation.Provider>
  )
}
