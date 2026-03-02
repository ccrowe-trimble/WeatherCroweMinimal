import { useEffect, useMemo, useState } from 'react'
import { fetchPublicBlogPosts, type BlogPost } from '../../api/blog'

type BlogHomeProps = {
  onSelect: (slug: string) => void
}

export default function BlogHome({ onSelect }: BlogHomeProps) {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

   useEffect(() => {
     let mounted = true
     setStatus('loading')
     fetchPublicBlogPosts()
       .then((data) => {
         if (!mounted) return
         setPosts(data)
         setStatus('idle')
         setError(null)
       })
       .catch((err: unknown) => {
         if (!mounted) return
         setStatus('error')
         setError(err instanceof Error ? err.message : 'Failed to load posts')
       })

    return () => {
      mounted = false
    }
  }, [])

  const sorted = useMemo(() => {
    return [...posts].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  }, [posts])

  return (
    <main className="blog-home">
      <section className="blog-hero">
        <div>
          <p className="eyebrow">Field Notes</p>
          <h1>WeatherCrowe Journal</h1>
          <p>
            Forecast commentary, instrumentation updates, and the occasional long-form deep dive.
          </p>
        </div>
      </section>

      {status === 'loading' && <p className="muted">Loading posts...</p>}
      {status === 'error' && <p className="error">{error}</p>}

      <section className="blog-grid">
        {sorted.map((post) => (
          <button
            key={post.id}
            className="blog-card"
            type="button"
            onClick={() => onSelect(post.slug)}
          >
            <div>
              <h2>{post.title}</h2>
              <p className="blog-meta">
                {new Date(post.createdAt).toLocaleDateString()} · {post.slug}
              </p>
              <p className="blog-excerpt">
                {post.content.slice(0, 180)}{post.content.length > 180 ? '…' : ''}
              </p>
            </div>
            <span className="blog-link">Read story →</span>
          </button>
        ))}
      </section>
    </main>
  )
}
