import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSearchQuery } from './use-search-query'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useSearchQuery uncontrolled', () => {
  it('commits the typed input after 300 ms', () => {
    const { result } = renderHook(() => useSearchQuery({}))
    act(() => result.current.setInput('cr'))
    expect(result.current.input).toBe('cr')
    expect(result.current.query).toBe('')
    act(() => void vi.advanceTimersByTime(299))
    expect(result.current.query).toBe('')
    act(() => void vi.advanceTimersByTime(1))
    expect(result.current.query).toBe('cr')
  })

  it('restarts the delay on every keystroke', () => {
    const { result } = renderHook(() => useSearchQuery({}))
    act(() => result.current.setInput('c'))
    act(() => void vi.advanceTimersByTime(200))
    act(() => result.current.setInput('cr'))
    act(() => void vi.advanceTimersByTime(200))
    expect(result.current.query).toBe('')
    act(() => void vi.advanceTimersByTime(100))
    expect(result.current.query).toBe('cr')
  })

  it('commit is immediate and cancels the pending commit', () => {
    const onQueryChange = vi.fn()
    const { result } = renderHook(() => useSearchQuery({ onQueryChange }))
    act(() => result.current.setInput('cr'))
    act(() => result.current.commit())
    expect(result.current.query).toBe('cr')
    expect(onQueryChange).toHaveBeenCalledTimes(1)
    act(() => void vi.advanceTimersByTime(500))
    expect(onQueryChange).toHaveBeenCalledTimes(1)
  })

  it('commits whitespace as an empty query', () => {
    const { result } = renderHook(() => useSearchQuery({ defaultQuery: 'x' }))
    expect(result.current.query).toBe('x')
    act(() => result.current.setInput('   '))
    act(() => result.current.commit())
    expect(result.current.query).toBe('')
  })

  it('clear empties both and notifies', () => {
    const onQueryChange = vi.fn()
    const { result } = renderHook(() => useSearchQuery({ defaultQuery: 'x', onQueryChange }))
    act(() => result.current.clear())
    expect(result.current.input).toBe('')
    expect(result.current.query).toBe('')
    expect(onQueryChange).toHaveBeenCalledWith('')
  })

  it('does not commit after unmount', () => {
    const onQueryChange = vi.fn()
    const { result, unmount } = renderHook(() => useSearchQuery({ onQueryChange }))
    act(() => result.current.setInput('cr'))
    unmount()
    act(() => void vi.advanceTimersByTime(500))
    expect(onQueryChange).not.toHaveBeenCalled()
  })
})

describe('useSearchQuery controlled', () => {
  it('follows the prop and notifies, without holding its own query', () => {
    const onQueryChange = vi.fn()
    const { result, rerender } = renderHook(
      (p: { query: string }) => useSearchQuery({ query: p.query, onQueryChange }),
      { initialProps: { query: 'a' } },
    )
    expect(result.current.query).toBe('a')
    act(() => result.current.setInput('ab'))
    act(() => void vi.advanceTimersByTime(300))
    expect(onQueryChange).toHaveBeenCalledWith('ab')
    expect(result.current.query).toBe('a')
    rerender({ query: 'ab' })
    expect(result.current.query).toBe('ab')
    expect(result.current.input).toBe('ab')
    rerender({ query: 'zz' })
    expect(result.current.input).toBe('zz')
  })

  it('keeps the typed input when the prop is only its trimmed echo', () => {
    const { result, rerender } = renderHook(
      (p: { query: string }) => useSearchQuery({ query: p.query }),
      {
        initialProps: { query: 'a' },
      },
    )
    act(() => result.current.setInput('ab '))
    act(() => void vi.advanceTimersByTime(300))
    rerender({ query: 'ab' })
    expect(result.current.input).toBe('ab ')
    rerender({ query: 'zzz' })
    expect(result.current.input).toBe('zzz')
  })
})

describe('useSearchQuery controlled: echoes and outside changes', () => {
  const controlled = (onQueryChange = vi.fn(), query = '') =>
    renderHook((p: { query: string }) => useSearchQuery({ query: p.query, onQueryChange }), {
      initialProps: { query },
    })

  it('a late echo of a committed value keeps what was typed since', () => {
    const onQueryChange = vi.fn()
    const { result, rerender } = controlled(onQueryChange)
    act(() => result.current.setInput('writ'))
    act(() => void vi.advanceTimersByTime(300))
    expect(onQueryChange).toHaveBeenLastCalledWith('writ')
    act(() => result.current.setInput('write'))
    rerender({ query: 'writ' })
    expect(result.current.input).toBe('write')
    expect(result.current.query).toBe('writ')
    act(() => void vi.advanceTimersByTime(300))
    expect(onQueryChange).toHaveBeenLastCalledWith('write')
    expect(onQueryChange).toHaveBeenCalledTimes(2)
  })

  it('echoes of earlier commits arriving after later ones keep the text', () => {
    const { result, rerender } = controlled()
    for (const text of ['a', 'ab']) {
      act(() => result.current.setInput(text))
      act(() => void vi.advanceTimersByTime(300))
    }
    act(() => result.current.setInput('abc'))
    rerender({ query: 'a' })
    expect(result.current.input).toBe('abc')
    rerender({ query: 'ab' })
    expect(result.current.input).toBe('abc')
  })

  it('the empty value clear reports is an echo too', () => {
    const { result, rerender } = controlled(vi.fn(), 'x')
    act(() => result.current.clear())
    act(() => result.current.setInput('d'))
    rerender({ query: '' })
    expect(result.current.input).toBe('d')
  })

  it('an outside change replaces the text and drops the pending commit', () => {
    const onQueryChange = vi.fn()
    const { result, rerender } = controlled(onQueryChange)
    act(() => result.current.setInput('wri'))
    rerender({ query: 'sales' })
    expect(result.current.input).toBe('sales')
    act(() => void vi.advanceTimersByTime(1000))
    expect(onQueryChange).not.toHaveBeenCalled()
    // Typing after the outside change commits as usual.
    act(() => result.current.setInput('sales team'))
    act(() => void vi.advanceTimersByTime(300))
    expect(onQueryChange).toHaveBeenCalledWith('sales team')
  })

  it('after an outside change, a value committed before it is an outside value again', () => {
    const { result, rerender } = controlled()
    act(() => result.current.setInput('a'))
    act(() => void vi.advanceTimersByTime(300))
    rerender({ query: 'zz' })
    expect(result.current.input).toBe('zz')
    rerender({ query: 'a' })
    expect(result.current.input).toBe('a')
  })
})
