import { FileText, Film, Folder, Image, Music } from 'lucide-react'

export function fileIcon(mimeType: string, isFolder = false) {
  if (isFolder) return Folder
  if (mimeType.startsWith('image/')) return Image
  if (mimeType.startsWith('video/')) return Film
  if (mimeType.startsWith('audio/')) return Music
  return FileText
}

export function fileType(file: { mimeType: string; isFolder?: boolean }) {
  if (file.isFolder) return 'Thư mục'
  const [type] = file.mimeType.split('/')
  if (type === 'image') return 'Ảnh'
  if (type === 'video') return 'Video'
  if (type === 'audio') return 'Âm thanh'
  return file.mimeType === 'application/pdf' ? 'PDF' : 'Tệp'
}
