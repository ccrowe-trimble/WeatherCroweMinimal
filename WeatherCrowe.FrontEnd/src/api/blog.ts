import { fetchWithAuth, getErrorMessage } from './utils'
import { getToken, logout } from './auth'

export async function fetchBlogPosts(): Promise<BlogPost[]> {
  const res = await fetchWithAuth('/api/blog')
  if (!res.ok) {
    throw new Error(`Fetch failed: ${res.status} ${await getErrorMessage(res)}`)
  }
  return res.json()
}

export type BlogPost = {
  id: number
  slug: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export type BlogCreateRequest = {
  slug?: string
  title: string
  content: string
}

export type BlogUpdateRequest = {
  slug?: string
  title?: string
  content?: string
}

export async function fetchPublicBlogPosts(): Promise<BlogPost[]> {
  const res = await fetch('/api/blog/public')
  if (!res.ok) {
    throw new Error(`Fetch failed: ${res.status} ${await getErrorMessage(res)}`)
  }
  return res.json()
}

export async function fetchBlogBySlug(slug: string): Promise<BlogPost> {
  const res = await fetch(`/api/blog/${encodeURIComponent(slug)}`)
  if (!res.ok) {
    if (res.status === 404) throw new Error('Not found')
    if (res.status === 301) {
      // Redirect - fetch from new location
      const location = res.headers.get('Location')
      if (location) {
        const redirectRes = await fetch(location)
        if (redirectRes.ok) return redirectRes.json()
      }
    }
    throw new Error(`Load failed: ${res.status} ${await getErrorMessage(res)}`)
  }
  return res.json()
}

export async function createBlogPost(request: BlogCreateRequest): Promise<BlogPost> {
  const res = await fetchWithAuth('/api/blog', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(request)
  })
  if (!res.ok) {
    throw new Error(`Create failed: ${res.status} ${await getErrorMessage(res)}`)
  }
  return res.json()
}

export async function updateBlogPost(id: number, request: BlogUpdateRequest): Promise<BlogPost> {
  const res = await fetchWithAuth(`/api/blog/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(request)
  })
  if (!res.ok) {
    throw new Error(`Update failed: ${res.status} ${await getErrorMessage(res)}`)
  }
  return res.json()
}

export async function deleteBlogPost(id: number): Promise<void> {
  const res = await fetchWithAuth(`/api/blog/${id}`, {
    method: 'DELETE'
  })
  if (!res.ok) {
    throw new Error(`Delete failed: ${res.status} ${await getErrorMessage(res)}`)
  }
}

export async function uploadBlogImage(file: File): Promise<{ url: string }> {
  const token = getToken()
  const formData = new FormData()
  formData.append('file', file)

  // Using direct fetch because fetchWithAuth doesn't handle FormData well
  const res = await fetch('/api/blog/upload-image', {
    method: 'POST',
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    body: formData
  })
  
  if (!res.ok) {
    if (res.status === 401) {
      logout()
      window.location.href = '/'
    }
    throw new Error(`Upload failed: ${res.status} ${await getErrorMessage(res)}`)
  }
  return res.json()
}
