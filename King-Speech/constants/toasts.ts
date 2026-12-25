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
  | "housewarming"
  | "newborn"
  | "corporate"
  | "mom-birthday"
  | "engagement"
  | "nauryz"
  | "march-8"
  | "dad-birthday"
  | "reunion"
  | "teacher"
  | "colleague-birthday"
  | "friends-gathering";

type L<T> = Record<Lang, T>;

export type ToastScenario = {
  id: ToastScenarioId;
  title: L<string>;
  hint: L<string>;
  /** shown only from this age: a 7-year-old has no graduation or office party yet */
  minAge?: number;
  variants: L<[string, string, string]>;
};

export const TOAST_SCENARIOS: ToastScenario[] = [
  {
    id: "wedding",
    title: { ru: "Свадьба", en: "Wedding", kk: "Үйлену тойы" },
    hint: { ru: "Для молодожёнов", en: "For the newlyweds", kk: "Жас жұбайларға" },
    minAge: 14, // a wedding toast is an adult's speech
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
        "Қымбатты Дана мен Арман! Неке дегеніміз — екі адамның бір-біріне емес, бір бағытқа қарауы дейді. Бірақ сендердің бір-біріңе қалай қарайтындарыңды бәріміз көріп отырмыз — шынымды айтсам, одан бас тартуға кеңес бермеймін. Үйлеріңде үлкен жоспарларға да, кішкентай ермектерге де орын болсын: жексенбідегі құймаққа да, қай фильмді қосамыз деген дауға да, екеуге ғана жайлы тыныштыққа да. Әр қиын күн «біз бәрін еңсереміз» деген сөзбен, ал әр жақсы күн «есіңде ме, біз…» деген сөзбен аяқталсын. Бір-біріңе әрқашан әлемдегі ең қызықты адам болып қала берулерің үшін бокал көтеремін. Бақытты болыңдар!",
        "Достар, бір минут назар аударыңыздаршы! Махаббат — үлкен сөздер емес, жүздеген кішкентай іс-әрекет. Бұл — саған торттың соңғы кесегін қалдыру. Пиязды ұнатпайтыныңды есте сақтау. Метроның жанында қолшатырмен күтіп тұру. Дана мен Арман, сендер мұны қазірдің өзінде істей білесіңдер — бәріміз көрдік. Сондықтан осы ұсақ-түйек ешкім байқамайтын әдетке айналмасын. Байқаңдар, алғыс айтыңдар, бір-біріңді таңғалдырыңдар. Ал біз, достарың, қасыңда болуға уәде береміз — тойда да, көшуге көмек керек болғанда да. Жас жұбайлар үшін! Бақытты болыңдар!",
        "Қымбатты жас жұбайлар! Той бір күнге созылады, ал отбасылық өмір — бүкіл ғұмырға. Бұл, бәлкім, бүгінгі кештің ең жақсы жаңалығы. Алда қаншама нәрсе алғаш рет болады: алғашқы ортақ демалыс, алғашқы шын ренжіс пен алғашқы татуласу, өз үйлеріңдегі алғашқы шырша. Ренжістерің қысқа, татуласуларың жылы болсын. Бір әзілге бірге күліңдер, «кешір» және «рақмет» деуден ешқашан тартынбаңдар. Ал көп жылдан кейін өз балаларыңның тойында отырып, бүгінгі күнді еске алып жымиыңдар. Жылдар өткен сайын нығая түсетін махаббат үшін! Бақытты болыңдар!",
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
        "Достар, Тимур үшін бокал көтерейік! Біз танысқалы көп жыл өтті, кім кімді қай қызыққа тартқанын енді есіме түсіре алмаймын. Бірақ бір нәрсе анық есімде: бірдеңе дұрыс болмаса, Тимур бірінші болып жетеді — артық сұрақсыз, кейде түнгі сағат үште, кейде пиццамен. Мұндай адамдар сирек кездеседі, солардың бірі менің досым болғаны — үлкен бақыт. Тимур, бұл жыл жақсы жаңалықтарға, батыл шешімдерге және жылдар бойы айтып жүретін саяхаттарға жомарт болсын. Ал біз әрқашанғыдай қасыңда боламыз. Туған күніңмен, досым!",
        "Тимур, бүгін сенің күнің, сондықтан қарапайым күндері айтуға ыңғайсыз сөздерді айтқым келеді. Бар болғаның үшін рақмет. Адал кеңестерің үшін — тіпті сұрамаған кезде де. Көзден жас аққанша күлген сәттер үшін және сөз қажет болмағанда үнсіз қасымда болғаның үшін. Сен қарапайым кешті естелікке, ал ауыр аптаны әзілге айналдыра білесің. Армандарың «бір күні» емес, дәл осы жылы орындалсын. Қасыңда әрқашан сені біз сияқты бағалайтын адамдар болсын. Сен үшін, досым!",
        "Құрметті қонақтар, менің тостым қысқа, бірақ өте маңызды. Кейбір адамдармен көңілді. Кейбір адамдарға сенуге болады. Ал Тимур бұл екеуін қатар ұстай алады. Осы жылдары біз бірге өстік, біраз ақылымыз толды — әйтеуір, тырыстық — және талай нәрсені бірге бастан өткердік. Тимур, жаңа жасыңда шын қуантатын нәрселердің бәріне күшің де, уақытың да жетсін. Жұмысың рахат, жолың қызық, үйің тыныш болсын. Туған күніңмен! Туған күн иесі үшін!",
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
        "Анашым, әкешім! Бүгін сіздер бірге өткен отыз жылды тойлап отырсыздар, ал мен сіздерге шексіз сүйсініп қараймын. Отыз жыл — тек бақытты суреттер емес. Бұл — ұйқысыз түндер, көшу мен жөндеу, біздің балалық ауруларымыз бен жасөспірім кездегі тентектіктеріміз. Соның бәрінде сіздер бір команда болып қала бердіңіздер. Сіздер маған ең бастысын үйреттіңіздер: махаббат — жай ғана пайда болатын сезім емес, күн сайын жасалатын таңдау. Әрқашан оралғың келетін үй үшін рақмет. Алда тағы көп жыл болсын — тыныш, жылы әрі қуанышқа толы. Сіздер үшін, қымбаттыларым!",
        "Құрметті қонақтар, өмірімдегі ең маңызды екі адам туралы бірер сөз айтуға рұқсат етіңіздер. Отыз жыл бұрын олар жай ғана қол ұстасып, жоспар құратын. Бүгін олардың үйі, балалары, ортақ әдеттері және тек екеуі ғана түсінетін әзілдері бар. Әкем әлі күнге анама шай әкеледі, ал анам оның әзілдеріне әлі де күледі — тіпті жүз рет естігендеріне де. Менің ойымша, нағыз бақыт осы. Анашым, әкешім, сіздерге денсаулық, сабыр және бір-біріңізге күлімдеуге тағы көп себеп тілеймін. Махаббаттарыңыз үшін!",
        "Анашым мен әкешім, бала кезімде сіздер күн мен аспан сияқты әрқашан бірге болған секілді көрінетінсіздер. Есейгенде ғана осы отыз жылдың артында қаншама еңбек, сабыр мен нәзіктік тұрғанын түсіндім. Сіздер дауласа да, татуласа да білдіңіздер, қиын кезде бір-біріңізге тірек болдыңыздар. Бізге, балаларыңызға, сыйластық бар отбасының қандай болатынын көрсеттіңіздер. Бүгін осы үлгі үшін алғыс айтқым келеді. Үйлеріңіз қонаққа, күлкіге және немерелерге толы болсын. Денсаулықтарыңыз мықты болып, махаббаттарыңыз нығая берсін. Мерейтой иелері үшін!",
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
        "Достар, сағат он екіні соғуға аз қалды, сондықтан қысқа айтамын. Өтіп бара жатқан жылға алғыс айтайық. Ол әртүрлі болды: бірде жомарт, бірде қатал, бірақ көп нәрсеге үйретті және өмір сүруге тұрарлық кездесулер сыйлады. Ал енді жаңа жыл туралы. Онда асығыстық азайып, шынайы сәттер көбейсін. Дауыстап айтуға батпайтын армандарымыз орындалсын. Қасымызда бірге үнсіз отыруға да, күлуге де болатын адамдар қалсын. Ал бір жылдан кейін осы дастарханның басына тағы да бәріміз бірге жиналайық. Жаңа жылыңыздар құтты болсын!",
        "Қымбаттыларым! Жаңа жыл — ересектер ғажайыпқа сенуге өздеріне ресми түрде рұқсат беретін жалғыз мереке. Соны пайдаланып қалайық. Жаңа жылда әрқайсымыз өзімізді кем дегенде бір рет таңғалдырайық: кейінге қалдырған ісімізге бел буайық, сағынған адамымызға қоңырау шалайық, көптен армандаған нәрсені үйренейік. Қиындықтар үйімізді айналып өтсін, ал жақсы жаңалықтар кешікпей келсін. Денсаулығымыз мықты, жоспарларымыз батыл болсын. Бақытты етіп өзіміз жасайтын жыл үшін бокал көтерейік! Мерекелеріңіз құтты болсын!",
        "Достар, айналаңызға қараңызшы. Осы дастарханда жыл бойы қуанышта да, уайымда да, күнделікті әбігерде де қасымызда болған адамдар отыр. Бұл — ең басты сыйлық, оны ешбір Аяз Ата әкеле алмайды. Сондықтан менің тостым — біз үшін. Жаңа жылда тек мерекеде ғана емес, жиі кездесейік. Бір-бірімізге сұратпай көмектесейік. Басқаның жетістігіне өзіміздікіндей қуанайық. Қаңтардың да, қалған айлардың да әр таңы жақсы көңіл-күймен басталсын. Жаңа жылдарыңыз құтты болсын, қымбаттыларым!",
      ],
    },
  },
  {
    id: "graduation",
    title: { ru: "Выпускной", en: "Graduation", kk: "Бітіру кеші" },
    hint: { ru: "От лица выпускника", en: "From a graduate", kk: "Түлектің атынан" },
    // a graduate's own toast: shown from 17, when the player is one
    minAge: 17,
    variants: {
      ru: [
        "Друзья, ещё вчера мы опаздывали на первый урок, списывали домашку на перемене и считали дни до каникул. А сегодня стоим здесь — нарядные, взрослые и немного растерянные. Хочу сказать спасибо за всё, что было: за смешные прозвища, за контрольные, которые мы пережили вместе, за учителей, которые терпели нас дольше, чем мы того заслуживали. И за всё, что будет: новые города, первые победы и мечты, которые обязательно сбудутся. Пусть через двадцать лет нам будет что вспомнить и чем гордиться. За нас, выпускники!",
        "Дорогие учителя, мамы и папы! Сегодня я говорю от имени всех, кто сегодня выпускается. Мы знаем, что были непростыми: забывали тетради, спорили, проверяли ваше терпение на прочность. Но именно вы научили нас не сдаваться, задавать вопросы и верить в себя. Спасибо за каждый вечер, когда вы проверяли наши работы, и за каждое «у тебя получится». Мы обещаем не подвести: найти своё дело, оставаться честными и звонить домой чаще, чем раз в неделю. За наших учителей и родителей — спасибо вам!",
        "Одноклассники, посмотрите друг на друга. Через пару месяцев мы разъедемся по разным городам, и такого вечера — когда все вместе, в одном зале — может больше не случиться. Поэтому давайте его запомним. Страшно? Немного. Интересно? Безумно. Никто не обязан сегодня точно знать, кем станет: будем пробовать, ошибаться и менять курс — это не провал, это путь. Главное — не теряйте друг друга. Пишите, приезжайте, зовите на свои первые большие победы. За нас, за нашу дружбу и за то, чтобы мы встретились снова!",
      ],
      en: [
        "Friends, only yesterday we were late for first period, copying homework at break and counting the days to the holidays. And today here we are — dressed up, grown-up and a little lost. I want to say thank you for everything that was: the silly nicknames, the tests we survived together, the teachers who put up with us longer than we deserved. And for everything ahead: new cities, first victories and dreams that will absolutely come true. May we have plenty to remember and be proud of in twenty years. To us, graduates!",
        "Dear teachers, mums and dads! Tonight I'm speaking for everyone who graduates today. We know we weren't easy: we forgot our notebooks, argued and tested your patience. But you taught us not to give up, to ask questions and to believe in ourselves. Thank you for every evening spent marking our work and for every \"you can do it\". We promise not to let you down: to find our calling, stay honest and call home more than once a week. To our teachers and parents — thank you!",
        "Classmates, look at each other. In a couple of months we'll scatter to different cities, and an evening like this — all of us together in one room — may never happen again. So let's remember it. Scared? A little. Excited? Incredibly. Nobody has to know today exactly who they'll become: we'll try, make mistakes and change course — that's not failure, that's the path. Just don't lose each other. Write, visit, invite each other to your first big wins. To us, to our friendship, and to meeting again!",
      ],
      kk: [
        "Достар, кеше ғана бірінші сабаққа кешігіп, үзілісте үй тапсырмасын көшіріп, демалысқа дейінгі күндерді санайтынбыз. Ал бүгін осында тұрмыз — сәнді, ересек әрі сәл абдыраған. Болғанның бәрі үшін рақмет айтқым келеді: күлкілі лақап аттар үшін, бірге аман өткен бақылау жұмыстары үшін, бізге лайығымыздан да ұзақ шыдаған ұстаздар үшін. Және алдағының бәрі үшін: жаңа қалалар, алғашқы жеңістер, міндетті түрде орындалатын армандар үшін. Жиырма жылдан кейін еске алатын да, мақтан тұтатын да нәрсеміз көп болсын. Біз үшін, түлектер!",
        "Құрметті ұстаздар, аналар мен әкелер! Бүгін мен осы күні түлек атанған барлығымыздың атымыздан сөйлеймін. Біз оңай болмағанымызды білеміз: дәптерімізді ұмыттық, дауластық, сабырларыңызды сынадық. Бірақ дәл сіздер бізге берілмеуді, сұрақ қоюды және өзімізге сенуді үйреттіңіздер. Жұмыстарымызды тексерген әр кеш үшін және әр «сенің қолыңнан келеді» деген сөз үшін рақмет. Сіздерді ұятқа қалдырмауға уәде береміз: өз ісімізді табамыз, адал боламыз және үйге аптасына бір реттен жиі қоңырау шаламыз. Ұстаздарымыз бен ата-аналарымыз үшін — сіздерге рақмет!",
        "Сыныптастар, бір-біріңе қараңдар. Бір-екі айдан кейін әр қалаға тарап кетеміз, ал барлығымыз бір залда бірге болатын мұндай кеш енді қайталанбауы мүмкін. Сондықтан оны есте сақтайық. Қорқынышты ма? Сәл. Қызық па? Өте. Бүгін ешкім кім болатынын нақты білуге міндетті емес: байқап көреміз, қателесеміз, бағытты өзгертеміз — бұл сәтсіздік емес, бұл жол. Бастысы — бір-біріңді жоғалтпаңдар. Жазыңдар, келіңдер, алғашқы үлкен жеңістеріңе шақырыңдар. Біз үшін, достығымыз үшін және қайта кездесу үшін!",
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
        "Қымбатты үй иелері! Үй — қабырға емес, онда тұратын адамдар дейді. Бірақ шынымды айтсам, қабырғаларыңыз да керемет! Бұл үйде жылдың кез келген мезгілінде жылы болсын. Асүйден дәмді ас иісі кетпесін, ал кіреберістен қонақтардың аяқ киімі арылмасын. Көршілер мейірімді, құбырлар берік болсын, ал жөндеу шыдамнан бұрын аяқталсын. Әр кеш сайын осында оралғыларыңыз келсін, өйткені мұнда сіздерді күтеді. Жаңа үй мен оның бақытты иелері үшін!",
        "Достар, бүгін біз осы дастарханның басында алғаш рет отырмыз, демек, бұл үйдің өз тарихы басталды. Ол жақсы тарих болсын. Қасықтар мен телефон зарядтағышының қайда жатқанын іздеген алғашқы айлар көңілді өтсін. Бұл бөлмелер көп күлкіні, дүбірлі мерекелерді және тыныш бақытты кештерді көрсін. Терезелер күнге қарасын, есік тек жақсы адамдарға ашылсын. Әрине, бізді де жиі шақырып тұрыңыздар! Жайлылық үшін, қоныс той үшін, үй иелері үшін!",
        "Қымбатты Әсел мен Ерлан! Бұл үй әлі арман болып жүргенде ол туралы қалай әңгімелегендеріңіз есімде. Міне, біз осы үйде отырып, сіздердің батылдықтарыңыз үшін бокал көтеріп отырмыз. Сатып алу, көшу, жайғасу — бұл әрқашан кішкентай ерлік. Бұл үй барлық әуре-сарсаңның қайтарымын берсін: сіздерді сақтасын, жылытсын, бір дастарханға жинасын. Мұнда балалардың үні естілсін, алыс сапарлардан осында оралыңыздар, достар себепсіз келіп тұрсын. Бұл қабырғаларда ең жиі айтылатын сөз «үйдей жер жоқ» болсын. Қоныс тойларыңыз құтты болсын!",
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
        "Қымбатты Айгерім мен Данияр! Жақында ғана екеу едіңіздер, ал енді үйлеріңізде ең басты адамға айналып үлгерген кішкентай адам тұрады. Алда ұйқысыз түндер, алғашқы тістер, алғашқы қадамдар және алғашқы «мама» немесе, кім біледі, бірден «папа» деген сөз бар. Сіздерге күш пен сабыр, ал сәбиге мықты денсаулық пен тыныш ұйқы тілеймін — ең болмаса кейде. Ол махаббатқа бөленіп, батыл, білуге құмар әрі мейірімді болып өссін. Онымен бірге өткен әр күн кішкентай ғажайыптарға толы болсын. Сәби мен оның бақытты ата-анасы үшін!",
        "Достар, бүгін біз жаңа адамның дүниеге келуін тойлап отырмыз. Ойлап қараңызшы: қазір бір жерде алдында бүкіл өмірі бар сәби ұйықтап жатыр — алғашқы кітаптары, алғашқы достары, алғашқы махаббаты, өз ашылымдары. Ал ата-анасының алдында ең үлкен шытырман оқиға тұр. Айгерім, Данияр, қателесуден қорықпаңыздар және барлық кеңесшіні бірден тыңдамаңыздар — балаларыңызды сіздерден артық ешкім білмейді. Үйлеріңіз күлкіге толсын, ал кез келген шаршауды сәбидің бір күлкісі ақтасын. Сәбидің денсаулығы үшін, анасы мен әкесі үшін!",
        "Қымбатты ата-ана! Өмірді «дейін» және «кейін» деп бөлетін оқиғалар болады. Бүгін сіздердің өмірлеріңізде ең бақытты «кейін» басталды. Енді бірнеше күн ғана таныс адамды қалай шексіз жақсы көруге болатынын білесіздер. Сәбилеріңіз сау әрі көңілді болып өссін: анасының күлкісін, әкесінің табандылығын және екеуіңіздің мейірімдеріңізді алсын. Ал әжелер мен аталарға көбірек күш тілеймін — олардың көмегі жақында өте қажет болады. Сәбилеріңіздің балалық шағы ұзақ әрі бақытты болсын. Отбасының жаңа мүшесі үшін!",
      ],
    },
  },
  {
    id: "corporate",
    title: { ru: "Корпоратив", en: "Office party", kk: "Корпоратив" },
    hint: { ru: "Для всей команды", en: "For the whole team", kk: "Бүкіл командаға" },
    minAge: 18, // an office party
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
        "Әріптестер, бұл жыл оңай болған жоқ, дәл сондықтан командамызды мақтан тұтамын. Мүмкін емес сияқты көрінгенде де жобаларды уақтылы тапсырдық, дауысымыз қарлыққанша дауластық, бірақ бәрібір шешім таптық. Ең бастысы — адам болып қалдық: бір-бірімізге арқа сүйедік, идеялармен де, печеньемен де бөлістік. Жақсы команда — ешқашан қиын болмайтын команда емес, ешкім жалғыз қалмайтын команда. Осы дастархан басында отырған әрқайсымыз үшін бокал көтерейік. Келесі жыл қызық міндеттер мен лайықты сыйақылар әкелсін, ал жұма кешкі шұғыл хаттар азайсын. Біз үшін!",
        "Қымбатты әріптестер! Бүгін мерзімдерді, есептерді және жиналыстарды ұмытуға болады — кем дегенде дүйсенбіге дейін. Бәріңізге алғыс айтқым келеді. Бәрінен бұрын келіп, бәрінен кейін кететіндерге. Ең шиеленіскен сәтте әзілдей алатындарға. Өз жұмысын үнсіз әрі соншалықты жақсы атқаратындықтан, демалысқа кеткенде ғана байқалатындарға. Сіздерсіз бұл компания жай ғана кеңсе болар еді. Жаңа жылда бізге өсу, батыл идеялар және осындай ынтымақты ахуал тілеймін. Біздің команда үшін!",
        "Достар — иә, бүгін біз әріптес емес, нағыз достармыз! Әр жылы осы кезде бірге қаншама жолдан өткенімізді ойлаймын: іске қосулар, кеңсе ауыстыру, шексіз қоңыраулар және еске алмаған дұрыс болатын сол жоба. Біз бәріне шыдадық, өйткені бір-бірімізге сене білеміз. Жұмыс тек жалақы емес, шын қуаныш та әкелсін. Басшылық идеяларымызды естісін, ал идеялар нәтижеге айналсын. Келесі корпоративте біз одан да көп болайық. Табыс және оны жасайтын адамдар үшін!",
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
        "Дорогие гости, позвольте сказать несколько слов о самом важном человеке в моей жизни. Мама — это человек, который знает о тебе всё и всё равно любит. Который помнит твой любимый суп из детства и до сих пор напоминает надеть шапку. Мама, с годами я всё лучше понимаю, сколько сил ты в нас вложила и как часто отказывалась от своего ради нас. Сегодня твой день — отдыхай, радуйся и ни о чём не беспокойся. Пусть каждый год приносит тебе только хорошие новости. За тебя, мама!",
        "Мама, сегодня я хочу поблагодарить тебя не за что-то большое, а за мелочи, из которых и состоит счастье. За горячий чай, когда мне грустно. За записки в ланчбоксе. За то, что ты никогда не говорила «я же предупреждала», даже когда была права. За смех на кухне и долгие разговоры допоздна. Ты научила меня быть добрее, честнее и смелее. Желаю тебе здоровья, лёгкости и людей рядом, которые берегут тебя так же, как ты бережёшь нас. С днём рождения, любимая мама! За тебя!",
      ],
      en: [
        "Mum, happy birthday! Every toast today is for you, but this one is special. Thank you for always being there: at school concerts, in hospital corridors, and at all my victories, big and small. You find the right words even when I don't yet understand what I feel. Your hands make any home cosy, and your voice on the phone makes any day better. I wish you health, peace and time for yourself — you deserve it more than anyone. May everything you dream of come true. I love you so much. To Mum!",
        "Dear guests, let me say a few words about the most important person in my life. A mum is someone who knows everything about you and loves you anyway. Who remembers your favourite childhood soup and still reminds you to wear a hat. Mum, the older I get, the better I understand how much of yourself you've given us, and how often you put your own wishes aside for ours. Today is your day — rest, enjoy it and don't worry about a thing. May every year bring you only good news. To you, Mum!",
        "Mum, today I want to thank you not for something big, but for the little things happiness is made of. For hot tea when I'm sad. For notes in my lunchbox. For never saying \"I told you so\", even when you were right. For laughter in the kitchen and long talks late into the night. You taught me to be kinder, more honest and braver. I wish you health, lightness and people around you who take care of you the way you take care of us. Happy birthday, dear Mum! To you!",
      ],
      kk: [
        "Анашым, туған күніңмен! Бүгін барлық тост сен үшін, бірақ мынау — ерекше. Әрқашан қасымда болғаның үшін рақмет: мектептегі ертеңгіліктерде де, аурухана дәліздерінде де, үлкенді-кішілі барлық жеңістерімде де. Не сезініп тұрғанымды өзім түсінбей тұрғанда да, сен дұрыс сөз таба білесің. Сенің қолың кез келген үйді жайлы етеді, ал телефондағы дауысың кез келген күнді жарқыратады. Саған денсаулық, тыныштық және өзіңе арналған уақыт тілеймін — сен оған бәрінен де лайықсың. Армандарыңның бәрі орындалсын. Мен сені қатты жақсы көремін. Анам үшін!",
        "Құрметті қонақтар, өмірімдегі ең маңызды адам туралы бірер сөз айтуға рұқсат етіңіздер. Ана — сен туралы бәрін біліп, бәрібір жақсы көретін адам. Балалықтағы сүйікті сорпаңды есте сақтап, әлі күнге бас киім киюді ескертетін адам. Анашым, жылдар өткен сайын бізге қаншама күш жұмсағаныңды және біз үшін өз қалауыңнан қаншалықты жиі бас тартқаныңды жақсырақ түсінемін. Бүгін сенің күнің: демал, қуан, ештеңеге алаңдама. Әр жыл саған тек жақсы жаңалықтар әкелсін. Сен үшін, анашым!",
        "Анашым, бүгін саған үлкен бір нәрсе үшін емес, бақыт құралатын ұсақ-түйек үшін алғыс айтқым келеді. Көңілім түскенде берген ыстық шайың үшін. Түскі ас қорабыма салған хаттарың үшін. Дұрыс болсаң да, «мен саған айтып едім ғой» деп ешқашан айтпағаның үшін. Асүйдегі күлкі мен түн ортасына дейінгі ұзақ әңгімелер үшін. Сен мені мейірімдірек, адалырақ, батылырақ болуға үйреттің. Саған денсаулық, жан жеңілдігін және сен бізді қалай аялайтын болсаң, сені де солай аялайтын адамдар тілеймін. Туған күніңмен, ардақты анам! Сен үшін!",
      ],
    },
  },
  {
    id: "engagement",
    title: { ru: "Помолвка", en: "Engagement", kk: "Құдалық" },
    hint: { ru: "Жениху и невесте", en: "For the bride- and groom-to-be", kk: "Болашақ жұбайларға" },
    minAge: 14, // same as the wedding
    variants: {
      ru: [
        "Дорогие Алия и Санжар! Сегодня вы официально сказали друг другу «да» — пока без штампа в паспорте, но уже от всего сердца. Помолвка — удивительное время: свадьба ещё впереди, а вы уже команда. Впереди споры о меню, списке гостей и цвете салфеток — пусть они будут единственными вашими спорами. Желаю, чтобы подготовка к свадьбе сближала, а не утомляла, и чтобы вы ни на минуту не забывали, ради чего всё это. Алия, Санжар, вы оба вытянули счастливый билет — и, кажется, оба это прекрасно понимаете. За жениха и невесту!",
        "Друзья, давайте поднимем бокалы за самое смелое «да» этого года! Алия и Санжар, мы все видели, как начиналась ваша история: сначала робкие взгляды, потом долгие разговоры, а потом мы перестали понимать, где заканчивается один из вас и начинается другой. Теперь у вас есть кольцо и дата — значит, мечта стала планом. Пусть до свадьбы вы успеете влюбиться друг в друга ещё сильнее, а после неё — никогда не перестанете. Пусть ваши семьи станут одной большой семьёй, а за общим столом всегда хватит места всем. За помолвленных!",
        "Дорогие Алия и Санжар, дорогие родители! Сегодня две семьи впервые садятся за один стол как будущая родня — и, судя по угощению, это начало прекрасной дружбы. Помолвка — это обещание. Не только друг другу, но и всем нам: беречь, уважать и поддерживать. Желаю вам пронести это обещание через годы, не растеряв ни нежности, ни чувства юмора. Пусть путь к свадьбе будет лёгким, а сама свадьба — такой, о которой будут вспоминать все гости. А мы с радостью придём. За жениха, за невесту и за наши семьи!",
      ],
      en: [
        "Dear Aliya and Sanzhar! Today you officially said \"yes\" to each other — no stamp in the passport yet, but straight from the heart. An engagement is a wonderful time: the wedding is still ahead, yet you're already a team. Ahead lie arguments about the menu, the guest list and the colour of the napkins — may those be the only arguments you ever have. I wish that planning the wedding brings you closer rather than wearing you out, and that you never forget for a minute what it's all for. Aliya, Sanzhar, you've both drawn a lucky ticket — and you both seem to know it. To the bride and groom!",
        "Friends, let's raise our glasses to the bravest \"yes\" of the year! Aliya and Sanzhar, we all watched your story begin: first shy glances, then long conversations, and then we could no longer tell where one of you ends and the other begins. Now you have a ring and a date — which means the dream has become a plan. Before the wedding, may you fall even more in love with each other, and after it, may you never stop. May your families become one big family, and may there always be room for everyone at your table. To the happy couple!",
        "Dear Aliya and Sanzhar, dear parents! Today two families sit down at one table for the first time as future relatives — and judging by the food, this is the beginning of a beautiful friendship. An engagement is a promise. Not only to each other, but to all of us: to cherish, respect and support. I wish you carry that promise through the years without losing your tenderness or your sense of humour. May the road to the wedding be easy, and may the wedding itself be one every guest remembers. And we'll be delighted to come. To the bride, the groom and our families!",
      ],
      kk: [
        "Қымбатты Әлия мен Санжар! Бүгін сендер бір-біріңе ресми түрде «иә» дедіңдер — әзірге төлқұжатта мөрсіз, бірақ шын жүректен. Құдалық — ғажайып кезең: той әлі алда, ал сендер қазірдің өзінде бір командасыңдар. Алда мәзір, қонақтар тізімі мен майлықтың түсі туралы даулар күтіп тұр — сендердің жалғыз дауларың солар ғана болсын. Тойға дайындық шаршатпай, керісінше жақындастырсын, ал мұның бәрі не үшін екенін бір минутқа да ұмытпаңдар. Әлия, Санжар, екеуің де бақытты билет тарттыңдар — және мұны екеуің де жақсы түсінетін сияқтысыңдар. Күйеу жігіт пен қалыңдық үшін!",
        "Достар, осы жылғы ең батыл «иә» үшін бокал көтерейік! Әлия мен Санжар, сендердің тарихтарың қалай басталғанын бәріміз көрдік: алдымен ұялшақ көзқарастар, сосын ұзақ әңгімелер, ал кейін біз біреуің қай жерде аяқталып, екіншің қай жерде басталатынын ажырата алмай қалдық. Енді сендерде сақина да, той күні де бар — демек, арман жоспарға айналды. Тойға дейін бір-біріңе одан сайын ғашық болыңдар, ал тойдан кейін бұл сезім ешқашан сөнбесін. Екі отбасы бір үлкен әулетке айналсын, ортақ дастарханда бәріне орын жетсін. Болашақ жұбайлар үшін!",
        "Қымбатты Әлия мен Санжар, құрметті ата-аналар! Бүгін екі отбасы алғаш рет бір дастарханға болашақ құда ретінде жиналды — ал дастарханға қарағанда, бұл керемет достықтың басы. Құдалық — бұл уәде. Тек бір-біріңе ғана емес, бәрімізге де: аялауға, құрметтеуге және қолдауға берілген уәде. Осы уәдені нәзіктікті де, әзіл сезімін де жоғалтпай, жылдар бойы алып жүріңдер. Тойға апаратын жол жеңіл болсын, ал тойдың өзі барлық қонақтың есінде қалатындай болсын. Біз оған қуана-қуана келеміз. Күйеу жігіт, қалыңдық және біздің отбасыларымыз үшін!",
      ],
    },
  },
  {
    id: "nauryz",
    title: { ru: "Наурыз", en: "Nauryz", kk: "Наурыз" },
    hint: { ru: "Праздник весны и обновления", en: "Festival of spring and renewal", kk: "Көктем мен жаңару мерекесі" },
    variants: {
      ru: [
        "Дорогие друзья! Наурыз — день, когда день и ночь становятся равными, а земля просыпается после долгой зимы. Наши предки в этот день прощали обиды, мирились с соседями и надевали лучшую одежду. Давайте и мы последуем их примеру: оставим в прошлом всё тяжёлое и встретим новый год с чистым сердцем. Пусть на нашем дастархане всегда будет наурыз-коже из семи ингредиентов, а в жизни — семь поводов для радости каждый день. Пусть весна принесёт тепло в каждый дом. Наурыз құтты болсын! За весну и за всех нас!",
        "Друзья, посмотрите на этот стол: баурсаки, наурыз-коже, смех детей и неспешные разговоры старших. Вот он, настоящий Наурыз. Говорят, как встретишь этот день, таким будет и весь год. Значит, нас ждёт год щедрый, весёлый и шумный! Желаю, чтобы в каждом доме был достаток, как в нашей полной чаше коже, чтобы старшие были здоровы, а младшие — послушны. Ну, хотя бы в праздник. Пусть земля даст хороший урожай, а дела — хорошие плоды. Ұлыс оң болсын, ақ мол болсын! За Наурыз!",
        "Дорогие гости! Наурыз — праздник обновления. Природа не спрашивает разрешения, чтобы зацвести: просто приходит время — и всё вокруг оживает. Пусть и у нас будет так: пусть оживут отложенные мечты, вернутся забытые друзья, найдутся силы на новые начинания. В этот день принято обходить родных и желать им добра — давайте пожелаем друг другу мира в доме, тепла в сердце и чистого неба над головой. Пусть весна будет долгой, а радость — ещё дольше. Көктем келді — береке келді! С праздником Наурыз!",
      ],
      en: [
        "Dear friends! Nauryz is the day when day and night become equal and the earth wakes up after a long winter. On this day our ancestors forgave old grudges, made peace with their neighbours and put on their best clothes. Let's follow their example: leave everything heavy in the past and greet the new year with a clean heart. May our table always have nauryz-kozhe made from seven ingredients, and our lives seven reasons for joy every day. May spring bring warmth to every home. Nauryz kutty bolsyn — happy Nauryz! To spring and to all of us!",
        "Friends, look at this table: baursaks, nauryz-kozhe, children's laughter and the unhurried conversations of our elders. This is what Nauryz really is. They say the way you greet this day is the way the whole year will go. So a generous, cheerful and noisy year lies ahead of us! May every home be as full of plenty as our bowl of kozhe, may the elders stay healthy and the young ones obedient — well, at least on the holiday. May the land give a good harvest and our work bear good fruit. Ulys on bolsyn, ak mol bolsyn! To Nauryz!",
        "Dear guests! Nauryz is a festival of renewal. Nature doesn't ask permission to blossom: the time simply comes, and everything around comes alive. May it be the same for us: may postponed dreams come alive, forgotten friends return, and strength be found for new beginnings. On this day it's customary to visit relatives and wish them well — so let's wish each other peace at home, warmth in our hearts and a clear sky above. May spring last long, and joy even longer. Spring has come — and abundance with it! Happy Nauryz!",
      ],
      kk: [
        "Қымбатты достар! Наурыз — күн мен түн теңесіп, жер ұзақ қыстан кейін оянатын күн. Ата-бабаларымыз бұл күні өкпе-ренішті кешіп, көршілерімен татуласып, ең әдемі киімдерін киген. Біз де солардың үлгісімен жүрейік: ауыртпалықтың бәрін өткенде қалдырып, жаңа жылды таза жүрекпен қарсы алайық. Дастарханымыздан жеті түрлі дәмнен жасалған наурыз көже түспесін, ал өмірімізде күн сайын қуануға жеті себеп болсын. Көктем әр үйге жылу әкелсін. Наурыз құтты болсын! Көктем үшін және бәріміз үшін!",
        "Достар, мына дастарханға қараңыздаршы: бауырсақ, наурыз көже, балалардың күлкісі мен үлкендердің асықпай айтқан әңгімесі. Нағыз Наурыз деген осы. Бұл күнді қалай қарсы алсаң, жыл да солай өтеді дейді. Олай болса, бізді жомарт, көңілді әрі думанды жыл күтіп тұр! Әр үйде біздің толы көже тостағанымыздай молшылық болсын, үлкендер аман-сау, кішілер тілалғыш болсын — ең болмаса мерекеде. Жер мол өнім берсін, ал істеріміз жақсы жеміс берсін. Ұлыс оң болсын, ақ мол болсын! Наурыз үшін!",
        "Құрметті қонақтар! Наурыз — жаңару мерекесі. Табиғат гүлдеу үшін ешкімнен рұқсат сұрамайды: уақыты келеді де, айналаның бәрі жанданады. Бізде де солай болсын: кейінге қалған армандар қайта оянсын, ұмыт болған достар оралсын, жаңа бастамаларға күш табылсын. Бұл күні туыстарды аралап, оларға жақсылық тілеу дәстүрі бар — ендеше бір-бірімізге үйге тыныштық, жүрекке жылу және бейбіт аспан тілейік. Көктем ұзақ болсын, ал қуаныш одан да ұзақ болсын. Көктем келді — береке келді! Наурыз мейрамы құтты болсын!",
      ],
    },
  },
  {
    id: "march-8",
    title: { ru: "8 Марта", en: "Women's Day (8 March)", kk: "8 Наурыз" },
    hint: { ru: "Нашим девушкам", en: "For the ladies", kk: "Аяулы аруларға" },
    variants: {
      ru: [
        "Дорогие девушки! Сегодня весь этот стол — для вас, и, кажется, даже весна пришла пораньше, чтобы не опоздать на праздник. Мы любуемся тем, как вы умеете всё: строить карьеру и мечтать, спорить о важном и смеяться так, что смеётся вся комната. Рядом с вами хочется становиться лучше — и это не комплимент, а наблюдение. Пусть весна будет не только за окном, но и в душе. Пусть вас ценят не раз в году, а каждый день — за ум, смелость и доброту. Друзья, встаём! За наших прекрасных девушек!",
        "Дорогие мамы, сёстры, подруги, коллеги — наши дорогие девушки! Восьмое марта — повод сказать вслух то, что мы чувствуем весь год. Спасибо вам за поддержку, за честные советы и за силу, о которой вы сами часто забываете. Спасибо, что умеете замечать хорошее в людях — и в нас тоже. Желаю, чтобы у каждой из вас было время на то, что радует именно вас: любимое дело, путешествие, долгий разговор с близким человеком или тихое утро с кофе. Пусть мечты сбываются, а цветы радуют не только сегодня. За вас, наши любимые!",
        "Друзья, этот праздник когда-то появился как борьба за равные права, и сегодня мы помним об этом, а не только дарим тюльпаны. Айгуль, Марина, Динара — каждая из вас делает мир немного лучше: кто-то смелым решением, кто-то талантом, кто-то умением поддержать в нужную минуту. Желаю вам свободы выбирать свой путь, сил идти по нему и людей рядом, которые гордятся каждым вашим шагом. Пусть вас слышат, ценят и уважают — сегодня и всегда. С праздником весны! За наших замечательных девушек!",
      ],
      en: [
        "Dear ladies! Tonight this whole table is for you — and it seems even spring came early so as not to miss the party. We admire how you do it all: build careers and dream big, argue about what matters and laugh so the whole room laughs with you. Being around you makes us want to be better — and that's not a compliment, it's an observation. May spring be not only outside the window but in your heart. May you be valued not once a year but every day — for your mind, courage and kindness. Everyone on their feet! To our wonderful ladies!",
        "Dear mothers, sisters, friends and colleagues! The eighth of March is a chance to say out loud what we feel all year round. Thank you for your support, your honest advice and the strength you yourselves often forget about. Thank you for noticing the good in people — in us too. I wish each of you time for what makes you happy: work you love, a journey, a long talk with someone close, or a quiet morning with coffee. May your dreams come true, and may flowers bring you joy not only today. To you, our dear ones!",
        "Friends, this holiday began as a fight for equal rights, and today we remember that — not just the tulips. Aigul, Marina, Dinara — each of you makes the world a little better: one with a bold decision, one with her talent, one by knowing how to support someone at the right moment. I wish you the freedom to choose your own path, the strength to follow it and people beside you who are proud of every step. May you be heard, valued and respected — today and always. Happy spring holiday! To our remarkable ladies!",
      ],
      kk: [
        "Аяулы арулар! Бүгін бұл дастарқан — сіздер үшін, тіпті көктем де мерекеге кешікпейін деп ерте келген сияқты. Сіздердің бәрін қалай үлгеретіндеріңізге таңданамыз: мансап құрасыздар, армандайсыздар, маңызды нәрсе туралы дауласасыздар және бүкіл бөлме бірге күлетіндей етіп күлесіздер. Қасыңызда жақсырақ болғың келеді — бұл мақтау емес, шындық. Көктем тек терезенің сыртында емес, жандарыңызда да болсын. Сіздерді жылына бір рет емес, күн сайын — ақылдарыңыз, батылдықтарыңыз бен мейірімдеріңіз үшін бағаласын. Достар, орнымыздан тұрайық! Асыл аруларымыз үшін!",
        "Қымбатты аналар, апа-сіңлілер, құрбылар мен әріптестер — аяулы қыз-келіншектер! Сегізінші наурыз — жыл бойы сезінетінімізді дауыстап айтуға себеп. Қолдауларыңыз, адал кеңестеріңіз және өздеріңіз жиі ұмытып кететін күш-қуаттарыңыз үшін рақмет. Адамдардағы жақсыны — бізден де — байқай білетіндеріңіз үшін рақмет. Әрқайсыңызға өзіңізді қуантатын нәрсеге уақыт тілеймін: сүйікті іс, саяхат, жақын адаммен ұзақ әңгіме немесе кофе ішетін тыныш таң. Армандарыңыз орындалсын, ал гүлдер тек бүгін ғана емес, күнде қуантсын. Сіздер үшін, аяулыларымыз!",
        "Достар, бұл мереке кезінде тең құқық үшін күрес ретінде пайда болған, бүгін біз қызғалдақты ғана емес, соны да есте ұстаймыз. Айгүл, Марина, Динара — әрқайсыңыз әлемді сәл жақсырақ етесіздер: біреуіңіз батыл шешіммен, біреуіңіз талантыңызбен, біреуіңіз қажет сәтте қолдай білуіңізбен. Сіздерге өз жолдарыңызды таңдау еркіндігін, сол жолмен жүруге күш және әр қадамыңызды мақтан тұтатын адамдар тілеймін. Сіздерді естісін, бағаласын, құрметтесін — бүгін де, әрқашан да. Көктем мерекесі құтты болсын! Аяулы аруларымыз үшін!",
      ],
    },
  },
  {
    id: "dad-birthday",
    title: { ru: "День рождения папы", en: "Dad's birthday", kk: "Әкемнің туған күні" },
    hint: { ru: "Опоре нашей семьи", en: "For the rock of the family", kk: "Отбасының тірегіне" },
    variants: {
      ru: [
        "Папа, с днём рождения! Ты из тех людей, кто редко говорит о чувствах, зато всегда показывает их делом. Ты учил меня кататься на велосипеде и держал седло дольше, чем я думал. Ты чинил всё — от сломанных игрушек до моего настроения. Ты никогда не жаловался, хотя я знаю, как часто тебе было непросто. Сегодня я хочу сказать то, что говорю слишком редко: спасибо, я тобой горжусь. Желаю тебе здоровья, отпуска без звонков с работы и побольше поводов для твоей фирменной улыбки. За папу!",
        "Дорогие гости, разрешите тост за опору нашей семьи. Папа, говорят, с годами дети становятся похожими на родителей. Раньше меня это пугало, а теперь радует: если я буду хоть наполовину таким же надёжным, честным и терпеливым, как ты, значит, всё в порядке. Спасибо за твои советы — даже те, что я понял лет через десять. За твои шутки — даже те, что ты рассказываешь каждый праздник. Пусть здоровье будет крепким, рыбалка — удачной, а внуки — частыми гостями. С днём рождения, папа!",
        "Папа, в детстве мне казалось, что ты знаешь всё на свете и можешь всё исправить. Повзрослев, я понял: ты просто никогда не сдавался. Ты вставал рано, работал много и всё равно находил время погонять с нами мяч во дворе. Ты научил нас держать слово, уважать старших и не бояться трудностей. Сегодня твой день — пусть он будет спокойным, а следующий год — щедрым на радости. Пусть твоё здоровье будет крепким, как твоё рукопожатие. Мы тебя очень любим. За тебя, папа!",
      ],
      en: [
        "Dad, happy birthday! You're one of those people who rarely talk about feelings but always show them through actions. You taught me to ride a bike and held on to the saddle longer than I realised. You fixed everything — from broken toys to my bad moods. You never complained, though I know how often things were hard for you. Today I want to say what I say far too rarely: thank you, I'm proud of you. I wish you good health, holidays without work calls, and plenty of reasons for your trademark smile. To Dad!",
        "Dear guests, allow me a toast to the rock of our family. Dad, they say that over the years children become like their parents. That used to scare me, but now it makes me happy: if I turn out even half as reliable, honest and patient as you, everything will be fine. Thank you for your advice — even the kind I only understood ten years later. For your jokes — even the ones you tell every holiday. May your health be strong, your fishing trips lucky, and your grandchildren frequent visitors. Happy birthday, Dad!",
        "Dad, as a child I thought you knew everything in the world and could fix anything. As I grew up, I realised you simply never gave up. You got up early, worked hard, and still found time to kick a ball around with us in the yard. You taught us to keep our word, respect our elders and not be afraid of difficulties. Today is your day — may it be calm, and may the coming year be generous with joy. May your health be as strong as your handshake. We love you very much. To you, Dad!",
      ],
      kk: [
        "Әкешім, туған күніңізбен! Сіз сезім туралы сирек айтып, бірақ оны әрқашан іспен көрсететін адамсыз. Маған велосипед тебуді үйреттіңіз және орындығын мен ойлағаннан әлдеқайда ұзақ ұстап тұрдыңыз. Сіз бәрін жөндейтінсіз — сынған ойыншықтардан бастап менің көңіл-күйіме дейін. Өзіңізге қаншалықты жиі қиын болғанын білсем де, ешқашан шағымданған жоқсыз. Бүгін тым сирек айтатын сөзімді айтқым келеді: рақмет сізге, мен сізді мақтан тұтамын. Сізге денсаулық, жұмыстан қоңырау шалынбайтын демалыс және өзіңізге тән күлкіге көп себеп тілеймін. Әкем үшін!",
        "Құрметті қонақтар, отбасымыздың басты азаматы үшін тост көтеруге рұқсат етіңіздер. Әкешім, жылдар өте келе балалар ата-анасына ұқсай бастайды дейді. Бұрын бұл мені қорқытатын, ал қазір қуантады: егер мен сіздей сенімді, адал әрі сабырлы адамның жартысындай болсам — бәрі жақсы деген сөз. Кеңестеріңіз үшін рақмет — тіпті он жылдан кейін ғана түсінгендерім үшін де. Әзілдеріңіз үшін рақмет — тіпті әр мерекеде айтатындарыңыз үшін де. Денсаулығыңыз мықты, балық аулауыңыз сәтті болсын, ал немерелер жиі қонаққа келіп тұрсын. Туған күніңізбен, әке!",
        "Әкешім, бала кезімде сіз әлемдегі бәрін біліп, бәрін жөндей алатындай көрінетінсіз. Есейгенде ғана түсіндім: сіз жай ғана ешқашан берілмейтінсіз. Ерте тұрып, көп жұмыс істедіңіз, соған қарамастан аулада бізбен доп қууға уақыт таптыңыз. Бізді сөзде тұруға, үлкенді сыйлауға және қиындықтан қорықпауға үйреттіңіз. Бүгін сіздің күніңіз — ол тыныш өтсін, ал алдағы жыл қуанышқа жомарт болсын. Денсаулығыңыз қол алысуыңыздай мықты болсын. Біз сізді қатты жақсы көреміз. Сіз үшін, әке!",
      ],
    },
  },
  {
    id: "reunion",
    title: { ru: "Встреча выпускников", en: "Class reunion", kk: "Түлектер кездесуі" },
    hint: { ru: "Одноклассникам и однокурсникам", en: "For old classmates", kk: "Сыныптастар мен курстастарға" },
    minAge: 25, // «twenty years ago we stood at our graduation»
    variants: {
      ru: [
        "Друзья, двадцать лет назад мы стояли на выпускном и клялись встречаться каждый год. Каждый год не получилось — но мы здесь, и это главное! Посмотрите друг на друга: у кого-то прибавилось седины, у кого-то — детей, у кого-то — должностей. Но стоит нам собраться, и мы снова те же ребята с последней парты. Спасибо всем, кто пришёл, и особенно тем, кто ехал издалека. Давайте выпьем за то, что годы меняют нас снаружи, но не меняют того, что между нами. За наш класс!",
        "Дорогие одноклассники! Помните, как мы мечтали о взрослой жизни? Ну вот, она наступила: ипотеки, родительские собрания и спина, которая ноет к дождю. Но знаете, что удивительно? Ни одна из этих взрослых вещей не помешала нам сегодня смеяться так же, как в девятом классе. Давайте поднимем бокалы за нашу классную руководительницу Нину Ивановну, которая нас вытерпела, за тех, кто сегодня не смог прийти, и за то, чтобы следующая встреча случилась не через десять лет, а гораздо раньше. За нас!",
        "Друзья, школа давно позади, но некоторые уроки мы выучили здесь, а не на контрольных. Мы узнали, что такое дружба, когда делили один бутерброд на троих. Узнали, что такое смелость, когда впервые выступали на линейке. Жизнь развела нас по разным городам и странам, но эти уроки остались с каждым. Я рад, что мы снова вместе. Пусть у каждого из нас всё складывается: в семье, в работе, в мечтах. И пусть наша дружба переживёт ещё не одну встречу выпускников. За нашу школу и за нас!",
      ],
      en: [
        "Friends, twenty years ago we stood at our graduation and swore to meet every year. It didn't quite happen every year — but we're here, and that's what matters! Look at each other: some of us have more grey hair, some more children, some more job titles. But the moment we get together, we're the same kids from the back row again. Thank you all for coming, especially those who travelled from far away. Let's drink to this: the years change us on the outside, but they don't change what's between us. To our class!",
        "Dear classmates! Remember how we dreamed of adult life? Well, here it is: mortgages, parents' evenings and a back that aches before it rains. But do you know what's amazing? None of these grown-up things stopped us laughing tonight just like we did in Year 9. Let's raise our glasses to our form teacher, Nina Ivanovna, who put up with us; to those who couldn't make it tonight; and to our next reunion happening not in ten years, but much sooner. To us!",
        "Friends, school is long behind us, but some lessons we learned here rather than in tests. We learned what friendship is when we split one sandwich three ways. We learned what courage is when we first spoke in front of the whole school at assembly. Life has scattered us across different cities and countries, but those lessons stayed with each of us. I'm glad we're together again. May things go well for every one of us — in family, in work, in our dreams. And may our friendship outlive many more reunions. To our school and to us!",
      ],
      kk: [
        "Достар, жиырма жыл бұрын біз бітіру кешінде тұрып, жыл сайын кездесуге ант бергенбіз. Жыл сайын болмады — бірақ біз осындамыз, ең бастысы сол! Бір-бірімізге қарайықшы: біреудің шашына ақ кірген, біреудің балалары көбейген, біреудің лауазымы өскен. Бірақ жиналған сәтте біз қайтадан сол соңғы партадағы балалармыз. Келген баршаңызға, әсіресе алыстан келгендерге рақмет. Жылдар бізді сырттай өзгертсе де, арамыздағы байланысты өзгерте алмайтыны үшін бокал көтерейік. Біздің сынып үшін!",
        "Қымбатты сыныптастар! Ересек өмірді қалай армандағанымыз есіңізде ме? Міне, ол келді: ипотека, ата-аналар жиналысы және жаңбыр алдында сыздайтын бел. Бірақ таңғаларлығы не екенін білесіздер ме? Осы ересек нәрселердің бірде-бірі бүгін тоғызыншы сыныптағыдай күлуімізге кедергі болмады. Бізге шыдаған сынып жетекшіміз Нина Ивановна үшін, бүгін келе алмағандар үшін және келесі кездесу он жылдан кейін емес, әлдеқайда ертерек болуы үшін бокал көтерейік. Біз үшін!",
        "Достар, мектеп әлдеқашан артта қалды, бірақ кейбір сабақтарды біз бақылау жұмыстарында емес, дәл осы жерде үйрендік. Бір бутербродты үшке бөліп жегенде достықтың не екенін білдік. Салтанатты жиында алғаш сөз сөйлегенде батылдықтың не екенін білдік. Өмір бізді әртүрлі қалалар мен елдерге шашыратып жіберді, бірақ сол сабақтар әрқайсымызбен бірге қалды. Қайтадан бірге болғанымызға қуаныштымын. Әрқайсымыздың отбасымызда да, жұмысымызда да, армандарымызда да бәрі ойдағыдай болсын. Ал достығымыз әлі талай түлектер кездесуін көрсін. Мектебіміз үшін және біз үшін!",
      ],
    },
  },
  {
    id: "teacher",
    title: { ru: "Тост в честь учителя", en: "A toast to a teacher", kk: "Ұстазға арналған тост" },
    hint: { ru: "Любимому учителю", en: "For a favourite teacher", kk: "Сүйікті ұстазға" },
    variants: {
      ru: [
        "Дорогая Сауле Маратовна! Вы, наверное, не помните, сколько раз за эти годы терпеливо объясняли нам одно и то же. А мы помним — и благодарны за каждый раз. Вы учили нас не только своему предмету, но и тому, как думать, спорить, отстаивать своё мнение и не бояться ошибок. Многие из нас выбрали профессию, потому что однажды вы сказали: «У тебя получится». Всего три простых слова, но они меняют жизни. Желаем вам здоровья, благодарных учеников и сил ещё на много выпусков. За нашего учителя!",
        "Друзья, давайте выпьем за человека, который видел нас в самые неловкие годы и всё равно в нас верил. Сауле Маратовна, вы умели посмотреть так строго, что класс замолкал, и улыбнуться так, что хотелось учиться. Вы оставались после уроков, проверяли тетради до ночи и знали о каждом из нас больше, чем мы думали. Учитель — профессия, результат которой виден только через годы. Посмотрите вокруг: вот он, ваш результат. Надеемся, вы им довольны. За вас, наш дорогой учитель!",
        "Уважаемая Сауле Маратовна! Говорят, хороший учитель объясняет, а великий — вдохновляет. Вы делали и то, и другое, а ещё иногда спасали нас от директора. Вы показали нам, что знания — это не скучные формулы, а ключ к целому миру. Сегодня мы стали врачами, инженерами, родителями, но в вашем присутствии всё равно хочется сесть ровнее. Желаем вам крепкого здоровья, спокойных уроков и учеников, которые хоть немного похожи на нас — только лучше слушают. Спасибо вам! За учителя!",
      ],
      en: [
        "Dear Ms Saule! You probably don't remember how many times over the years you patiently explained the same thing to us. But we do — and we're grateful for every single time. You taught us not only your subject, but how to think, how to argue, how to stand up for our opinions and not fear mistakes. Many of us chose our profession because one day you said: \"You can do it.\" Just three simple words, but they change lives. We wish you good health, grateful students and the energy for many more graduating classes. To our teacher!",
        "Friends, let's drink to the person who saw us in our most awkward years and believed in us anyway. Ms Saule, you could give a look so stern the whole class went quiet, and a smile that made us want to learn. You stayed after lessons, marked our exercise books late into the night, and knew more about each of us than we imagined. Teaching is a profession whose results only show years later. Look around: here they are, your results. We hope you're pleased with them. To you, our dear teacher!",
        "Dear Ms Saule! They say a good teacher explains, while a great one inspires. You did both — and sometimes saved us from the head teacher as well. You showed us that knowledge isn't boring formulas but the key to a whole world. Today we've become doctors, engineers and parents, yet in your presence we still want to sit up straighter. We wish you good health, calm lessons and students who are a little like us — only better at listening. Thank you! To our teacher!",
      ],
      kk: [
        "Қымбатты Сәуле Маратқызы! Осы жылдар ішінде бізге бір нәрсені қанша рет сабырмен түсіндіргеніңіз сіздің есіңізде де жоқ шығар. Ал біздің есімізде — және әр рет үшін алғыс айтамыз. Сіз бізге тек пәніңізді ғана емес, ойлауды, пікірталасуды, өз пікірімізді қорғауды және қателесуден қорықпауды үйреттіңіз. Көбіміз мамандығымызды бір күні сіз «Сенің қолыңнан келеді» дегендіктен таңдадық. Бар болғаны үш қарапайым сөз, бірақ олар өмірді өзгертеді. Сізге денсаулық, алғыс білдіретін шәкірттер және әлі талай түлек шығаруға күш тілейміз. Ұстазымыз үшін!",
        "Достар, бізді ең ебедейсіз жылдарымызда көрсе де, бізге бәрібір сенген адам үшін бокал көтерейік. Сәуле Маратқызы, сіз қатал қарасаңыз бүкіл сынып тына қалатын, ал жымисаңыз оқығымыз келетін. Сабақтан кейін қалып, дәптерлерді түн ортасына дейін тексеретінсіз және әрқайсымыз туралы біз ойлағаннан да көп білетінсіз. Ұстаздық — нәтижесі жылдар өткен соң ғана көрінетін мамандық. Айналаңызға қараңызшы: міне, сіздің нәтижеңіз. Көңіліңізден шықтық деп үміттенеміз. Сіз үшін, қымбатты ұстазымыз!",
        "Құрметті Сәуле Маратқызы! Жақсы ұстаз түсіндіреді, ал ұлы ұстаз шабыттандырады дейді. Сіз екеуін де істедіңіз — оның үстіне кейде бізді директордан да құтқарып қалатынсыз. Білім — іш пыстыратын формулалар емес, бүкіл әлемге апаратын кілт екенін көрсеттіңіз. Бүгін біз дәрігер, инженер, ата-ана болдық, бірақ сіздің алдыңызда әлі де тік отырғымыз келеді. Сізге мықты денсаулық, тыныш сабақтар және бізге сәл ұқсайтын — тек жақсырақ тыңдайтын шәкірттер тілейміз. Рақмет сізге! Ұстаз үшін!",
      ],
    },
  },
  {
    id: "colleague-birthday",
    title: { ru: "День рождения коллеги", en: "Colleague's birthday", kk: "Әріптестің туған күні" },
    hint: { ru: "От всей команды", en: "From the whole team", kk: "Бүкіл командадан" },
    minAge: 18, // a colleague at work
    variants: {
      ru: [
        "Коллеги, минуту внимания! Сегодня день рождения у Айдоса — человека, который знает, где лежит любой документ, как починить принтер и что сказать клиенту, чтобы тот улыбнулся. Айдос, с тобой работать не только удобно, но и весело: ты умеешь пошутить в самый нервный момент и не теряешь спокойствия, даже когда горит дедлайн. Желаем тебе интересных проектов, щедрой премии и отпуска, в котором тебе никто не позвонит. Пусть понедельники будут лёгкими, а пятницы — короткими. С днём рождения! За Айдоса!",
        "Дорогой Айдос! Мы проводим вместе больше времени, чем с некоторыми родственниками, так что имеем полное право сказать: ты — отличный человек. Ты всегда готов помочь, даже если у самого завал. Ты делишься знаниями без высокомерия, а печеньем — без жадности. Благодаря тебе наш отдел — не просто коллектив, а команда. Желаем, чтобы работа приносила радость, руководство замечало твои заслуги, а дома тебя ждали с улыбкой. Пусть этот год станет годом роста — и в карьере, и в зарплате. С днём рождения!",
        "Друзья, у нас есть традиция: в день рождения коллеги мы откладываем дела и говорим ему тёплые слова. Сегодня очередь Айдоса — и слов у нас много. Айдос, ты пришёл к нам не так давно, но уже трудно представить офис без твоего «сейчас разберёмся» и твоего фирменного кофе. Ты доказал, что профессионализм и доброта прекрасно уживаются в одном человеке. Желаем тебе здоровья, вдохновения и смелых шагов в карьере. И пусть рядом всегда будут люди, с которыми хочется работать. За именинника!",
      ],
      en: [
        "Colleagues, may I have your attention for a minute? Today is Aidos's birthday — the person who knows where every document is, how to fix the printer and what to say to make a client smile. Aidos, working with you isn't just easy, it's fun: you can crack a joke at the most nervous moment and you stay calm even when a deadline is on fire. We wish you interesting projects, a generous bonus and a holiday where nobody calls you. May your Mondays be light and your Fridays short. Happy birthday! To Aidos!",
        "Dear Aidos! We spend more time together than with some of our relatives, so we have every right to say it: you're a wonderful person. You're always ready to help, even when you're swamped yourself. You share your knowledge without arrogance and your biscuits without greed. Thanks to you, our department isn't just a group of people, it's a team. We wish your work brings you joy, management notices your achievements, and someone waits for you at home with a smile. May this be a year of growth — in your career and in your pay cheque. Happy birthday!",
        "Friends, we have a tradition: on a colleague's birthday we put work aside and say some warm words. Today it's Aidos's turn — and we have plenty to say. Aidos, you joined us not so long ago, but it's already hard to imagine the office without your \"let's sort it out\" and your signature coffee. You've proved that professionalism and kindness get along perfectly in one person. We wish you health, inspiration and bold career moves. And may you always be surrounded by people you love working with. To the birthday boy!",
      ],
      kk: [
        "Әріптестер, бір минут назар аударыңыздаршы! Бүгін Айдостың туған күні — кез келген құжаттың қайда жатқанын, принтерді қалай жөндеуді және клиентті жымиту үшін не айту керегін білетін адамның. Айдос, сенімен жұмыс істеу ыңғайлы ғана емес, көңілді де: ең қобалжулы сәтте әзілдей аласың, мерзім тығыз болып, бәрі өртеніп жатса да сабырыңды жоғалтпайсың. Саған қызықты жобалар, мол сыйақы және ешкім қоңырау шалмайтын демалыс тілейміз. Дүйсенбілерің жеңіл, жұмаларың қысқа болсын. Туған күніңмен! Айдос үшін!",
        "Қымбатты Айдос! Біз кейбір туыстарымызға қарағанда бір-бірімізбен көбірек уақыт өткіземіз, сондықтан айтуға толық құқымыз бар: сен — керемет адамсың. Өз жұмысың басыңнан асып жатса да, көмектесуге әрдайым дайынсың. Біліміңмен менмендіксіз, ал печеньеңмен сараңдықсыз бөлісесің. Сенің арқаңда біздің бөлім жай ғана ұжым емес, нағыз команда. Жұмысың қуаныш әкелсін, басшылық еңбегіңді байқасын, ал үйде сені күлімдеп күтіп отырсын. Бұл жыл өсу жылы болсын — мансапта да, жалақыда да. Туған күніңмен!",
        "Достар, бізде дәстүр бар: әріптестің туған күнінде істі кейінге қалдырып, оған жылы сөз айтамыз. Бүгін Айдостың кезегі — ал айтар сөзіміз көп. Айдос, сен бізге көп болмай келдің, бірақ кеңсені сенің «қазір реттейміз» деген сөзіңсіз және өзіңе тән кофеңсіз елестету қиын. Кәсібилік пен мейірімнің бір адамның бойында керемет үйлесетінін дәлелдедің. Саған денсаулық, шабыт және мансаптағы батыл қадамдар тілейміз. Қасыңда әрқашан бірге жұмыс істегің келетін адамдар болсын. Туған күн иесі үшін!",
      ],
    },
  },
  {
    id: "friends-gathering",
    title: { ru: "Встреча друзей", en: "Friends' get-together", kk: "Достармен кездесу" },
    hint: { ru: "Тост за дружбу", en: "A toast to friendship", kk: "Достық үшін тост" },
    variants: {
      ru: [
        "Друзья, давайте выпьем за то, что нас объединяет. Мы все такие разные: кто-то встаёт в пять утра, а кто-то в это время только ложится; кто-то планирует отпуск за год, а кто-то — за час. Но стоит нам собраться за одним столом, и всё встаёт на свои места. Дружба — это когда можно не видеться полгода, а потом продолжить разговор с того же места. Это когда тебе звонят не потому, что что-то нужно, а потому что соскучились. Пусть у нас всегда будет повод собраться. За дружбу!",
        "Дорогие мои! Говорят, друзья — это семья, которую мы выбираем сами. Я свой выбор сделал давно и ни разу о нём не пожалел. Вы видели меня в лучшие и худшие дни, слышали мои плохие шутки и всё равно смеялись. Вы помогали с переездом, приезжали в больницу, гуляли на моей свадьбе и терпели мои рассказы про работу. Я хочу, чтобы и через двадцать лет мы сидели вот так же — может, седее, может, мудрее, но такие же весёлые. За вас, друзья!",
        "Друзья, взрослая жизнь устроена так, что встретиться становится всё труднее: работа, дети, пробки, дела. Поэтому каждый такой вечер — маленькая победа. Давайте их ценить. Предлагаю простое правило: не ждать праздника, чтобы позвонить, не ждать повода, чтобы приехать, и не ждать беды, чтобы сказать «ты мне дорог». Пусть наша дружба будет как хорошее вино — с годами только лучше. И пусть в этом кругу всегда найдётся место для новых друзей. За нас и за дружбу!",
      ],
      en: [
        "Friends, let's drink to what brings us together. We're all so different: some get up at five in the morning, while others are only just going to bed at that hour; some plan their holiday a year ahead, others an hour ahead. But as soon as we gather around one table, everything falls into place. Friendship is when you can go six months without seeing each other and then pick up the conversation right where you left off. It's when someone calls not because they need something, but because they miss you. May we always have a reason to get together. To friendship!",
        "My dear friends! They say friends are the family we choose for ourselves. I made my choice long ago and have never once regretted it. You've seen me on my best days and my worst, heard my bad jokes and laughed anyway. You helped me move house, came to see me in hospital, celebrated at my wedding and put up with my stories about work. I want us to be sitting just like this in twenty years — maybe greyer, maybe wiser, but just as cheerful. To you, my friends!",
        "Friends, adult life is arranged so that meeting up gets harder and harder: work, kids, traffic, errands. That's why every evening like this is a small victory. Let's treasure them. I propose a simple rule: don't wait for a holiday to call, don't wait for a reason to visit, and don't wait for trouble to say \"you matter to me\". May our friendship be like good wine — only better with the years. And may there always be room in this circle for new friends. To us and to friendship!",
      ],
      kk: [
        "Достар, бізді біріктіретін нәрсе үшін бокал көтерейік. Бәріміз әртүрліміз: біреу таңғы бесте тұрады, ал біреу дәл сол уақытта енді ғана жатады; біреу демалысын бір жыл бұрын жоспарлайды, ал біреу — бір сағат бұрын. Бірақ бір дастарханға жиналған сәтте бәрі орнына келеді. Достық — жарты жыл көріспей, кейін әңгімені тоқтаған жерінен жалғастыра беру. Бұл — саған бірдеңе керек болғандықтан емес, сағынғандықтан қоңырау шалу. Жиналуға әрқашан себебіміз болсын. Достық үшін!",
        "Қымбаттыларым! Достар — өзіміз таңдайтын отбасы дейді. Мен өз таңдауымды баяғыда жасадым және бір рет те өкінген емеспін. Сендер мені ең жақсы күндерімде де, ең ауыр күндерімде де көрдіңдер, нашар әзілдерімді тыңдап, бәрібір күлдіңдер. Көшуге көмектестіңдер, ауруханаға келдіңдер, тойымда тойладыңдар және жұмыс туралы әңгімелеріме шыдадыңдар. Жиырма жылдан кейін де осылай отырсақ екен деймін — мүмкін, шашымыз ағарып, ақылымыз толып, бірақ дәл осындай көңілді болып. Сендер үшін, достар!",
        "Достар, ересек өмір кездесу барған сайын қиындай түсетіндей етіп құрылған: жұмыс, балалар, кептеліс, күйбең тірлік. Сондықтан осындай әр кеш — кішкентай жеңіс. Оларды бағалайық. Мен қарапайым ереже ұсынамын: қоңырау шалу үшін мерекені күтпеу, келу үшін себеп күтпеу және «сен мен үшін қымбатсың» деп айту үшін қиындықты күтпеу. Достығымыз жақсы шарап сияқты — жылдар өткен сайын тек жақсара берсін. Ал бұл ортада жаңа достарға әрқашан орын табылсын. Біз үшін және достық үшін!",
      ],
    },
  },
];

/** The occasions that fit a player of this age (unknown age — all of them). */
export function toastsForAge(years: number | null): ToastScenario[] {
  return years == null ? TOAST_SCENARIOS : TOAST_SCENARIOS.filter((sc) => !sc.minAge || years >= sc.minAge);
}

export function getToastScenario(id: string | undefined): ToastScenario | undefined {
  return TOAST_SCENARIOS.find((s) => s.id === id);
}

// ── Saved state per scenario & language ─────────────────────────────────────
// `variant` — which ready-made text is shown; `custom` — the player's edit
// (overrides the variant until «Заменить» picks another one).
export const TOASTS_STORAGE_PREFIX = "@kingspeech_toasts_v1";
export const toastStorageKey = (id: string, lang: Lang) => `${TOASTS_STORAGE_PREFIX}:${id}:${lang}`;
export type ToastSaved = { variant: number; custom?: string; savedAt?: number };
