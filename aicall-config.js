/* AI 통화 공개 스위치 (2026-12-21) — index.html · talk.html · ai-call.html 이 같이 읽는다.
   open:    true 면 손님에게 열린다(첫 화면 카드가 뜨고 시험 열쇠 없이 통화 가능). false 면 ?k=열쇠 가 있을 때만.
   eunchae: 2026-12-21 본인 동의 받음(사장님 확인). 내려 달라고 하면 false 로. 이때 워커 src/index.js 의 EUNCHAE_OPEN 도 같이 바꾼다. */
window.AICALL = { open: true, eunchae: true };
