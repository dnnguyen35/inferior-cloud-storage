import { fileIcon, fileType } from '../utils/filePresentation'
import { bytes } from '../utils/format'
import { Thumbnail } from './Thumbnail'

type Summary = {
  id: string
  name: string
  mimeType: string
  size?: string
  isFolder?: boolean
  color?: string | null
  coverId?: string | null
}

export function FileSummary({ item, preview }: { item: Summary; preview?: boolean }) {
  const Icon = fileIcon(item.mimeType, item.isFolder)
  const media = /^(image|video)\//.test(item.mimeType)
  const format = item.mimeType.split('/')[1]
  const label = media && format ? fileType(item) + ' ' + format.toUpperCase() : fileType(item)
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-linear-to-br from-blue-50 to-slate-50 p-3">
      <span className={'thumb shrink-0 rounded-xl bg-white shadow-sm ' + (preview ? 'size-16' : 'size-11')}>
        <Icon className="size-6" style={item.color ? { color: item.color } : undefined} />
        {preview && item.isFolder && item.coverId && <Thumbnail id={item.coverId} album={item.id} />}
        {preview && !item.isFolder && media && <Thumbnail id={item.id} />}
      </span>
      <div className="min-w-0">
        <h3 className="truncate font-semibold" title={item.name}>{item.name}</h3>
        <p className="mt-1 truncate text-sm" title={item.isFolder ? undefined : item.mimeType}>
          {label}{!preview && item.size && ' · ' + bytes(item.size)}
        </p>
      </div>
    </div>
  )
}
