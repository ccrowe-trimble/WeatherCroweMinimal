import { useEffect, useState } from 'react'
import { fetchPublicBlogPosts, type BlogPost } from '../api/blog'
import './BlogList.css'

interface BlogListProps {
  onSelectPost?: (slug: string) => void
}

export default function BlogList({ onSelectPost }: BlogListProps) {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

     async function load() {
       try {
         const data = await fetchPublicBlogPosts()
         if (mounted) {
           setPosts(data)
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
  }, [])

  if (loading) {
    return <div className="blog-list-loading">Loading...</div>
  }

  if (error) {
    return <div className="blog-list-error">Error: {error}</div>
  }

  if (posts.length === 0) {
    return <div className="blog-list-empty">No blog posts yet.</div>
  }

  return (
    <div className="blog-list">
      {posts.map(post => (
        <article key={post.id} className="blog-summary">
          <h2>
            <a href={`/blog/${post.slug}`} onClick={(e) => onSelectPost?.(post.slug)}>
              {post.title}
            </a>
          </h2>
          <time dateTime={post.createdAt}>
            {new Date(post.createdAt).toLocaleDateString()}
          </time>
          <p>
            {post.content.slice(0, 150)}
            {post.content.length > 150 && '...'}
          </p>
        </article>
      ))}
    </div>
  )
}
