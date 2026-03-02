import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import BlogEditor from './BlogEditor'

vi.mock('../../api/blog', () => ({
  fetchBlog: vi.fn().mockResolvedValue({ content: '# Title' }),
  saveBlog: vi.fn().mockResolvedValue(undefined)
}))

vi.mock('../../api/auth', () => ({
  getToken: vi.fn().mockReturnValue('token')
}))

describe('BlogEditor', () => {
  it('renders markdown preview from loaded content', async () => {
    render(<BlogEditor slug="hello" />)
    expect(await screen.findByText('Title')).toBeInTheDocument()
  })
})
