/* AI 통화 공개 스위치 (2026-12-21) — index.html · talk.html · ai-call.html 이 같이 읽는다.
   open:    true 면 손님에게 열린다(첫 화면 카드가 뜨고 시험 열쇠 없이 통화 가능). false 면 ?k=열쇠 가 있을 때만.
   eunchae: 윤은채 상담사 본인 동의를 받은 뒤에만 true. 이때 워커 src/index.js 의 EUNCHAE_OPEN 도 같이 true 로. */
window.AICALL = { open: false, eunchae: false };
