/* 검색으로 들어오는 길 (2026-12-19 사장님 "홍보할 수 있는 다른 모든 방법 동원해줘")
   node scripts/build-tarot-pages.mjs  →  tarot-card/*.html(메이저 22장 뜻) · hwagok-tarot.html(포르투나타로샵 안내) · sitemap.xml
   · 글은 여기 CARDS 만 고치고 다시 돌린다. 역방향은 쓰지 않는다(윤은채 상담사 방식) — 'care' 는 문제 자리에 나왔을 때.
   · 맨몸이 나오는 카드(crop)는 위쪽만 보인다. */
import fs from 'node:fs';
import { build2027, PATHS as P2027 } from './pages-2027.mjs';
const ROOT = new URL('../', import.meta.url), SITE = 'https://picolab.kr', TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const B = 'https://blog.naver.com/npltarot/';
const CARDS = [
['fool', '바보', 'The Fool', '계산 없이 떠나는 첫걸음', '작은 보따리를 든 사람이 하늘을 보며 절벽 끝을 걷고 있어요. 발밑보다 앞이 궁금한 표정이고, 흰 개 한 마리가 곁을 따라가요.', '아직 정해진 것이 없어서 무엇이든 될 수 있는 때예요. 준비가 덜 됐다는 불안과 새로 시작하는 설렘이 같이 있어요.', '가볍고 편한 만남이에요. 관계의 이름을 서둘러 정하기보다 같이 있을 때 즐거운지를 먼저 보세요.', '해 본 적 없는 일에 손을 뻗는 시기예요. 작게 먼저 해 보면 발밑의 절벽이 보여요.', '확인해야 할 것을 "어떻게든 되겠지" 하고 넘긴 곳이 없는지 살펴보세요.', 224091211999],
['magician', '마법사', 'The Magician', '가진 것을 꺼내 쓰는 힘', '한 손은 하늘로, 한 손은 땅으로 향한 사람이 있어요. 탁자에는 지팡이, 컵, 검, 동전이 놓여 있어요.', '필요한 재료가 이미 앞에 놓여 있어요. 생각만 하던 일을 손으로 옮기는 카드예요.', '먼저 말을 걸고 분위기를 만드는 쪽이에요. 표현하는 만큼 마음이 전해져요.', '제안, 발표, 새 일의 시작에 힘이 실려요. 가진 것을 하나의 결과로 묶어 보세요.', '말이 실제보다 앞서 나가고 있지 않은지, 재주만 믿고 마무리를 미루지 않는지 보세요.', 224092216308],
['high-priestess', '여사제(여교황)', 'The High Priestess', '말하지 않아도 알고 있는 마음', '검은 기둥과 흰 기둥 사이에 한 사람이 조용히 앉아 있어요. 두루마리를 들고 있지만 다 펼쳐 보이지는 않아요.', '답을 밖에서 구하기 전에 이미 느끼고 있는 것을 듣는 때예요. 서두르지 않고 지켜보는 힘이에요.', '좋아하는 마음이 있어도 겉으로 드러내지 않아요. 재촉하면 더 깊이 들어가 버려요.', '자료를 모으고 공부하기 좋은 시기예요. 아직 꺼내지 않은 정보가 있을 수 있어요.', '말하지 않은 것 때문에 오해가 생기지 않았는지, 혼자 짐작만 하고 있지 않은지 보세요.', 224092292367],
['empress', '여황제', 'The Empress', '품고 기르는 넉넉함', '잘 익은 밀밭 앞, 푹신한 의자에 편안하게 앉은 사람이 있어요. 별로 된 관을 쓰고 있어요.', '정성을 들인 것이 자라나는 때예요. 몰아붙이기보다 돌보는 힘이 결과를 만들어요.', '따뜻하게 챙겨 주는 관계예요. 편안함 속에서 마음이 깊어져요.', '아이디어를 천천히 키워 결실로 만드는 시기예요. 사람을 돌보는 일과도 잘 맞아요.', '챙기느라 정작 나를 돌보지 못하고 있지 않은지, 돌봄이 간섭이 되지 않았는지 보세요.', 224093166818],
['emperor', '황제', 'The Emperor', '지키기 위해 세우는 질서', '돌로 된 의자에 갑옷을 입은 사람이 앉아 있어요. 뒤로는 풀 한 포기 없는 바위산이 있어요.', '기준을 세우고 책임을 지는 카드예요. 흔들리는 상황에 뼈대를 만들어요.', '듬직하게 지켜 주려는 마음이에요. 다만 표현이 딱딱해서 차갑게 느껴질 수 있어요.', '계획, 규칙, 역할을 분명히 할 때 일이 풀려요. 책임 있는 자리와 이어지기도 해요.', '내 방식만 고집하고 있지 않은지, 무너질까 봐 더 단단하게 굴고 있지 않은지 보세요.', 224095799230],
['hierophant', '대사제(교황)', 'The Hierophant', '믿고 따르는 가르침', '두 기둥 사이에 앉은 사람이 손을 들어 축복하고, 앞에는 두 사람이 귀를 기울이고 있어요.', '먼저 걸어간 사람의 말에서 도움을 얻는 때예요. 기본과 절차를 지키는 힘이에요.', '진지하고 약속을 소중히 여기는 관계예요. 주변에 소개하거나 결혼을 이야기하는 흐름으로도 읽어요.', '배움, 자격, 시험, 조언과 이어져요. 혼자 풀기보다 물어보는 편이 빨라요.', '"원래 그런 거야"라는 말에 내 마음이 눌려 있지 않은지 보세요.', 224124500714],
['lovers', '연인', 'The Lovers', '마음이 향하는 선택', '천사가 두 사람을 내려다보고 있어요. 두 사람은 서로 다른 나무 앞에 서 있어요.', '끌림의 카드이면서 선택의 카드예요. 무엇을 고르느냐가 내가 어떤 사람인지를 말해 줘요.', '서로 마음이 통하는 관계예요. 겉모습보다 같은 방향을 보고 있는지가 오래가는 힘이 돼요.', '함께할 사람이나 길을 고르는 시기예요. 조건과 마음이 같은 쪽을 가리키는지 보세요.', '고르지 못하고 양쪽을 다 잡고 있지 않은지, 남이 좋다는 것을 고르려 하지 않는지 보세요.', 224124729992, 1],
['chariot', '전차', 'The Chariot', '방향을 정하고 나아가는 의지', '검은 스핑크스와 흰 스핑크스가 끄는 전차 위에 한 사람이 서 있어요. 고삐는 보이지 않아요.', '서로 다른 두 힘을 한 방향으로 모아 앞으로 가는 카드예요. 이끄는 것은 힘이 아니라 마음의 방향이에요.', '적극적으로 다가가는 흐름이에요. 속도가 다르면 상대가 따라오고 있는지 한번 돌아보세요.', '경쟁, 승부, 이동과 이어져요. 목표가 하나일 때 힘이 나요.', '어디로 가는지보다 빨리 가는 것에 매달려 있지 않은지 보세요.', 224126650375],
['strength', '힘', 'Strength', '부드럽게 다스리는 용기', '한 사람이 사자의 입을 맨손으로 어루만지고 있어요. 힘을 주는 손이 아니에요.', '억누르지 않고 달래는 힘이에요. 화, 두려움, 욕심을 없애는 대신 곁에 두고 길들여요.', '참을성 있게 기다려 주는 마음이에요. 상대의 거친 말 뒤에 있는 속마음을 봐 줘요.', '꾸준함이 실력을 이기는 시기예요. 어려운 사람이나 일을 차분하게 다룰 수 있어요.', '괜찮은 척 참기만 하고 있지 않은지, 스스로를 너무 몰아세우지 않는지 보세요.', 224126751238],
['hermit', '은둔자', 'The Hermit', '혼자 들여다보는 시간', '눈 덮인 산 위에서 한 노인이 등불을 들고 서 있어요. 등불은 발밑 한 걸음만 비춰요.', '잠시 멀어져서 내 안의 답을 찾는 때예요. 외로움이 아니라 나에게 쓰는 시간이에요.', '혼자 생각할 시간이 필요한 상태예요. 연락이 줄었다고 마음이 식었다는 뜻은 아니에요.', '연구, 공부, 혼자 집중하는 일이 잘돼요. 넓히기보다 깊이 파는 시기예요.', '도움을 청해야 할 때도 혼자 견디고 있지 않은지 보세요.', 224127995791],
['wheel-of-fortune', '운명의 수레바퀴', 'Wheel of Fortune', '돌고 도는 흐름', '커다란 바퀴가 구름 속에서 돌고, 네 모서리에는 사람과 독수리, 황소와 사자가 있어요.', '흐름이 바뀌는 때예요. 좋은 때도 힘든 때도 머물러 있지 않고 지나가요.', '뜻밖의 만남이나 관계의 변화가 생길 수 있어요. 멈춰 있던 사이가 다시 움직이기도 해요.', '기회가 예고 없이 와요. 미리 준비해 둔 만큼 잡을 수 있어요.', '내 힘으로 되지 않는 일에 너무 매달리고 있지 않은지 보세요.', 224128181600],
['justice', '정의', 'Justice', '치우치지 않고 따져 보기', '한 손에 칼, 한 손에 저울을 든 사람이 정면을 바라보고 있어요.', '감정을 잠깐 내려놓고 사실을 보는 카드예요. 한 일에 맞는 결과가 돌아와요.', '주고받는 마음의 무게를 재는 때예요. 한쪽만 애쓰고 있다면 이야기할 시점이에요.', '계약, 평가, 법과 관련된 일로 읽어요. 문서를 꼼꼼히 보세요.', '옳고 그름을 따지느라 마음을 놓치지 않았는지, 나에게만 엄격하지 않은지 보세요.', 224128243601],
['hanged-man', '매달린 사람', 'The Hanged Man', '멈춰서 거꾸로 보기', '한 사람이 나무에 거꾸로 매달려 있는데 표정이 편안해요. 머리 둘레에는 빛이 있어요.', '움직이지 못하는 시간이 아니라 다르게 보는 시간이에요. 뒤집어 보면 안 보이던 것이 보여요.', '기다림이 필요한 관계예요. 내가 양보하고 있는 이유를 스스로 알고 있는지가 중요해요.', '진행이 더디지만 방향을 다시 잡기 좋은 때예요. 방법을 바꿔 보세요.', '보상 없는 희생을 계속하고 있지 않은지, 결정을 미루고 있지 않은지 보세요.', 224129364236],
['death', '죽음', 'Death', '끝내고 새로 시작하기', '갑옷을 입은 해골이 흰 말을 타고 지나가요. 멀리 두 탑 사이로 해가 떠 있어요.', '몸의 죽음이 아니라 한 시기의 마무리를 말해요. 끝이 있어야 다음이 들어올 자리가 생겨요.', '예전 방식의 관계가 끝나는 때예요. 헤어짐일 수도 있고, 같은 두 사람이 새롭게 만나는 일일 수도 있어요.', '이직, 정리, 역할의 변화와 이어져요. 남은 것보다 비운 자리를 보세요.', '이미 끝난 것을 붙잡고 있지 않은지 보세요.', 224129514965],
['temperance', '절제', 'Temperance', '천천히 섞어 맞추기', '날개 달린 천사가 두 컵 사이로 물을 옮겨 담고 있어요. 한 발은 물에, 한 발은 땅에 있어요.', '서로 다른 것을 알맞게 섞는 카드예요. 조금씩 맞춰 가며 나만의 비율을 찾아요.', '서로의 속도를 맞춰 가는 관계예요. 자극은 적어도 편안하게 깊어져요.', '조율, 협업, 꾸준한 관리가 힘을 내요. 하루에 조금씩이 멀리 가요.', '맞추느라 내 마음을 누르기만 하고 있지 않은지 보세요.', 224284446269],
['devil', '악마', 'The Devil', '놓지 못하는 집착', '커다란 뿔을 가진 존재 아래 두 사람이 사슬에 묶여 있어요. 사슬은 느슨해서 벗을 수 있을 정도예요.', '나를 묶고 있는 것이 무엇인지 보여 줘요. 좋지 않은 줄 알면서도 돌아가게 되는 마음이에요.', '강하게 끌리지만 편하지 않은 관계일 수 있어요. 사랑인지 익숙함인지 나눠서 보세요.', '돈이나 조건에 매여 움직이지 못하는 상황으로 읽어요. 사슬의 길이를 재 보세요.', '스스로 벗을 수 있는 것을 "어쩔 수 없다"고 말하고 있지 않은지 보세요.', 224290526193, 1],
['tower', '탑', 'The Tower', '갑자기 무너지며 드러나는 진실', '번개를 맞은 탑에서 왕관이 떨어지고 불꽃이 튀어요.', '더 버틸 수 없던 것이 드러나는 때예요. 놀랍지만, 무엇이 튼튼하고 무엇이 아니었는지 알게 돼요.', '숨겨 온 문제가 한꺼번에 나올 수 있어요. 피하지 않고 이야기하면 바닥부터 다시 세울 수 있어요.', '갑작스러운 변경이나 중단과 이어져요. 중요한 것부터 따로 챙겨 두세요.', '금이 간 것을 알면서도 못 본 척하고 있지 않은지 보세요.', 224297110463],
['star', '별', 'The Star', '다시 찾은 희망', '밤하늘에 큰 별 하나와 작은 별 일곱 개가 떠 있고, 물가에서 물을 따르는 사람이 있어요.', '힘든 일을 지나온 뒤 천천히 회복하는 카드예요. 멀리 있어도 방향을 알려 주는 빛이에요.', '상처가 아물고 다시 마음을 여는 때예요. 서두르지 않는 다정함이 어울려요.', '바로 결과가 나오지는 않아도 길은 맞아요. 하고 싶던 일을 다시 꺼내 보세요.', '바라기만 하고 움직이지 않는지, 기대가 너무 멀리 있지 않은지 보세요.', 224304115778, 1],
['moon', '달', 'The Moon', '보이지 않아서 커지는 불안', '눈을 감은 얼굴의 달 아래 개와 늑대가 고개를 들고, 물에서 가재가 올라오고 있어요.', '아직 다 드러나지 않은 때예요. 모르는 부분을 상상이 채우면서 걱정이 커져요.', '상대의 마음을 짐작하느라 지치기 쉬워요. 짐작한 것과 확인한 것을 나눠 보세요.', '정보가 덜 나온 상태예요. 큰 결정은 조금 더 보이고 난 뒤가 좋아요.', '혼자 키운 걱정이 일을 어렵게 만들고 있지 않은지 보세요.', null],
['sun', '태양', 'The Sun', '환하게 드러난 기쁨', '두 눈을 뜬 해가 정면을 보고, 담장 너머로 해바라기가 피어 있어요.', '감춰진 것이 드러나 마음이 가벼워지는 때예요. 좋을 때는 좋아해도 된다고 말해 줘요.', '솔직한 표현이 잘 통해요. 같이 있으면 편하고 웃을 일이 많은 관계예요.', '노력이 눈에 보이는 결과로 나타나요. 자신 있게 보여 줘도 좋아요.', '괜찮은 척 밝은 모습만 보이고 있지 않은지 보세요.', null, 1],
['judgement', '심판', 'Judgement', '다시 일어나라는 부름', '구름 위에서 천사가 나팔을 불고, 사람들이 일어나 두 팔을 벌려요.', '벌을 주는 카드가 아니라 부르는 카드예요. 미뤄 둔 마음의 답을 듣게 돼요.', '끊겼던 인연이 다시 떠오를 수 있어요. 다시 만난다면 무엇을 다르게 할지 먼저 생각해 보세요.', '평가, 발표, 다시 도전하는 일과 이어져요. 지난 경험이 쓸모를 찾아요.', '지난 실수로 스스로를 계속 탓하고 있지 않은지 보세요.', null, 1],
['world', '세계', 'The World', '한 바퀴를 마친 완성', '월계수 화환 둘레로 사람과 독수리, 황소와 사자가 네 모서리를 지키고 있어요.', '오래 해 온 일이 매듭지어지는 때예요. 끝이면서 더 넓은 곳으로 나가는 시작이에요.', '서로를 있는 모습으로 받아들이는 관계예요. 한 단계를 마치고 다음을 약속하기도 해요.', '마무리, 졸업, 해외나 넓은 무대와 이어져요. 끝까지 해낸 것을 스스로 알아주세요.', '거의 다 왔는데 끝맺지 못한 일이 있는지 보세요.', null, 1],
].map(([slug, ko, en, line, see, mean, love, work, care, blog, crop], n) => ({ n, slug, ko, en, line, see, mean, love, work, care, blog, crop }));
// 새 글이 블로그에 올라가면 번호를 채운다: node scripts/build-tarot-pages.mjs 가 공개 목록에서 '18번. 달' 꼴 제목을 찾는다
try {
  const t = await fetch('https://blog.naver.com/PostTitleListAsync.naver?blogId=npltarot&viewdate=&currentPage=1&categoryNo=0&parentCategoryNo=0&countPerPage=30', { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) }).then(r => r.text());
  for (const a of JSON.parse(t.replace(/\\'/g, "'")).postList) { const m = decodeURIComponent(a.title.replace(/\+/g, ' ')).match(/^(\d+)번\. ?(\S+)/); const c = m && CARDS[+m[1]]; if (c && !c.blog && m[2] === c.ko) c.blog = a.logNo; }
} catch (e) { console.log('블로그 목록 못 읽음(건너뜀)', e.message); }

const css = `body{margin:0;background:#f4ede0;color:#241a10;font-family:'Pretendard Variable',Pretendard,-apple-system,sans-serif;line-height:1.75;font-size:16px;word-break:keep-all}
main{max-width:640px;margin:0 auto;padding:20px 20px 60px}nav{max-width:640px;margin:0 auto;padding:16px 20px 0;font-size:14px}a{color:#8a2a1c}
h1{font-size:27px;line-height:1.35;margin:8px 0 4px}h2{font-size:19px;margin:30px 0 6px}.lead{color:#6b5a44;margin:0 0 20px}p{margin:0 0 10px}
.card{display:block;width:220px;margin:0 auto 22px;border-radius:10px;border:1px solid rgba(36,26,16,.2)}.crop{height:176px;object-fit:cover;object-position:top}
.cta{display:block;text-align:center;margin:26px 0 8px;padding:14px;border-radius:12px;text-decoration:none;font-weight:700;background:rgba(138,42,28,.07);border:1px solid rgba(138,42,28,.42)}
.pn{display:flex;justify-content:space-between;gap:12px;margin:26px 0;border-top:1px solid rgba(36,26,16,.15);padding-top:16px;font-size:15px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:18px 12px;margin:22px 0;padding:0;list-style:none}.grid a{text-decoration:none;color:#241a10;font-size:15px;line-height:1.45;display:block}.grid img{width:100%;height:118px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid rgba(36,26,16,.18);display:block;margin-bottom:6px}.grid small{color:#6b5a44;font-size:13px}
footer{border-top:1px solid rgba(36,26,16,.15);margin-top:34px;padding-top:16px;font-size:14px;color:#6b5a44}dl{margin:0}dt{font-weight:700;margin-top:10px}dd{margin:0}`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const page = ({ path, title, desc, img, ld, body }) => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${path}">${img ? `<meta property="og:image" content="${SITE}${img}">` : ''}
<meta name="theme-color" content="#f4ede0"><link rel="icon" href="/img/icon-512.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css"><style>${css}</style><link rel="stylesheet" href="/pico-calm.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}<script src="/analytics.js" defer></script></head><body>${body}</body></html>\n`;
// 다른 화면으로 가는 길 (2027-01-02) — 이름 점수·사주 등은 다른 화면에서 이어지는 연결이 없어 검색 로봇이 찾지 못했다
const MORE = [['saju', '사주'], ['gunghap2', '궁합'], ['name-score', '이름 점수'], ['astro', '서양 점성술'], ['vedic', '베딕 점성술'], ['ziwei', '자미두수'], ['qimen', '기문둔갑'], ['saju-chat', '사주 이어서 묻기']].map(([p, n]) => `<a style="white-space:nowrap" href="/${p}.html">${n}</a>`).concat('<a style="white-space:nowrap" href="/2027/">2027 띠별 운세</a>', '<a style="white-space:nowrap" href="/tarot-card/">타로카드 뜻</a>').join(' · ');
const SHOP = `<footer>직접 만나 상담받고 싶으시면 화곡역 1번 출구 앞 <a href="/hwagok-tarot.html">포르투나타로샵</a>에서 타로와 사주 상담을 하고 있어요.<p style="margin:16px 0 0;font-size:16px;line-height:2.1"><b>다른 운세도 보기</b><br>${MORE}</p></footer>`;
const out = (p, s) => fs.writeFileSync(new URL('.' + p, ROOT), s);
const pic = c => `/img/tarot/m${String(c.n).padStart(2, '0')}.webp`;
const link = c => c ? `<a href="/tarot-card/${c.slug}.html">${c.n}번 ${c.ko}</a>` : '<span></span>';

fs.mkdirSync(new URL('tarot-card/', ROOT), { recursive: true });
for (const c of CARDS) {
  const path = `/tarot-card/${c.slug}.html`;
  out(path, page({ path, img: pic(c), title: `${c.ko} 타로카드 의미 (${c.en}) · ${c.n}번 메이저카드`, desc: `${c.n}번 ${c.ko} 카드는 '${c.line}'을 뜻해요. 그림 설명, 연애와 일에서의 해석, 문제 자리에 나왔을 때 살펴볼 것을 정리했어요.`,
    ld: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['타로카드 의미', '/tarot-card/'], [c.ko, path]].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) },
    body: `<nav><a href="/">피코랩</a> · <a href="/tarot-card/">타로카드 의미</a></nav><main><h1>${c.n}번 ${c.ko} 카드 의미</h1><p class="lead">${c.en} · ${c.line}</p>
<img class="card${c.crop ? ' crop' : ''}" src="${pic(c)}" alt="${c.ko} 타로카드 (${c.en})" width="220">
<h2>그림</h2><p>${c.see}</p><h2>뜻</h2><p>${c.mean}</p><h2>연애</h2><p>${c.love}</p><h2>일과 돈</h2><p>${c.work}</p><h2>문제 자리에 나왔을 때</h2><p>${c.care}</p>
${c.blog ? `<p>더 긴 이야기는 <a href="${B}${c.blog}">블로그 글</a>에서 읽어 보세요.</p>` : ''}<a class="cta" href="/tarot.html">지금 타로 카드 뽑아 보기</a>
<div class="pn">${link(CARDS[c.n - 1])}${link(CARDS[c.n + 1])}</div>${SHOP}</main>` }));
}
out('/tarot-card/index.html', page({ path: '/tarot-card/', img: pic(CARDS[0]), title: '타로카드 의미 · 메이저카드 22장 뜻 정리', desc: '0번 바보부터 21번 세계까지 타로 메이저카드 22장의 뜻을 그림, 연애, 일로 나눠 쉽게 정리했어요.',
  ld: { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: CARDS.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.ko, url: `${SITE}/tarot-card/${c.slug}.html` })) },
  body: `<nav><a href="/">피코랩</a></nav><main><h1>타로 메이저카드 22장 의미</h1><p class="lead">카드를 누르면 그림 설명과 연애, 일에서의 뜻을 볼 수 있어요.</p><ul class="grid">${CARDS.map(c => `<li><a href="/tarot-card/${c.slug}.html"><img src="${pic(c)}" alt="${c.ko} 타로카드" loading="lazy">${c.n} ${c.ko}<br><small>${c.line}</small></a></li>`).join('')}</ul>
<h2>22장을 쉽게 기억하는 방법</h2><p>바보가 길을 떠나 여러 사람을 만나고, 무너지고, 다시 일어나 한 바퀴를 도는 이야기로 이어 보세요. 1~7번은 세상 속에서 나를 세우는 시기, 8~14번은 안으로 들어가 나를 알아 가는 시기, 15~21번은 무너짐을 지나 나를 넓혀 가는 시기예요.</p>
<h2>역방향은 보지 않아요</h2><p>카드 한 장에는 밝은 면과 어두운 면이 같이 들어 있어요. 포르투나는 카드가 뒤집혔는지 대신 질문과 놓인 자리를 보고 읽어요.</p><a class="cta" href="/tarot.html">지금 타로 카드 뽑아 보기</a>${SHOP}</main>` }));

const BOOK = 'https://shop.picolab.kr/r/bwaghw7s';
out('/hwagok-tarot.html', page({ path: '/hwagok-tarot.html', img: '/img/tarot/m02.webp', title: '화곡역 타로 · 포르투나타로샵 (강서구 타로 사주 상담)', desc: '5호선 화곡역 1번 출구 앞 포르투나타로샵. 윤은채 상담사가 타로, 사주, 심리상담을 직접 해요. 찾아오는 길, 주차, 예약 방법을 안내해 드려요.',
  ld: { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: '포르투나타로샵', url: SITE + '/hwagok-tarot.html', image: SITE + '/img/tarot/m02.webp', telephone: '0507-1363-7251', address: { '@type': 'PostalAddress', addressCountry: 'KR', addressRegion: '서울특별시', addressLocality: '강서구', streetAddress: '강서로 174 더챔버 지하2층 B206호' }, sameAs: ['https://blog.naver.com/npltarot', 'https://pf.kakao.com/_krjxjn'] },
  body: `<nav><a href="/">피코랩</a></nav><main><h1>화곡역 포르투나타로샵</h1><p class="lead">5호선 화곡역 1번 출구 앞 · 타로, 사주, 심리상담</p><img class="card" src="/img/tarot/m02.webp" alt="여사제 타로카드" width="220">
<p>요즘 마음에 걸리는 일을 카드로 함께 들여다보는 곳이에요. 질문을 정리해서 오지 않으셔도 괜찮아요. "이것 때문에 잠이 안 와요" 한마디면 충분해요.</p>
<h2>상담</h2><dl><dt>타로</dt><dd>궁금한 주제를 정해 카드로 봐요. 청소년 타로도 따로 있어요.</dd><dt>사주</dt><dd>태어난 때로 삶의 흐름을 봐요.</dd><dt>심리상담 · 가족심리상담</dt><dd>마음에 걸리는 이야기와 가족 사이의 고민을 함께 풀어 봐요.</dd></dl>
<h2>상담사</h2><p>윤은채 상담사가 직접 상담해요. 상담 경력 10년이고 심리분석사, 가족심리상담사, 타로심리상담사, 사주명리 1급, 작명 1급 자격이 있어요.</p>
<h2>찾아오시는 길</h2><p>서울 강서구 강서로 174, 더챔버 지하 2층 B206호<br>5호선 화곡역 1번 출구 앞이고 지하철과 이어져 있어요.<br>주차는 건물 뒤쪽 지하주차장 입구로 들어오세요. 무료예요.</p>
<h2>예약</h2><p>상담 시간과 비용은 예약 화면에서 보실 수 있어요.<br>전화 <a href="tel:0507-1363-7251">0507-1363-7251</a></p><a class="cta" href="${BOOK}">예약하기</a><p><a href="/tarot-card/">타로카드 22장 의미 보기</a> · <a href="https://blog.naver.com/npltarot">블로그</a></p></main>` }));

build2027({ page, out, SITE, SHOP, fs, ROOT });
const PAGES = ['/', ...P2027, '/saju.html', '/astro.html', '/vedic.html', '/ziwei.html', '/qimen.html', '/tarot.html', '/gunghap2.html', '/name-score.html', '/score.html', '/ai-call.html', '/full-report.html', '/crew.html', '/me.html', '/saju-chat.html', '/hwagok-tarot.html', '/tarot-card/', ...CARDS.map(c => `/tarot-card/${c.slug}.html`)];
out('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
out('/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /preview/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`카드 ${CARDS.length} · 블로그 연결 ${CARDS.filter(c => c.blog).length} · 사이트맵 ${PAGES.length}`);
