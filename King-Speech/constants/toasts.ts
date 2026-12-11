// «Тосты» (Show Time → Тосты): ready-made toasts for common occasions.
// Each scenario has three variants — same occasion, different words — so
// «Заменить» on app/toast/[id].tsx can cycle through them. Names in the texts
// are examples: the player edits them («Редактировать») to fit their event.
import type { Lang } from "@/context/LangContext";

export type ToastScenarioId =
  | "wedding"
  | "friend-birthday"
  | "parents-anniversary"
  | "new-year"
  | "graduation"
  | "retirement"
  | "housewarming"
  | "newborn"
  | "corporate"
  | "mom-birthday";

type L<T> = Record<Lang, T>;

export type ToastScenario = {
  id: ToastScenarioId;
  title: L<string>;
  hint: L<string>;
  variants: L<[string, string, string]>;
};

export const TOAST_SCENARIOS: ToastScenario[] = [
  {
    id: "wedding",
    title: { ru: "Свадьба", en: "Wedding", kk: "Үйлену тойы" },
    hint: { ru: "Для молодожёнов", en: "For the newlyweds", kk: "Жас жұбайларға" },
    variants: {
      ru: [
        "Дорогие Дана и Арман! Говорят, брак — это когда двое смотрят не друг на друга, а в одну сторону. Но все мы видим, как вы смотрите друг на друга, — и, честно, не советую от этого отказываться. Пусть в вашем доме будет место и для больших планов, и для маленьких глупостей: для воскресных блинов, споров о том, какой фильм включить, и тишины, в которой хорошо вдвоём. Пусть каждый трудный день заканчивается словами «мы справимся», а каждый хороший — словами «помнишь, как мы…». Поднимаю бокал за то, чтобы вы оставались друг для друга самыми интересными людьми на свете. Горько!",
        "Друзья, минуту внимания! Любовь — это не громкие слова, а сотни маленьких поступков. Это когда тебе оставляют последний кусок торта. Когда помнят, что ты не любишь лук. Когда ждут с зонтом у метро. Дана и Арман, вы уже умеете это делать — мы все это видели. Так пусть эти мелочи никогда не станут привычкой, которую не замечают. Замечайте, благодарите, удивляйте друг друга. А мы, ваши друзья, обещаем быть рядом — и на празднике, и когда понадобится помочь с переездом. За молодых! Горько!",
        "Дорогие молодожёны! Свадьба длится один день, а брак — целую жизнь, и это, пожалуй, лучшая новость сегодняшнего вечера. Впереди у вас столько всего впервые: первый общий отпуск, первая серьёзная ссора и первое примирение, первая ёлка в собственном доме. Желаю, чтобы ссоры были короткими, а примирения — тёплыми. Чтобы вы смеялись над одними шутками и не стеснялись говорить «прости» и «спасибо». И чтобы через много лет вы сидели на свадьбе уже у своих детей и улыбались, вспоминая этот день. За любовь, которая с годами становится только крепче! Горько!",
      ],
      en: [
        "Dear Dana and Arman! They say marriage is two people looking not at each other, but in the same direction. But we've all seen the way you look at each other — and honestly, I wouldn't give that up. May your home have room for big plans and small silliness: Sunday pancakes, arguments over which film to watch, and the kind of quiet that feels good when you share it. May every hard day end with \"we'll manage\" and every good one with \"remember when…\". Here's to staying the most interesting people in the world to each other. To the newlyweds!",
        "Friends, may I have your attention for a minute? Love isn't grand words, it's hundreds of small acts. It's saving someone the last slice of cake. Remembering they hate onions. Waiting with an umbrella at the station. Dana and Arman, you already know how to do this — we've all seen it. So don't let those little things become a habit nobody notices. Notice, say thank you, surprise each other. And we, your friends, promise to be there — at the party and when you need help moving the sofa. To the happy couple!",
        "Dear newlyweds! A wedding lasts one day, but a marriage lasts a lifetime — and that's probably the best news of the evening. So many firsts lie ahead: your first holiday together, your first real argument and first making up, the first Christmas tree in your own home. May the arguments be short and the making up warm. May you laugh at the same jokes and never be shy to say \"sorry\" and \"thank you\". And many years from now, may you sit at your own children's wedding, smiling at the memory of today. To a love that only grows stronger!",
      ],
      kk: [
        "Қымбатты Дана мен Арман! Неке — екі адамның бір-біріне емес, бір бағытқа қарауы дейді. Бірақ сендердің бір-біріңе қалай қарайтындарыңды бәріміз көріп отырмыз — сол көзқарасты ешқашан жоғалтпаңдар. Үйлерің үлкен армандарға да, кішкентай қуаныштарға да толы болсын. Әр қиын күн «біз бәрін еңсереміз» деген сөзбен, ал әр жақсы күн «есіңде ме…» деген сөзбен аяқталсын. Бір-біріңе әрқашан әлемдегі ең қызықты адам болып қала беріңдер. Махаббаттарың мәңгі болсын!",
        "Достар, бір минут назар аударыңыздар! Махаббат — үлкен сөздер емес, жүздеген кішкентай іс. Бұл — саған соңғы тортты қалдыру. Жаңбырда қолшатырмен күтіп тұру. Дана мен Арман, сендер мұны қазірдің өзінде білесіңдер. Осы кішкентай қамқорлықтар ешқашан байқалмайтын әдетке айналмасын. Бір-біріңді байқаңдар, алғыс айтыңдар, таңғалдырыңдар. Ал біз, достарың, әрқашан қасыңда боламыз. Жас жұбайлар үшін!",
        "Қымбатты жас жұбайлар! Той бір күн өтеді, ал отбасылық өмір — ғұмыр бойы. Алда көп нәрсе алғаш рет болады: алғашқы ортақ саяхат, алғашқы ренжіс пен алғашқы татуласу, өз үйлеріңдегі алғашқы шырша. Ренжістерің қысқа, татуласуларың жылы болсын. «Кешір» және «рақмет» деп айтудан ешқашан тартынбаңдар. Жылдар өткен сайын нығая түсетін махаббат үшін!",
      ],
    },
  },
  {
    id: "friend-birthday",
    title: { ru: "День рождения друга", en: "Friend's birthday", kk: "Досымның туған күні" },
    hint: { ru: "Лучшему другу", en: "For your best friend", kk: "Ең жақын досқа" },
    variants: {
      ru: [
        "Друзья, давайте поднимем бокалы за Тимура! Мы знакомы столько лет, что я уже не помню, кто из нас кого втянул во все наши авантюры. Но точно помню другое: когда что-то шло не так, Тимур приезжал первым. Без лишних вопросов, иногда в три часа ночи, иногда с пиццей. Такие люди встречаются редко, и мне повезло, что один из них — мой друг. Тимур, пусть этот год будет щедрым на хорошие новости, смелые решения и поездки, о которых потом рассказывают годами. А мы будем рядом — как всегда. С днём рождения, дружище!",
        "Тимур, сегодня твой день, и я хочу сказать то, что в обычные дни говорить как-то неловко. Спасибо тебе за то, что ты есть. За честные советы — даже непрошеные. За смех до слёз и за молчание, когда слова были не нужны. Ты умеешь превращать обычный вечер в историю, а трудную неделю — в повод для шутки. Желаю, чтобы мечты сбывались не «когда-нибудь», а в этом году. Чтобы рядом всегда были люди, которые ценят тебя так же, как мы. За тебя, друг!",
        "Дорогие гости, у меня короткий, но очень важный тост. Есть люди, с которыми весело. Есть люди, на которых можно положиться. А есть Тимур — он умудряется быть и тем, и другим одновременно. За эти годы мы вместе выросли, поумнели — ну, по крайней мере, постарались, — и прошли через многое. Тимур, пусть в новом году жизни тебе хватает и сил, и времени на то, что действительно радует. Пусть работа приносит удовольствие, дорога — приключения, а дом — покой. С днём рождения! За нашего именинника!",
      ],
      en: [
        "Friends, let's raise our glasses to Timur! We've known each other so long I can't remember who dragged whom into all our adventures. But I do remember this: whenever something went wrong, Timur was the first to show up. No questions asked — sometimes at three in the morning, sometimes with pizza. People like that are rare, and I'm lucky one of them is my friend. Timur, may this year be generous with good news, brave decisions and trips we'll be talking about for years. And we'll be right here, as always. Happy birthday, mate!",
        "Timur, today is your day, so I want to say the things that feel awkward on ordinary days. Thank you for being you. For honest advice — even the unsolicited kind. For laughing until we cried, and for the silence when words weren't needed. You can turn an ordinary evening into a story and a rough week into a joke. I wish your dreams come true not \"someday\", but this year. And may you always be surrounded by people who value you as much as we do. To you, my friend!",
        "Dear guests, my toast is short but important. Some people are fun to be with. Some people you can rely on. And then there's Timur, who somehow manages to be both at once. Over the years we've grown up together, got a little wiser — or at least tried — and been through a lot. Timur, in your new year of life may you have the energy and the time for everything that truly makes you happy. May your work bring joy, the road bring adventure, and your home bring peace. Happy birthday! To the birthday boy!",
      ],
      kk: [
        "Достар, Тимур үшін көтерейік! Біз көп жылдан бері таныспыз, кім кімді қай қызыққа тартқанын енді есімде жоқ. Бірақ бір нәрсе анық: бірдеңе дұрыс болмаса, Тимур бірінші болып жетеді — артық сұрақсыз, кейде түнгі үште, кейде пиццамен. Мұндай адамдар сирек кездеседі, солардың бірі менің досым болғаны — үлкен бақыт. Тимур, бұл жыл жақсы жаңалықтарға, батыл шешімдерге және ұзақ еске қалатын саяхаттарға толы болсын. Туған күніңмен, досым!",
        "Тимур, бүгін сенің күнің, сондықтан күнделікті айтуға ыңғайсыз сөздерді айтқым келеді. Бар болғаның үшін рақмет. Адал кеңестерің үшін, көзден жас шыққанша күлген сәттер үшін, сөз қажет болмаған кезде үнсіз қасымда болғаның үшін. Армандарың «бір күні» емес, дәл осы жылы орындалсын. Қасыңда әрқашан сені біз сияқты бағалайтын адамдар болсын. Сен үшін, досым!",
        "Құрметті қонақтар, менің тостым қысқа, бірақ маңызды. Кейбір адамдармен көңілді. Кейбір адамдарға сенуге болады. Ал Тимур екеуін де қатар алып жүреді. Осы жылдары біз бірге өстік, біраз ақылды болдық — әйтеуір, тырыстық. Тимур, жаңа жасыңда күшің де, уақытың да шын қуанышқа жетсін. Жұмысың рахат, жолың қызық, үйің тыныш болсын. Туған күн иесі үшін!",
      ],
    },
  },
  {
    id: "parents-anniversary",
    title: { ru: "Юбилей родителей", en: "Parents' anniversary", kk: "Ата-ананың мерейтойы" },
    hint: { ru: "30 лет вместе", en: "30 years together", kk: "30 жыл бірге" },
    variants: {
      ru: [
        "Мама, папа, сегодня вы отмечаете тридцать лет вместе, и я смотрю на вас с огромным восхищением. Тридцать лет — это не только счастливые фотографии. Это бессонные ночи, переезды, ремонты, наши детские болезни и подростковые выходки. И всё это время вы оставались командой. Вы научили меня главному: любовь — это не чувство, которое просто случается, а выбор, который делают каждый день. Спасибо вам за дом, в который всегда хочется вернуться. Пусть впереди будет ещё много лет — спокойных, тёплых и полных радости. За вас, мои дорогие!",
        "Дорогие гости, разрешите сказать несколько слов о двух самых важных людях в моей жизни. Тридцать лет назад они просто держались за руки и строили планы. Сегодня у них есть дом, дети, общие привычки и шутки, понятные только им двоим. Папа до сих пор приносит маме чай, а мама до сих пор смеётся над его анекдотами — даже над теми, что слышала сто раз. Вот это, по-моему, и есть настоящее счастье. Мама, папа, желаю вам здоровья, терпения и ещё много поводов улыбаться друг другу. За вашу любовь!",
        "Мама и папа, в детстве мне казалось, что вы просто всегда были вместе — как солнце и небо. Только повзрослев, понимаешь, сколько труда, терпения и нежности стоит за вашими тридцатью годами. Вы умели и спорить, и мириться, и поддерживать друг друга, когда было трудно. Вы показали нам, детям, как выглядит семья, в которой есть уважение. Сегодня я хочу поблагодарить вас за этот пример. Пусть ваш дом всегда будет полон гостей, смеха и внуков. Пусть здоровье не подводит, а любовь только крепнет. За юбиляров!",
      ],
      en: [
        "Mum, Dad, today you celebrate thirty years together, and I look at you with enormous admiration. Thirty years isn't just happy photos. It's sleepless nights, moving house, renovations, our childhood illnesses and teenage antics. And through all of it you stayed a team. You taught me the most important thing: love isn't a feeling that simply happens, it's a choice you make every day. Thank you for a home I always want to come back to. May many more years lie ahead — calm, warm and full of joy. To you, my dear ones!",
        "Dear guests, allow me to say a few words about the two most important people in my life. Thirty years ago they were simply holding hands and making plans. Today they have a home, children, shared habits and jokes only the two of them understand. Dad still brings Mum her tea, and Mum still laughs at his jokes — even the ones she's heard a hundred times. That, to me, is real happiness. Mum, Dad, I wish you good health, patience and many more reasons to smile at each other. To your love!",
        "Mum and Dad, as a child I thought you had simply always been together, like the sun and the sky. Only after growing up did I understand how much work, patience and tenderness lie behind your thirty years. You knew how to argue, how to make up, and how to hold each other up when times were hard. You showed us what a family built on respect looks like. Today I want to thank you for that example. May your home always be full of guests, laughter and grandchildren. May your health hold strong and your love keep growing. To the happy couple!",
      ],
      kk: [
        "Анашым, әкешім! Бүгін сіздердің бірге өткен отыз жылдарыңыз, мен сіздерге шексіз сүйсініп қараймын. Отыз жыл — тек бақытты суреттер емес. Бұл — ұйқысыз түндер, көшу мен жөндеу, біздің балалық ауруларымыз бен еркеліктеріміз. Соның бәрінде сіздер бір команда болып қалдыңыздар. Махаббат — күн сайын жасалатын таңдау екенін мен сіздерден үйрендім. Әрқашан оралғың келетін үй үшін рақмет. Сіздер үшін, қымбаттыларым!",
        "Құрметті қонақтар, өмірімдегі ең маңызды екі адам туралы бірер сөз айтайын. Отыз жыл бұрын олар жай ғана қол ұстасып, жоспар құрған еді. Бүгін олардың үйі, балалары, тек өздері ғана түсінетін әзілдері бар. Әкем әлі күнге анама шай әкеледі, ал анам оның әзілдеріне әлі де күледі — тіпті жүз рет естігендеріне де. Менің ойымша, нағыз бақыт осы. Сіздерге денсаулық пен бір-біріңізге күлімдеуге көп себеп тілеймін. Сіздердің махаббаттарыңыз үшін!",
        "Анашым мен әкешім, бала кезімде сіздер күн мен аспан сияқты әрқашан бірге болған секілді көрінетінсіздер. Есейгенде ғана осы отыз жылдың артында қаншама еңбек, сабыр мен нәзіктік тұрғанын түсіндім. Сіздер бізге сыйластық бар отбасының қандай болатынын көрсеттіңіздер. Осы үлгі үшін рақмет. Үйлеріңіз қонаққа, күлкіге және немерелерге толы болсын. Мерейтой иелері үшін!",
      ],
    },
  },
  {
    id: "new-year",
    title: { ru: "Новый год", en: "New Year", kk: "Жаңа жыл" },
    hint: { ru: "За праздничным столом", en: "At the festive table", kk: "Мерекелік дастарханда" },
    variants: {
      ru: [
        "Друзья, до боя курантов осталось совсем немного, так что буду краток. Давайте поблагодарим уходящий год. Он был разным: где-то щедрым, где-то строгим, но многому нас научил и подарил встречи, ради которых стоило жить. А теперь — о новом. Пусть в нём будет меньше спешки и больше настоящих моментов. Пусть сбудется то, о чём мы боимся говорить вслух. Пусть рядом остаются люди, с которыми можно и помолчать, и посмеяться. И пусть через год мы снова соберёмся за этим столом — все вместе. С Новым годом!",
        "Дорогие мои! Новый год — единственный праздник, когда взрослые люди официально разрешают себе верить в чудо. Давайте этим воспользуемся. Желаю, чтобы в новом году каждый из нас хотя бы раз удивил сам себя: решился на то, что откладывал, позвонил тому, по кому скучал, выучил то, о чём давно мечтал. Пусть неприятности обходят наши дома стороной, а хорошие новости приходят без опозданий. Пусть здоровье будет крепким, а планы — смелыми. Поднимем бокалы за год, который мы сделаем счастливым сами! С праздником!",
        "Друзья, посмотрите вокруг. За этим столом сидят люди, которые были рядом весь этот год — в радости, в заботах, в обычной суете. Это и есть самый главный подарок, и никакой Дед Мороз его не принесёт. Поэтому мой тост — за нас. За то, чтобы в новом году мы чаще встречались не только по праздникам. Чтобы помогали друг другу без просьб. Чтобы радовались чужим успехам, как своим. И чтобы каждое утро января и всех остальных месяцев начиналось с хорошего настроения. С Новым годом, мои дорогие!",
      ],
      en: [
        "Friends, midnight is almost here, so I'll keep it short. Let's thank the year that's leaving. It was a mixed one: generous at times, strict at others, but it taught us a lot and gave us meetings worth living for. Now, about the new one. May it bring less rushing and more real moments. May the things we're afraid to say out loud come true. May we keep close the people we can be quiet with and laugh with. And a year from now, may we all gather around this table again. Happy New Year!",
        "My dear friends! New Year's Eve is the only holiday when grown-ups officially allow themselves to believe in miracles. Let's make the most of it. I wish that in the new year each of us surprises ourselves at least once: tries what we kept putting off, calls the person we miss, learns what we've long dreamed of learning. May trouble pass our homes by and good news arrive on time. May our health be strong and our plans be bold. Let's raise our glasses to a year we'll make happy ourselves!",
        "Friends, look around you. At this table sit the people who were there all year — in the good times, the worries and the everyday rush. That's the greatest gift, and no Santa can bring it. So my toast is to us. In the new year, let's meet more often, not just on holidays. Let's help each other without being asked. Let's celebrate each other's wins as if they were our own. And may every morning of January — and every other month — start in a good mood. Happy New Year, my dears!",
      ],
      kk: [
        "Достар, сағат он екіні соғуға аз қалды, сондықтан қысқа айтамын. Өтіп бара жатқан жылға алғыс айтайық. Ол әртүрлі болды: бірде жомарт, бірде қатал, бірақ көп нәрсеге үйретті және қымбат кездесулер сыйлады. Ал жаңа жылда асығыстық азайып, шынайы сәттер көбейсін. Дауыстап айтуға батпайтын армандарымыз орындалсын. Келесі жылы осы дастарханның басына тағы да бәріміз бірге жиналайық. Жаңа жылыңыздар құтты болсын!",
        "Қымбаттыларым! Жаңа жыл — үлкендер де ғажайыпқа сенуге өздеріне рұқсат беретін жалғыз мереке. Соны пайдаланайық. Жаңа жылда әрқайсымыз өзімізді кем дегенде бір рет таңғалдырайық: кейінге қалдырған ісімізге бел буайық, сағынған адамымызға қоңырау шалайық. Жақсы жаңалықтар кешікпей келсін, денсаулығымыз мықты, жоспарларымыз батыл болсын. Өзіміз бақытты ететін жыл үшін!",
        "Достар, айналаңызға қараңызшы. Осы дастарханда жыл бойы қуанышта да, қиындықта да қасымызда болған адамдар отыр. Бұл — ең басты сыйлық, оны ешбір Аяз Ата әкелмейді. Сондықтан менің тостым — біз үшін. Жаңа жылда тек мерекеде ғана емес, жиі кездесейік. Бір-бірімізге сұратпай көмектесейік, басқаның жетістігіне өзіміздікіндей қуанайық. Жаңа жылдарыңыз құтты болсын, қымбаттыларым!",
      ],
    },
  },
  {
    id: "graduation",
    title: { ru: "Выпускной", en: "Graduation", kk: "Бітіру кеші" },
    hint: { ru: "Выпускникам и учителям", en: "For graduates and teachers", kk: "Түлектер мен ұстаздарға" },
    variants: {
      ru: [
        "Дорогие выпускники! Сегодня вы закрываете важную главу и открываете новую, пока ещё совсем чистую. Страшно? Немного. Интересно? Безумно. Помните: никто не ждёт, что вы сразу будете знать, кем хотите стать. Пробуйте, ошибайтесь, меняйте курс — это не провал, это путь. Берегите друзей, которых нашли за эти годы: однажды именно они напомнят вам, какими смелыми вы были в восемнадцать. И не забывайте учителей, которые верили в вас даже тогда, когда вы сами в себя не верили. За выпускников и их большое будущее!",
        "Друзья, ещё вчера мы опаздывали на первый урок, списывали домашку на перемене и считали дни до каникул. А сегодня мы стоим здесь — взрослые, нарядные и немного растерянные. Хочу поднять бокал за всё, что было: за смешные прозвища, за контрольные, которые мы пережили вместе, за учителей, которые терпели нас дольше, чем мы того заслуживали. И за всё, что будет: за новые города, первые зарплаты и мечты, которые обязательно сбудутся. Пусть через двадцать лет нам будет что вспомнить и чем гордиться. За нас, выпускники!",
        "Уважаемые учителя, родители и, конечно, виновники торжества! Говорят, диплом — это просто бумага. Но за этой бумагой — годы ранних подъёмов, бессонных ночей перед экзаменами и маленьких побед, о которых знают только самые близкие. Сегодня вы имеете полное право собой гордиться. Желаю вам найти дело, от которого загораются глаза, и людей, рядом с которыми хочется расти. Пусть знания пригодятся, а друзья останутся. И пусть жизнь всегда даёт вам ещё один шанс, если первый не сработал. За выпускников!",
      ],
      en: [
        "Dear graduates! Today you're closing an important chapter and opening a new, still completely blank one. Scary? A little. Exciting? Incredibly. Remember: nobody expects you to know right away who you want to become. Try things, make mistakes, change course — that's not failure, that's the path. Hold on to the friends you've made: one day they'll remind you how brave you were at eighteen. And don't forget the teachers who believed in you even when you didn't believe in yourselves. To the graduates and their big future!",
        "Friends, only yesterday we were late for first period, copying homework at break and counting the days to the holidays. And today here we are — grown-up, dressed up and a little lost. I want to raise a glass to everything that was: the silly nicknames, the tests we survived together, the teachers who put up with us longer than we deserved. And to everything ahead: new cities, first pay cheques, and dreams that will absolutely come true. May we have plenty to remember and be proud of in twenty years. To us, graduates!",
        "Dear teachers, parents and, of course, the stars of tonight! They say a diploma is just a piece of paper. But behind that paper are years of early mornings, sleepless nights before exams, and small victories only your closest people know about. Today you have every right to be proud. I wish you work that makes your eyes light up and people who make you want to grow. May your knowledge prove useful and your friends stay close. And may life always give you another chance when the first one doesn't work out. To the graduates!",
      ],
      kk: [
        "Қымбатты түлектер! Бүгін сендер маңызды бір тарауды жауып, жаңа, әлі таза бетті ашасыңдар. Қорқынышты ма? Сәл. Қызық па? Өте. Есте сақтаңдар: ешкім сендерден кім болғыларың келетінін бірден білуді күтпейді. Байқап көріңдер, қателесіңдер, бағытты өзгертіңдер — бұл сәтсіздік емес, бұл жол. Осы жылдары тапқан достарыңды бағалаңдар және өздеріңе сенбеген кезде де сендерге сенген ұстаздарыңды ұмытпаңдар. Түлектер мен олардың үлкен болашағы үшін!",
        "Достар, кеше ғана бірінші сабаққа кешігіп, үзілісте үй тапсырмасын көшіріп, демалысқа дейінгі күндерді санайтынбыз. Ал бүгін осында тұрмыз — ересек, сәнді әрі сәл абдыраған. Болғанның бәрі үшін: күлкілі лақап аттар, бірге өткен бақылау жұмыстары, бізге шыдаған ұстаздар үшін. Және алдағының бәрі үшін: жаңа қалалар, алғашқы жалақы, міндетті түрде орындалатын армандар үшін. Біз үшін, түлектер!",
        "Құрметті ұстаздар, ата-аналар және, әрине, мерекенің иелері! Диплом — жай ғана қағаз дейді. Бірақ оның артында ерте тұрған таңдар, емтихан алдындағы ұйқысыз түндер мен тек жақындарың ғана білетін кішкентай жеңістер жатыр. Бүгін сендер өздеріңді мақтан тұтуға толық құқылысыңдар. Көздерің жанатын іс пен қасында өскің келетін адамдар табыңдар. Білім кәдеге жарасын, достар қала берсін. Түлектер үшін!",
      ],
    },
  },
  {
    id: "retirement",
    title: { ru: "Проводы на пенсию", en: "Retirement send-off", kk: "Зейнетке шығарып салу" },
    hint: { ru: "Любимому коллеге", en: "For a dear colleague", kk: "Сүйікті әріптеске" },
    variants: {
      ru: [
        "Дорогая Галина Петровна! Сегодня у нас смешанные чувства: мы радуемся за вас и уже скучаем. Двадцать пять лет вы были сердцем нашего отдела. Вы знали ответ на любой вопрос, помнили все дни рождения и умели одной фразой разрядить самое напряжённое совещание. Многие из нас пришли сюда новичками, и именно вы научили нас работать — терпеливо и без единого упрёка. Теперь начинается время, которое принадлежит только вам: для сада, путешествий, внуков и любимых книг. Пусть каждый день будет неторопливым и радостным. Спасибо вам за всё!",
        "Коллеги, сегодня мы провожаем человека, без которого трудно представить наш офис. Галина Петровна, вы приходили раньше всех, а уходили, когда всё было в порядке. Вы никогда не говорили «это не моя работа» — вы просто брали и делали. Мы будем вспоминать ваш смех на кухне, ваши пироги по пятницам и ваше спокойное «ничего, разберёмся». Пусть пенсия станет не концом карьеры, а началом самого интересного отпуска в жизни. Здоровья вам, сил и новых увлечений. И помните: двери этого офиса для вас всегда открыты. За вас!",
        "Галина Петровна, многие думают, что пенсия — это отдых. А мы уверены: для вас это новый проект, просто без отчётов и дедлайнов. Наконец-то найдётся время на то, что годами откладывалось: на поездку к морю, на танцы, на неспешные утренние разговоры за чаем. Мы благодарим вас за опыт, которым вы щедро делились, за мудрые советы и за то, что с вами каждый рабочий день был немного теплее. Пусть новая глава будет яркой, здоровье — крепким, а внуки — послушными. Ну хотя бы иногда. За вас, наш дорогой коллега!",
      ],
      en: [
        "Dear Galina! Today our feelings are mixed: we're happy for you and we already miss you. For twenty-five years you've been the heart of our department. You knew the answer to every question, remembered every birthday and could calm the tensest meeting with a single sentence. Many of us arrived here as newcomers, and it was you who taught us the job — patiently and without a single reproach. Now begins a time that belongs only to you: for the garden, travel, grandchildren and favourite books. May every day be unhurried and joyful. Thank you for everything!",
        "Colleagues, today we're saying goodbye to someone it's hard to imagine our office without. Galina, you came in before everyone and left only when everything was in order. You never said \"that's not my job\" — you just got it done. We'll remember your laugh in the kitchen, your Friday pies and your calm \"don't worry, we'll sort it out\". May retirement be not the end of a career but the start of the most interesting holiday of your life. Good health, energy and new passions. And remember: our door is always open to you. To you!",
        "Galina, many people think retirement means rest. We're sure that for you it's a new project — just without reports and deadlines. At last there's time for everything you've put off for years: a trip to the sea, dancing, slow morning conversations over tea. Thank you for the experience you shared so generously, for your wise advice, and for making every working day a little warmer. May this new chapter be bright, your health strong and your grandchildren well-behaved. Well, at least sometimes. To you, our dear colleague!",
      ],
      kk: [
        "Қымбатты Галина Петровна! Бүгін көңіліміз екіұдай: сіз үшін қуанамыз әрі қазірдің өзінде сағынып отырмыз. Жиырма бес жыл бойы сіз біздің бөліміміздің жүрегі болдыңыз. Кез келген сұрақтың жауабын білдіңіз, барлық туған күндерді есте сақтадыңыз, ең шиеленіскен жиналысты бір ауыз сөзбен жұмсарта алдыңыз. Енді тек өзіңізге тиесілі уақыт басталады: бау-бақшаға, саяхатқа, немерелерге. Әр күніңіз асықпай, қуанышпен өтсін. Бәрі үшін рақмет сізге!",
        "Әріптестер, бүгін біз кеңсемізді онсыз елестету қиын адамды шығарып саламыз. Галина Петровна, сіз бәрінен бұрын келіп, бәрі реттелгенде ғана кететінсіз. «Бұл менің жұмысым емес» деп ешқашан айтқан жоқсыз. Асүйдегі күлкіңізді, жұма сайынғы бәлішіңізді және «ештеңе етпейді, реттейміз» деген сабырлы сөзіңізді сағынамыз. Зейнет — мансаптың соңы емес, өмірдегі ең қызық демалыстың басы болсын. Сіз үшін!",
        "Галина Петровна, көпшілік зейнетті демалыс деп ойлайды. Ал біз сенімдіміз: сіз үшін бұл — жаңа жоба, тек есептер мен мерзімдерсіз. Енді жылдар бойы кейінге қалған істерге уақыт табылады: теңізге сапар, би, таңертеңгі асықпай ішетін шай. Мол тәжірибеңізбен бөліскеніңіз үшін, дана кеңестеріңіз үшін рақмет. Жаңа тарауыңыз жарқын, денсаулығыңыз мықты болсын. Сіз үшін, қымбатты әріптесіміз!",
      ],
    },
  },
  {
    id: "housewarming",
    title: { ru: "Новоселье", en: "Housewarming", kk: "Қоныс той" },
    hint: { ru: "Хозяевам нового дома", en: "For the new homeowners", kk: "Жаңа үй иелеріне" },
    variants: {
      ru: [
        "Дорогие хозяева! Говорят, дом — это не стены, а люди, которые в нём живут. Но давайте честно: стены у вас тоже отличные! Желаю, чтобы в этом доме всегда было тепло — в любое время года. Чтобы на кухне всегда пахло чем-то вкусным, а в прихожей не переводилась обувь гостей. Чтобы соседи были добрыми, трубы — надёжными, а ремонт закончился раньше, чем терпение. И чтобы каждый вечер вам хотелось возвращаться сюда, потому что здесь вас ждут. За новый дом и его счастливых хозяев!",
        "Друзья, сегодня мы впервые сидим за этим столом, а значит, у этого дома начинается своя история. Пусть она будет доброй. Пусть первые месяцы, пока вы ищете, где лежат ложки, а где — зарядка от телефона, пройдут весело. Пусть эти комнаты узнают много смеха, шумных праздников и тихих счастливых вечеров. Пусть окна смотрят на солнце, а двери открываются только для хороших людей. Ну и, конечно, пусть нас приглашают сюда почаще! За уют, за новоселье, за хозяев!",
        "Дорогие Асель и Ерлан! Я помню, как вы рассказывали об этом доме, когда он был ещё только мечтой. И вот мы здесь — сидим в нём и поднимаем бокалы за вашу смелость. Купить, переехать, обустроить — это всегда маленький подвиг. Желаю, чтобы этот дом отплатил вам за все хлопоты: берёг вас, грел, собирал вместе. Пусть здесь звучат детские голоса, пусть сюда возвращаются из долгих поездок и приходят друзья без повода. И пусть самой частой фразой в этих стенах будет «как хорошо дома». За новоселье!",
      ],
      en: [
        "Dear hosts! They say a home isn't the walls but the people who live in it. But let's be honest — your walls are great too! May this house always be warm, whatever the season. May the kitchen always smell of something delicious and the hallway never run out of guests' shoes. May the neighbours be kind, the pipes reliable, and may the renovation end before your patience does. And every evening may you want to come back here, because someone is waiting for you. To the new home and its happy owners!",
        "Friends, today we're sitting at this table for the first time, which means this home is starting its own story. May it be a good one. May the first months — while you hunt for the spoons and the phone charger — be fun. May these rooms hear plenty of laughter, loud parties and quiet happy evenings. May the windows face the sun and the door open only for good people. And of course, may we be invited here often! To cosiness, to the housewarming, to the hosts!",
        "Dear Asel and Yerlan! I remember you talking about this home when it was still just a dream. And here we are — sitting in it and raising our glasses to your courage. Buying, moving, settling in — it's always a small act of heroism. May this house repay you for all the hassle: protect you, warm you and bring you together. May children's voices ring here, may you come back here from long trips, and may friends drop by for no reason. And may the words heard most often within these walls be \"it's so good to be home\". To the housewarming!",
      ],
      kk: [
        "Қымбатты үй иелері! Үй — қабырға емес, онда тұратын адамдар дейді. Бірақ шынымды айтсам, қабырғаларыңыз да керемет! Бұл үйде жылдың кез келген мезгілінде жылы болсын. Асүйден дәмді ас иісі кетпесін, табалдырықтан қонақ үзілмесін. Көршілер мейірімді, құбырлар берік болсын, ал жөндеу шыдамнан бұрын аяқталсын. Әр кеш сайын осында оралғыларыңыз келсін, өйткені мұнда сіздерді күтеді. Жаңа үй мен оның бақытты иелері үшін!",
        "Достар, бүгін біз осы дастарханның басында алғаш рет отырмыз, демек, бұл үйдің өз тарихы басталды. Ол жақсы тарих болсын. Қасықтар мен телефон зарядтағышының қайда жатқанын іздеген алғашқы айлар көңілді өтсін. Бұл бөлмелер көп күлкіні, дүбірлі мерекелерді және тыныш бақытты кештерді көрсін. Терезелер күнге қарасын, есік тек жақсы адамдарға ашылсын. Әрине, бізді де жиі шақырып тұрыңыздар! Қоныс той құтты болсын!",
        "Қымбатты Әсел мен Ерлан! Бұл үй әлі арман болып жүргенде ол туралы қалай айтқандарыңыз есімде. Міне, біз осы үйде отырып, сіздердің батылдықтарыңыз үшін тост көтеріп отырмыз. Бұл үй барлық әуре-сарсаңның қайтарымын берсін: сіздерді сақтасын, жылытсын, бір дастарханға жинасын. Мұнда балалардың үні естілсін, достар себепсіз келіп тұрсын. Бұл қабырғаларда ең жиі айтылатын сөз «үйдей жер жоқ» болсын. Шаңырақтарыңыз берік болсын!",
      ],
    },
  },
  {
    id: "newborn",
    title: { ru: "Рождение ребёнка", en: "A new baby", kk: "Шілдехана" },
    hint: { ru: "Молодым родителям", en: "For the new parents", kk: "Жас ата-анаға" },
    variants: {
      ru: [
        "Дорогие Айгерим и Данияр! Совсем недавно вас было двое, а теперь в вашем доме живёт маленький человек, который уже успел стать самым главным. Впереди бессонные ночи, первые зубы, первые шаги и первое «мама» — или, кто знает, может быть, сразу «папа». Желаю вам сил и терпения, а малышу — крепкого здоровья и спокойного сна, хотя бы иногда. Пусть он растёт в любви — смелым, любопытным и добрым. И пусть каждый день рядом с ним будет полон маленьких чудес. За новорождённого и его счастливых родителей!",
        "Друзья, сегодня мы празднуем рождение нового человека. Подумайте только: где-то сейчас спит малыш, у которого впереди вся жизнь — первые книги, первые друзья, первая любовь, собственные открытия. А у его родителей впереди самое большое приключение. Айгерим, Данияр, не бойтесь ошибаться и не слушайте всех советчиков сразу — вы лучше всех знаете своего ребёнка. Пусть ваш дом будет наполнен смехом, а любая усталость окупается одной улыбкой. За здоровье малыша и за маму с папой!",
        "Дорогие родители! Есть события, после которых жизнь делится на «до» и «после». Сегодня у вас наступило самое счастливое «после». Теперь вы знаете, как можно любить человека, с которым знакомы всего несколько дней. Желаю, чтобы ваш малыш рос здоровым и весёлым, чтобы он унаследовал мамину улыбку, папино упорство и доброту вас обоих. А бабушкам и дедушкам — побольше сил: их помощь скоро очень понадобится. Пусть детство вашего ребёнка будет долгим и счастливым. За нового члена семьи!",
      ],
      en: [
        "Dear Aigerim and Daniyar! Not long ago there were two of you, and now your home has a tiny person who has already become the most important one. Ahead are sleepless nights, first teeth, first steps and the first \"mama\" — or, who knows, maybe straight away \"dada\". I wish you strength and patience, and the little one good health and peaceful sleep — at least sometimes. May the baby grow up surrounded by love: brave, curious and kind. And may every day together be full of small miracles. To the newborn and the happy parents!",
        "Friends, today we're celebrating the birth of a new person. Just think: somewhere right now a baby is sleeping with a whole life ahead — first books, first friends, first love, their very own discoveries. And the parents have their greatest adventure ahead. Aigerim, Daniyar, don't be afraid of mistakes, and don't listen to every adviser at once — you know your child better than anyone. May your home be full of laughter, and may any tiredness be paid back with a single smile. To the baby's health, and to Mum and Dad!",
        "Dear parents! Some events split life into \"before\" and \"after\". Today your happiest \"after\" has begun. Now you know how you can love someone you've known for only a few days. I wish your little one grows up healthy and cheerful, with Mum's smile, Dad's determination and the kindness of you both. And to the grandparents — plenty of energy, because your help will be needed very soon. May your child's childhood be long and happy. To the newest member of the family!",
      ],
      kk: [
        "Қымбатты Айгерім мен Данияр! Жақында ғана екеу едіңіздер, ал енді үйлеріңізде ең басты адамға айналып үлгерген кішкентай адам тұрады. Алда ұйқысыз түндер, алғашқы тістер, алғашқы қадамдар және алғашқы «мама» немесе, кім біледі, бірден «папа» деген сөз бар. Сіздерге күш пен сабыр, ал сәбиге мықты денсаулық пен тыныш ұйқы тілеймін. Ол махаббатқа бөленіп, батыл, білуге құмар әрі мейірімді болып өссін. Сәби мен оның бақытты ата-анасы үшін!",
        "Достар, бүгін біз жаңа адамның дүниеге келуін тойлап отырмыз. Ойлап қараңызшы: қазір бір жерде алдында бүкіл өмірі бар сәби ұйықтап жатыр — алғашқы кітаптары, алғашқы достары, өз ашылымдары. Ал ата-анасының алдында ең үлкен шытырман оқиға тұр. Айгерім, Данияр, қателесуден қорықпаңыздар және барлық кеңесшіні бірден тыңдамаңыздар — балаларыңызды сіздерден артық ешкім білмейді. Үйлеріңіз күлкіге толсын. Сәбидің денсаулығы және анасы мен әкесі үшін!",
        "Қымбатты ата-ана! Өмірді «дейін» және «кейін» деп бөлетін оқиғалар болады. Бүгін сіздердің өмірлеріңізде ең бақытты «кейін» басталды. Сәбилеріңіз сау әрі көңілді болып өссін: анасының күлкісін, әкесінің табандылығын және екеуіңіздің мейірімдеріңізді алсын. Ал әжелер мен аталарға көбірек күш тілеймін — олардың көмегі жақында өте қажет болады. Шілдеханаларыңыз құтты болсын!",
      ],
    },
  },
  {
    id: "corporate",
    title: { ru: "Корпоратив", en: "Office party", kk: "Корпоратив" },
    hint: { ru: "Для всей команды", en: "For the whole team", kk: "Бүкіл командаға" },
    variants: {
      ru: [
        "Коллеги, этот год был непростым, и именно поэтому я горжусь нашей командой. Мы сдавали проекты в срок, когда это казалось невозможным, спорили до хрипоты и всё равно находили решения. Но главное — мы оставались людьми: прикрывали друг друга, делились идеями и печеньем. Хорошая команда — это не та, где никогда не бывает трудно, а та, где никто не остаётся один. Давайте поднимем бокалы за каждого, кто сидит за этим столом. Пусть следующий год принесёт интересные задачи, достойные премии и поменьше срочных писем в пятницу вечером. За нас!",
        "Дорогие коллеги! Сегодня можно не думать о дедлайнах, отчётах и планёрках — хотя бы до понедельника. Хочу сказать спасибо всем вам. Тем, кто приходит первым и уходит последним. Тем, кто умеет пошутить в самый напряжённый момент. Тем, кто тихо делает свою работу так хорошо, что её замечают, только когда человек уходит в отпуск. Без вас эта компания была бы просто офисом. Желаю нам в новом году роста, смелых идей и такой же дружной атмосферы. За нашу команду!",
        "Друзья — а сегодня мы именно друзья, а не коллеги! Каждый год в это время я думаю о том, сколько всего мы прошли вместе: запуски, переезды, бесконечные созвоны и тот самый проект, о котором лучше не вспоминать. Мы выдержали всё это, потому что умеем доверять друг другу. Желаю, чтобы работа приносила не только зарплату, но и удовольствие. Чтобы руководство слышало идеи, а идеи становились результатами. И чтобы на следующем корпоративе нас было ещё больше. За успех и за людей, которые его создают!",
      ],
      en: [
        "Colleagues, this year wasn't easy, and that's exactly why I'm proud of our team. We delivered on time when it seemed impossible, argued until we were hoarse and still found solutions. But most importantly, we stayed human: we covered for each other and shared ideas — and biscuits. A good team isn't one where things are never hard; it's one where nobody is left alone. Let's raise our glasses to everyone at this table. May next year bring interesting challenges, well-earned bonuses and fewer urgent emails on Friday evenings. To us!",
        "Dear colleagues! Tonight we can forget about deadlines, reports and stand-ups — at least until Monday. I want to say thank you to all of you. To those who arrive first and leave last. To those who can crack a joke at the tensest moment. To those who quietly do their work so well that it's only noticed when they go on holiday. Without you this company would just be an office. I wish us growth, bold ideas and the same friendly spirit in the new year. To our team!",
        "Friends — and tonight we really are friends, not colleagues! Every year around this time I think about how much we've been through together: launches, office moves, endless calls, and that one project we'd better not mention. We got through it all because we trust each other. May our work bring not only a salary but real satisfaction. May management hear our ideas, and may those ideas turn into results. And may there be even more of us at the next party. To success and to the people who make it happen!",
      ],
      kk: [
        "Әріптестер, бұл жыл оңай болған жоқ, сондықтан да командамызды мақтан тұтамын. Мүмкін емес сияқты көрінгенде де жобаларды уақтылы тапсырдық, қызу дауластық, бірақ әрдайым шешім таптық. Ең бастысы — бір-бірімізге арқа сүйедік, идеялармен де, печеньемен де бөлістік. Жақсы команда — қиындығы жоқ команда емес, ешкім жалғыз қалмайтын команда. Келесі жыл қызық міндеттер мен лайықты сыйақылар әкелсін, ал жұма кешкі шұғыл хаттар азайсын. Біз үшін!",
        "Қымбатты әріптестер! Бүгін мерзімдер мен есептерді ұмытуға болады — кем дегенде дүйсенбіге дейін. Бәріңізге алғыс айтқым келеді. Бәрінен бұрын келіп, бәрінен кейін кететіндерге. Ең шиеленіскен сәтте әзілдей алатындарға. Өз жұмысын соншалықты жақсы атқаратындықтан, демалысқа кеткенде ғана байқалатындарға. Сіздерсіз бұл компания жай ғана кеңсе болар еді. Біздің команда үшін!",
        "Достар, бүгін біз әріптес емес, нағыз достармыз! Әр жылы осы кезде бірге қаншама жолдан өткенімізді ойлаймын: іске қосулар, көшулер, шексіз қоңыраулар және еске алмаған дұрыс болатын сол жоба. Біз бәріне шыдадық, өйткені бір-бірімізге сене аламыз. Жұмыс тек жалақы емес, қуаныш та әкелсін. Идеялар естіліп, нәтижеге айналсын. Табыс және оны жасайтын адамдар үшін!",
      ],
    },
  },
  {
    id: "mom-birthday",
    title: { ru: "День рождения мамы", en: "Mum's birthday", kk: "Анамның туған күні" },
    hint: { ru: "Самому родному человеку", en: "For the dearest person", kk: "Ең жақын жанға" },
    variants: {
      ru: [
        "Мамочка, с днём рождения! Сегодня все тосты за тебя, но этот — особенный. Спасибо тебе за то, что ты всегда была рядом: на школьных утренниках, в больничных коридорах, на всех моих маленьких и больших победах. Ты умеешь найти нужные слова, даже когда я ещё не понимаю, что чувствую. Твои руки делают уютным любой дом, а твой голос по телефону — любой день. Желаю тебе здоровья, спокойствия и времени для себя — ты заслужила его как никто. Пусть сбывается всё, о чём ты мечтаешь. Я тебя очень люблю. За маму!",
        "Дорогие гости, позвольте сказать несколько слов о самой важной женщине в моей жизни. Мама — это человек, который знает о тебе всё и всё равно любит. Который помнит твой любимый суп из детства и до сих пор напоминает надеть шапку. Мама, с годами я всё лучше понимаю, сколько сил ты в нас вложила и как часто отказывалась от своего ради нас. Сегодня твой день — отдыхай, радуйся и ни о чём не беспокойся. Пусть каждый год приносит тебе только хорошие новости. За тебя, мама!",
        "Мама, сегодня я хочу поблагодарить тебя не за что-то большое, а за мелочи, из которых и состоит счастье. За горячий чай, когда мне грустно. За записки в ланчбоксе. За то, что ты никогда не говорила «я же предупреждала», даже когда была права. За смех на кухне и долгие разговоры допоздна. Ты научила меня быть добрее, честнее и смелее. Желаю тебе здоровья, лёгкости и людей рядом, которые берегут тебя так же, как ты бережёшь нас. С днём рождения, любимая мама! За тебя!",
      ],
      en: [
        "Mum, happy birthday! Every toast today is for you, but this one is special. Thank you for always being there: at school concerts, in hospital corridors, and at all my victories, big and small. You find the right words even when I don't yet understand what I feel. Your hands make any home cosy, and your voice on the phone makes any day better. I wish you health, peace and time for yourself — you deserve it more than anyone. May everything you dream of come true. I love you so much. To Mum!",
        "Dear guests, let me say a few words about the most important woman in my life. A mum is someone who knows everything about you and loves you anyway. Who remembers your favourite childhood soup and still reminds you to wear a hat. Mum, the older I get, the better I understand how much of yourself you've given us, and how often you put your own wishes aside for ours. Today is your day — rest, enjoy it and don't worry about a thing. May every year bring you only good news. To you, Mum!",
        "Mum, today I want to thank you not for something big, but for the little things happiness is made of. For hot tea when I'm sad. For notes in my lunchbox. For never saying \"I told you so\", even when you were right. For laughter in the kitchen and long talks late into the night. You taught me to be kinder, more honest and braver. I wish you health, lightness and people around you who take care of you the way you take care of us. Happy birthday, dear Mum! To you!",
      ],
      kk: [
        "Анашым, туған күніңмен! Бүгін барлық тост сен үшін, бірақ мынау — ерекше. Әрқашан қасымда болғаның үшін рақмет: мектептегі ертеңгіліктерде де, аурухана дәліздерінде де, үлкенді-кішілі барлық жеңістерімде де. Не сезініп тұрғанымды өзім түсінбей тұрғанда да, сен дұрыс сөз таба білесің. Саған денсаулық, тыныштық және өзіңе арналған уақыт тілеймін — сен оған бәрінен де лайықсың. Армандарыңның бәрі орындалсын. Мен сені қатты жақсы көремін. Анам үшін!",
        "Құрметті қонақтар, өмірімдегі ең маңызды әйел туралы бірер сөз айтуға рұқсат етіңіздер. Ана — сен туралы бәрін біліп, бәрібір жақсы көретін адам. Балалықтағы сүйікті сорпаңды есте сақтап, әлі күнге бас киім киюді ескертетін адам. Анашым, жылдар өткен сайын бізге қаншама күш жұмсағаныңды жақсырақ түсінемін. Бүгін сенің күнің: демал, қуан, ештеңеге алаңдама. Сен үшін, анашым!",
        "Анашым, бүгін саған үлкен нәрсе үшін емес, бақыт құралатын ұсақ-түйек үшін алғыс айтқым келеді. Көңілім түскенде берген ыстық шайың үшін. Асүйдегі күлкі мен түн ортасына дейінгі әңгімелер үшін. Дұрыс болсаң да, «мен саған айтып едім ғой» деп ешқашан айтпағаның үшін. Сен мені мейірімдірек, адалырақ, батылырақ болуға үйреттің. Туған күніңмен, ардақты анам! Сен үшін!",
      ],
    },
  },
];

export function getToastScenario(id: string | undefined): ToastScenario | undefined {
  return TOAST_SCENARIOS.find((s) => s.id === id);
}

// ── Saved state per scenario & language ─────────────────────────────────────
// `variant` — which ready-made text is shown; `custom` — the player's edit
// (overrides the variant until «Заменить» picks another one).
export const TOASTS_STORAGE_PREFIX = "@kingspeech_toasts_v1";
export const toastStorageKey = (id: string, lang: Lang) => `${TOASTS_STORAGE_PREFIX}:${id}:${lang}`;
export type ToastSaved = { variant: number; custom?: string };
