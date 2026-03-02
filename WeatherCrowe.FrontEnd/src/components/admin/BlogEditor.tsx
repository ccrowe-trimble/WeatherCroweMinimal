import { useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import ResponsiveImage from '../ResponsiveImage'
import { fetchBlogBySlug, updateBlogPost } from '../../api/blog'
import { getToken } from '../../api/auth'

type BlogEditorProps = {
  slug: string
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

const SAVE_DELAY_MS = 1200

export default function BlogEditor({ slug }: BlogEditorProps) {
  const [markdown, setMarkdown] = useState('')
  const [status, setStatus] = useState<SaveState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [postId, setPostId] = useState<number | null>(null)

  useEffect(() => {
    let mounted = true
    fetchBlogBySlug(slug)
      .then(({ content, id }) => {
        if (!mounted) return
        setMarkdown(content)
        setPostId(id)
        setLoadError(null)
      })
      .catch((err: unknown) => {
        if (!mounted) return
        setLoadError(err instanceof Error ? err.message : 'Failed to load')
      })
    return () => {
      mounted = false
    }
  }, [slug])

  const canSave = Boolean(getToken()) && postId !== null

  const saveLabel = useMemo(() => {
    switch (status) {
      case 'saving':
        return 'Saving...'
      case 'saved':
        return 'Saved'
      case 'error':
        return 'Retry save'
      default:
        return 'Save now'
    }
  }, [status])

  useEffect(() => {
    if (!canSave) return
    if (status === 'saving') return
    if (markdown.trim().length === 0) return

    const timeout = window.setTimeout(async () => {
      try {
        setStatus('saving')
        await updateBlogPost(postId, { content: markdown })
        setStatus('saved')
        setError(null)
      } catch (err: unknown) {
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Save failed')
      }
    }, SAVE_DELAY_MS)

    return () => window.clearTimeout(timeout)
  }, [markdown, slug, canSave, status])

  const handleManualSave = async () => {
    if (!canSave || postId === null) return
    try {
      setStatus('saving')
      await updateBlogPost(postId, { content: markdown })
      setStatus('saved')
      setError(null)
    } catch (err: unknown) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  return (
    <section className="blog-editor">
      <header className="editor-header">
        <div>
          <h3>Markdown editor</h3>
          <p>Editing: {slug}.md</p>
        </div>
        <div className="editor-actions">
          <button onClick={handleManualSave} disabled={!canSave || status === 'saving'}>
            {saveLabel}
          </button>
          {!canSave && <span className="muted">Sign in to enable saves.</span>}
        </div>
      </header>
      {loadError && <div className="error">{loadError}</div>}
      {error && <div className="error">{error}</div>}
      <div className="editor-grid">
        <textarea
          value={markdown}
          onChange={(event) => {
            setMarkdown(event.target.value)
            setStatus('idle')
          }}
          placeholder="Start writing..."
        />
        <article className="preview">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              img: (props) => <ResponsiveImage {...props} />
            }}
          >
            {markdown}
          </ReactMarkdown>
        </article>
      </div>
    </section>
  )
}
