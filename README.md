# 왜그럴까? · Why, though?

아이가 궁금한 것을 말로 물으면, AI 선생님이 소리로 되물으며 스스로 이유를 떠올리게 돕는 웹앱입니다. 한국어와 영어를 지원하고, 대화 중에도 **한/EN** 버튼으로 바꿀 수 있습니다.

A web app where a child asks “why?” out loud and an AI teacher talks it through with them, one spoken question at a time. Korean and English, switchable at any point with the **한/EN** button. Bring your own Gemini API key.

**앱 열기 / Open the app:** https://littleanti.github.io/why-together/

## 쓰는 방법

1. [Google AI Studio](https://aistudio.google.com/app/apikey)에서 Gemini API 키를 발급받습니다.
2. 앱의 **키 넣기**에서 안내를 읽고 키를 넣습니다. 기본은 이 탭에서만 쓰고, 고르면 브라우저에 저장합니다.
3. 마이크를 누르고 궁금한 것을 묻습니다. 글로 묻거나 보기를 눌러 답해도 됩니다.

선생님 목소리는 **보호자 설정**에서 온화한 여자·남자 목소리 가운데 고르고 미리 들을 수 있습니다. 무료 키는 하루에 쓸 수 있는 양이 적어서, 다 쓰면 기기 목소리로 읽습니다.

음성 입력은 음성 인식을 지원하는 브라우저(Chrome, Edge, Safari)에서 됩니다. 키가 없으면 준비된 예시 이야기 12개만 눌러 볼 수 있습니다.

## 먼저 알아 두세요

- **키**: 서버가 없어서 키는 브라우저에서 Google로만 갑니다. 저장하면 암호화되지 않은 채 localStorage에 남아, 기기를 함께 쓰는 사람, 확장 프로그램, 같은 주소(`littleanti.github.io`)의 다른 앱이 읽을 수 있습니다. 공용 기기에서는 저장하지 마세요. 요금은 키 주인에게 청구됩니다.
- **전송**: 아이의 말은 글로 바뀌어 Google Gemini로 전송됩니다. 음성 인식 때 목소리가 브라우저 제조사(Chrome은 Google)로 전송될 수 있습니다. 앱은 질문, 대답, 목소리를 저장하지 않습니다.
- **정확성**: AI의 대답은 틀릴 수 있습니다. 보호자가 함께 들으며 확인해 주세요. 예시 이야기의 문안도 AI가 쓴 초안이며 전문가의 검토를 받지 않았습니다.
- **연령 조건**: Gemini API 약관에는 만 18세 미만을 대상으로 하는 서비스에 대한 제한이 있습니다. 이 앱은 시범용이며, 정식으로 운영하려면 약관을 먼저 확인해야 합니다([PRD §6](docs/PRD.md)).

## 개발

Node 24 이상이 필요합니다.

```sh
npm install
npm run dev      # http://localhost:5173/why-together/
npm test
npm run build
```

`main`에 푸시하면 GitHub Actions가 시험과 빌드를 거쳐 GitHub Pages에 올립니다. 저장소와 빌드에는 키가 들어가지 않습니다.

| 위치 | 내용 |
|---|---|
| `src/ai/` | Gemini 호출, 선생님의 지시문, 키 보관 |
| `src/voice/` | 음성 인식과 읽어 주기 |
| `public/voices/` | 목소리 미리 듣기 파일 |
| `src/domain/` | 대화 규칙, 안전 규칙, 설정 저장 |
| `src/ui/`, `src/i18n/` | 화면과 그림, 두 언어의 문구 |
| `src/content/` | 예시 이야기 |
| `docs/` | [요구사항](docs/PRD.md) · [설계](docs/TRD.md) · [계획](docs/PLAN.md) · [변경 이력](docs/LOG.md) |
