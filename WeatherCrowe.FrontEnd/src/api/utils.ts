import { getToken, logout } from './auth'

export function handleAuthError(): never {
  // Clear invalid token and redirect to login
  logout()
  window.location.href = '/'
  throw new Error('Authentication failed. Redirecting to login...')
}

export function isTokenValid(token: string): boolean {
  try {
    // JWT tokens are base64 encoded: header.payload.signature
    const parts = token.split('.')
    if (parts.length !== 3) return false

    const payload = JSON.parse(atob(parts[1]))
    // Check exp claim (expiration time in seconds since epoch)
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return false // Token expired
    }
    return true
  } catch {
    return false // Invalid token format
  }
}

export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken()
  
  // Validate token before sending
  if (token && !isTokenValid(token)) {
    handleAuthError()
  }

  const headers: HeadersInit = {
    ...options.headers,
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  }

  const res = await fetch(url, {
    ...options,
    headers
  })

  if (res.status === 401) {
    handleAuthError()
  }

  return res
}

// Helper to extract error message from response
// Helper to extract error message from response
export async function getErrorMessage(res: Response): Promise<string> {
  const txt = await res.text()
  return txt || `HTTP ${res.status} ${res.statusText}`
}