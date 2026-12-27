import { Settings2, Grid2X2, List } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from './ui/dialog'
import { Button } from './ui/button'

export function Settings({ list, change, close }: {
  list: boolean
  change: (value: boolean) => boolean
  close: () => void
}) {
  const [notice, setNotice] = useState('')
  return (
    <Dialog icon={Settings2} title="Cài đặt" close={close}>
      <p>Chọn kiểu xem cho tài khoản này trên thiết bị hiện tại.</p>
      <div className="grid grid-cols-2 gap-2.5">
        {[false, true].map((value) => (
          <Button key={String(value)} aria-pressed={value === list}
            className="min-h-22 flex-col rounded-2xl border aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-primary [&_svg]:size-6"
            onClick={() => setNotice(change(value) ? 'Đã lưu kiểu xem.' : 'Chỉ áp dụng đến khi tải lại trang.')}>
            {value ? <List /> : <Grid2X2 />}
            {value ? 'Danh sách' : 'Lưới'}
          </Button>
        ))}
      </div>
      {notice && <p role="status" className="mt-3 text-center text-sm">{notice}</p>}
    </Dialog>
  )
}
