/* AI 통화 공개 스위치 + 상담사 소개 (2026-12-21) — index.html · consult.html · talk.html · ai-call.html 이 같이 읽는다. 고치면 네 곳의 ?v= 숫자도 올린다.
   open:    true 면 손님에게 열린다(첫 화면 카드가 뜨고 시험 열쇠 없이 통화 가능). false 면 ?k=열쇠 가 있을 때만.
   eunchae: 2026-12-21 본인 동의 받음(사장님 확인). 내려 달라고 하면 false 로. 이때 워커 src/index.js 의 EUNCHAE_OPEN 도 같이 바꾸고 img/cast/eunchae.mp3 도 지운다. */
window.AICALL = { open: true, eunchae: true };
/* 상담사 여섯 명 — 그림 img/cast/<id>.webp(4:5) · <id>_f.webp(얼굴) · <id>.png(정사각, 홍보용), 인사 목소리 <id>.mp3(미리 만들어 둔 것이라 들어도 한도가 줄지 않는다).
   그림은 캔바 "피코랩 AI 상담사 캐릭터 6명"(DAHeWOf4dtQ). 윤은채는 실제 얼굴이 아니라 지어낸 캐릭터.
   성격은 fortuna-silk lib/ai-call.js PERSONAS 와 맞춘다. 포르투나 글에는 '사주'라는 말을 쓰지 않는다.
   field = 전문 분야(12-22). 실제 자료·규칙은 fortuna-silk lib/ai-call-fields.js 의 PERSONA_FIELD — 바꾸면 양쪽을 같이. */
window.CAST = [
  { id: 'eunchae', name: 'AI 윤은채', short: 'AI 윤은채', kind: '사주', field: '인생 흐름', line: '좋은 말만 하지는 않아요',
    who: '윤은채 상담사의 목소리와 상담 방식으로 만든 AI예요. 올해와 내년을 점수로 견줘 주고, 안 좋으면 어떻게 하면 되는지까지 말해요.', when: '앞으로 십 년이 궁금할 때' },
  { id: 'halmae', name: '숙희 할매', short: '숙희 할매', kind: '사주', field: '결혼·가족', line: '밥은 먹고 다니냐',
    who: '시장통에서 오래 사주를 봐 온 정 많은 할머니예요. 구수한 반말로 다독이다가도 할 말은 딱 부러지게 해요.', when: '부부·자녀·부모 일로 속상할 때' },
  { id: 'fortuna', name: '포르투나 여신', short: '포르투나', kind: '타로', field: '연애·속마음', line: '카드는 그대가 뽑아요',
    who: '운명의 여신이자 타로 상담사예요. 화면에 놓인 일곱 장 중에 세 장을 직접 고르면 그 카드로 풀어 줘요.', when: '그 사람 마음이 궁금할 때' },
  { id: 'dosa', name: '지리산 청운 도사', short: '청운 도사', kind: '사주', field: '사업·돈', line: '허허, 어서 오게',
    who: '지리산에서 오래 수련한 노도사예요. 느긋한 옛말투로 산과 물에 빗대어 천천히 풀어 줘요.', when: '개업·계약·동업을 앞두고 있을 때' },
  { id: 'dongja', name: '애기동자 복동이', short: '복동이', kind: '사주', field: '무엇이든', line: '내가 콕 집어 말해 줄게!',
    who: '일곱 살 꼬마 동자예요. 귀여운 반말로 빙빙 돌리지 않고 짧게 말해요.', when: '답만 빨리 듣고 싶을 때' },
  { id: 'apprentice', name: '견습 도사 별이', short: '별이', kind: '사주', field: '취업·이직·시험', line: '배운 대로 꼼꼼히 봐요',
    who: '청운 도사 밑에서 수련하는 20대 견습생이에요. 밝은 존댓말로 하나씩 또박또박 짚어 줘요.', when: '원서·면접·시험을 앞두고 있을 때' }
];
