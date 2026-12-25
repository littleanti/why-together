import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TOPICS } from '../src/content/topics'
import { PREFS_KEY } from '../src/domain/prefs'
import { App } from '../src/ui/App'

// 앱과 같이 StrictMode로 돌린다. 효과가 두 번 실행돼도 동작이 같아야 한다.
configure({ reactStrictMode: true })

let clock = 0
const fetchMock = vi.fn()

beforeEach(() => {
  clock = 10_000
  localStorage.clear()
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('ko-KR')
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-25T09:00:00') })
  vi.stubGlobal('scrollTo', () => {})
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
/** 화면 전환 잠금이 풀린 뒤에 누른다. */
const tap = (name: string | RegExp) => {
  clock += 1_000
  fireEvent.click(button(name))
}
const heading = () => screen.getByRole('heading', { level: 1 }).textContent
const back = async (expected: string) => {
  act(() => history.back())
  await waitFor(() => expect(heading()).toBe(expected))
}
const Q = ['그림 속 날씨가 어때 보여?', '물이 아주 추운 곳에 오래 있으면 어떻게 될까?']
const CLOSE = TOPICS[0]!.card.close

const openExample = () => {
  tap('예시 이야기 보기')
  tap(TOPICS[0]!.card.title.ko)
}

describe('예시 이야기 (키 없이)', () => {
  it('T01 한 번 눌러 첫 문항을 열고, 정리 문구는 아직 문서에 없다', () => {
    render(<App />)
    openExample()
    expect(heading()).toBe(Q[0])
    expect(document.activeElement?.textContent).toBe(Q[0])
    expect(document.body.textContent).not.toContain(CLOSE.ko)
  })

  it('가볍게는 두 문항 뒤에 정리하고, 그동안 네트워크와 저장소를 쓰지 않는다', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem')
    render(<App />)
    openExample()
    tap('눈이 와요')
    tap('얼음이 돼요')
    expect(screen.getByText(CLOSE.ko)).toBeTruthy()
    tap('마칠래요')
    expect(heading()).toBe('여기서 마칠게요.')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(write).not.toHaveBeenCalled()
  })

  it('한/영 버튼은 대화 중에도 문항·힌트·응답을 유지한 채 문구만 바꾼다', () => {
    render(<App />)
    openExample()
    tap('추워 보여요')
    tap('그대로 물이에요')
    const step = TOPICS[0]!.card.steps[1]!
    expect(screen.getByText(step.hint.ko)).toBeTruthy()
    tap('Switch to English')
    expect(heading()).toBe(step.q.en)
    expect(screen.getByText(step.hint.en)).toBeTruthy()
    expect(screen.getByText(step.options[1]!.reply.en)).toBeTruthy()
    expect(button("I'm not sure")).toBeTruthy()
    expect(document.documentElement.lang).toBe('en')
    expect(document.body.textContent?.replace('한', '')).not.toMatch(/[가-힣]/)
    tap('한국어로 바꾸기')
    expect(heading()).toBe(step.q.ko)
  })

  it('두 번 탭해도 문항을 건너뛰지 않는다', () => {
    render(<App />)
    openExample()
    clock += 1_000
    fireEvent.click(button('말로 했어요'))
    fireEvent.click(button('말로 했어요'))
    expect(heading()).toBe(Q[1])
  })

  it('뒤로 가면 직전 문항이 힌트 없이 열리고, 첫 문항에서는 홈으로 간다', async () => {
    render(<App />)
    openExample()
    tap('힌트 보기')
    tap('추워 보여요')
    await back(Q[0]!)
    expect(button('힌트 보기')).toBeTruthy()
    await back('예시 이야기')
  })

  it('그만두면 뒤로 가도 대화로 돌아가지 않는다', async () => {
    render(<App />)
    openExample()
    tap('추워 보여요')
    tap('그만할래요')
    expect(heading()).toBe('여기서 마칠게요.')
    await back('무엇이 궁금해?')
  })
})

describe('보호자 설정', () => {
  const dialog = () => within(screen.getByRole('dialog', { hidden: true }))
  const saved = () => localStorage.getItem(PREFS_KEY)

  it('기억하기를 켜야 저장하고, 끄면 지운다', () => {
    render(<App />)
    tap('보호자 설정')
    expect(document.querySelector('dialog')!.open).toBe(true)
    fireEvent.click(dialog().getByLabelText(/더 깊이/))
    expect(saved()).toBeNull()
    fireEvent.click(dialog().getByLabelText('이 브라우저에 설정 기억하기'))
    expect(saved()).toBe('{"v":1,"pace":"deep","motion":"system","lang":"ko","voice":"female"}')
    fireEvent.click(dialog().getByLabelText('이 브라우저에 설정 기억하기'))
    expect(saved()).toBeNull()
  })

  it('모두 지우기는 한 번 더 묻고, 기본값으로 돌아간다', () => {
    localStorage.setItem(PREFS_KEY, '{"v":1,"pace":"deep","motion":"reduce","lang":"ko"}')
    render(<App />)
    tap('보호자 설정')
    fireEvent.click(dialog().getByText('모두 지우기'))
    fireEvent.click(dialog().getByText('그대로 두기'))
    expect(saved()).not.toBeNull()
    fireEvent.click(dialog().getByText('모두 지우기'))
    fireEvent.click(dialog().getByText('지우기'))
    expect(saved()).toBeNull()
    expect(dialog().getByLabelText<HTMLInputElement>(/가볍게/).checked).toBe(true)
  })

  it('저장에 실패하면 켜짐으로 보이지 않는다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    render(<App />)
    tap('보호자 설정')
    const remember = dialog().getByLabelText<HTMLInputElement>('이 브라우저에 설정 기억하기')
    fireEvent.click(remember)
    expect(remember.checked).toBe(false)
    expect(dialog().getByText(/저장하지 못했어요/)).toBeTruthy()
  })

  it('다른 탭에서 지우면 기억하기가 꺼진다', () => {
    localStorage.setItem(PREFS_KEY, '{"v":1,"pace":"deep","motion":"system","lang":"en"}')
    render(<App />)
    expect(button('한국어로 바꾸기')).toBeTruthy()
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: PREFS_KEY, newValue: null })))
    expect(button('Switch to English')).toBeTruthy()
  })
})
