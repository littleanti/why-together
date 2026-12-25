import type { ReactNode } from 'react'
import { ARM, Sprout, SproutShade } from './sprout'

export type SceneId =
  | 'winter-fountain' | 'breath-fog' | 'sunny-snow' | 'shadow' | 'mirror' | 'echo'
  | 'cup-drops' | 'wet-towel' | 'soap-hands' | 'seed-sprout' | 'falling-leaves' | 'birds-fly' | 'wonder'

const INK = '#154b48'

/* ── 공통 조각 ─────────────────────────────── */

const Sky = ({ fill = '#c7e8f4' }: { fill?: string }) => <rect width="700" height="390" fill={fill} />

const Sun = ({ x, y, r = 44 }: { x: number; y: number; r?: number }) => (
  <g fill="#ffda82"><circle cx={x} cy={y} r={r + 20} opacity=".35" /><circle cx={x} cy={y} r={r} /></g>
)

const Dots = ({ at, fill = 'white' }: { at: number[][]; fill?: string }) => (
  <g fill={fill}>{at.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} />)}</g>
)

const Shade = ({ x, y, rx, fill }: { x: number; y: number; rx: number; fill: string }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={rx / 7} fill={fill} />
)

/** 표지 그림과 같은 모양의 침엽수. (x, y)는 밑동 */
const Pine = ({ x, y, s = 1, snow = false }: { x: number; y: number; s?: number; snow?: boolean }) => (
  <g transform={`translate(${x} ${y})scale(${s})`}>
    <rect x="-8" y="-12" width="16" height="22" rx="4" fill="#8a6547" />
    <path d="M-65-61L0-190 61-61H37l40 61H-83l42-61Z" fill="#408980" />
    {snow && <path d="M-41-109L0-190 38-110 15-122 0-105-18-123Z" fill="#f7ffff" />}
  </g>
)

const RoundTree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y})scale(${s})`}>
    <path d="M-9 4Q-5-50-7-90H9Q6-50 11 4Z" fill="#8a6547" />
    <g fill="#408980"><circle cy="-128" r="48" /><circle cx="-38" cy="-98" r="34" /><circle cx="39" cy="-97" r="35" /></g>
    <g fill="#5aa38f"><circle cx="-14" cy="-140" r="20" /><circle cx="30" cy="-108" r="13" /></g>
  </g>
)

const Drop = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y})scale(${s})`}>
    <path d="M0-10C5-3 7 1 7 5A7 7 0 0 1-7 5C-7 1-5-3 0-10Z" fill="#e9f8fd" stroke="#4f8fae" strokeWidth="2.5" />
    <circle cx="-2" cy="5" r="1.8" fill="white" />
  </g>
)

const Leaf = ({ x, y, r = 0, s = 1, fill }: { x: number; y: number; r?: number; s?: number; fill: string }) => (
  <g transform={`translate(${x} ${y})rotate(${r})scale(${s})`}>
    <path d="M0-14Q15-6 0 15Q-15-6 0-14Z" fill={fill} /><path d="M0-6V21" stroke="#8a4b2a" strokeWidth="2.5" strokeLinecap="round" />
  </g>
)

const Bubble = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g><circle cx={x} cy={y} r={r} fill="#f7ffff" fillOpacity=".65" stroke="#6bb3cc" strokeWidth="3" />
    <path d={`M${x - r * 0.5} ${y - r * 0.15}Q${x - r * 0.45} ${y - r * 0.5} ${x - r * 0.1} ${y - r * 0.55}`} stroke="white" strokeWidth="3" strokeLinecap="round" fill="none" /></g>
)

/* ── 날씨 ─────────────────────────────────── */

const WinterFountain = () => (
  <>
    <rect width="700" height="390" fill="#c7e8f4" /><circle cx="565" cy="83" r="44" fill="#ffda82" />
    <path d="M0 160 Q100 60 210 159 T460 150 Q610 60 700 142 V360H0" fill="#a4cfdc" /><path d="M0 216 Q90 150 210 205 T500 188 Q600 130 700 200 V390H0" fill="#e1f1f6" />
    <g fill="#408980"><path d="M20 171L85 42l61 129h-24l40 61H2l42-61Z" /><path d="M130 205l47-102 50 102h-21l32 45H115l30-45Z" /><path d="M586 200l59-111 56 111h-24l36 50H561l42-50Z" /></g>
    <g fill="#f7ffff"><path d="M44 123l41-81 38 80-23-12-15 17-18-18Z" /><path d="M148 165l29-62 30 63-22-9-11 11-9-11Z" /><path d="M607 160l38-71 36 72-23-13-14 14-16-13Z" /><path d="M0 236Q170 195 350 242T700 222V390H0Z" /></g>
    <ellipse cx="307" cy="323" rx="211" ry="25" fill="#daeaf0" /><path d="M135 272v30c0 45 346 45 346 0v-30" fill="#6894ad" /><ellipse cx="308" cy="273" rx="176" ry="38" fill="#95bbcf" stroke="white" strokeWidth="12" /><path d="M270 269Q303 199 275 168H345Q318 203 350 269Q309 287 270 269Z" fill="#618ba2" /><path d="M203 146Q216 207 309 206T416 146Z" fill="#6796ac" /><ellipse cx="309" cy="147" rx="106" ry="22" fill="#b0d0dd" stroke="#fff" strokeWidth="11" /><rect x="296" y="99" width="26" height="53" rx="10" fill="#618ba2" /><path d="M292 113q-1-27 24-21 12 4 11 21z" fill="white" />
    <Dots at={[[29, 59, 4], [133, 38, 7], [155, 87, 4], [247, 104, 5], [331, 36, 6], [401, 132, 4], [510, 37, 4], [639, 45, 6], [37, 200, 4], [122, 157, 6], [391, 80, 5], [620, 239, 5], [676, 264, 6], [196, 190, 4], [204, 13, 4], [378, 203, 4]]} />
    <ellipse cx="535" cy="345" rx="91" ry="13" fill="#dce9ec" />
    <Sprout x={528} y={345} scarf />
    <g stroke="white" strokeWidth="5" strokeLinecap="round"><path d="M442 59v40m-18-30 36 20m0-20-36 20M222 41v30m-13-23 26 15m0-15-26 15" /></g>
  </>
)

const BreathFog = () => (
  <>
    <Sky fill="#93c3d8" />
    <path d="M330 220Q450 130 560 190T700 170V390H330Z" fill="#7fb0c6" />
    <Pine x={640} y={262} s={0.85} snow />
    <Pine x={428} y={258} s={0.55} snow />
    <path d="M0 300Q180 270 390 300T700 280V390H0Z" fill="#f7ffff" />
    <Dots at={[[410, 40, 6], [470, 84, 4], [540, 44, 5], [600, 100, 4], [668, 48, 6], [690, 200, 4], [430, 150, 4], [520, 130, 5], [30, 60, 5], [70, 26, 4], [340, 34, 4], [660, 250, 5]]} />
    <rect x="66" y="128" width="286" height="208" fill="#a86a4c" />
    <rect x="80" y="128" width="258" height="196" fill="#fff0c2" />
    <rect x="80" y="296" width="258" height="28" fill="#d8a06c" />
    <path d="M26 142L209 34 392 142Z" fill="#8f5640" />
    <path d="M20 140Q14 124 30 114L196 22Q209 14 222 22L388 114Q404 124 398 140 384 150 366 134L222 54Q209 47 196 54L52 134Q34 150 20 140Z" fill="#f7ffff" />
    <circle cx="209" cy="176" r="62" fill="#ffda82" opacity=".45" />
    <path d="M209 128v26" stroke="#8f5640" strokeWidth="5" /><path d="M183 180Q186 152 209 152T235 180Z" fill="#f47849" /><circle cx="209" cy="183" r="9" fill="#fffbef" />
    <g><rect x="246" y="204" width="84" height="96" rx="6" fill="#b9694c" /><path d="M260 300V246Q288 218 316 246V300Z" fill="#5a3a33" /><path d="M288 246Q312 274 300 298H275Q264 274 281 266 288 260 288 246Z" fill="#f47849" /><path d="M289 270Q300 284 295 298H281Q277 284 289 270Z" fill="#ffda82" /><rect x="238" y="196" width="100" height="13" rx="5" fill="#8f5640" /></g>
    <Shade x={158} y={315} rx={58} fill="#c98d59" />
    <Sprout x={158} y={315} s={0.6} />
    <Shade x={492} y={350} rx={88} fill="#dce9ec" />
    <Sprout x={485} y={350} scarf mouth="open" look={24} />
    <g fill="#f7ffff"><circle cx="526" cy="252" r="8" /><circle cx="547" cy="243" r="14" /><circle cx="577" cy="228" r="22" /><circle cx="603" cy="204" r="24" /><circle cx="628" cy="222" r="20" /><circle cx="604" cy="232" r="20" /></g>
  </>
)

const SunnySnow = () => (
  <>
    <Sky />
    <Sun x={612} y={104} r={42} />
    <path d="M0 190Q100 100 230 176T480 176Q600 110 700 176V390H0Z" fill="#a4cfdc" />
    <Pine x={82} y={262} s={0.95} snow />
    <path d="M0 262Q180 226 360 264T700 250V390H0Z" fill="#f7ffff" />
    <path d="M372 390Q380 330 470 316 520 300 580 306 640 300 700 300V390Z" fill="#8cc79b" />
    <g fill="#f7ffff"><ellipse cx="486" cy="345" rx="36" ry="9" /><ellipse cx="626" cy="328" rx="30" ry="7" /><ellipse cx="652" cy="372" rx="30" ry="7" /></g>
    <path d="M329 78L464 188V330H194V188Z" fill="#ffe9bd" />
    <rect x="304" y="238" width="52" height="92" rx="8" fill="#a86a4c" /><circle cx="345" cy="288" r="4" fill="#ffda82" />
    <g fill="#95cbe0" stroke="#a86a4c" strokeWidth="6"><rect x="222" y="226" width="50" height="46" rx="6" /><rect x="388" y="226" width="50" height="46" rx="6" /></g>
    <circle cx="329" cy="158" r="19" fill="#95cbe0" stroke="#a86a4c" strokeWidth="6" />
    {/* 지붕: 왼쪽은 그늘, 오른쪽은 햇볕 */}
    <path d="M329 58L158 196 178 214 329 92 480 214 500 196Z" fill="#c9603c" stroke="#c9603c" strokeWidth="8" strokeLinejoin="round" />
    <path d="M352 58Q338 24 300 42L146 168Q130 186 142 206 158 220 178 206L318 94Q346 90 352 58Z" fill="#f7ffff" />
    <path d="M322 66L168 194" stroke="#d6e8ef" strokeWidth="7" strokeLinecap="round" />
    <g fill="#f7ffff"><ellipse cx="366" cy="86" rx="13" ry="6" transform="rotate(39 366 86)" /><ellipse cx="404" cy="116" rx="19" ry="7" transform="rotate(39 404 116)" /><ellipse cx="458" cy="162" rx="14" ry="6" transform="rotate(39 458 162)" /></g>
    <path d="M150 300Q200 268 250 302 280 306 292 334H112Q118 304 150 300Z" fill="#f7ffff" />
    <path d="M124 332Q200 316 286 332" stroke="#d6e8ef" strokeWidth="6" fill="none" strokeLinecap="round" />
    <Shade x={572} y={364} rx={62} fill="#74b187" />
    <Sprout x={566} y={362} s={0.78} scarf look={-18} />
  </>
)

/* ── 빛과 소리 ────────────────────────────── */

const Shadow = () => (
  <>
    <Sky />
    <Sun x={118} y={92} r={46} />
    <path d="M0 196Q130 120 270 186T540 176Q620 140 700 180V390H0Z" fill="#8fc7b4" />
    <RoundTree x={634} y={222} s={0.8} />
    <path d="M0 222Q200 190 400 214T700 206V390H0Z" fill="#a9d99a" />
    <SproutShade transform="translate(226 272)matrix(1 0 -.86 -.44 0 0)" fill="#5f9f78" />
    <ellipse cx="546" cy="283" rx="46" ry="14" transform="rotate(20 546 283)" fill="#5f9f78" />
    <Sprout x={226} y={274} s={0.96} look={14} />
    <circle cx="506" cy="244" r="32" fill="#f47849" stroke={INK} strokeWidth="6" />
    <path d="M481 228Q506 244 528 222M490 270Q506 248 536 254" stroke="#fffbef" strokeWidth="7" fill="none" strokeLinecap="round" />
    <g fill="#fffbef"><circle cx="74" cy="318" r="6" /><circle cx="130" cy="352" r="5" /><circle cx="600" cy="342" r="6" /><circle cx="654" cy="318" r="5" /></g>
  </>
)

const Mirror = () => (
  <>
    <rect width="700" height="390" fill="#fbeccb" />
    <g fill="#f5dfb0"><rect x="60" width="26" height="290" /><rect x="180" width="26" height="290" /><rect x="300" width="26" height="290" /><rect x="420" width="26" height="290" /><rect x="540" width="26" height="290" /><rect x="660" width="26" height="290" /></g>
    <rect y="282" width="700" height="108" fill="#d8a06c" /><rect y="276" width="700" height="12" fill="#fffbef" />
    <ellipse cx="350" cy="350" rx="280" ry="34" fill="#4db699" /><ellipse cx="350" cy="350" rx="244" ry="26" fill="#74c9ad" />
    <g><path d="M598 214q-34-6-40-46 36 2 42 40 0-44 38-62 10 46-28 68z" fill="#408980" /><path d="M572 220h60l-9 72h-42z" fill="#f47849" /></g>
    <path d="M338 338l-20 22M518 338l20 22" stroke="#8f5640" strokeWidth="14" strokeLinecap="round" />
    <rect x="312" y="26" width="232" height="322" rx="92" fill="#a86a4c" />
    <rect x="326" y="40" width="204" height="294" rx="78" fill="#d6eef6" />
    <path d="M326 262H530V262Q530 334 452 334H404Q326 334 326 262Z" fill="#c79a6b" />
    <path d="M352 158Q354 96 396 70M372 176Q374 124 404 102" stroke="white" strokeWidth="9" strokeLinecap="round" fill="none" />
    <Sprout x={424} y={318} s={0.84} armL={ARM.leftDown} armR={ARM.rightUp} />
    <Shade x={196} y={366} rx={96} fill="#4aa588" />
    <Sprout x={190} y={364} s={1.16} armL={ARM.leftDown} armR={ARM.rightUp} back />
  </>
)

const Echo = () => (
  <>
    <Sky />
    <circle cx="300" cy="66" r="30" fill="#ffda82" />
    <g fill="#f7ffff"><path d="M20 70q4-22 26-18 12-20 32-4 22-4 20 22z" /><path d="M392 60q4-20 24-16 12-18 30-4 22-2 20 20z" /></g>
    <path d="M230 260L360 120Q372 108 384 122L470 220 540 260V390H230Z" fill="#a4cfdc" />
    <path d="M356 330L528 66Q540 48 554 66L700 270V390H356Z" fill="#6f9fb2" />
    <path d="M566 100L700 270V390H600L562 220 584 160Z" fill="#5c8ca1" />
    <path d="M492 122L528 66Q540 48 554 66L592 119 566 112 546 138 522 112Z" fill="#f7ffff" />
    <path d="M250 330Q400 268 560 312T700 300V390H250Z" fill="#408980" />
    <path d="M300 390Q360 340 460 346 560 350 700 338V390Z" fill="#5aa38f" />
    <path d="M330 390Q392 356 372 334 398 326 416 338 420 364 392 390Z" fill="#b5dcea" />
    <path d="M0 262Q110 236 226 262 268 272 262 300 236 330 252 390H0Z" fill="#8cc79b" />
    <path d="M262 300Q236 330 252 390H206Q196 330 222 306 250 296 262 300Z" fill="#a9825e" />
    <Shade x={158} y={286} rx={80} fill="#74b187" />
    <Sprout x={150} y={284} mouth="open" look={26} armL={ARM.leftDown} armR="M576 290Q622 296 614 256" />
    <g fill="none" stroke="#f47849" strokeWidth="8" strokeLinecap="round"><path d="M250 166q14 22 2 46" /><path d="M278 150q24 38 4 78" /><path d="M308 134q34 54 6 110" /></g>
  </>
)

/* ── 물과 생활 ────────────────────────────── */

const Cup = ({ x, cold }: { x: number; cold: boolean }) => (
  <g transform={`translate(${x} 0)`}>
    <ellipse cy="332" rx="74" ry="11" fill="#b77f50" />
    {cold && <path d="M-88 330Q-60 316 0 320 70 316 86 332 60 346 0 344-70 346-88 330Z" fill="#bfe3f0" />}
    <path d="M-72 136H72L56 322Q54 332 42 332H-42Q-54 332-56 322Z" fill="#f7ffff" fillOpacity=".75" />
    <path d="M-68 184H68L56 318Q54 326 42 326H-42Q-54 326-56 318Z" fill={cold ? '#86c5de' : '#c3e5ef'} />
    <ellipse cy="184" rx="68" ry="10" fill={cold ? '#a9d9ea' : '#dcf1f7'} />
    {cold && (
      <g fill="#f7ffff" stroke="#7db9d1" strokeWidth="4" strokeLinejoin="round">
        <rect x="-50" y="164" width="42" height="42" rx="9" transform="rotate(-12 -29 185)" />
        <rect x="6" y="160" width="44" height="44" rx="9" transform="rotate(14 28 182)" />
        <rect x="-22" y="198" width="40" height="40" rx="9" transform="rotate(6 -2 218)" />
      </g>
    )}
    <path d="M-72 136H72L56 322Q54 332 42 332H-42Q-54 332-56 322Z" fill="none" stroke="#4f8fae" strokeWidth="6" strokeLinejoin="round" />
    <path d="M-52 156L-43 296" stroke="white" strokeWidth="7" strokeLinecap="round" opacity=".8" />
    {cold && <><Drop x={-64} y={206} s={1.1} /><Drop x={-34} y={256} s={1.3} /><Drop x={-55} y={286} s={1.1} /><Drop x={-8} y={292} s={1.2} /><Drop x={22} y={258} s={1.3} /><Drop x={62} y={214} s={1.2} /><Drop x={50} y={292} s={1.2} /><Drop x={-26} y={218} s={0.9} /><Drop x={40} y={230} s={0.9} /><Drop x={4} y={262} s={0.8} /></>}
  </g>
)

const CupDrops = () => (
  <>
    <rect width="700" height="390" fill="#fbeccb" />
    <rect x="236" y="22" width="228" height="150" rx="12" fill="#fffbef" /><rect x="250" y="36" width="200" height="122" rx="6" fill="#c7e8f4" />
    <path d="M250 130Q300 96 350 122T450 112V152Q450 158 444 158H256Q250 158 250 152Z" fill="#8cc79b" /><circle cx="408" cy="68" r="17" fill="#ffda82" /><path d="M350 36V158" stroke="#fffbef" strokeWidth="10" />
    <Sprout x={350} y={366} s={1.02} look={-16} armL={ARM.leftDown} />
    <rect y="290" width="700" height="100" fill="#d8a06c" /><rect y="290" width="700" height="12" fill="#e9bd8c" /><path d="M0 366H700" stroke="#c48b58" strokeWidth="5" />
    <Cup x={166} cold /><Cup x={534} cold={false} />
  </>
)

const WetTowel = () => (
  <>
    <Sky />
    <Sun x={606} y={78} r={40} />
    <path d="M0 220Q120 140 260 206T520 196Q620 150 700 200V390H0Z" fill="#8fc7b4" />
    <path d="M0 272Q200 236 400 266T700 254V390H0Z" fill="#a9d99a" />
    <g stroke="#8f5640" strokeWidth="13" strokeLinecap="round"><path d="M92 90V326M476 90V326" /><path d="M66 104H118M450 104H502" /></g>
    <path d="M92 104Q284 124 476 104" stroke="#fffbef" strokeWidth="5" fill="none" />
    <path d="M156 108Q284 122 412 108 420 170 432 220 442 262 456 288 400 304 350 292 300 282 250 296 206 306 176 292 164 220 156 108Z" fill="#ffd9c4" />
    <path d="M168 214Q196 196 226 212 258 230 292 210 326 192 360 210 396 226 430 208 440 256 456 288 400 304 350 292 300 282 250 296 206 306 176 292 170 250 168 214Z" fill="#c9603c" />
    <path d="M158 134Q284 148 416 134L418 150Q284 164 160 150Z" fill="#fffbef" />
    <g fill="#ffda82" stroke="#c48b58" strokeWidth="3"><rect x="178" y="96" width="13" height="32" rx="5" /><rect x="278" y="101" width="13" height="32" rx="5" /><rect x="376" y="96" width="13" height="32" rx="5" /></g>
    <Drop x={214} y={318} s={1.1} /><Drop x={322} y={312} s={1.2} /><Drop x={410} y={322} s={1} />
    <g fill="none" stroke="#f7ffff" strokeWidth="7" strokeLinecap="round"><path d="M20 168H60Q80 164 74 148 64 138 54 148" /><path d="M22 194H70" /><path d="M300 52H372Q394 48 388 30 376 20 366 30" /><path d="M270 76H342" /></g>
    <Shade x={584} y={350} rx={70} fill="#86c08a" />
    <Sprout x={578} y={348} s={0.86} look={-20} />
  </>
)

const SoapHands = () => (
  <>
    <rect width="700" height="390" fill="#d8eef0" />
    <g stroke="#f7ffff" strokeWidth="5"><path d="M0 70H700M0 140H700M0 210H700" /><path d="M70 0V280M175 0V280M280 0V280M385 0V280M490 0V280M595 0V280" /></g>
    <rect x="270" y="-20" width="164" height="98" rx="26" fill="#f7ffff" /><rect x="282" y="-20" width="140" height="86" rx="18" fill="#c7e8f4" />
    <Sprout x={350} y={318} armL="M470 288Q470 312 508 316" armR="M580 288Q584 312 546 316" />
    <rect y="276" width="700" height="114" fill="#8fc7b4" /><rect y="276" width="700" height="14" fill="#b5dfd0" />
    <path d="M482 280V208Q482 178 460 178 440 178 440 204" stroke="#6894ad" strokeWidth="17" strokeLinecap="round" fill="none" /><path d="M498 236h20" stroke="#6894ad" strokeWidth="12" strokeLinecap="round" />
    <path d="M198 276H502Q496 372 418 376H282Q204 372 198 276Z" fill="#f7ffff" /><path d="M198 276H502Q500 292 496 304 350 322 204 304 200 292 198 276Z" fill="#c3dce6" /><rect x="188" y="266" width="324" height="18" rx="9" fill="#fff" />
    <g stroke={INK} strokeWidth="15" strokeLinecap="round" fill="none"><path d="M306 262Q312 280 334 284" /><path d="M398 262Q392 280 370 284" /></g>
    <g fill="#fff" stroke="#9fd0de" strokeWidth="3"><circle cx="322" cy="290" r="15" /><circle cx="384" cy="290" r="15" /><circle cx="338" cy="278" r="16" /><circle cx="368" cy="277" r="17" /><circle cx="352" cy="294" r="20" /><circle cx="353" cy="270" r="12" /></g>
    <Bubble x={246} y={222} r={18} /><Bubble x={222} y={176} r={11} /><Bubble x={478} y={150} r={13} /><Bubble x={268} y={250} r={9} /><Bubble x={506} y={196} r={9} /><Bubble x={258} y={132} r={14} />
    <ellipse cx="112" cy="326" rx="66" ry="14" fill="#6894ad" /><rect x="66" y="288" width="92" height="36" rx="16" fill="#f79b70" /><rect x="66" y="288" width="92" height="24" rx="12" fill="#ffb898" />
    <ellipse cx="596" cy="352" rx="70" ry="10" fill="#74b49f" /><circle cx="596" cy="284" r="66" fill="#fffbef" stroke="#95bbcf" strokeWidth="6" /><circle cx="596" cy="284" r="44" fill="none" stroke="#d6e4ea" strokeWidth="4" />
    <path d="M566 272Q576 250 600 258 628 254 630 278 640 300 616 306 604 322 586 308 560 304 566 272Z" fill="#e0a03c" /><path d="M580 274Q592 264 604 272" stroke="#ffda82" strokeWidth="6" strokeLinecap="round" fill="none" /><circle cx="634" cy="312" r="6" fill="#e0a03c" /><circle cx="562" cy="318" r="5" fill="#e0a03c" /><circle cx="556" cy="256" r="4" fill="#e0a03c" />
  </>
)

/* ── 생명과 성장 ──────────────────────────── */

const Seed = ({ x, y, split = false }: { x: number; y: number; split?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-34 0Q-32-26 0-28 36-26 36 2 32 28 0 28-34 26-34 0Z" fill="#ffda82" stroke="#8a5a34" strokeWidth="6" />
    <path d="M-16-10Q-6-18 8-16" stroke="#fffbef" strokeWidth="6" strokeLinecap="round" fill="none" />
    {split && <path d="M-6 27Q0 12 10 10" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" fill="none" />}
  </g>
)

const SeedSprout = () => (
  <>
    <Sky />
    <Sun x={104} y={62} r={32} />
    <path d="M0 150Q120 84 260 138T520 130Q620 100 700 132V220H0Z" fill="#8fc7b4" />
    <path d="M0 188Q180 172 350 188T700 184V390H0Z" fill="#a9d99a" />
    <path d="M0 204Q180 188 350 204T700 200V390H0Z" fill="#a8714a" />
    <path d="M0 320Q180 304 350 322T700 316V390H0Z" fill="#8a5838" />
    <g fill="#c79a6b"><ellipse cx="50" cy="256" rx="12" ry="8" /><ellipse cx="254" cy="246" rx="10" ry="7" /><ellipse cx="440" cy="240" rx="11" ry="7" /><ellipse cx="642" cy="260" rx="13" ry="9" /><ellipse cx="270" cy="352" rx="14" ry="9" /><ellipse cx="96" cy="350" rx="11" ry="7" /><ellipse cx="450" cy="356" rx="12" ry="8" /><ellipse cx="620" cy="350" rx="10" ry="7" /></g>
    <Seed x={150} y={276} />
    <path d="M350 300Q358 328 344 346 336 358 342 370" stroke="#fff3d6" strokeWidth="11" strokeLinecap="round" fill="none" />
    <Seed x={350} y={272} split />
    <g stroke="#fff3d6" strokeLinecap="round" fill="none"><path d="M550 290Q554 324 548 372" strokeWidth="11" /><path d="M552 318Q530 328 518 350M552 334Q574 342 584 362" strokeWidth="7" /></g>
    <path d="M552 256Q562 206 550 132" stroke="#5aa845" strokeWidth="13" strokeLinecap="round" fill="none" />
    <path d="M550 136Q500 138 492 92 546 86 550 136Q550 78 606 74 610 134 550 136Z" fill="#9bcf66" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <Seed x={550} y={272} split />
    <Sprout x={250} y={196} s={0.6} look={-12} />
  </>
)

const FallingLeaves = () => (
  <>
    <Sky />
    <path d="M0 196Q120 110 260 184T520 176Q620 130 700 180V390H0Z" fill="#a4cfdc" />
    <path d="M0 270Q200 236 400 264T700 252V390H0Z" fill="#c9d98f" />
    <Pine x={566} y={326} s={1.42} />
    <g fill="#5aa38f"><path d="M566 92l22 44-16-6-10 12-14-10z" /><path d="M566 214l40 10-18 8-18-4-14 12-16-10-20 2z" /></g>
    <g fill="#f4a259"><circle cx="142" cy="124" r="42" /><circle cx="186" cy="78" r="44" /><circle cx="250" cy="72" r="44" /><circle cx="298" cy="116" r="44" /><circle cx="220" cy="118" r="50" /></g>
    <Leaf x={122} y={116} r={40} s={1.25} fill="#f47849" /><Leaf x={140} y={146} r={-30} s={1.25} fill="#ffce74" /><Leaf x={166} y={92} r={20} s={1.25} fill="#ffce74" /><Leaf x={178} y={56} r={-50} s={1.25} fill="#f47849" /><Leaf x={206} y={66} r={35} s={1.25} fill="#ffce74" /><Leaf x={236} y={50} r={-20} s={1.25} fill="#f47849" /><Leaf x={262} y={74} r={50} s={1.25} fill="#ffce74" /><Leaf x={300} y={92} r={-40} s={1.25} fill="#f47849" /><Leaf x={316} y={126} r={25} s={1.25} fill="#ffce74" /><Leaf x={290} y={138} r={70} s={1.25} fill="#f47849" /><Leaf x={184} y={120} r={-70} s={1.25} fill="#f47849" /><Leaf x={254} y={108} r={15} s={1.25} fill="#f47849" /><Leaf x={152} y={118} r={80} s={1.25} fill="#f47849" /><Leaf x={280} y={64} r={-65} s={1.25} fill="#f47849" />
    <path d="M194 336Q212 256 202 190L156 142 166 132 208 164 212 104H224L228 160 270 122 280 132 238 186Q232 256 254 336Z" fill="#8a6547" />
    <Leaf x={104} y={204} r={40} fill="#f47849" /><Leaf x={166} y={226} r={-35} fill="#ffce74" /><Leaf x={284} y={194} r={70} fill="#f4a259" /><Leaf x={306} y={288} r={-60} fill="#f47849" /><Leaf x={78} y={270} r={-20} fill="#f4a259" /><Leaf x={280} y={262} r={20} fill="#ffce74" /><Leaf x={366} y={182} r={30} fill="#ffce74" />
    <g fill="#e58b43"><path d="M110 350Q150 318 224 322 300 318 340 350 224 368 110 350Z" /></g>
    <Leaf x={150} y={340} r={95} fill="#f47849" /><Leaf x={196} y={334} r={70} fill="#ffce74" /><Leaf x={250} y={342} r={110} fill="#f47849" /><Leaf x={296} y={340} r={80} fill="#ffce74" /><Leaf x={88} y={360} r={80} fill="#f4a259" /><Leaf x={340} y={366} r={100} fill="#f47849" />
    <Shade x={412} y={362} rx={62} fill="#afc276" />
    <Sprout x={406} y={360} s={0.74} look={-18} armL="M464 282Q430 278 428 236">
      <Leaf x={426} y={208} s={1.7} r={-12} fill="#f47849" />
    </Sprout>
  </>
)

const BirdsFly = () => (
  <>
    <Sky />
    <Sun x={92} y={72} r={34} />
    <g fill="#f7ffff"><path d="M572 92q4-24 28-20 14-22 34-4 26-4 24 24z" /><path d="M176 58q3-16 18-14 10-14 24-3 16-2 16 17z" /></g>
    <path d="M0 236Q120 190 240 226T420 220V390H0Z" fill="#c9d98f" />
    <path d="M0 318Q160 298 400 316V390H0Z" fill="#ecd08c" />
    <path d="M372 206Q440 196 500 206T620 204 700 206V390H356Q392 300 372 206Z" fill="#79b9d3" />
    <path d="M382 270Q480 256 560 270T700 266V390H360Q382 330 382 270Z" fill="#5fa3c1" />
    <path d="M330 222Q352 200 384 204 404 260 384 320 372 360 366 390H318Q340 300 330 222Z" fill="#b98f5f" />
    <path d="M540 216L560 176Q600 156 640 178L668 216Q600 230 540 216Z" fill="#f7ffff" /><path d="M540 216Q600 230 668 216L654 234Q600 244 556 234Z" fill="#c3e5ef" />
    {/* 나는 새 */}
    <g transform="translate(96 14)">
    <g stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M300 118L262 104 268 128 302 134Z" fill="#f47849" />
      <path d="M296 122Q312 92 352 94 384 94 386 116 384 142 344 144 308 144 296 122Z" fill="#ffce74" />
      <path d="M384 108l20 8-20 8z" fill="#f47849" />
      <path d="M322 108Q300 60 318 34 352 56 354 108Z" fill="#f47849" />
      <path d="M344 106Q344 62 372 46 386 78 364 110Z" fill="#f79b70" />
    </g><circle cx="370" cy="110" r="4.5" fill="#193f46" />
    </g>
    {/* 달리는 타조 */}
    <Shade x={178} y={356} rx={104} fill="#d9b86e" />
    <g strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path d="M160 268L122 302 66 296M66 296l-14 14" stroke="#e39a78" strokeWidth="12" />
      <path d="M186 270L232 304 214 350H240" stroke="#e39a78" strokeWidth="12" />
      <path d="M222 228Q262 214 250 168 246 138 262 120" stroke={INK} strokeWidth="26" /><path d="M222 228Q262 214 250 168 246 138 262 120" stroke="#f0b497" strokeWidth="15" />
    </g>
    <g stroke={INK} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M116 226Q84 214 78 190 70 222 88 238 72 240 66 254 96 266 124 252Z" fill="#fffbef" />
      <path d="M108 240Q112 196 170 192 232 192 240 232 236 280 172 284 114 282 108 240Z" fill="#4a5f6b" />
      <path d="M140 224Q166 206 200 226 182 262 134 254 126 240 140 224Z" fill="#6894ad" />
      <path d="M284 112l26 8-24 8z" fill="#f47849" />
      <ellipse cx="268" cy="114" rx="22" ry="17" fill="#f0b497" />
    </g><circle cx="274" cy="110" r="5" fill="#193f46" />
    <g fill="#fffbef" opacity=".8"><circle cx="40" cy="342" r="11" /><circle cx="22" cy="330" r="8" /><circle cx="60" cy="352" r="8" /></g>
    {/* 헤엄치는 펭귄 */}
    <g transform="rotate(-8 540 310)">
      <g stroke={INK} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
        <path d="M614 304l34-16-4 20 8 18-38-8z" fill="#f47849" />
        <path d="M452 306Q466 272 540 272 612 276 624 310 612 344 540 346 470 346 452 306Z" fill="#35586a" />
        <path d="M464 322Q520 318 612 326 590 346 540 346 484 346 464 322Z" fill="#fffbef" strokeWidth="4" />
        <circle cx="462" cy="296" r="30" fill="#35586a" />
        <path d="M436 292l-26 8 26 10z" fill="#f47849" />
        <path d="M528 300Q560 250 604 244 600 284 560 310Z" fill="#2a4858" />
      </g>
      <ellipse cx="452" cy="299" rx="15" ry="14" fill="#fffbef" /><circle cx="450" cy="294" r="5" fill="#193f46" />
    </g>
    <g fill="none" stroke="#dff3fa" strokeWidth="4"><circle cx="410" cy="262" r="8" /><circle cx="428" cy="238" r="6" /><circle cx="668" cy="330" r="8" /><circle cx="684" cy="300" r="5" /></g>
  </>
)

const Wonder = () => (
  <>
    <Sky />
    <Sun x={112} y={78} r={38} />
    <path d="M440 70q4-24 28-20 14-22 34-4 26-4 24 24z" fill="#f7ffff" />
    <path d="M0 200Q120 116 260 188T520 180Q620 130 700 184V390H0Z" fill="#8fc7b4" />
    <RoundTree x={590} y={264} s={1.12} /><RoundTree x={78} y={248} s={0.72} />
    <path d="M0 252Q200 216 400 246T700 236V390H0Z" fill="#a9d99a" />
    <path d="M300 390Q340 330 460 316 560 300 700 306V344Q560 336 480 356 420 368 400 390Z" fill="#fbeccb" />
    <g strokeLinecap="round"><path d="M178 336V286M130 350V318" stroke="#408980" strokeWidth="6" /><path d="M178 318q18-2 20-18-18 0-20 18z" fill="#408980" /></g>
    <g fill="#f79b70"><circle cx="178" cy="264" r="11" /><circle cx="162" cy="276" r="11" /><circle cx="194" cy="276" r="11" /><circle cx="168" cy="294" r="11" /><circle cx="188" cy="294" r="11" /></g><circle cx="178" cy="280" r="9" fill="#ffda82" />
    <g fill="#fffbef"><circle cx="130" cy="302" r="8" /><circle cx="118" cy="312" r="8" /><circle cx="142" cy="312" r="8" /><circle cx="123" cy="324" r="8" /><circle cx="137" cy="324" r="8" /></g><circle cx="130" cy="314" r="6" fill="#ffce74" />
    <g transform="translate(-26 -22)" stroke={INK} strokeWidth="4" strokeLinejoin="round"><path d="M232 170Q212 142 196 158 196 184 232 178 214 192 222 206 240 206 238 180Z" fill="#f47849" /><path d="M238 170Q250 138 270 148 274 176 240 178 262 186 258 202 240 206 236 180Z" fill="#ffce74" /></g>
    <Shade x={372} y={350} rx={98} fill="#86c08a" />
    <Sprout x={362} y={348} s={1.14} look={8} armL="M470 286Q436 302 442 272" armR={ARM.rightDown}>
      <path d="M443 272L450 256" stroke="#8f5640" strokeWidth="13" strokeLinecap="round" />
      <circle cx="470" cy="222" r="35" fill="#e9f8fd" /><circle cx="470" cy="222" r="35" fill="none" stroke="#8f5640" strokeWidth="9" />
      <ellipse cx="474" cy="224" rx="12" ry="18" fill="#193f46" /><circle cx="470" cy="216" r="5" fill="white" />
    </Sprout>
  </>
)

const SCENES: Record<SceneId, () => ReactNode> = {
  'winter-fountain': WinterFountain, 'breath-fog': BreathFog, 'sunny-snow': SunnySnow,
  shadow: Shadow, mirror: Mirror, echo: Echo,
  'cup-drops': CupDrops, 'wet-towel': WetTowel, 'soap-hands': SoapHands,
  'seed-sprout': SeedSprout, 'falling-leaves': FallingLeaves, 'birds-fly': BirdsFly, wonder: Wonder,
}

export function Scene({ id, label }: { id: SceneId; label: string }) {
  const Art = Object.hasOwn(SCENES, id) ? SCENES[id] : Wonder
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 390" role="img" aria-label={label} className="scene">
      <Art />
    </svg>
  )
}
