'use client'

import { useState, useRef, useMemo } from 'react'
import MarkdownIt from 'markdown-it'
import styles from './page.module.css'

export default function HomePage() {
  const [imageUrl, setImageUrl] = useState('')
  const [prompt, setPrompt] = useState('Describe the image')
  const [html, setHtml] = useState('')
  const [loading, setLoading] = useState(false)
  const [filePreview, setFilePreview] = useState<string>('')
  const [previewError, setPreviewError] = useState<string>('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const md = new MarkdownIt()
  const previewSrc = useMemo(() => {
    if (filePreview) return filePreview
    if (imageUrl) return `/api/image?url=${encodeURIComponent(imageUrl)}`
    return ''
  }, [filePreview, imageUrl])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setHtml('Generating...')

    try {
      const payload: any = { prompt }
      if (filePreview) {
        // filePreview is a data URL; split to get base64 and mime
        const [header, b64] = filePreview.split(',')
        const mimeMatch = /data:(.*);base64/.exec(header || '')
        payload.image = { data: b64, mimeType: mimeMatch?.[1] || 'image/jpeg' }
      } else {
        payload.imageUrl = imageUrl
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `Request failed: ${res.status}`)
      }
      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      if (!reader) {
        setHtml('No stream received')
      } else {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          setHtml(md.render(buf))
        }
      }
    } catch (err: any) {
      setHtml(`<p style=\"color:#f88\">${String(err)}</p>`)  
    } finally {
      setLoading(false)
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) {
      setFilePreview('')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setFilePreview(String(reader.result || ''))
    reader.readAsDataURL(f)
  }

  return (
    <main>
      <h1>Gemini Vision Demo</h1>
      <form onSubmit={onSubmit} className={styles.form}>
        <label>
          Image URL
          <input type="url" value={imageUrl} onChange={e => setImageUrl(e.target.value)} required={!filePreview} placeholder="https://example.com/image.jpg" />
        </label>
        <div className={styles.or}>or</div>
        <label>
          Upload image
          <input type="file" accept="image/*" ref={fileInputRef} onChange={onFileChange} />
        </label>
        {previewSrc && (
          <img
            src={previewSrc}
            alt="Image preview"
            className={styles.preview}
            onLoad={() => setPreviewError('')}
            onError={() => setPreviewError('Could not load image. Try a different URL or upload a file.')}
          />
        )}
        {previewError && <div className={styles.error}>{previewError}</div>}
        <label>
          Prompt
          <input type="text" value={prompt} onChange={e => setPrompt(e.target.value)} />
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Generating…' : 'Generate'}</button>
      </form>
      <section className={styles.output} dangerouslySetInnerHTML={{ __html: html }} />
    </main>
  )
}
