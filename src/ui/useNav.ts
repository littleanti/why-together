import { useCallback, useEffect, useRef, useState } from 'react'
import type { View } from './views'

interface Entry {
  sid: string
  n: number
}

const HOME: View = { name: 'home' }

/** 되돌아온 문항에는 이전 힌트와 응답을 남기지 않는다. */
function refresh(view: View): View {
  return view.name === 'talk' ? { ...view, state: { ...view.state, helped: false, reply: null } } : view
}

/**
 * 화면 스택. URL은 그대로 두고 history.state에는 순번만 넣는다(TRD §4).
 * sid는 새로고침 전의 기록과 지금 스택을 구분한다.
 */
export function useNav() {
  const [stack, setStack] = useState<View[]>([HOME])
  const ref = useRef(stack)
  const sid = useRef(Math.random().toString(36).slice(2))

  const commit = useCallback((next: View[]) => {
    ref.current = next
    setStack(next)
  }, [])

  const position = () => {
    const entry = history.state as Entry | null
    return entry?.sid === sid.current ? entry.n : 0
  }

  const go = useCallback((view: View) => {
    history.pushState({ sid: sid.current, n: position() + 1 } satisfies Entry, '')
    commit([...ref.current, view])
  }, [commit])

  const replace = useCallback((view: View) => commit([...ref.current.slice(0, -1), view]), [commit])

  const home = useCallback(() => {
    const n = position()
    commit([HOME])
    if (n > 0) history.go(-n)
  }, [commit])

  /** 대화를 끝낸다. 진행 상태가 든 화면을 모두 버린다. */
  const finish = useCallback(() => {
    history.pushState({ sid: sid.current, n: position() + 1 } satisfies Entry, '')
    commit([HOME, { name: 'end' }])
  }, [commit])

  useEffect(() => {
    history.replaceState({ sid: sid.current, n: 0 } satisfies Entry, '')
    const onPop = () => {
      const n = position()
      const views = ref.current
      const top = views[views.length - 1]!
      if (n === 0) commit([HOME])
      else if (top.name === 'end' || top.name === 'home') home()
      else if (n < views.length - 1) commit([...views.slice(0, n), refresh(views[n]!)])
      else if (n > views.length - 1) history.go(views.length - 1 - n)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [commit, home])

  return { view: stack[stack.length - 1]!, depth: stack.length - 1, go, replace, home, finish }
}
