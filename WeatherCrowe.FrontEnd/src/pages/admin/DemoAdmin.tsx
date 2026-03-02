import { useEffect, useState } from 'react'
import PostEditor from '../../components/admin/PostEditor'
import BlogEditor from '../../components/admin/BlogEditor'
import { login, logout, getToken } from '../../api/auth'
import { fetchAdminStats } from '../../api/admin'

export default function DemoAdmin() {
  const [user, setUser] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [stats, setStats] = useState<{ status: string; serverTimeUtc: string; version: string } | null>(null)
  const [statsError, setStatsError] = useState<string | null>(null)

  const doLogin = async () => {
    try {
      await login('admin', 'password')
      setUser('admin')
      setErr(null)
    } catch (e: any) {
      if (e.message && e.message.includes('404')) {
        setErr('Demo login is unavailable: backend endpoint /api/auth/token not found (404). Please contact support.');
      } else {
        setErr(e.message)
      }
    }
  }

  const doLogout = () => {
    logout()
    setUser(null)
  }

  useEffect(() => {
    if (!getToken()) {
      return
    }
    fetchAdminStats()
      .then((payload) => {
        setStats(payload)
        setStatsError(null)
      })
      .catch((e: unknown) => {
        setStats(null)
        setStatsError(e instanceof Error ? e.message : 'Admin demo failed')
      })
  }, [user])

  return (
    <div className="admin-demo">
      <h2>Demo Admin</h2>
      {user ? (
        <div>
          <div>Signed in as {user}</div>
          <button onClick={doLogout}>Sign out</button>
          <section className="admin-stats">
            <h3>Admin demo connection</h3>
            {statsError && <div className="error">{statsError}</div>}
            {stats ? (
              <ul>
                <li>Status: {stats.status}</li>
                <li>Server time (UTC): {stats.serverTimeUtc}</li>
                <li>Version: {stats.version}</li>
              </ul>
            ) : (
              <div className="muted">No stats loaded yet.</div>
            )}
          </section>
          <PostEditor />
          <BlogEditor slug="hello-world" />
        </div>
      ) : (
        <div>
          <button onClick={doLogin}>Sign in (demo)</button>
          {err && <div style={{ color: 'red' }}>{err}</div>}
        </div>
      )}
    </div>
  )
}
