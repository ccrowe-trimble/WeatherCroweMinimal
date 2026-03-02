import { getErrorMessage } from './utils'

const adminKey = 'demo-mode-static-key'

export type AdminStats = {
  status: string
  serverTimeUtc: string
  version: string
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await fetch('/api/admin/stats', {
    headers: { 'x-admin-key': adminKey }
  })

  if (!res.ok) {
    throw new Error(`Admin connection failed: ${res.status} ${await getErrorMessage(res)}`)
  }

  return res.json()
}
