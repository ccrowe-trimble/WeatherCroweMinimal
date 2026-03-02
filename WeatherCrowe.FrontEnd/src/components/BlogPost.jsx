import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { fetchBlogBySlug, BlogPost } from '../api/blog'
import './BlogPost.css'

interface BlogPostProps {
  slug: string
  onBack?: () => void
  onEdit?: (id: number) => void
}

export default function BlogPostView({ slug, onBack, onEdit }: BlogPostProps) {
  const [post, setPost] = useState<BlogPost | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function load() {
      try {
        const data = await fetchBlogBySlug(slug)
        if (mounted) {
          setPost(data)
          setError(null)
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load')
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    load()

    return () => {
      mounted = false
    }
  }, [slug])

  if (loading) {
    return <div className="blog-post-loading">Loading...</div>
  }

  if (error) {
    return (
      <div className="blog-post-error">
        <p>{error}</p>
        {onBack && <button onClick={onBack}>Back to list</button>}
      </div>
    )
  }

  if (!post) {
    return (
      <div className="blog-post-not-found">
        <p>Post not found</p>
        {onBack && <button onClick={onBack}>Back to list</button>}
      </div>
    )
  }

  return (
    <article className="blog-post">
      <header className="blog-post-header">
        <h1>{post.title}</h1>
        <time dateTime={post.createdAt}>
          {new Date(post.createdAt).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </time>
        {onEdit && (
          <button className="edit-button" onClick={() => onEdit(post.id)}>
            Edit
          </button>
        )}
      </header>
      <div className="blog-post-content">
        <ReactMarkdown>{post.content}</ReactMarkdown>
      </div>
      {onBack && (
        <footer className="blog-post-footer">
          <button onClick={onBack}>Back to list</button>
        </footer>
      )}
    </article>
  )
}
