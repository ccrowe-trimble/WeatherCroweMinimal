import React, { useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { uploadMedia } from '../../api/media'

const ImageExtended = Image.extend({
  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      title: {
        default: null,
      },
      srcset: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('srcset'),
        renderHTML: attributes => {
          if (!attributes.srcset) {
            return {}
          }
          return { srcset: attributes.srcset }
        },
      },
    }
  },
})

export default function PostEditor() {
  const editor = useEditor({
    extensions: [StarterKit, ImageExtended],
    content: ''
  })

  const [fileError, setFileError] = useState<string | null>(null)

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const res = await uploadMedia(file)
      // Insert a placeholder image using the original URL
      editor?.chain().focus().setImage({ src: res.url }).run()

      // Poll for variants and replace the image with responsive srcset when available
      const maxAttempts = 20
      let attempt = 0
       const poll = async () => {
         attempt++
         try {
           const metaRes = await fetch(`/api/media/${res.id}`)
           if (metaRes.ok) {
             const asset = await metaRes.json()
             if (asset.variantsJson) {
               const variants = JSON.parse(asset.variantsJson)
                const srcset = Object.entries(variants)
                 .filter(([k]) => !k.toLowerCase().endsWith('_webp'))
                 .map(([k, v]) => `${v} ${k}w`)
                 .join(', ')
               const attrs = ({ src: asset.url, 'data-blurhash': asset.blurHash } as unknown) as any
               if (srcset) {
                 attrs.srcset = srcset
               }
               editor?.chain().focus().setImage(attrs).run()
               return
             }
           }
         } catch (e) {
           // ignore poll errors
         }
         if (attempt < maxAttempts) {
           setTimeout(poll, 500)
         }
       }
      setTimeout(poll, 500)
    } catch (err: any) {
      setFileError(err.message)
    }
  }

  return (
    <div>
      <div>
        <input type="file" accept="image/*" onChange={onFileChange} />
        {fileError && <div style={{ color: 'red' }}>{fileError}</div>}
      </div>
      <div style={{ border: '1px solid #ddd', padding: 8 }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
