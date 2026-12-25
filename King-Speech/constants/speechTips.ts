/**
 * Speaking tips shown as hints (owner's task list, Dec 2026):
 *  - SHOWTIME_TIPS: three random tips on a black screen before a Show Time
 *    performance («Продолжить ›» after each).
 *  - SHOWTIME_AFTER_TIP: the "how you speak" reminder after a performance.
 *  - INTERVIEW_TIPS: one hint under an interview question.
 *  - PUP_HINT: the ПУП self-presentation formula for «расскажи о себе».
 *  - INTERVIEW_CHALLENGE_WORDS: words the player must weave into an answer.
 * RU uses «ты» like the rest of the app, KK uses «сіз».
 */
export type LText = { ru: string; en: string; kk: string };

export interface SpeechTip {
  id: string;
  title: LText;
  body: LText;
}

export const SHOWTIME_TIPS: SpeechTip[] = [
  {
    id: "no-cramming",
    title: { ru: "Не зубри текст", en: "Don't memorise the text", kk: "Мәтінді жаттамаңыз" },
    body: {
      ru: "Зубрёжка убивает живость речи. Разбери и запомни структуру: рамку и направление, куда ты ведёшь. А вот первую фразу — приветствие и вход — выучи наизусть: первые слова волнуют сильнее всего, дальше ты уже в потоке.",
      en: "Cramming kills the life in your speech. Learn the structure instead: the frame and where you're heading. But do memorise your first line — the greeting and the opening. The first words are the scariest; after them you're in the flow.",
      kk: "Жаттау сөздің тірілігін өлтіреді. Құрылымды түсініп, есте сақтаңыз: шеңбері мен бағытын. Ал алғашқы сөйлемді — сәлемдесу мен кіріспені жаттап алыңыз: ең көп толқытатын — алғашқы сөздер, одан кейін ағынға түсесіз.",
    },
  },
  {
    id: "eyes",
    title: { ru: "Смотри в глаза", en: "Look people in the eye", kk: "Көзге қараңыз" },
    body: {
      ru: "Не в стену, не в потолок, не в руки. Только в глаза — тогда ты чувствуешь публику, а она слушает тебя.",
      en: "Not at the wall, the ceiling or your hands. Only into people's eyes — then you feel the audience and they listen to you.",
      kk: "Қабырғаға да, төбеге де, қолыңызға да емес. Тек көзге қараңыз — сонда аудиторияны сезінесіз, олар сізді тыңдайды.",
    },
  },
  {
    id: "rehearse-on-site",
    title: { ru: "Репетируй на месте", en: "Rehearse on location", kk: "Сол жерде дайындалыңыз" },
    body: {
      ru: "Мы привыкли готовиться в комфорте. Попробуй отрепетировать там, где будешь выступать, и в той одежде, в которой выйдешь. Так ты заранее настроишь себя.",
      en: "We usually prepare where it's comfortable. Try rehearsing in the actual room, wearing what you'll wear on the day. It tunes you in ahead of time.",
      kk: "Біз әдетте жайлы жерде дайындаламыз. Сөйлейтін жеріңізде, сол киіммен жаттығып көріңіз. Осылай өзіңізді алдын ала бапқа келтіресіз.",
    },
  },
  {
    id: "posture",
    title: { ru: "Спина ровная", en: "Straight back", kk: "Арқаңыз тік" },
    body: {
      ru: "Спина всегда ровная, плечи расправлены, лопатки сведены назад. Так и дышать легче, и выглядишь увереннее.",
      en: "Keep your back straight, shoulders open and shoulder blades drawn back. You breathe easier and look more confident.",
      kk: "Арқаңыз әрдайым тік, иығыңыз жазылған, жауырыныңыз артқа тартылған болсын. Осылай тыныс алу жеңіл, әрі сенімдірек көрінесіз.",
    },
  },
  {
    id: "darting-eyes",
    title: { ru: "Бегающий взгляд", en: "Wandering eyes", kk: "Жүгірген көз" },
    body: {
      ru: "Отвести взгляд, чтобы додумать мысль или выдержать паузу, — нормально. Но если ты всё время избегаешь контакта глазами, публика считывает это как страх.",
      en: "Looking away to finish a thought or hold a pause is fine. But if you keep avoiding eye contact, the audience reads it as fear.",
      kk: "Ойды аяқтау немесе үзіліс жасау үшін көзді аудару — қалыпты жағдай. Бірақ үнемі көзге қарамасаңыз, аудитория оны қорқыныш деп қабылдайды.",
    },
  },
  {
    id: "be-ready",
    title: { ru: "Будь готов", en: "Be prepared", kk: "Дайын болыңыз" },
    body: {
      ru: "Подготовиться к интервью или речи — уже половина успеха: ты выходишь не с пустыми руками, а с тем, что готов сказать.",
      en: "Preparing for an interview or a speech is already half the win: you walk out with something you're ready to say.",
      kk: "Сұхбатқа немесе сөзге дайындалу — жеңістің жартысы: сіз бос қолмен емес, айтуға дайын ойыңызбен шығасыз.",
    },
  },
  {
    id: "simple-not-complex",
    title: { ru: "Хорошо ≠ сложно", en: "Good ≠ complicated", kk: "Жақсы ≠ күрделі" },
    body: {
      ru: "Говорить хорошо и говорить сложно — не одно и то же. Сильного оратора отличает умение найти подход к разным людям и говорить так, чтобы поняли все.",
      en: "Speaking well and speaking in a complicated way are not the same. A strong speaker finds a way to reach different people and is understood by everyone.",
      kk: "Жақсы сөйлеу мен күрделі сөйлеу — бір нәрсе емес. Мықты шешен әртүрлі адамға жол таба біледі және бәріне түсінікті сөйлейді.",
    },
  },
  {
    id: "exhale",
    title: { ru: "Длинный выдох", en: "A long exhale", kk: "Ұзақ дем шығару" },
    body: {
      ru: "Перед выходом вдохни на 4 счёта и медленно выдохни на 6–8. Длинный выдох успокаивает пульс и убирает дрожь из голоса.",
      en: "Before you start, breathe in for 4 counts and slowly out for 6–8. A long exhale calms your pulse and takes the shake out of your voice.",
      kk: "Шығар алдында 4 санаққа дем алып, 6–8 санаққа баяу шығарыңыз. Ұзақ дем шығару жүректі басып, дауыстағы дірілді кетіреді.",
    },
  },
  {
    id: "first-pause",
    title: { ru: "Пауза перед первым словом", en: "Pause before the first word", kk: "Алғашқы сөз алдында үзіліс" },
    body: {
      ru: "Вышел — не начинай сразу. Встань, посмотри на зал, выдержи 2 секунды и только потом говори. Пауза в начале выглядит как уверенность.",
      en: "Don't start the moment you arrive. Stand, look at the room, hold two seconds, then speak. An opening pause reads as confidence.",
      kk: "Шыққан бойда бастамаңыз. Тұрып, залға қарап, 2 секунд күтіңіз, сосын сөйлеңіз. Басындағы үзіліс сенімділік болып көрінеді.",
    },
  },
  {
    id: "slower",
    title: { ru: "Медленнее, чем кажется", en: "Slower than it feels", kk: "Ойлағаннан баяу" },
    body: {
      ru: "От волнения речь ускоряется. Говори чуть медленнее, чем тебе кажется нормальным, — со стороны это звучит как раз спокойно и уверенно.",
      en: "Nerves speed you up. Speak a little slower than feels normal — from the outside it sounds calm and assured.",
      kk: "Толқығанда сөз жылдамдайды. Өзіңізге қалыпты көрінгеннен сәл баяу сөйлеңіз — сырттан ол сабырлы әрі сенімді естіледі.",
    },
  },
  {
    id: "pause-not-filler",
    title: { ru: "Пауза вместо «эээ»", en: "Pause instead of \"um\"", kk: "«Ээ» орнына үзіліс" },
    body: {
      ru: "Когда нужно подумать, просто замолчи. Тишина на секунду звучит сильнее, чем «ну», «как бы», «эээ».",
      en: "When you need to think, just stop. A second of silence sounds stronger than \"um\", \"like\" or \"you know\".",
      kk: "Ойлану керек болса, жай ғана үнсіз қалыңыз. Бір секундтық тыныштық «ал енді», «яғни», «ээ» дегеннен күштірек естіледі.",
    },
  },
  {
    id: "one-idea",
    title: { ru: "Одна главная мысль", en: "One main idea", kk: "Бір басты ой" },
    body: {
      ru: "Перед выходом сформулируй одну фразу: что зал должен унести с собой. Всё остальное в речи работает на неё.",
      en: "Before you go on, put into one sentence what the audience should take away. Everything else in your speech serves that line.",
      kk: "Шығар алдында бір сөйлеммен тұжырымдаңыз: зал не алып кетуі керек. Сөздің қалғаны сол ойға қызмет етеді.",
    },
  },
  {
    id: "strong-ending",
    title: { ru: "Сильный финал", en: "A strong ending", kk: "Күшті аяқтау" },
    body: {
      ru: "Не заканчивай словами «ну, вот и всё». Подготовь последнюю фразу так же, как первую, и после неё выдержи паузу.",
      en: "Don't finish with \"so, yeah, that's it\". Prepare your last line just like your first, and hold a pause after it.",
      kk: "«Міне, осы ғана» деп аяқтамаңыз. Соңғы сөйлемді алғашқысы сияқты дайындап, одан кейін үзіліс жасаңыз.",
    },
  },
  {
    id: "story",
    title: { ru: "История сильнее фактов", en: "Stories beat facts", kk: "Әңгіме фактіден күшті" },
    body: {
      ru: "Цифры забываются, истории остаются. Подкрепи главную мысль коротким случаем из жизни — зал запомнит именно его.",
      en: "Numbers are forgotten, stories stay. Back your main idea with a short real-life moment — that's what the room will remember.",
      kk: "Сандар ұмытылады, әңгімелер қалады. Басты ойды өмірден қысқа оқиғамен бекітіңіз — зал соны есте сақтайды.",
    },
  },
  {
    id: "hands",
    title: { ru: "Открытые руки", en: "Open hands", kk: "Ашық қолдар" },
    body: {
      ru: "Не прячь руки в карманы и не скрещивай на груди. Открытые ладони и спокойные жесты на уровне пояса располагают людей к тебе.",
      en: "Don't hide your hands in your pockets or cross your arms. Open palms and calm gestures at waist level draw people to you.",
      kk: "Қолыңызды қалтаға тықпаңыз, кеудеңізге айқастырмаңыз. Ашық алақан мен бел деңгейіндегі сабырлы қимыл адамдарды сізге жақындатады.",
    },
  },
  {
    id: "back-row",
    title: { ru: "Говори для последнего ряда", en: "Speak to the back row", kk: "Соңғы қатарға сөйлеңіз" },
    body: {
      ru: "Представь, что тебя должен услышать человек в самом конце зала. Не кричи — просто направь голос дальше, опираясь на дыхание.",
      en: "Imagine the person in the very last row has to hear you. Don't shout — just send your voice further, supported by your breath.",
      kk: "Залдың ең соңындағы адам сізді естуі керек деп елестетіңіз. Айғайламаңыз — дауысыңызды тынысқа сүйеніп, алысқа жіберіңіз.",
    },
  },
  {
    id: "nerves-energy",
    title: { ru: "Волнение — это энергия", en: "Nerves are energy", kk: "Толқу — қуат" },
    body: {
      ru: "Дрожь перед выходом — не враг. Это энергия, которую тело даёт для выступления. Скажи себе не «я боюсь», а «я заряжен».",
      en: "The jitters before you go on aren't the enemy. It's energy your body gives you for the stage. Tell yourself \"I'm charged\", not \"I'm scared\".",
      kk: "Шығар алдындағы діріл — жау емес. Бұл дене сахнаға беретін қуат. Өзіңізге «қорқамын» емес, «қуаттымын» деңіз.",
    },
  },
  {
    id: "feet",
    title: { ru: "Устойчивые ноги", en: "Feet grounded", kk: "Аяқ нық" },
    body: {
      ru: "Поставь стопы на ширину плеч и почувствуй пол. Когда ты не переминаешься с ноги на ногу, голос тоже звучит устойчивее.",
      en: "Plant your feet shoulder-width apart and feel the floor. When you stop shifting from foot to foot, your voice steadies too.",
      kk: "Аяғыңызды иық деңгейінде қойып, еденді сезініңіз. Бір аяқтан екіншісіне ауыспасаңыз, дауысыңыз да нық естіледі.",
    },
  },
  {
    id: "mistake",
    title: { ru: "Ошибся — продолжай", en: "Slipped? Keep going", kk: "Қателестіңіз бе — жалғастырыңыз" },
    body: {
      ru: "Зал не знает твой текст. Если сбился — сделай паузу, улыбнись и иди дальше. Извинения только привлекают внимание к ошибке.",
      en: "The audience doesn't know your script. If you stumble, pause, smile and move on. Apologising only draws attention to the slip.",
      kk: "Зал сіздің мәтініңізді білмейді. Шатассаңыз — үзіліс жасап, күліп, әрі қарай жүріңіз. Кешірім сұрау қатеге назар аудартады.",
    },
  },
  {
    id: "flow",
    title: { ru: "Речь — это поток", en: "Speech is a flow", kk: "Сөз — ағын" },
    body: {
      ru: "Научись слушать себя и других. Записывай свои выступления и переслушивай их, а у сильных ораторов замечай, где они делают паузы и где меняют голос.",
      en: "Learn to listen to yourself and to others. Record and replay your talks, and notice where strong speakers pause and change their voice.",
      kk: "Өзіңізді және басқаларды тыңдауды үйреніңіз. Сөздеріңізді жазып, қайта тыңдаңыз, ал мықты шешендердің қай жерде кідіріп, дауысын өзгертетінін байқаңыз.",
    },
  },
  {
    id: "smile",
    title: { ru: "Улыбка в начале", en: "Smile at the start", kk: "Басында жымиыңыз" },
    body: {
      ru: "Первые секунды решают, как зал тебя примет. Лёгкая улыбка до первого слова расслабляет и тебя, и слушателей.",
      en: "The first seconds decide how the room receives you. A light smile before your first word relaxes you and your listeners.",
      kk: "Алғашқы секундтар залдың сізді қалай қабылдайтынын шешеді. Алғашқы сөзге дейінгі жеңіл күлкі сізді де, тыңдаушыларды да босаңсытады.",
    },
  },
  {
    id: "question",
    title: { ru: "Вовлеки вопросом", en: "Hook them with a question", kk: "Сұрақпен баурап алыңыз" },
    body: {
      ru: "Начни с вопроса к залу: «Кто из вас хоть раз…?» Люди сразу включаются и начинают думать вместе с тобой.",
      en: "Open with a question to the room: \"Who here has ever…?\" People switch on at once and start thinking with you.",
      kk: "Залға сұрақпен бастаңыз: «Араларыңызда кім ең болмаса бір рет…?» Адамдар бірден қосылып, сізбен бірге ойлана бастайды.",
    },
  },
  {
    id: "water",
    title: { ru: "Голосу нужна вода", en: "Your voice needs water", kk: "Дауысқа су керек" },
    body: {
      ru: "Перед выступлением пей тёплую воду маленькими глотками. Холодное, газированное и молочное лучше отложить — они сушат и зажимают связки.",
      en: "Sip warm water before you speak. Save cold, fizzy and milky drinks for later — they dry out and tighten your vocal cords.",
      kk: "Сөйлер алдында жылы суды аздап ішіңіз. Суық, газды және сүтті сусынды кейінге қалдырыңыз — олар дауыс байламын құрғатып, қысады.",
    },
  },
  {
    id: "warmup",
    title: { ru: "Разогрей голос", en: "Warm up your voice", kk: "Дауысты қыздырыңыз" },
    body: {
      ru: "Пять минут мычания, зевков и скороговорок перед выходом — и голос звучит ровно с первого слова, а не только к середине речи.",
      en: "Five minutes of humming, yawning and tongue twisters before you go on, and your voice sounds even from the first word, not just by the middle.",
      kk: "Шығар алдында бес минут ыңылдау, есінеу және жаңылтпаш — сонда дауысыңыз сөздің ортасында емес, алғашқы сөзден-ақ біркелкі естіледі.",
    },
  },
];

/** Shown on the Show Time results screen, after the performance. */
export const SHOWTIME_AFTER_TIP: SpeechTip = {
  id: "how-not-what",
  title: { ru: "Важно не только что, но и как", en: "It's how you say it", kk: "Не айтқаныңыз ғана емес, қалай айтқаныңыз" },
  body: {
    ru: "Люди сначала оценивают, как ты выглядишь и держишься, а потом — как звучишь: голос, громкость, зажатость. Поэтому мы развиваем сразу и смысл, и подачу: артикуляцию, голос и красоту речи.",
    en: "People first judge how you look and carry yourself, then how you sound: your voice, volume and tension. That's why we train both the meaning and the delivery: articulation, voice and the beauty of speech.",
    kk: "Адамдар алдымен сіздің сыртқы түріңіз бен ұстамыңызды, сосын дауысыңызды бағалайды: үні, қаттылығы, қысылуы. Сондықтан біз мағынаны да, жеткізуді де — артикуляцияны, дауысты және сөз әсемдігін қатар дамытамыз.",
  },
};

/** ПУП — self-presentation formula, shown under «расскажи о себе» questions. */
export const PUP_HINT: SpeechTip = {
  id: "pup",
  title: { ru: "Формула ПУП", en: "The W-S-U formula", kk: "ТТП формуласы" },
  body: {
    ru: "П — Представься: имя и чем ты занимаешься, одной фразой.\nУ — Удиви: один необычный факт о себе или яркий случай, который запомнится.\nП — Будь Полезен: чем ты можешь помочь, что умеешь и что даёшь людям вокруг.\nУложись в минуту и закончи на «полезном» — это последнее, что услышат.",
    en: "W — Who you are: your name and what you do, in one line.\nS — Surprise: one unusual fact or vivid moment people will remember.\nU — Useful: how you can help, what you're good at, what you give others.\nKeep it to a minute and end on \"useful\" — it's the last thing they'll hear.",
    kk: "Т — Таныстырыңыз: атыңыз бен немен айналысатыныңызды бір сөйлеммен.\nТ — Таң қалдырыңыз: өзіңіз туралы бір ерекше дерек немесе есте қалатын оқиға.\nП — Пайдалы болыңыз: немен көмектесе аласыз, не білесіз, айналаңызға не бересіз.\nБір минутқа сыйғызып, «пайдалымен» аяқтаңыз — ол ең соңғы естілетін сөз.",
  },
};

/** Matches «расскажи о себе»-type questions to show PUP instead of a random tip. */
export const ABOUT_YOURSELF_RE =
  /((расскажи|рассказать|расскажите)[^?]{0,20}(о себе|про себя)|tell (us |me )?[^?]{0,20}about yourself|кто (ты|вы)( такой| такая| такие)?\s*\?|представься|introduce yourself|who are you\s*\?|өзіңіз туралы айт|өзің туралы айт|таныстыр)/i;

export const INTERVIEW_TIPS: SpeechTip[] = [
  {
    id: "to-the-eye",
    title: { ru: "Говори глазу, а не уху", en: "Speak to the eye, not the ear", kk: "Құлаққа емес, көзге сөйлеңіз" },
    body: {
      ru: "Не перечисляй — показывай. Проведи собеседника через историю так, чтобы он увидел её твоими глазами: где ты был, что видел, что почувствовал.",
      en: "Don't list — show. Walk the listener through a story so they see it through your eyes: where you were, what you saw, what you felt.",
      kk: "Тізбелемеңіз — көрсетіңіз. Әңгімеңізді тыңдаушы сіздің көзіңізбен көретіндей етіп айтыңыз: қайда болдыңыз, не көрдіңіз, не сезіндіңіз.",
    },
  },
  {
    id: "star",
    title: { ru: "Формула СЗДР", en: "The STAR formula", kk: "ЖМӘН формуласы" },
    body: {
      ru: "Вопрос про опыт? Отвечай по шагам: Ситуация — что происходило, Задача — что нужно было сделать, Действия — что сделал именно ты, Результат — чем закончилось, лучше в цифрах.",
      en: "A question about experience? Answer in steps: Situation — what was happening, Task — what had to be done, Action — what you did, Result — how it ended, ideally in numbers.",
      kk: "Тәжірибе туралы сұрақ па? Қадаммен жауап беріңіз: Жағдай — не болып жатты, Міндет — не істеу керек еді, Әрекет — сіз нақты не істедіңіз, Нәтиже — немен аяқталды, сандармен болса жақсы.",
    },
  },
  {
    id: "thesis-example",
    title: { ru: "Мысль — пример — вывод", en: "Point — example — point", kk: "Ой — мысал — қорытынды" },
    body: {
      ru: "Начни с главной мысли одной фразой, подкрепи её примером и закончи коротким выводом. Так ответ звучит собранно, даже если ты волнуешься.",
      en: "Start with your main point in one sentence, back it with an example and close with a short conclusion. It sounds composed even when you're nervous.",
      kk: "Басты ойды бір сөйлеммен бастап, мысалмен бекітіп, қысқа қорытындымен аяқтаңыз. Толқып тұрсаңыз да, жауап жинақы естіледі.",
    },
  },
  {
    id: "pause-ok",
    title: { ru: "Подумать — можно", en: "It's fine to think", kk: "Ойлануға болады" },
    body: {
      ru: "Пауза в 2–3 секунды перед ответом — не слабость, а признак того, что ты отвечаешь осознанно. Можно сказать: «Хороший вопрос, дай подумать».",
      en: "A 2–3 second pause before answering isn't weakness — it shows you answer thoughtfully. You can say: \"Good question, let me think.\"",
      kk: "Жауап алдындағы 2–3 секундтық үзіліс — әлсіздік емес, саналы жауап берудің белгісі. «Жақсы сұрақ, ойланайын» деп айтуға болады.",
    },
  },
  {
    id: "specifics",
    title: { ru: "Конкретика вместо общих слов", en: "Specifics over generalities", kk: "Жалпы сөз емес, нақты дерек" },
    body: {
      ru: "«Я ответственный» звучит пусто. «Я довёл проект до запуска, когда половина команды ушла» — звучит убедительно. Факты, цифры, имена.",
      en: "\"I'm responsible\" sounds empty. \"I took the project to launch after half the team left\" convinces. Facts, numbers, names.",
      kk: "«Мен жауапкершілігі мол адаммын» деген бос естіледі. «Команданың жартысы кеткенде жобаны іске қостым» — сендіреді. Деректер, сандар, есімдер.",
    },
  },
  {
    id: "short",
    title: { ru: "Одна-две минуты", en: "One or two minutes", kk: "Бір-екі минут" },
    body: {
      ru: "Хороший ответ укладывается в минуту-две. Сказал главное — остановись. Если собеседнику интересно, он спросит сам.",
      en: "A good answer fits in a minute or two. Say what matters, then stop. If they want more, they'll ask.",
      kk: "Жақсы жауап бір-екі минутқа сыяды. Негізгісін айттыңыз — тоқтаңыз. Қызықса, әңгімелесуші өзі сұрайды.",
    },
  },
  {
    id: "no-blame",
    title: { ru: "Без критики прошлого", en: "Don't blame the past", kk: "Өткенді сынамаңыз" },
    body: {
      ru: "Не ругай прошлую работу, школу или людей. Говори, чему научился и что ищешь дальше, — так ты звучишь взрослее.",
      en: "Don't criticise your past job, school or people. Talk about what you learned and what you're looking for next — it sounds more mature.",
      kk: "Бұрынғы жұмысты, мектепті немесе адамдарды жамандамаңыз. Не үйренгеніңізді және әрі қарай не іздейтініңізді айтыңыз — бұл ересектеу естіледі.",
    },
  },
  {
    id: "weakness",
    title: { ru: "Слабость с ростом", en: "A weakness with growth", kk: "Әлсіздік пен өсу" },
    body: {
      ru: "Про слабые стороны говори честно, но сразу добавляй, что ты с этим делаешь: «Раньше я тянул с решениями, теперь ставлю себе срок в один день».",
      en: "Be honest about weaknesses, but add what you're doing about it: \"I used to stall on decisions; now I give myself a one-day deadline.\"",
      kk: "Әлсіз жақтарыңыз туралы шынайы айтыңыз, бірақ бірден не істеп жатқаныңызды қосыңыз: «Бұрын шешімді созатынмын, енді өзіме бір күн мерзім қоямын».",
    },
  },
  {
    id: "clarify",
    title: { ru: "Уточни вопрос", en: "Clarify the question", kk: "Сұрақты нақтылаңыз" },
    body: {
      ru: "Если вопрос размытый, не гадай — уточни: «Вы имеете в виду работу или учёбу?» Это показывает, что ты слушаешь внимательно.",
      en: "If a question is vague, don't guess — ask: \"Do you mean at work or at school?\" It shows you're really listening.",
      kk: "Сұрақ бұлыңғыр болса, болжамаңыз — нақтылаңыз: «Жұмысты айтып тұрсыз ба, әлде оқуды ма?» Бұл мұқият тыңдайтыныңызды көрсетеді.",
    },
  },
  {
    id: "voice-end",
    title: { ru: "Голос вниз в конце", en: "Drop your voice at the end", kk: "Соңында дауысты төмендетіңіз" },
    body: {
      ru: "Заканчивай фразы понижением голоса, как точкой. Если голос в конце уходит вверх, утверждение звучит как неуверенный вопрос.",
      en: "End sentences with your voice going down, like a full stop. If it rises at the end, a statement sounds like an unsure question.",
      kk: "Сөйлемді нүкте сияқты дауысты төмендетіп аяқтаңыз. Соңында дауыс көтерілсе, тұжырым сенімсіз сұрақ болып естіледі.",
    },
  },
  {
    id: "listen",
    title: { ru: "Дослушай до конца", en: "Hear the question out", kk: "Соңына дейін тыңдаңыз" },
    body: {
      ru: "Не перебивай и не начинай отвечать в голове, пока вопрос не прозвучал целиком. Лучший ответ начинается с внимательного слушания.",
      en: "Don't interrupt or start answering in your head before the question is finished. The best answer starts with careful listening.",
      kk: "Сұрақ толық айтылмайынша сөзді бөлмеңіз және ішіңізден жауап бере бастамаңыз. Ең жақсы жауап мұқият тыңдаудан басталады.",
    },
  },
  {
    id: "own-question",
    title: { ru: "Свой вопрос в конце", en: "Ask your own question", kk: "Соңында өз сұрағыңыз" },
    body: {
      ru: "Когда спрашивают «у вас есть вопросы?», не говори «нет». Спроси о команде, задачах или о том, что ждут от тебя в первый месяц.",
      en: "When asked \"Any questions?\", don't say no. Ask about the team, the work, or what's expected of you in the first month.",
      kk: "«Сұрақтарыңыз бар ма?» дегенде «жоқ» демеңіз. Команда, міндеттер немесе алғашқы айда сізден не күтетіні туралы сұраңыз.",
    },
  },
];

/** Words for the interview «свяжи слова» challenge: draw 3–5 per question. */
export const INTERVIEW_CHALLENGE_WORDS: Record<"ru" | "en" | "kk", string[]> = {
  // Plain objects and images that fit any answer as a metaphor or example —
  // no people, relatives or anything personal.
  ru: [
    "кактус", "горшок", "чаша", "компас", "маяк", "мост", "ключ", "зеркало", "часы", "лестница",
    "фонарь", "книга", "карта", "свеча", "якорь", "зонтик", "чемодан", "окно", "дверь", "корабль",
    "весы", "семя", "дерево", "камень", "река", "гора", "магнит", "лампа", "нить", "рюкзак",
    "пазл", "мозаика", "парус", "колокол", "глобус", "песочные часы", "кисть", "стакан", "пружина", "фундамент",
  ],
  en: [
    "cactus", "flowerpot", "bowl", "compass", "lighthouse", "bridge", "key", "mirror", "clock", "ladder",
    "lantern", "book", "map", "candle", "anchor", "umbrella", "suitcase", "window", "door", "ship",
    "scales", "seed", "tree", "stone", "river", "mountain", "magnet", "lamp", "thread", "backpack",
    "puzzle", "mosaic", "sail", "bell", "globe", "hourglass", "paintbrush", "glass", "spring", "foundation",
  ],
  kk: [
    "кактус", "құмыра", "тостаған", "компас", "маяк", "көпір", "кілт", "айна", "сағат", "баспалдақ",
    "шам", "кітап", "карта", "май шам", "зәкір", "қолшатыр", "чемодан", "терезе", "есік", "кеме",
    "таразы", "тұқым", "ағаш", "тас", "өзен", "тау", "магнит", "шамшырақ", "жіп", "рюкзак",
    "пазл", "мозаика", "желкен", "қоңырау", "глобус", "құм сағат", "қылқалам", "стакан", "серіппе", "іргетас",
  ],
};

/** Draws `n` distinct items. */
export function pickRandom<T>(arr: T[], n: number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, Math.min(n, a.length));
}
