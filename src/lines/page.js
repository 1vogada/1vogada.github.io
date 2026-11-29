// What the page itself says: the greeting's words (legacy hellos), the omikuji slips (legacy FORTUNES), the fog toast, the
// easter eggs, and the search box when you feed it something (search.gulp, search.spit, toast.scrap; page/feed.js).
// Imported by lines/phrasebook.js so it loads with the other lines modules (main.js imports the six stubs only).
// Generated once from the old scripts; tests/unit/lines.snapshot.json pins every list (edit, UPDATE_SNAPSHOT=1, review the diff).
// Keep each array's contents and order exactly: line() draws by index, and the array itself is the picker's memory key.
// lang: one tag per line ('en' | 'bg' | 'ja', by script: Cyrillic = bg, kana/kanji = ja, else en), or one string for all.
import { defineLines } from '../core/lines.js';

// typed one after another, always English, then Bulgarian, then Japanese (page/greeting.js; reduced motion: [0] only)
defineLines('greeting.hello', ['Hi there.', 'Здравей.', 'こんにちは。', 'Welcome.', 'Добре дошли.', 'ようこそ。'], {
  who: 'greeting',
  lang: ['en', 'bg', 'ja', 'en', 'bg', 'ja'],
});

// the omikuji: [kanji, name, text or [[Japanese, English], ...], weight]. Not picked with line(): scenes/fortune draws by weight.
// A slip is a record, not a line: langOf() tags it 'en' (every slip carries its English). In English-only mode scenes/fortune
// shows only the English parts, as legacy lang.js did (name: the part after ' · ' that is English; 末吉: the English, no tooltip).
defineLines('fortune.slip', [
  ['大吉', 'Great blessing · Голям късмет', 'The fog parts just for you today.', 3],
  ['中吉', 'Middle blessing · Среден късмет', 'Something you build today will compile on the first try.', 3],
  ['小吉', 'Small blessing · Малък късмет', 'A small bug will flee before you.', 3],
  ['吉', 'Blessing · Късмет', 'The katana is on your side. Mostly.', 3],
  ['末吉', 'Future blessing · Бъдещ късмет', [
    ['霧の中で、自分の形を忘れていく', 'In the fog I am forgetting my own shape'],
    ['割れた鏡の向こうで、知らない顔が笑う', 'Beyond the broken mirror, a face I do not know is smiling'],
    ['崩れていく僕を、誰か見つけて', 'Someone, find me while I crumble'],
    ['止まった時計の中で、まだ息をしている', 'Inside a stopped clock, I am still breathing'],
    ['霧が晴れたら、僕はまだここにいるかな', 'When the fog lifts, will I still be here?'],
    ['色のない世界で、赤だけが痛い', 'In a world without colour, only the red hurts'],
    ['名前を呼ばれても、返事ができない', 'They call my name and I cannot answer'],
  ], 2],
  ['凶', 'Curse · Лош късмет', 'Tie this slip to a tree and draw again.', 1],
], { who: 'fortune', lang: 'en' });

// toast: a one-line list (page/kiri.js, the kiri / мъгла flood). Tagged ja by script; English-only drops the non-English parts
defineLines('toast.fog', ['霧が出た · Мъгла падна · The fog rolls in'], { who: 'toast', lang: 'ja' });

// ---- easter eggs ----
// the tab title while you are on another tab: the hand keeps talking to you up there (page/away.js; each list is taken in turn,
// no random draw). It starts by calling you back (page.away), gets bored after TUNE.away.TIERS_MS[1], starts messing with your
// page after [2], and after [3] it is just dramatic. Every TUNE.away.CALL_EVERY-th line it calls you back again.
defineLines('page.away', ['come back…', 'where did you go?', 'psst. come back', 'the hand misses you', 'come back… 手',
  'hey. HEY.', 'psst. over here', 'you left the tab open, so…', 'I can see you not looking', 'come baaack',
  'hello? anyone?', 'I am still here', 'you forgot me', 'tap tap tap on the glass', 'knock knock', 'are you coming back?',
  'върни се', '戻ってきて',
], {
  who: 'page', lang: ['en', 'en', 'en', 'en', 'ja', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
  gloss: { 'come back… 手': 'come back… (手 = hand)', 'върни се': 'come back', '戻ってきて': 'come back' },
});
defineLines('page.awayBored', ['I am bored', 'it is so quiet in here', 'the cards are staring at me', 'counting my fingers. five.',
  'still five', 'drumming my fingers…', 'tap. tap. tap.', 'it is dark when you are gone', 'the fog is getting thicker',
  'is that other tab nicer than me?', 'what has it got that I have not', 'I could wave. nobody would see', 'I am doing finger stretches',
  'talking to the katana. it does not talk back', 'the coin will not play with me', 'humming a little song', 'hmm hmm hmmm',
  'скучно ми е', '退屈だ',
], {
  who: 'page', lang: [...Array(17).fill('en'), 'bg', 'ja'], gloss: { 'скучно ми е': 'I am bored', '退屈だ': 'so bored' },
});
defineLines('page.awayTease', ['I am touching your cards', 'just moving one card. a little.', 'this card looks tasty', 'nibbling a corner. only one.',
  'nobody will notice one bite', 'reorganising your projects', 'I put the katana somewhere', 'do not check the shelf',
  'you will not find the coin', 'something might be missing later', 'I am writing in my diary about you', 'licking the search box',
  'trying on the fog', 'renaming everything to "hand"', 'I pressed a button. which one? hmm', 'the cards say hi. they are nervous',
  'one card is gone. maybe', 'my nails are tapping your screen', 'ще изям една карта', 'カードをかじってる',
], {
  who: 'page', lang: [...Array(18).fill('en'), 'bg', 'ja'],
  gloss: { 'ще изям една карта': 'I am going to eat a card', 'カードをかじってる': 'I am gnawing on a card' },
});
defineLines('page.awayLong', ['fine. I do not need you', 'I need you', 'I wrote you a poem. it is about abandonment', 'the cards and I have a club now',
  'you are not invited to the club', 'still here. still waiting.', 'I have counted every pixel', 'I am going to sleep. zzz',
  'zzz… what? no. awake', 'is this how it ends', 'dramatic sigh', 'I will just lie here then', 'tell my fingers I loved them',
  'my nails grew while you were gone', 'it has been forever', 'I am a hand with nobody to hold', 'remember me?',
  'self-esteem: low', 'I forgive you. come back.', 'I said I forgive you.', 'забрави ли ме?', 'ずっと待ってる',
], {
  who: 'page', lang: [...Array(20).fill('en'), 'bg', 'ja'],
  gloss: { 'забрави ли ме?': 'did you forget me?', 'ずっと待ってる': 'I am always waiting' },
});
defineLines('page.back', ['oh, there you are', 'welcome back', 'oh. hi.', 'finally', 'I did not touch anything', 'there you are!', 'you came back!'], { who: 'page', lang: 'en' });
// click a toast: it answers, in turn; the fifth click knocks it off the screen (page/toast.js)
defineLines('page.toastPoke', ['stop poking me', 'I am just a message', 'I said stop.', 'fine. FINE.'], { who: 'toast', lang: 'en' });
defineLines('page.toastFall', ['aaaa—'], { who: 'toast', lang: 'en' });
// the Konami code: the cards fold themselves into omikuji slips (page/omikuji.js; a toast, one draw)
defineLines('page.konami', ['The cards have folded themselves into fortunes.', 'Up, up, down, down… and every card is a fortune now.', 'Omikuji everywhere. Pull a card, read your luck.', 'Cheat code accepted. The cards are omikuji now.', 'Картите станаха късметчета.', 'カードがおみくじになった。'], {
  who: 'toast', lang: ['en', 'en', 'en', 'en', 'bg', 'ja'],
  gloss: { 'Картите станаха късметчета.': 'The cards turned into fortunes.', 'カードがおみくじになった。': 'The cards became fortune slips.' },
});
// the basement: the hand's trophy wall under the footer (page/basement.js): the plaque over it, and what it says when it is bare
defineLines('page.trophy', ['The trophy wall', 'Everything it ate', 'Do not touch the exhibits', 'My collection. Look, do not touch.', 'Delicious, every one', 'Трофеите ми', '戦利品'], {
  who: 'page', lang: ['en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
  gloss: { 'Трофеите ми': 'My trophies', '戦利品': 'spoils of war' },
});
defineLines('page.trophyEmpty', ['Nothing here yet. Bring me something.', 'Empty. For now.', 'Room for one more. Or twelve.', 'The nails are waiting', 'Още е празно.', 'まだ空っぽ'], {
  who: 'page', lang: ['en', 'en', 'en', 'en', 'bg', 'ja'],
  gloss: { 'Още е празно.': 'Still empty.', 'まだ空っぽ': 'still empty' },
});
// kiri.hint() in the console (page/console.js)
defineLines('console.hint', ['type a word for a thing that holds things.', 'everything here can be pulled. most things can be torn.', 'the fog hides more than the banner.', 'the old hand remembers you.', 'some slips land on their edge.'], {
  who: 'console', lang: 'en',
});
// ---- feed the search box (page/feed.js): what the box says when something is dropped on it, and the toast for a scrap ----
defineLines('search.gulp', ['*gulp*', 'nom nom. indexing.', 'mm. paper.', 'crunchy', 'indexed.', 'searching…', 'tastes like a README', 'chewing…', 'more please', 'a bit dry', 'hmm, ad-free', '*burp* sorry', 'ам.', 'もぐもぐ'], {
  who: 'page',
  trigger: { title: 'The search box eats', when: 'You drop a card or a scrap of one on the search box. It swallows it, and looks for what it was.' },
  gloss: { 'ам.': 'nom.', 'もぐもぐ': 'munch munch' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});
defineLines('search.spit', ['ptui!', 'hairy. no.', 'not food', 'that one has fingers', 'I only eat paper', 'it waved at me', 'too many knuckles', 'blech. knuckles.', 'ew, it\'s warm', 'returned to sender', 'пфу!', 'ぺっ!'], {
  who: 'page',
  trigger: { title: 'The search box spits', when: 'You drop a cut-off hand on the search box. It will not swallow that, but it searches for it anyway.' },
  gloss: { 'пфу!': 'ptui!', 'ぺっ!': 'ptui!' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});
defineLines('toast.scrap', ['Nothing left of it.', 'No results. There was not enough of it to search for.', 'It searched for a scrap and found a scrap-shaped hole.', 'Too little left to go on.', 'Whatever that was, it is not in the index.', '0 results. It was mostly crumbs.', 'A scrap has no name.', 'The search box is still hungry.', 'Нищо не остана от нея.', '何も残っていない。'], {
  who: 'toast',
  trigger: { title: 'A scrap in the search box', when: 'You drop a piece or a crumpled ball on the search box. It types "…" and finds nothing.' },
  gloss: { 'Нищо не остана от нея.': 'Nothing is left of it.', '何も残っていない。': 'Nothing is left.' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});

// toast for the hand: the toast you knocked off the screen lands on the page as a slice of bread you can throw (page/bread.js).
// It speaks as the 'bread' speaker (body kind 'toast'), dry, like every toast
defineLines('bread.pop', ['aaaa— (toast noises)', 'I was in the middle of a sentence', 'well. that was the floor.', 'you knocked a notification off the screen. proud?', 'this is not in my job description', 'I used to be a message.', 'noted: do not poke the toast', 'I have crumbs in places now', 'fine. I live down here now.', 'slightly burnt. thanks to you.', 'ау.', 'あーあ'], {
  who: 'toast',
  trigger: { title: 'Knocked off', when: 'You clicked a toast five times. It falls off the bottom of the screen and lands on the page as a slice of slightly burnt bread, the message still on it.' },
  gloss: { 'ау.': 'ow.', 'あーあ': 'oh well' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});
defineLines('bread.thrown', ['I am not a frisbee', 'wheee. I mean: noted.', 'this message will deliver itself', 'airmail.', 'please do not throw the notifications', 'flying is just falling with a message', 'I take no responsibility for where I land', 'crumbs! crumbs everywhere!', 'throw me again and I unsubscribe', 'butter side up. butter side up.', 'летя!', '飛んでる…'], {
  who: 'toast',
  trigger: { title: 'Thrown toast', when: 'You threw the fallen toast.' },
  gloss: { 'летя!': 'I am flying!', '飛んでる…': 'I am flying…' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});
defineLines('bread.caught', ['oh no.', 'I was told there would be butter', 'this message has been read. and eaten.', 'tell the other toasts I was crunchy', 'not the hand. anything but the hand.', 'I regret everything. mostly the poking.', 'delivered.', 'so this is how notifications die', 'at least I was warm', 'mark me as read', 'ще ме изяде!', '食べられる…'], {
  who: 'toast',
  trigger: { title: 'Caught by the hand', when: 'You threw the fallen toast at the hand. It plucks it out of the air.' },
  gloss: { 'ще ме изяде!': 'it is going to eat me!', '食べられる…': 'I am going to be eaten…' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});


// the stamp book (page/stamps.js): hold the seal in the header for three seconds. Its subtitle, and its footer (some circles still
// empty / every circle stamped). Dry, like the page
const STAMP_WHEN = 'You held the red seal of the logo in the header for three seconds. A stamp card slides out: one red stamp for every secret you have found, a faint outline for each one you have not.';
defineLines('stamps.head', ['One stamp per secret. No prizes. Just ink.', 'Proof you were here, and poked things.', 'Stamps for things you were not supposed to find.', 'A souvenir of everything you broke.', 'The official record of your curiosity.', 'Every station visited. Some of them screamed.', 'Keep this card. It keeps itself, actually.', 'The fog remembers. So does this card.', 'Please stamp responsibly.', 'Collected on foot, with a mouse.', 'Печат за всяка тайна.', 'ひみつ一つに、はんこ一つ。'], {
  who: 'page',
  trigger: { title: 'The stamp book', when: STAMP_WHEN },
  gloss: { 'Печат за всяка тайна.': 'A stamp for every secret.', 'ひみつ一つに、はんこ一つ。': 'One secret, one stamp.' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});
defineLines('stamps.foot', ['The empty circles are not a hint. They are a little bit a hint.', 'More ink in the pad. More secrets on the page.', 'Some circles are still waiting.', 'The rest are out there. Possibly under the fog.', 'A blank circle is a kind of promise.', 'Unstamped does not mean unreachable.', 'Nobody is counting. Except this card.', 'There is more. There is always more.', 'Find another, then come and press the seal again.', 'The ink pad is still wet.', 'Още има.', 'まだまだ、これから。'], {
  who: 'page',
  trigger: { title: 'The stamp book, not full yet', when: STAMP_WHEN + ' Under them, how many you have, and a word about the rest.' },
  gloss: { 'Още има.': 'There is more.', 'まだまだ、これから。': 'Plenty still to come.' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});
defineLines('stamps.full', ['Every circle stamped. The fog has nothing left to hide.', 'Complete. There is no prize. There was never a prize.', 'All stamps collected. Go outside.', 'A full card. The station master bows.', 'You found everything. Everything is a little nervous now.', 'Card complete. Please keep it as a souvenir.', 'Nothing left to find. Probably.', 'Done. The hand would like its secrets back.', 'Full marks, red ink, no refunds.', 'Всичко намери. Браво.', '全駅制覇！'], {
  who: 'page',
  trigger: { title: 'The stamp book, full', when: 'You held the seal in the header with every secret found: every circle on the card is stamped.' },
  gloss: { 'Всичко намери. Браво.': 'You found everything. Well done.', '全駅制覇！': 'Every station conquered!' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});
// ---- silent film (chain silent-film): the reel runs out after you left the © year (page/eggs.js) ----
defineLines('page.filmEnd', ['THE END', 'Fin.', 'The End?', 'THE END (for now)', 'End of Reel One.', 'The reel has run out.', 'And they all lived in colour ever after.', 'Please exit through the colour.', 'The projectionist has gone home.', 'Fin. Mind the piano player on your way out.', 'Intermission. Colour resumes shortly.', 'Край.', '終'], {
  who: 'page',
  trigger: { title: '1926: the end', when: 'You turned the page to 1926 (hover the © year in the footer for a few seconds) and then left the year alone. When the reel runs out, a last title card, and the colour comes back.' },
  gloss: { 'Край.': 'the end.', '終': 'the end' },
  lang: ['en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'en', 'bg', 'ja'],
});

export function install(app) {}
