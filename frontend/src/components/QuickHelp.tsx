import { ChevronDown, CircleHelp } from 'lucide-react'
import { Dialog } from './ui/dialog'

const guides = [
  ['Tải lên và tiếp tục',
    'Nhấn Thêm mới, chọn Tải tệp lên rồi chọn tệp trên thiết bị.',
    'Mở bảng Tải lên để tạm dừng hoặc tiếp tục.',
    'Nếu được hỏi sau khi mở lại trang, hãy chọn lại đúng tệp gốc.'],
  ['Tìm tệp',
    'Nhập tên có dấu hoặc không dấu rồi nhấn Tìm.',
    'Chọn Ảnh, Video, Thư mục hoặc Tài liệu. Nhấn Tất cả để bỏ điều kiện loại tệp.',
    'Nhấn Lọc để chọn thư mục hiện tại, loại tệp, ngày tạo hoặc đuôi tệp.'],
  ['Chọn và di chuyển nhiều mục',
    'Nhấn giữ một mục trên điện thoại hoặc đánh dấu ô chọn trên máy tính. Chạm các mục khác để chọn thêm.',
    'Chọn Di chuyển hoặc Sao chép, mở thư mục đích rồi nhấn Dán vào đây.',
    'Trên máy tính, dùng Ctrl hoặc ⌘ cùng X, C, V để cắt, sao chép, dán. Nhấn Escape để hủy.'],
  ['Chia sẻ và thu hồi',
    'Nếu được bật, mở nút ba chấm, chọn Quản lý chia sẻ rồi bật liên kết chỉ xem.',
    'Chọn Sao chép liên kết. Thư mục sẽ tự chia sẻ ảnh và video thêm trực tiếp sau này.',
    'Chọn Tắt chia sẻ để thu hồi. Đổi liên kết ứng dụng vẫn có thể để lại quyền truy cập qua Drive.'],
  ['Khôi phục từ thùng rác',
    'Mở Thùng rác trong Menu trên điện thoại hoặc thanh bên trên máy tính.',
    'Chọn mục rồi nhấn Khôi phục. Ảnh và video từ thư mục đang tự chia sẻ được đưa về Tệp của tôi để giữ riêng tư.',
    'Sau khi di chuyển hoặc đưa vào thùng rác, bạn có 10 giây để hoàn tác. Xóa vĩnh viễn không thể hoàn tác.'],
]
export default function QuickHelp({ close }: { close: () => void }) {
  return (
    <Dialog icon={CircleHelp} title="Hướng dẫn nhanh" close={close}>
      <div className="space-y-2">
        {guides.map(([title, ...steps]) => (
          <details key={title} name="guide" className="group rounded-2xl border open:border-blue-100 open:bg-blue-50/50">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-3 py-2 text-sm font-semibold hover:bg-background group-open:text-primary">
              {title}
              <ChevronDown className="size-4 group-open:rotate-180 motion-safe:transition-transform" />
            </summary>
            <ol className="mb-3 list-decimal space-y-2 pr-3 pl-8 marker:font-semibold marker:text-primary text-sm leading-relaxed text-muted-foreground">
              {steps.map((text) => <li key={text}>{text}</li>)}
            </ol>
          </details>
        ))}
      </div>
    </Dialog>
  )
}
