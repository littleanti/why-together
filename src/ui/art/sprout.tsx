import type { ReactNode } from 'react'

const INK = '#154b48'

const LEAVES = 'M522 174Q477 173 474 129Q523 125 522 174Q521 117 572 114Q576 173 522 174Z'
const TORSO = 'M474 279q-6 29 7 48 40 13 90-2 12-30-2-53'
const HEAD = 'M451 229Q452 168 521 164Q581 163 599 222Q610 281 531 284Q443 287 451 229Z'
const LEGS = 'M500 296v41m55-41v41'
const SCARF = 'M469 270q47 16 107-1l5 22-20 5 18 29-26 9-14-35q-43 0-76-10z'

/** 팔 모양. 좌표는 표지 그림의 캐릭터 좌표를 그대로 쓴다. */
export const ARM = {
  leftWave: 'M464 282Q442 284 440 252',
  rightRest: 'M576 282l19 13',
  leftDown: 'M470 284Q446 292 445 316',
  rightDown: 'M578 284Q600 292 601 316',
  rightUp: 'M578 284Q628 272 622 206',
} as const

type Mouth = 'smile' | 'open'

interface SproutProps {
  /** 발밑 가운데 좌표 */
  x: number
  y: number
  s?: number
  armL?: string
  armR?: string
  scarf?: boolean
  mouth?: Mouth
  /** 얼굴을 오른쪽(+)·왼쪽(-)으로 돌린다 */
  look?: number
  back?: boolean
  /** 얼굴 앞에 그릴 것 (캐릭터 좌표) */
  children?: ReactNode
}

const place = (x: number, y: number, s: number) => `translate(${x} ${y})scale(${s})translate(-528 -345)`

export function Sprout({
  x, y, s = 1, armL = ARM.leftWave, armR = ARM.rightRest,
  scarf = false, mouth = 'smile', look = 0, back = false, children,
}: SproutProps) {
  return (
    <g transform={place(x, y, s)}>
      <g stroke={INK} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
        <path d={LEGS} strokeWidth="16" />
        <path d={LEAVES} fill="#9bcf66" />
        <path d={TORSO} fill="#4db699" />
        <path d={armL} fill="none" strokeWidth="15" />
        <path d={armR} fill="none" strokeWidth="15" />
        <path d={HEAD} fill="#ffce74" />
        {scarf && <path d={SCARF} fill="#f47849" />}
        {!back && mouth === 'smile' && <path d={`M${512 + look} 242q9 10 18-1`} fill="none" />}
        {!back && mouth === 'open' && <ellipse cx={521 + look} cy="250" rx="9" ry="11" fill="#a34724" strokeWidth="5" />}
      </g>
      {!back && (
        <g transform={`translate(${look} 0)`}>
          <g fill="#193f46"><ellipse cx="490" cy="226" rx="6" ry="9" /><ellipse cx="552" cy="225" rx="6" ry="9" /></g>
          <g fill="#f79b70"><ellipse cx={478 + Math.max(0, -look) / 2} cy="243" rx={11 - Math.max(0, -look) / 6} ry="6" /><ellipse cx={564 - Math.max(0, look) / 3} cy="242" rx={11 - Math.max(0, look) / 6} ry="6" /></g>
        </g>
      )}
      {children}
    </g>
  )
}

/** 땅에 드리운 그림자용 실루엣 */
export function SproutShade({ transform, fill }: { transform: string; fill: string }) {
  return (
    <g transform={transform}>
      <g transform="translate(-528 -345)" fill={fill} stroke={fill} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
        <path d={LEGS} strokeWidth="16" /><path d={LEAVES} /><path d={`${TORSO}Z`} /><path d={HEAD} />
        <path d={ARM.leftWave} fill="none" strokeWidth="15" /><path d={ARM.rightRest} fill="none" strokeWidth="15" />
      </g>
    </g>
  )
}
