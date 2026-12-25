import type { Card, Option, Text } from '../domain/card'
import type { SceneId } from '../ui/art/scenes'

export type Area = 'weather' | 'light' | 'water' | 'life'

export interface Topic {
  id: SceneId
  area: Area
  /** 그림의 대체 텍스트. 보이는 장면만 적고 이유는 적지 않는다. */
  alt: Text
  card: Card
}

const t = (ko: string, en: string): Text => ({ ko, en })
const next = (ko: string, en: string, replyKo: string, replyEn: string): Option => ({
  label: t(ko, en),
  act: 'next',
  reply: t(replyKo, replyEn),
})
const hint = (ko: string, en: string): Option => ({
  label: t(ko, en),
  act: 'hint',
  reply: t('그렇게 생각했구나. 단서를 하나 보자.', "So that's what you think. Let's look at one clue."),
})

export const AREAS: readonly Area[] = ['weather', 'light', 'water', 'life']

export const TOPICS: readonly Topic[] = [
  {
    id: 'winter-fountain',
    area: 'weather',
    alt: t('눈 쌓인 공원에 물이 나오지 않는 분수', 'A fountain with no water running in a snowy park'),
    card: {
      id: 'winter-fountain',
      title: t('겨울 분수는 왜 멈춰?', 'Why do fountains stop in winter?'),
      ask: t('왜 겨울에는 분수에서 물이 안 나와요?', "Why doesn't water come out of the fountain in winter?"),
      steps: [
        {
          q: t('그림 속 날씨가 어때 보여?', 'What does the weather look like in the picture?'),
          options: [
            next('추워 보여요', 'It looks cold', '그래, 추워 보이네.', 'Yes, it does look cold.'),
            next('눈이 와요', "It's snowing", '눈을 봤구나. 추운 날이네.', 'You spotted the snow. It is a cold day.'),
          ],
          hint: t('나무 위에 하얀 눈이 쌓였네.', 'There is white snow on the trees.'),
          bridge: t('눈 쌓인 추운 날이야.', 'It is a cold, snowy day.'),
        },
        {
          q: t('물이 아주 추운 곳에 오래 있으면 어떻게 될까?', 'What happens to water if it stays somewhere very cold for a long time?'),
          options: [
            next('얼음이 돼요', 'It turns into ice', '그래, 얼음이 되지.', 'Yes, it turns into ice.'),
            hint('그대로 물이에요', 'It stays water'),
          ],
          hint: t('냉동실 얼음 틀에 넣어 둔 물을 떠올려 봐.', 'Think about water in an ice tray in the freezer.'),
          bridge: t('충분히 추우면 물이 얼기도 해.', 'When it is cold enough, water can freeze.'),
        },
        {
          q: t('관 안에 얼음이 꽉 차면 물은 어떻게 될까?', 'If a pipe is packed full of ice, what happens to the water?'),
          options: [
            next('못 지나가요', "It can't get through", '얼음이 물길을 막았네.', 'The ice is blocking the way.'),
            hint('지나갈 것 같아요', 'I think it gets through'),
          ],
          hint: t('통로를 빈틈없이 막은 얼음은 단단해.', 'Ice that fills the whole pipe is hard and solid.'),
          bridge: t('얼음이 꽉 차면 물이 지나가기 어려워.', 'When ice fills the pipe, water can hardly get through.'),
        },
        {
          q: t('따뜻한 건물 안에 있는 분수도 겨울에 꼭 멈출까?', 'Does a fountain inside a warm building have to stop in winter too?'),
          options: [
            next('안 멈출 것 같아요', "I think it keeps going", '따뜻한 곳은 다르다고 생각했구나.', 'You think a warm place is different.'),
            hint('똑같이 멈춰요', 'It stops too'),
          ],
          hint: t('따뜻한 방에 둔 물컵을 떠올려 봐.', 'Think about a cup of water in a warm room.'),
          bridge: t('따뜻한 안에서는 물이 얼지 않아.', "Inside, where it's warm, water doesn't freeze."),
        },
      ],
      close: t(
        '아주 추우면 물이 얼어서 물이 다니는 관이 망가질 수 있어. 그래서 겨울에는 미리 분수를 꺼 두기도 해.',
        'When it is very cold, water can freeze and break the pipes it runs through. So people often turn fountains off for the winter.',
      ),
      check: t('다음에 분수를 보면 옆에 있는 안내판을 같이 보자.', 'Next time you see a fountain, look for the sign beside it together.'),
    },
  },
  {
    id: 'breath-fog',
    area: 'weather',
    alt: t('추운 바깥에서 숨을 내쉬는 새싹 친구와 불 켜진 집', 'A little sprout breathing out in the cold beside a warmly lit house'),
    card: {
      id: 'breath-fog',
      title: t('입김이 왜 보여?', 'Why can I see my breath?'),
      ask: t('왜 밖에 나오면 입에서 하얀 김이 나와요?', 'Why does white puff come out of my mouth outside?'),
      steps: [
        {
          q: t('집 안과 밖에서 뭐가 달라 보여?', 'What looks different inside the house and outside?'),
          options: [
            next('밖이 추워요', "It's cold outside", '그래, 밖은 추워 보이네.', 'Yes, it looks cold outside.'),
            next('밖에서 하얀 게 나와요', 'Something white comes out outside', '하얀 김을 봤구나.', 'You spotted the white puff.'),
          ],
          hint: t('밖에 있는 친구의 입 앞을 봐.', "Look in front of our friend's mouth outside."),
          bridge: t('추운 밖에서 하얀 김이 보이네.', 'We can see a white puff out in the cold.'),
        },
        {
          q: t('손바닥에 “하” 하고 불면 느낌이 어때?', 'How does it feel when you breathe “haaa” on your hand?'),
          options: [
            next('따뜻해요', 'Warm', '그래, 숨은 따뜻하지.', 'Yes, your breath is warm.'),
            next('축축해요', 'A bit damp', '숨 속의 물기를 느꼈구나.', 'You felt the water in your breath.'),
          ],
          hint: t('손을 입 가까이에 대고 천천히 불어 봐.', 'Hold your hand close to your mouth and breathe slowly.'),
          bridge: t('숨은 따뜻하고 물기가 들어 있어.', 'Breath is warm and has a little water in it.'),
        },
        {
          q: t('따뜻한 숨이 차가운 공기를 만나면 어떻게 될까?', 'What happens when warm breath meets cold air?'),
          options: [
            next('차가워져요', 'It gets cold', '숨이 식는다고 생각했구나.', 'You think the breath cools down.'),
            hint('계속 따뜻해요', 'It stays warm'),
          ],
          hint: t('따뜻한 국을 추운 곳에 두면 금방 식어.', 'Warm soup cools down fast in a cold place.'),
          bridge: t('따뜻한 숨은 찬 공기를 만나면 금방 식어.', 'Warm breath cools quickly in cold air.'),
        },
        {
          q: t('더운 여름날에도 입김이 잘 보일까?', 'Can you see your breath well on a hot summer day?'),
          options: [
            next('잘 안 보여요', 'Not really', '여름은 다르다고 생각했구나.', 'You think summer is different.'),
            hint('똑같이 보여요', 'Just the same'),
          ],
          hint: t('여름에는 공기도 따뜻해.', 'In summer the air is warm too.'),
          bridge: t('여름에는 숨이 많이 식지 않아서 잘 안 보여.', "In summer your breath doesn't cool much, so it is hard to see."),
        },
      ],
      close: t(
        '숨 속에는 눈에 안 보이는 물기가 있어. 추운 곳에서 식으면 아주 작은 물방울이 되어 하얗게 보여.',
        'Your breath has water in it that you cannot see. In the cold it turns into tiny drops, and they look white.',
      ),
      check: t('추운 날 밖에서 천천히 “하” 하고 불어 보자.', 'On a cold day, go outside together and slowly breathe “haaa”.'),
    },
  },
  {
    id: 'sunny-snow',
    area: 'weather',
    alt: t('한쪽에서 해가 비치는, 눈 덮인 지붕', 'A snowy roof with the sun shining on one side'),
    card: {
      id: 'sunny-snow',
      title: t('햇볕 쪽 눈은 왜 먼저 녹아?', 'Why does snow in the sun melt first?'),
      ask: t('왜 여기 눈은 없어지고 저기 눈은 남았어요?', 'Why is the snow gone here but not over there?'),
      steps: [
        {
          q: t('해가 어느 쪽을 비추고 있어?', 'Which side is the sun shining on?'),
          options: [
            next('눈이 적은 쪽이요', 'The side with less snow', '눈이 적은 쪽을 찾았네.', 'You found the side with less snow.'),
            next('해가 있는 쪽이요', 'The side near the sun', '해를 찾았구나.', 'You found the sun.'),
          ],
          hint: t('하늘에서 해를 먼저 찾아봐.', 'Find the sun in the sky first.'),
          bridge: t('한쪽에는 해가 비치고 한쪽은 그늘이야.', 'One side is in the sun and the other is in the shade.'),
        },
        {
          q: t('햇볕에 서 있으면 몸이 어떻게 느껴져?', 'How do you feel when you stand in the sun?'),
          options: [
            next('따뜻해요', 'Warm', '그래, 햇볕은 따뜻하지.', 'Yes, sunshine is warm.'),
            next('눈부셔요', 'It is bright', '햇빛이 많이 오는구나.', 'A lot of sunlight reaches you there.'),
          ],
          hint: t('햇볕 드는 창가에 앉았을 때를 떠올려 봐.', 'Think about sitting by a sunny window.'),
          bridge: t('햇볕이 닿으면 따뜻해져.', 'Things get warmer where the sun shines.'),
        },
        {
          q: t('눈이 따뜻해지면 무엇이 될까?', 'What does snow turn into when it warms up?'),
          options: [
            next('물이 돼요', 'Water', '그래, 녹아서 물이 되지.', 'Yes, it melts into water.'),
            hint('더 단단해져요', 'It gets harder'),
          ],
          hint: t('손에 올려놓은 눈을 떠올려 봐.', 'Think about snow sitting on your hand.'),
          bridge: t('눈은 따뜻해지면 녹아서 물이 돼.', 'When snow warms up, it melts into water.'),
        },
        {
          q: t('그늘에 있는 눈은 언제까지 남아 있을까?', 'How long will the snow in the shade stay?'),
          options: [
            next('더 오래요', 'Longer', '그늘 눈은 천천히 녹는다고 생각했구나.', 'You think shady snow melts more slowly.'),
            hint('똑같이 없어져요', 'It goes at the same time'),
          ],
          hint: t('그늘은 햇볕이 바로 닿지 않는 곳이야.', "The shade is where sunshine doesn't reach directly."),
          bridge: t('그늘은 덜 따뜻해서 눈이 더 오래 남기도 해.', 'The shade is cooler, so snow often stays longer.'),
        },
      ],
      close: t(
        '햇볕이 닿은 눈은 따뜻해져서 먼저 녹기 쉬워. 그늘에 있는 눈은 더 천천히 녹아.',
        'Snow in the sun gets warmer, so it often melts first. Snow in the shade melts more slowly.',
      ),
      check: t('눈 온 다음 날, 햇볕과 그늘의 눈을 비교해 보자.', 'The day after it snows, compare the snow in the sun and in the shade.'),
    },
  },
  {
    id: 'shadow',
    area: 'light',
    alt: t('낮은 해 앞에 선 새싹 친구와 공, 바닥의 그림자', 'A little sprout and a ball in low sunlight, with shadows on the ground'),
    card: {
      id: 'shadow',
      title: t('그림자가 왜 생겨?', 'Why do we have shadows?'),
      ask: t('왜 까만 게 나를 따라와요?', 'Why does a dark shape follow me?'),
      steps: [
        {
          q: t('빛이 어느 쪽에서 오고 있어?', 'Where is the light coming from?'),
          options: [
            next('해가 있는 쪽이요', 'From the sun', '해를 찾았네.', 'You found the sun.'),
            next('그림자 반대쪽이요', 'Opposite the shadow', '그림자의 반대쪽을 봤구나.', 'You looked opposite the shadow.'),
          ],
          hint: t('그림에서 가장 밝은 곳을 찾아봐.', 'Find the brightest spot in the picture.'),
          bridge: t('빛은 해가 있는 쪽에서 오고 있어.', 'The light is coming from the sun.'),
        },
        {
          q: t('그림자는 친구의 어느 쪽에 있어?', "Which side of our friend is the shadow on?"),
          options: [
            next('해의 반대쪽이요', 'Away from the sun', '빛이 오는 곳의 반대쪽이네.', 'It is on the side away from the light.'),
            next('발밑에 붙어 있어요', 'Stuck to the feet', '발에서 시작하는 걸 봤구나.', 'You saw that it starts at the feet.'),
          ],
          hint: t('해, 친구, 그림자를 차례로 손가락으로 짚어 봐.', 'Point to the sun, our friend, and the shadow in order.'),
          bridge: t('그림자는 빛이 오는 곳의 반대쪽에 있어.', 'The shadow is on the side away from the light.'),
        },
        {
          q: t('몸이 빛을 막으면 그 뒤는 어떻게 될까?', 'If your body blocks the light, what is it like behind you?'),
          options: [
            next('어두워져요', 'It gets darker', '빛이 덜 가는 자리를 찾았네.', 'You found the spot that gets less light.'),
            hint('똑같이 밝아요', 'Just as bright'),
          ],
          hint: t('손으로 불빛을 가렸을 때를 떠올려 봐.', 'Think about covering a lamp’s light with your hand.'),
          bridge: t('빛이 막힌 자리는 주변보다 어두워.', 'Where light is blocked, it is darker than the space around it.'),
        },
        {
          q: t('해가 아주 높이 뜨면 그림자는 어떻게 될까?', 'What happens to your shadow when the sun is very high?'),
          options: [
            next('짧아져요', 'It gets shorter', '짧아진다고 생각했구나.', 'You think it gets shorter.'),
            next('모양이 바뀌어요', 'It changes shape', '달라진다고 생각했구나.', 'You think it changes.'),
          ],
          hint: t('저녁때 길었던 그림자를 떠올려 봐.', 'Think of the long shadows in the evening.'),
          bridge: t('해가 높으면 그림자가 짧고, 낮으면 길어.', 'A high sun makes short shadows and a low sun makes long ones.'),
        },
      ],
      close: t(
        '몸이 빛을 막으면 그 뒤에 빛이 덜 닿는 어두운 자리가 생겨. 그게 그림자야. 네가 움직이면 그 자리도 같이 움직여.',
        'When your body blocks light, there is a darker spot behind you. That is your shadow. When you move, the spot moves too.',
      ),
      check: t('아침과 낮에 같은 자리에서 그림자 길이를 비교해 보자.', 'Stand in the same place in the morning and at midday, and compare your shadow.'),
    },
  },
  {
    id: 'mirror',
    area: 'light',
    alt: t('거울 앞에서 한 손을 든 새싹 친구', 'A little sprout raising one hand in front of a mirror'),
    card: {
      id: 'mirror',
      title: t('거울에 왜 내가 보여?', 'Why do I see myself in a mirror?'),
      ask: t('왜 거울 속에 내가 있어요?', 'Why am I inside the mirror?'),
      steps: [
        {
          q: t('손을 들면 거울 속은 어때?', 'When you raise a hand, what happens in the mirror?'),
          options: [
            next('똑같이 들어요', 'It raises one too', '같이 움직이는 걸 봤구나.', 'You saw it move with you.'),
            next('마주 보고 있어요', 'It faces me', '서로 마주 보네.', 'It is facing you.'),
          ],
          hint: t('그림에서 두 친구의 손을 봐.', 'Look at the hands of both friends in the picture.'),
          bridge: t('거울 속 모습도 같이 손을 들어.', 'The one in the mirror raises a hand too.'),
        },
        {
          q: t('불을 다 끄고 아주 깜깜하면 거울이 보일까?', 'If every light is off and it is totally dark, can you see the mirror?'),
          options: [
            next('안 보여요', 'No', '빛이 필요하다고 생각했구나.', 'You think we need light.'),
            hint('보여요', 'Yes'),
          ],
          hint: t('이불 속이 깜깜할 때를 떠올려 봐.', 'Think about how dark it is under a blanket.'),
          bridge: t('무언가를 보려면 빛이 있어야 해.', 'We need light to see things.'),
        },
        {
          q: t('공을 벽에 던지면 어떻게 돼?', 'What happens when you throw a ball at a wall?'),
          options: [
            next('튕겨서 돌아와요', 'It bounces back', '돌아온다고 생각했구나. 빛도 거울에서 튕겨.', 'It comes back. Light bounces off a mirror too.'),
            hint('벽에 붙어요', 'It sticks to the wall'),
          ],
          hint: t('통통 튀는 공을 떠올려 봐.', 'Think about a bouncy ball.'),
          bridge: t('공은 튕겨서 돌아와. 빛도 거울에서 튕겨.', 'A ball bounces back. Light bounces off a mirror too.'),
        },
        {
          q: t('나무 벽에는 왜 내 얼굴이 안 보일까?', "Why can't you see your face in a wooden wall?"),
          options: [
            next('울퉁불퉁해서요', "It's bumpy", '겉이 다르다고 생각했구나.', 'You think the surface is different.'),
            next('반짝이지 않아서요', "It isn't shiny", '반짝이는지를 봤구나.', 'You noticed whether it is shiny.'),
          ],
          hint: t('거울과 나무를 만졌을 때의 느낌을 떠올려 봐.', 'Think about how a mirror and wood feel to touch.'),
          bridge: t('나무 겉은 거칠어서 빛이 이리저리 흩어져.', 'Wood is rough, so light scatters in all directions.'),
        },
      ],
      close: t(
        '거울은 아주 매끈해서 네 몸에서 온 빛을 가지런히 되돌려 보내. 그 빛이 눈에 들어와서 네 모습이 보여.',
        'A mirror is very smooth, so it sends the light from you back in a neat way. That light reaches your eyes, and you see yourself.',
      ),
      check: t('숟가락 앞뒤에 얼굴이 어떻게 보이는지 같이 보자.', 'Look at your faces in the front and back of a spoon together.'),
    },
  },
  {
    id: 'echo',
    area: 'light',
    alt: t('큰 산을 향해 소리치는 새싹 친구', 'A little sprout calling out toward big mountains'),
    card: {
      id: 'echo',
      title: t('메아리는 왜 돌아와?', 'Why does an echo come back?'),
      ask: t('왜 산이 내 말을 따라 해요?', 'Why does the mountain copy what I say?'),
      steps: [
        {
          q: t('친구가 어디에 대고 소리치고 있어?', 'Where is our friend shouting?'),
          options: [
            next('큰 산이요', 'At the big mountains', '큰 산을 봤구나.', 'You spotted the big mountains.'),
            next('아주 넓은 곳이요', 'A big open place', '넓은 곳이라는 걸 봤구나.', 'You noticed how open it is.'),
          ],
          hint: t('친구가 바라보는 쪽을 따라가 봐.', 'Follow where our friend is looking.'),
          bridge: t('저 멀리 큰 산을 향해 소리치고 있어.', 'Our friend is shouting toward mountains far away.'),
        },
        {
          q: t('메아리는 언제 들렸어?', 'When do you hear an echo?'),
          options: [
            next('말하고 조금 뒤에요', 'A little after I shout', '조금 기다린 다음이구나.', 'After a short wait.'),
            hint('말하기 전에요', 'Before I shout'),
          ],
          hint: t('“야호!” 하고 나서 귀를 기울이는 모습을 떠올려 봐.', 'Imagine shouting “Hello!” and then listening.'),
          bridge: t('메아리는 소리치고 조금 뒤에 들려.', 'You hear an echo a moment after you shout.'),
        },
        {
          q: t('소리가 큰 산에 닿으면 어떻게 될까?', 'What happens when a sound reaches a big mountain?'),
          options: [
            next('튕겨서 돌아와요', 'It bounces back', '공처럼 돌아온다고 생각했구나.', 'You think it comes back like a ball.'),
            hint('거기서 없어져요', 'It vanishes there'),
          ],
          hint: t('벽에 던진 공을 떠올려 봐.', 'Think about a ball thrown at a wall.'),
          bridge: t('소리도 크고 단단한 곳에 닿으면 튕겨 나와.', 'Sound also bounces off big, hard things.'),
        },
        {
          q: t('이불이 가득한 작은 방에서도 메아리가 잘 들릴까?', 'Would you hear a good echo in a small room full of blankets?'),
          options: [
            next('안 들릴 것 같아요', "I don't think so", '폭신한 곳은 다르다고 생각했구나.', 'You think a soft place is different.'),
            hint('잘 들려요', 'Yes, a good one'),
          ],
          hint: t('공을 이불에 던지면 잘 튀지 않아.', "A ball thrown at a blanket doesn't bounce much."),
          bridge: t('폭신한 것은 소리를 많이 빨아들여.', 'Soft things soak up a lot of sound.'),
        },
      ],
      close: t(
        '네 목소리가 멀리 있는 산에 닿았다가 튕겨서 돌아온 거야. 갔다 오는 시간이 걸려서 조금 뒤에 들려.',
        'Your voice travels to the faraway mountain, bounces off, and comes back. The trip takes time, so you hear it a little later.',
      ),
      check: t('욕실과 방에서 손뼉 소리가 어떻게 다른지 들어 보자.', 'Clap in the bathroom and in a bedroom, and listen for the difference.'),
    },
  },
  {
    id: 'cup-drops',
    area: 'water',
    alt: t('탁자 위에 놓인 얼음 컵과 얼음 없는 컵', 'Two cups on a table, one with ice and one without'),
    card: {
      id: 'cup-drops',
      title: t('컵 겉에 왜 물방울이 맺혀?', 'Why do drops form on a cup?'),
      ask: t('왜 컵이 땀을 흘려요?', 'Why is the cup sweating?'),
      steps: [
        {
          q: t('어느 컵이 더 차가워 보여?', 'Which cup looks colder?'),
          options: [
            next('얼음 든 컵이요', 'The one with ice', '얼음을 찾았구나.', 'You found the ice.'),
            next('물방울 있는 컵이요', 'The one with drops', '물방울을 봤구나.', 'You spotted the drops.'),
          ],
          hint: t('컵 안에 무엇이 들어 있는지 봐.', 'Look at what is inside each cup.'),
          bridge: t('얼음이 든 컵이 더 차가워.', 'The cup with ice is colder.'),
        },
        {
          q: t('물방울은 컵의 어디에 있어?', 'Where are the drops on the cup?'),
          options: [
            next('컵 바깥이요', 'On the outside', '바깥에 붙어 있네.', 'They are on the outside.'),
            hint('컵 안이요', 'On the inside'),
          ],
          hint: t('컵을 잡으면 손이 젖는 자리를 떠올려 봐.', 'Think about which part makes your hand wet when you hold it.'),
          bridge: t('물방울은 컵 바깥에 맺혀 있어.', 'The drops are on the outside of the cup.'),
        },
        {
          q: t('컵이 새지 않았다면 바깥 물은 어디에서 왔을까?', "If the cup isn't leaking, where did the water outside come from?"),
          options: [
            next('공기에서요', 'From the air', '공기를 떠올렸구나.', 'You thought of the air.'),
            hint('컵 안에서 나왔어요', 'It came through the cup'),
          ],
          hint: t('욕실 거울이 뿌예질 때를 떠올려 봐. 공기에도 물기가 있어.', 'Think of a foggy bathroom mirror. Air has water in it too.'),
          bridge: t('공기 속에는 눈에 안 보이는 물기가 있어.', 'Air holds water that we cannot see.'),
        },
        {
          q: t('미지근한 물이 든 컵에도 물방울이 잘 맺힐까?', 'Would drops form on a cup of room-warm water?'),
          options: [
            next('안 맺혀요', 'No', '차가워야 한다고 생각했구나.', 'You think it has to be cold.'),
            hint('똑같이 맺혀요', 'Just the same'),
          ],
          hint: t('그림에서 얼음이 없는 컵의 겉을 다시 봐.', 'Look again at the outside of the cup without ice.'),
          bridge: t('컵이 차갑지 않으면 물방울이 잘 생기지 않아.', "If the cup isn't cold, drops hardly form."),
        },
      ],
      close: t(
        '공기 속에는 눈에 안 보이는 물기가 있어. 그 물기가 차가운 컵에 닿으면 식어서 작은 물방울이 돼.',
        'The air holds water we cannot see. When it touches a cold cup, it cools down and turns into little drops.',
      ),
      check: t('찬물 컵과 미지근한 물 컵을 나란히 두고 겉을 비교해 보자.', 'Put a cold cup and a room-warm cup side by side and compare the outsides.'),
    },
  },
  {
    id: 'wet-towel',
    area: 'water',
    alt: t('햇볕 아래 빨랫줄에 널린 수건', 'A towel hanging on a line in the sun'),
    card: {
      id: 'wet-towel',
      title: t('젖은 수건은 왜 말라?', 'Why does a wet towel dry?'),
      ask: t('수건에 있던 물은 어디로 갔어요?', 'Where did the water in the towel go?'),
      steps: [
        {
          q: t('수건에서 젖은 부분은 어떻게 보여?', 'What does the wet part of the towel look like?'),
          options: [
            next('색이 진해요', 'Darker', '색이 다른 걸 봤구나.', 'You noticed the color.'),
            next('무거워 보여요', 'Heavy', '축 늘어진 걸 봤구나.', 'You noticed it droop.'),
          ],
          hint: t('수건의 위와 아래 색을 비교해 봐.', 'Compare the color at the top and the bottom.'),
          bridge: t('젖은 곳은 색이 더 진해 보여.', 'The wet part looks darker.'),
        },
        {
          q: t('빨래를 어디에 널면 빨리 마를까?', 'Where would washing dry fastest?'),
          options: [
            next('햇볕 드는 곳이요', 'In the sun', '따뜻한 곳을 골랐네.', 'You chose a warm place.'),
            next('바람 부는 곳이요', 'In the wind', '바람을 떠올렸구나.', 'You thought of the wind.'),
          ],
          hint: t('그림에서 해와 바람을 찾아봐.', 'Look for the sun and the wind in the picture.'),
          bridge: t('햇볕과 바람이 있으면 더 빨리 말라.', 'Things dry faster with sun and wind.'),
        },
        {
          q: t('수건에 있던 물은 어디로 갔을까?', 'Where did the water in the towel go?'),
          options: [
            next('공기 속으로요', 'Into the air', '공기로 갔다고 생각했구나.', 'You think it went into the air.'),
            hint('그냥 없어졌어요', 'It just vanished'),
          ],
          hint: t('따뜻한 국에서 올라오는 김을 떠올려 봐.', 'Think about steam rising from warm soup.'),
          bridge: t('물은 아주 작아져서 공기 속으로 날아가.', 'Water drifts into the air in bits too small to see.'),
        },
        {
          q: t('비 오는 날에는 빨래가 어떻게 마를까?', 'How does washing dry on a rainy day?'),
          options: [
            next('천천히 말라요', 'Slowly', '더 오래 걸린다고 생각했구나.', 'You think it takes longer.'),
            hint('더 빨리 말라요', 'Faster'),
          ],
          hint: t('비 오는 날의 축축한 공기를 떠올려 봐.', 'Think about how damp the air feels when it rains.'),
          bridge: t('공기가 이미 축축하면 물이 천천히 날아가.', 'When the air is already damp, water leaves slowly.'),
        },
      ],
      close: t(
        '수건 속 물이 눈에 안 보일 만큼 작아져서 공기 속으로 날아간 거야. 따뜻하고 바람이 불면 더 빨리 날아가.',
        'The water in the towel went off into the air, in bits too small to see. Warmth and wind help it go faster.',
      ),
      check: t('손수건 두 장을 적셔 햇볕과 그늘에 널고 비교해 보자.', 'Wet two small cloths, hang one in the sun and one in the shade, and compare.'),
    },
  },
  {
    id: 'soap-hands',
    area: 'water',
    alt: t('세면대에서 비누 거품으로 손을 씻는 새싹 친구', 'A little sprout washing hands with soap bubbles at a sink'),
    card: {
      id: 'soap-hands',
      title: t('비누로 왜 손을 씻어?', 'Why do we wash hands with soap?'),
      ask: t('물로만 씻으면 안 돼요?', "Can't I just use water?"),
      steps: [
        {
          q: t('기름 묻은 접시를 만지면 느낌이 어때?', 'How does a greasy plate feel?'),
          options: [
            next('미끌미끌해요', 'Slippery', '미끄러운 걸 떠올렸구나.', 'You remembered how slippery it is.'),
            next('끈적해요', 'Sticky', '손에 남는 느낌이구나.', 'It stays on your fingers.'),
          ],
          hint: t('튀김이나 과자를 먹은 뒤 손가락을 떠올려 봐.', 'Think about your fingers after eating chips.'),
          bridge: t('기름은 손에 미끌미끌하게 남아.', 'Grease stays on your hands and feels slippery.'),
        },
        {
          q: t('기름 묻은 손을 물로만 씻으면 어떨까?', 'What if you wash greasy hands with only water?'),
          options: [
            next('아직 미끌거려요', 'Still slippery', '기름이 남는다고 생각했구나.', 'You think some grease stays.'),
            hint('다 깨끗해져요', 'All clean'),
          ],
          hint: t('국물 위에 동동 뜬 기름을 떠올려 봐.', 'Think of oil floating on top of soup.'),
          bridge: t('기름은 물과 잘 섞이지 않아.', "Oil and water don't mix well."),
        },
        {
          q: t('비누 거품을 문지르면 기름때는 어떻게 될까?', 'What happens to greasy dirt when you rub it with soap?'),
          options: [
            next('떨어져 나가요', 'It comes off', '때가 떨어진다고 생각했구나.', 'You think the dirt comes loose.'),
            hint('그대로 붙어 있어요', 'It stays put'),
          ],
          hint: t('설거지할 때 거품이 묻은 접시를 떠올려 봐.', 'Think of a plate covered in bubbles at washing-up time.'),
          bridge: t('비누는 기름때를 붙잡아 물에 떠내려가게 해.', 'Soap grabs greasy dirt so water can carry it away.'),
        },
        {
          q: t('손의 어디를 잊기 쉬울까?', 'Which part of your hands is easy to miss?'),
          options: [
            next('손가락 사이요', 'Between the fingers', '손가락 사이를 찾았네.', 'You found the spots between your fingers.'),
            next('손톱 밑이요', 'Under the nails', '손톱 밑을 찾았네.', 'You found the spots under your nails.'),
          ],
          hint: t('손을 쫙 펴고 천천히 살펴봐.', 'Spread your hand wide and look slowly.'),
          bridge: t('손가락 사이와 손톱 밑도 문질러야 해.', 'Rub between your fingers and under your nails too.'),
        },
      ],
      close: t(
        '비누는 물만으로 잘 안 떨어지는 기름때를 떼어 내. 때에 붙은 세균도 물에 함께 씻겨 내려가.',
        "Soap lifts off greasy dirt that water alone can't. Germs stuck to the dirt get washed away with it.",
      ),
      check: t('밥 먹기 전에 손가락 사이까지 같이 씻어 보자.', 'Before the next meal, wash together, even between your fingers.'),
    },
  },
  {
    id: 'seed-sprout',
    area: 'life',
    alt: t('흙 속의 씨앗과 뿌리, 흙 위로 나온 새싹', 'A seed and a root in the soil, and a shoot above the ground'),
    card: {
      id: 'seed-sprout',
      title: t('씨앗에서 왜 싹이 나?', 'Why does a seed sprout?'),
      ask: t('작은 씨앗이 어떻게 풀이 돼요?', 'How does a tiny seed become a plant?'),
      steps: [
        {
          q: t('씨앗이 어디부터 달라졌어?', 'Which part of the seed changed first?'),
          options: [
            next('뿌리가 나왔어요', 'A root came out', '아래로 나온 뿌리를 봤구나.', 'You spotted the root going down.'),
            next('초록 싹이 나왔어요', 'A green shoot came out', '위로 올라온 싹을 봤구나.', 'You spotted the shoot going up.'),
          ],
          hint: t('왼쪽 씨앗부터 차례로 짚어 봐.', 'Point to each one, starting on the left.'),
          bridge: t('뿌리가 나오고 그다음 싹이 올라왔어.', 'First a root came out, then a shoot went up.'),
        },
        {
          q: t('마른 씨앗이 깨어나려면 무엇이 필요할까?', 'What does a dry seed need to wake up?'),
          options: [
            next('물이요', 'Water', '물을 떠올렸구나.', 'You thought of water.'),
            next('따뜻한 곳이요', 'A warm place', '따뜻함을 떠올렸구나.', 'You thought of warmth.'),
          ],
          hint: t('화분에 씨앗을 심고 나서 무엇을 주는지 떠올려 봐.', 'Think about what we give a seed after planting it.'),
          bridge: t('물과 공기, 알맞은 따뜻함이 있으면 싹이 틀 수 있어.', 'With water, air, and the right warmth, a seed can sprout.'),
        },
        {
          q: t('잎이 나오기 전에는 무엇을 먹고 자랄까?', 'What does it live on before it has leaves?'),
          options: [
            next('씨앗 속 밥이요', 'Food inside the seed', '씨앗 안을 떠올렸구나.', 'You thought about what is inside the seed.'),
            hint('아무것도 안 먹어요', 'Nothing'),
          ],
          hint: t('통통한 콩 속에 무엇이 들어 있을지 상상해 봐.', 'Imagine what is packed inside a plump bean.'),
          bridge: t('씨앗 속에는 처음 자랄 때 쓸 양분이 들어 있어.', 'A seed carries food for its first days of growing.'),
        },
        {
          q: t('봉지 속 마른 씨앗은 왜 싹이 안 날까?', "Why don't dry seeds in a packet sprout?"),
          options: [
            next('물이 없어서요', 'There is no water', '물이 없다는 걸 찾았네.', 'You noticed there is no water.'),
            next('자고 있어서요', 'They are asleep', '쉬고 있는 것처럼 보이네.', 'It does look like they are resting.'),
          ],
          hint: t('심은 씨앗과 봉지 속 씨앗의 다른 점을 찾아봐.', 'Find what is different from a seed that was planted.'),
          bridge: t('물이 없으면 씨앗은 싹을 틔우지 않고 기다려.', 'Without water, a seed waits and does not sprout.'),
        },
      ],
      close: t(
        '씨앗 속에는 아기 식물과 처음 먹을 양분이 들어 있어. 물과 공기, 알맞은 따뜻함을 만나면 뿌리와 싹이 나와.',
        'Inside a seed is a baby plant with its first food. When it gets water, air, and the right warmth, a root and a shoot come out.',
      ),
      check: t('젖은 솜 위에 콩을 올리고 며칠 동안 같이 보자.', 'Put a bean on damp cotton and watch it together for a few days.'),
    },
  },
  {
    id: 'falling-leaves',
    area: 'life',
    alt: t('잎이 떨어지는 나무와 초록 잎이 가득한 나무', 'A tree dropping its leaves next to a tree full of green'),
    card: {
      id: 'falling-leaves',
      title: t('나뭇잎은 왜 떨어져?', 'Why do leaves fall?'),
      ask: t('나무가 왜 잎을 버려요?', 'Why does the tree throw away its leaves?'),
      steps: [
        {
          q: t('나무마다 잎이 다 떨어졌어?', 'Have all the trees lost their leaves?'),
          options: [
            next('하나만 떨어져요', 'Only one has', '두 나무가 다른 걸 봤구나.', 'You saw that the two trees are different.'),
            next('초록 나무도 있어요', 'One is still green', '초록 나무를 찾았네.', 'You found the green tree.'),
          ],
          hint: t('두 나무를 번갈아 봐.', 'Look at one tree, then the other.'),
          bridge: t('잎이 지는 나무도 있고 초록인 나무도 있어.', 'Some trees drop their leaves and some stay green.'),
        },
        {
          q: t('잎이 떨어지는 때는 날씨가 어떻게 바뀔 때야?', 'How is the weather changing when leaves fall?'),
          options: [
            next('추워져요', 'It gets colder', '추워지는 걸 떠올렸구나.', 'You remembered it getting colder.'),
            next('해가 빨리 져요', 'It gets dark earlier', '낮이 짧아지는 걸 알았구나.', 'You noticed the days getting shorter.'),
          ],
          hint: t('낙엽을 밟을 때 입었던 옷을 떠올려 봐.', 'Think of what you wear when you crunch through leaves.'),
          bridge: t('가을이 되면 추워지고 낮이 짧아져.', 'In autumn it gets colder and the days get shorter.'),
        },
        {
          q: t('겨울에 땅이 얼면 나무가 물을 마시기 쉬울까?', 'When the ground freezes in winter, is it easy for a tree to drink?'),
          options: [
            next('어려워요', 'It is hard', '물이 모자란다고 생각했구나.', 'You think water runs short.'),
            hint('쉬워요', 'It is easy'),
          ],
          hint: t('꽁꽁 언 땅과 얼음을 떠올려 봐.', 'Think of hard, frozen ground.'),
          bridge: t('땅이 얼면 뿌리로 물을 마시기 어려워.', 'When the ground is frozen, roots can hardly drink.'),
        },
        {
          q: t('소나무 잎은 넓은 잎과 뭐가 다를까?', 'How are pine needles different from wide leaves?'),
          options: [
            next('뾰족하고 가늘어요', 'Thin and pointy', '가느다란 모양을 떠올렸구나.', 'You thought of their thin shape.'),
            next('단단해요', 'Tough', '단단한 느낌을 떠올렸구나.', 'You remembered how tough they feel.'),
          ],
          hint: t('솔잎을 만졌을 때를 떠올려 봐.', 'Think of how a pine needle feels.'),
          bridge: t('솔잎은 가늘고 단단해서 물이 덜 날아가.', 'Pine needles are thin and tough, so they lose less water.'),
        },
      ],
      close: t(
        '넓은 잎으로는 물이 많이 날아가. 겨울에는 물을 마시기 어려워서 잎을 떨어뜨리고 쉬는 나무가 있어. 봄이 되면 새잎이 나와.',
        'Wide leaves let a lot of water escape. In winter water is hard to get, so some trees drop their leaves and rest. New leaves grow in spring.',
      ),
      check: t('산책하면서 잎이 진 나무와 초록 나무를 하나씩 찾아보자.', 'On a walk, find one bare tree and one green tree.'),
    },
  },
  {
    id: 'birds-fly',
    area: 'life',
    alt: t('하늘을 나는 새, 물속의 펭귄, 땅 위의 타조', 'A bird in the sky, a penguin in the water, and an ostrich on land'),
    card: {
      id: 'birds-fly',
      title: t('새는 다 날 수 있어?', 'Can all birds fly?'),
      ask: t('펭귄은 새인데 왜 못 날아요?', "Penguins are birds, so why can't they fly?"),
      steps: [
        {
          q: t('펭귄은 어디에서 빠르게 움직이고 있어?', 'Where is the penguin moving fast?'),
          options: [
            next('물속이요', 'In the water', '물속 펭귄을 찾았네.', 'You found the penguin in the water.'),
            next('헤엄치고 있어요', 'It is swimming', '헤엄치는 걸 봤구나.', 'You saw it swimming.'),
          ],
          hint: t('그림에서 파란 물을 찾아봐.', 'Find the blue water in the picture.'),
          bridge: t('펭귄은 물속에서 빠르게 헤엄쳐.', 'Penguins swim fast in the water.'),
        },
        {
          q: t('펭귄은 날개를 어떻게 쓰고 있어?', 'How is the penguin using its wings?'),
          options: [
            next('노처럼 저어요', 'Like paddles', '노를 떠올렸구나.', 'You thought of paddles.'),
            next('물을 밀어요', 'Pushing the water', '물을 미는 걸 봤구나.', 'You saw it push the water.'),
          ],
          hint: t('수영할 때 우리 팔을 떠올려 봐.', 'Think about your arms when you swim.'),
          bridge: t('펭귄은 날개로 물을 밀면서 나아가.', 'Penguins push the water with their wings to move.'),
        },
        {
          q: t('타조는 무엇으로 빨리 움직일까?', 'What does the ostrich use to go fast?'),
          options: [
            next('긴 다리요', 'Long legs', '긴 다리를 찾았네.', 'You found its long legs.'),
            hint('날개로 날아요', 'It flies with its wings'),
          ],
          hint: t('타조의 다리와 몸 크기를 봐.', "Look at the ostrich's legs and how big it is."),
          bridge: t('타조는 크고 무거워서 날지 않고 달려.', 'Ostriches are big and heavy, so they run instead of fly.'),
        },
        {
          q: t('날지 못하는데 왜 새라고 부를까?', "If they can't fly, why do we call them birds?"),
          options: [
            next('깃털이 있어서요', 'They have feathers', '깃털을 떠올렸구나.', 'You thought of feathers.'),
            next('부리가 있어서요', 'They have beaks', '부리를 떠올렸구나.', 'You thought of beaks.'),
          ],
          hint: t('세 새의 몸에서 똑같은 것을 찾아봐.', 'Find something all three birds have.'),
          bridge: t('새는 모두 깃털과 부리가 있어.', 'All birds have feathers and a beak.'),
        },
      ],
      close: t(
        '새라고 모두 나는 건 아니야. 펭귄은 날개로 헤엄치고 타조는 긴 다리로 달려. 새마다 잘 움직이는 방법이 달라.',
        'Not every bird flies. Penguins swim with their wings and ostriches run on long legs. Each bird has its own best way to move.',
      ),
      check: t('밖에서 만난 새가 걷는지 뛰는지 나는지 같이 보자.', 'Watch a bird outside together. Does it walk, hop, or fly?'),
    },
  },
]
