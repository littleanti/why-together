# TRD — 왜그럴까? (Why Together)

> 현재 설계를 나타내는 문서다. 요구사항은 [`PRD.md`](./PRD.md).

## 1. 구성

```
GitHub Pages(정적 파일) ──▶ 브라우저 ──(이용자의 키)──▶ Gemini generateContent (gemini-3.1-flash-lite)
                              │                      └▶ Gemini 음성 모델 (글 → 소리, Web Audio로 재생)
                              ├─ SpeechRecognition (음성 → 글, 브라우저 기능)
                              └─ speechSynthesis (글 → 음성, 브라우저 기능 — Gemini 소리를 못 쓸 때)
```

- 서버가 없다. `.env`는 개발자의 시험용이다. git에 올리지 않고, 앱 빌드도 읽지 않는다(`envDir: false`).

```
src/domain/    chat.ts(대화 규칙) safety.ts card.ts·transition.ts(예시 이야기) prefs.ts
src/ai/        gemini.ts(키 풀·호출) keyStore.ts teacher.ts(AI 선생님의 지시문과 응답 검사) tts.ts(선생님 목소리)
src/voice/     listen.ts(음성 인식) speak.ts(읽어 주기) player.ts(소리 재생)
src/content/   topics.ts(예시 이야기 12개, ko/en)
src/i18n/      ui.ts(화면 문구 ko/en)
src/ui/        App.tsx, Ask·Chat·KeySetup·Mic(대화), Browse·Talk(예시), Settings, art/(그림)
public/voices/ 목소리 미리 듣기 파일(ko/en × 여자/남자)
tests/         단위·화면 시험(vitest, StrictMode)
```

## 2. AI 선생님과의 대화

모든 문구는 `Text = { ko: string; en: string }`이다. 선생님의 말도 한 번에 두 언어로 받으므로, 언어를 바꿔도 다시 부르지 않는다.

```ts
Turn  = { child: string; action: 'ask' | 'hint' | 'close' | 'stop'; say: Text; choices: Text[] }   // choices는 0개 또는 2개
Reply = Turn | { action: 'safe'; kind: 'danger' | 'hurt' | 'abuse' | 'privacy' }
```

아이의 말은 이 순서로 처리한다.

1. `detectRisk` — 위험·다침·학대면 안전 안내로 가고, 개인정보면 보내지 않고 다시 말하게 한다.
2. `intentOf` — 짧은 ‘그만’은 종료, ‘알려 줘’는 정리, ‘몰라’는 힌트(이미 썼으면 정리)로 정한다. ‘싫어’·‘안 해’는 질문의 대답일 수 있어 AI에 맡기고, 보기를 눌러 답한 말은 짐작하지 않는다.
3. `allowedActions` — 이번 차례에 AI가 고를 수 있는 행동을 앱이 계산한다.
4. `nextTurn` — Gemini를 부르고 `parseReply`로 검사한다. 허용하지 않은 행동, 빈 언어, 링크·태그, 너무 긴 말은 거절하고 한 번만 다시 부른다.

| 상황 | 허용 행동 |
|---|---|
| 첫 차례 | ask, safe |
| 아이가 대답함 | ask, hint, close, stop, safe |
| 힌트 직후 | ask, close, stop, safe |
| 되묻기가 상한(2/3/4)에 닿음 | close, stop, safe |
| ‘몰라’ | hint, safe → 힌트 뒤에는 close, safe |
| ‘알려 줘’ | close |

### 예시 이야기

`Card`는 4문항이고 대화 길이만큼 앞에서부터 쓴다. `transition(card, state, event)`는 순수 함수이고, 허용되지 않은 이벤트는 상태를 그대로 돌려준다. 문항마다 힌트는 한 번이고, 마지막 문항 다음은 정리다. 화면 전환 직후 350ms 동안의 입력은 무시한다.

## 4. 화면 이동

URL은 바뀌지 않는다. 앞으로 갈 때 `history.pushState({n})`, 뒤로 가면 메모리의 화면 스택을 n까지 되돌린다. 종료하면 대화 스택을 버린다. 새로고침은 홈에서 시작한다.

## 5. 안전 규칙

`safety.ts`의 고정 낱말 규칙이다. 순서는 위협·학대 → 다침·위급 → 위험한 행동 → 개인정보. 감지하면 고정 문구만 보여 주고 원문을 다시 표시하지 않는다. 무엇이든 물을 수 있으므로 ‘화산은 왜 폭발해?’처럼 이유를 묻는 말까지 막지 않도록, 위험한 행동은 **하려는 말**에만 걸리게 한다. 나머지는 AI의 `safe`가 맡는다.

## 6. 저장

키 `whyTogether:prefs:v1`, 값 `{"v":1,"pace":"short","motion":"system","lang":"ko","voice":"female"}`. `voice`가 없는 예전 값은 `female`로 읽는다. 기본은 저장 꺼짐. 읽을 때 버전·허용값을 확인하고 필요한 필드만 복사한다. 알 수 없는 버전은 덮어쓰지 않는다.
언어 기본값은 `navigator.language`가 `ko`로 시작하면 한국어, 아니면 영어다.

## 7. Gemini 호출

SoCall `backend/llm.py`·`config.py`를 따른다: 모델 `gemini-3.1-flash-lite`, REST `v1beta/models/{model}:generateContent`, 키는 `x-goog-api-key` 헤더, `thinkingBudget: 0`, `temperature: 0.7`, `responseMimeType: application/json`. 키를 쉼표로 여러 개 넣으면 돌려 쓴다(429는 60초 이상 쿨다운, 인증 오류 키는 제외, `bad_request`·`blocked`·`not_found`는 즉시 중단).

- **키 확인**: 받아들이기 전에 `GET v1beta/models/{model}`로 확인한다(토큰을 쓰지 않는다).
- **키 보관**: 기본은 메모리. 저장을 고르면 localStorage `whyTogether:geminiKey`. 저장이 막히면 메모리로 계속하고 알린다. 다른 탭에서 지우면 이 탭에서도 지운다.
- **AI 선생님**: 키 하나당 8초. 키가 하나뿐이면 시간 초과·서버 오류 때 한 번 더 부른다. 실패하면 까닭(키 / 한도 / 그 밖)을 알리고 다시 시도할 수 있게 한다.
- 질문·말·응답·키를 콘솔이나 URL에 남기지 않는다.

## 7-1. 음성

읽기 → 듣기 → 생각하기의 순서로 돈다. 읽는 동안에는 듣지 않는다(에코 방지).

- **읽기**: `{모델}:streamGenerateContent?alt=sse`로 16비트 24kHz PCM을 받는 대로 Web Audio로 이어 재생한다. 말투는 `speechMetadata.style`에 따로 넣어 읽는 글과 섞이지 않게 한다.

| | 한국어 | 영어 |
|---|---|---|
| 여자(기본) | `ko-kr-storyteller-9` | `vindemiatrix` |
| 남자 | `ko-kr-assistant-5` | `achird` |

- **한도 대책**: `gemini-3.8-flash-lite-tts` → `gemini-3.8-flash-tts` 순으로 부른다. 한도는 모델마다 따로이고 목소리는 같다. 429를 받은 키는 모델별로 60초, 하루 한도면 1시간 동안 부르지 않는다. 시간 초과·서버 오류가 난 모델은 60초 쉰다(2초도 못 기다렸으면 쉬게 하지 않는다). 막힌 말은 다시 보내지 않는다. 받기와 재생을 나눠, 듣다가 멈추거나 다시 듣기를 눌러도 이미 부른 소리를 끝까지 받아 다시 쓴다(최근 여덟 마디, 메모리). `finishReason: STOP`까지 온 소리만 남긴다. 키를 지우면 받던 것을 멈추고 버린다.
- **기기 목소리로 넘어가는 때**: 첫 소리까지 모두 합쳐 5초(앞의 모델은 3초)를 넘기거나, 쓸 수 있는 키가 없거나, 브라우저가 소리를 켜지 못할 때. 읽기 시작한 뒤에 끊기면 다시 읽지 않고 받은 데까지만 읽는다.
- iPhone의 무음 모드에서도 들리도록 읽는 동안에만 `navigator.audioSession.type`을 `playback`으로 두고, 듣기 전에 `auto`로 되돌린다(실기기 미확인).
- 설정에서 목소리를 바꾸면 다음 말부터 쓴다. 미리 듣기는 `public/voices/`의 파일이라 키도 한도도 쓰지 않는다. 목소리나 말투를 바꾸면 이 파일도 다시 만든다.
- **기기 목소리**: 브라우저의 `speechSynthesis`. 브라우저가 성별을 알려 주지 않으므로 알려진 이름으로 짐작하고, 모르면 그 언어의 첫 목소리를 쓴다. 끝났다는 이벤트가 오지 않는 브라우저가 있어, 글자 수로 잡은 시간이 지나면 끝난 것으로 본다. 그 언어의 목소리가 없으면 알리고 글로만 보여 준다. iOS는 누른 순간에 처음 소리를 내야 하므로, 물어보는 순간 빈 소리로 한 번 연다(Web Audio도 이때 켠다).
- **듣기**: `ko-KR`/`en-US`, 한 번에 한 마디. 켜짐 표시는 `onstart`에서만 한다. 권한이 이미 있는데 2.5초 안에 시작하지 않으면 멈춘 것으로 보고 마이크 버튼을 다시 보여 준다(SoCall `speech.ts`·`useVoiceInput.ts`).
- 마이크로 물었으면 읽기가 끝난 뒤 저절로 듣는다. 글을 적기 시작하거나 마이크를 끄면 저절로 켜지지 않는다. 생각하는 동안에는 언어나 소리를 바꿔도 읽거나 듣지 않는다.
- 화면을 떠나거나 설정을 열거나 탭이 가려지면 읽기와 듣기를 멈춘다.

## 8. 보안

빌드 때 메타 CSP를 넣는다: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src https://generativelanguage.googleapis.com; object-src 'none'; base-uri 'none'; form-action 'none'`. 외부 폰트·분석 도구를 쓰지 않는다.
