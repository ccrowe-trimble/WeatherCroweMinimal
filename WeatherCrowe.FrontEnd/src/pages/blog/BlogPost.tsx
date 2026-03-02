import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import ResponsiveImage from '../../components/ResponsiveImage'
import { fetchBlogBySlug, type BlogPost } from '../../api/blog'

type BlogPostProps = {
  slug: string
  onBack: () => void
}

export default function BlogPost({ slug, onBack }: BlogPostProps) {
  const [post, setPost] = useState<BlogPost | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    setStatus('loading')
    fetchBlogBySlug(slug)
      .then((data) => {
        if (!mounted) return
        setPost(data)
        setStatus('idle')
        setError(null)
      })
      .catch((err: unknown) => {
        if (!mounted) return
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Failed to load post')
      })

    return () => {
      mounted = false
    }
  }, [slug])

  return (
    <main className="blog-post">
      <button className="blog-back" type="button" onClick={onBack}>
        ← Back to journal
      </button>

      {status === 'loading' && <p className="muted">Loading post...</p>}
      {status === 'error' && <p className="error">{error}</p>}

      {post && (
        <article>
          <p className="eyebrow">{new Date(post.createdAt).toLocaleDateString()}</p>
          <h1>{post.title}</h1>
          <p className="blog-meta">{post.slug}</p>
          <div className="blog-body">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                img: (props) => <ResponsiveImage {...props} />
              }}
            >
              {post.content}
            </ReactMarkdown>
          </div>
        </article>
      )}
    </main>
  )
}
