import { getToken } from './auth'
import { getErrorMessage } from './utils'

export async function uploadMedia(file: File) {
  const fd = new FormData()
  fd.append('file', file)
  const token = getToken()
  const res = await fetch('/api/media/upload', {
    method: 'POST',
    headers: token ? { 'Authorization': `Bearer ${token}` } : undefined,
    body: fd
  })
  if (!res.ok) {
    throw new Error(`Upload failed: ${res.status} ${await getErrorMessage(res)}`)
  }
  // return json which includes { id, url }
  return await res.json()
}
