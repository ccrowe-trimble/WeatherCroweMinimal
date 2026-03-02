import { useState } from 'react'
import PostEditor from '../../components/admin/PostEditor'
import { login, logout } from '../../api/auth'

export default function DemoAdmin() {
  const [user, setUser] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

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

  return (
    <div>
      <h2>Demo Admin</h2>
      {user ? (
        <div>
          <div>Signed in as {user}</div>
          <button onClick={doLogout}>Sign out</button>
          <PostEditor />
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
