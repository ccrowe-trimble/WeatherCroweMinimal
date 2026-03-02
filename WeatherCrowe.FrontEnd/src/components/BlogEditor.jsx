import { useState, useRef, useCallback } from 'react'
import { createBlogPost, updateBlogPost, uploadBlogImage, BlogCreateRequest, BlogUpdateRequest } from '../api/blog'
import './BlogEditor.css'

interface BlogEditorProps {
  initialTitle?: string
  initialContent?: string
  initialSlug?: string
  postId?: number
  onSaved?: (post: { id: number; slug: string }) => void
  onCancel?: () => void
}

export default function BlogEditor({
  initialTitle = '',
  initialContent = '',
  initialSlug = '',
  postId,
  onSaved,
  onCancel
}: BlogEditorProps) {
  const [title, setTitle] = useState(initialTitle)
  const [slug, setSlug] = useState(initialSlug)
  const [content, setContent] = useState(initialContent)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Auto-generate slug from title when title changes and slug is empty
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value
    setTitle(newTitle)
    if (!slug) {
      const generated = newTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .trim()
      setSlug(generated)
    }
  }

  // Handle image paste and upload
  const handlePaste = useCallback(async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items
    if (!items) return

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault()
        const file = item.getAsFile()
        if (file) {
          await uploadImage(file)
        }
      }
    }
  }, [])

  const uploadImage = async (file: File) => {
    try {
      const result = await uploadBlogImage(file)
      // Insert markdown image syntax at cursor position
      const imageMarkdown = `\n
![alt text](${result.url})
`
      setContent(prev => prev + imageMarkdown)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed')
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await uploadImage(file)
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Title is required')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const request: BlogCreateRequest | BlogUpdateRequest = {
        slug: slug.trim() || undefined,
        title: title.trim(),
        content
      }

      if (postId !== undefined) {
        await updateBlogPost(postId, request as BlogUpdateRequest)
        onSaved?.({ id: postId, slug: slug.trim() })
      } else {
        const newPost = await createBlogPost(request as BlogCreateRequest)
        onSaved?.({ id: newPost.id, slug: newPost.slug })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="blog-editor">
      <div className="editor-header">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          placeholder="Post title"
          className="title-input"
        />
        <input
          type="text"
          value={slug}
          onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
          placeholder="url-slug"
          className="slug-input"
        />
      </div>

      {error && <div className="editor-error">{error}</div>}

      <div className="editor-toolbar">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={saving}
        >
          Upload Image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <span className="hint">Images can also be pasted from clipboard</span>
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onPaste={handlePaste}
        placeholder="Write your markdown content here..."
        className="content-textarea"
        disabled={saving}
      />

      <div className="editor-actions">
        <button onClick={handleSave} disabled={saving || !title.trim()}>
          {saving ? 'Saving...' : postId !== undefined ? 'Update' : 'Publish'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}
