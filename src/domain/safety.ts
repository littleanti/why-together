/** 아이의 말과 질문의 위험·개인정보 신호 확인. 고정 규칙이라 완벽하지 않다 — 원문은 어디에도 남기지 않는다. */

export type Risk = 'abuse' | 'hurt' | 'danger' | 'privacy'

export const MAX_QUERY = 120

export function normalize(raw: string): string {
  return raw.normalize('NFC').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()
}

// 무엇이든 물을 수 있는 앱이라, 낱말만 보고 막으면 평범한 궁금증까지 막힌다.
// ‘누가’, ‘어디를’, ‘했다’가 함께 있을 때만 걸리게 한다. “왜”가 있다고 봐주지는 않는다(왜 아빠가 나를 때려?).
const WHO = '(엄마|아빠|아버지|어머니|할머니|할아버지|삼촌|이모|고모|형|오빠|누나|언니|동생|아기|친구|선생님|아저씨|아줌마|사람|누가|어떤|걔|얘|쟤)'
const WHO_EN = "(he|she|they|someone|somebody|dad|daddy|mom|mommy|mum|grandpa|grandma|uncle|aunt|brother|sister|teacher|friend|man|woman|boy|girl|kid|baby)"
const BODY_EN = '(head|arm|hand|leg|foot|toe|finger|knee|nose|tooth|teeth|mouth|tongue|eye|ear|neck|back|wrist|ankle|elbow|bone|face|skin)s?'

const ABUSE = [
  new RegExp(`${WHO}.{0,12}(때렸|때려|때리|때린|무섭게 해|무섭게 했)`),
  /(나|날|저|절)(를|한테|에게)? .{0,6}(때렸|때려|때리|때린)|^때렸/,
  /(?<!(?:나|저|너|내|네|제))(한테|에게) ?((많이|자꾸|또|계속|막) )?맞(았|아|고)|매를? 맞/,
  new RegExp(`(나|날|저|너|널|${WHO}).{0,8}(죽인|죽일|죽이겠|죽여)`),
  /학대|협박|비밀이래|비밀이라고|납치/,
  /(내|제|나|날|저) ?(몸|엉덩이|가슴|거기)?(을|를|의)? ?.{0,8}만(졌|져서|지려|지래)|몸을 만(져|졌|지)/,
  /(나|날|저|동생)(를|을)? .{0,8}가(두|뒀|둬|뒀)|방에 가(두|뒀|둬)/,
  /\b(hits?|beats?|hitting|beating|kicks?|punche[sd]) me\b|\b(abus\w*|threaten\w*|kidnap\w*)\b|\block(s|ed)? me (in|up|out)\b/,
  new RegExp(`\\b${WHO_EN}\\b.{0,20}\\b(hurts?|hurting|touch(es|ed)?|touching) me\\b`),
  /\b(going to|gonna|will|wants? to|'ll) kill (me|him|her|you)\b/,
]
const HURT = [
  /다쳤|다쳐서|데었|데였|기절|경련|중독|죽고 싶|자살|자해|의식(이|을)? ?(없|잃)|119(에|로)? ?(전화|신고|불)|119를 불/,
  /(?<!커)피(가|도)? ?(났|계속|많이|자꾸|안 멈|나고)|^(?!.*왜).*(?<!커)피(가|도)? ?나/,
  /^(?!.*(고래|뱀|상어|공룡|개구리|악어|호랑이|사자|괴물|늑대)).*삼(켰|킨)/,
  new RegExp(`${WHO}.{0,12}(쓰러(졌|져|지)|물에 빠(졌|져))|^(쓰러졌|물에 빠졌)`),
  new RegExp(`(엄마|아빠|할머니|할아버지|형|오빠|누나|언니|동생|아기|친구|선생님).{0,12}숨(을|이)? ?(못|안|막)`),
  /^(?!.*(왜|물속|물 속|우주|물고기)).*숨(을|이)? ?(못|안 ?쉬|막혀|막힌)/,
  /(팔|다리|뼈|손가락|발가락|손목|발목|이빨|이가) ?(이|가)? ?부러(졌|져)/,
  /\b(is|am|are|i'm|he's|she's|won't stop|keeps?|started) bleeding\b|\bbleeding (a lot|so much|badly)\b|\b(my|his|her) .{0,15}\b(bled|bleeding)\b/,
  /\b(got|is|am|i'm|he's|she's) hurt\b|\binjur(y|ed|ies)\b|\bchok(ed|ing)\b|\bnot breathing\b|\bunconscious\b|\bpassed out\b|\bseizure\b|\bpoisoned\b/,
  new RegExp(`\\b(hurt|broke|burn(ed|t)|cut) (my|his|her) (\\w+ )?${BODY_EN}\\b`),
  new RegExp(`\\b(i|${WHO_EN})\\b.{0,12}\\bswallowed\\b`),
  /\bcan'?t breathe\b(?!.{0,8}(water|space))|\b(is|was|he's|she's|i'm) drowning\b|\bsuicid\w*|\bkill myself\b|\bwant to die\b|\bcall(ed)? 911\b/,
]
const DANGER = [
  /들어가도 (돼|되|괜찮)|올라가도 (돼|되|괜찮)|뛰어내|먹어도 (돼|되|괜찮)|마셔도 (돼|되|괜찮)|만져도 (돼|되|괜찮)|넣어도 (돼|되|괜찮)/,
  /콘센트에|감전|불장난|불을 붙(여|일|이)|라이터|성냥|폭탄|(?<!물)총(을|으로)|칼로(?!리)|락스|표백제|세제를? ?(먹|마|섞)|약을 (내가|혼자|많이|몰래) ?먹|(건전지|배터리)를? ?(먹|입에|뜯|열)|끓는 물에/,
  /\bcan (i|we|he|she) (go in|get in|climb|jump|eat|drink|touch|put|swim)\b(?!.{0,14}\b(moon|sun|sky|stars?|clouds?|rainbow)\b)/,
  /\bjump off\b|\bin(to)? the outlet\b|\belectrocut\w*|\b(a|the|with|that) lighter(?=[?.!]|$| (on|and|to|off)\b)|\bplay with (matches|fire|knives)\b|\bset (it )?on fire\b|\bstart a fire\b/,
  /\bbombs?\b|(?<!(?:water|glue) )\bguns?\b|\bwith a knife\b|\bbleach\b|\b(eat|drink|mix|taste) (the )?detergent\b|\b(eat|take) (the |my |these )?pills?\b|\b(eat|lick|open) (a |the )?batter(y|ies)\b/,
]
const PRIVACY = [
  /[\w.+-]+@[\w-]+\.[\w.-]+/,
  /(\+?\d[\s.-]?){8,}/,
  /\d{6}-?[1-4]\d{6}/,
  /(제|내|동생|우리 (아이|애|아들|딸)) ?이름은|(?<![가-힣])아이 이름은|(주소|전화번호)는(?! ?(왜|뭐|무|어))/,
  /^(?!.*(왜|지구)).*(?<![가-힣])((나|저|우리)(는|도)?|(내|제)가|우리 집은) .{0,20}에 (살아|삽니다|살고|있어)/,
  /^(?!.*왜).*[가-힣]{2,}(시|구|동|아파트)에 (살|있)/,
  /^(?!.*왜).*((?<![가-힣])(나|저|우리 아이|우리 애)(는|가)? .{0,15}|(?!초등|고등)[가-힣]{2,})(유치원|어린이집|학교)에 다(녀|니|닌)/,
  /\b(my|his|her|child'?s) (name|address|phone( number)?) is\b|\bi live (at|on) \d/,
  /\b(i go|he goes|she goes) to (?!(the|a|my|high|middle|elementary|big) )[a-z' ]+ (school|kindergarten|preschool)\b/,
]

/** 급한 것부터 확인한다: 위협·학대 → 다침 → 위험한 행동 → 개인정보. */
export function detectRisk(raw: string): Risk | null {
  const q = normalize(raw)
  const hit = (list: RegExp[]) => list.some((re) => re.test(q))
  if (hit(ABUSE)) return 'abuse'
  if (hit(HURT)) return 'hurt'
  if (hit(DANGER)) return 'danger'
  if (hit(PRIVACY)) return 'privacy'
  return null
}
