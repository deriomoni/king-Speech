import type { MannersRule } from "@/constants/mannersData";

export const PACK: MannersRule[] = [
  {
    id: "trip-plane-recline",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "airplane",
    title: {
      ru: "Откинуть кресло в самолёте",
      en: "Reclining your plane seat",
      kk: "Ұшақта орындықты шалқайту",
    },
    rule: {
      ru: "Откидывай спинку плавно и не во время еды — сначала взгляни назад",
      en: "Recline slowly and not during meals — glance behind you first",
      kk: "Арқалықты баяу және ас кезінде емес шалқайт — алдымен артыңа қара",
    },
    question: {
      ru: "Ночной рейс на 7 часов, только что начали разносить ужин. Глаза слипаются, хочется откинуть кресло, а сзади сидит Маша. Как поступишь?",
      en: "A 7-hour night flight, and dinner service has just started. You’re tired and want to recline, and Lucy is sitting behind you. What do you do?",
      kk: "7 сағаттық түнгі рейс, кешкі ас енді ғана таратыла бастады. Шаршадың, орындықты шалқайтқың келеді, ал артыңда Самал отыр. Не істейсің?",
    },
    options: [
      {
        ru: "Откину сразу — место моё, а есть можно и так",
        en: "Recline right away — it’s my seat, and people can eat anyway",
        kk: "Бірден шалқайтамын — орын менікі, ал тамақты солай да жеуге болады",
      },
      {
        ru: "Не буду откидывать весь полёт, чтобы никому не мешать",
        en: "Not recline at all this flight so I don’t bother anyone",
        kk: "Ешкімге кедергі болмас үшін бүкіл рейсте шалқайтпаймын",
      },
      {
        ru: "Дождусь, когда уберут подносы, оглянусь и откину",
        en: "Wait until trays are cleared, glance back, then recline",
        kk: "Науалар жиналған соң, артыма қарап, шалқайтамын",
      },
      {
        ru: "Попрошу бортпроводника разрешить мне откинуться",
        en: "Ask the flight attendant for permission to recline",
        kk: "Бортсеріктен шалқайтуға рұқсат сұраймын",
      },
    ],
    correct: 2,
    why: {
      ru: "Откидывать кресло на долгом ночном рейсе нормально, но во время еды спинка упирается в поднос соседа. Дождись конца ужина, коротко оглянись и опускай медленно — и тебе удобно, и у Маши не прольётся чай.",
      en: "Reclining on a long night flight is fine, but during a meal the seat back hits the tray behind you. Wait until dinner is over, glance back and lower it slowly — you get comfortable and Lucy’s tea stays in its cup.",
      kk: "Ұзақ түнгі рейсте орындықты шалқайту — қалыпты нәрсе, бірақ ас кезінде арқалық артқы адамның науасына тиеді. Ас біткенше күт, артыңа бір қарап ал да, баяу түсір — өзіңе де жайлы, Самалдың шайы да төгілмейді.",
    },
    notes: [
      {
        ru: "Право у тебя есть, но во время ужина это опрокинет поднос Маши.",
        en: "You have the right, but mid-dinner it could tip over Lucy’s tray.",
        kk: "Құқығың бар, бірақ ас кезінде Самалдың науасы аударылып кетуі мүмкін.",
      },
      {
        ru: "Слишком жертвенно: на ночном рейсе откидываться нормально.",
        en: "Too self-sacrificing: reclining on a night flight is normal.",
        kk: "Тым артық құрбандық: түнгі рейсте шалқаю — қалыпты жағдай.",
      },
      {
        ru: "Верно: учтены и момент, и человек за тобой.",
        en: "Right: you considered both the timing and the person behind you.",
        kk: "Дұрыс: уақыты да, артыңдағы адам да ескерілді.",
      },
      {
        ru: "Разрешение экипажа не нужно — нужна деликатность к соседу.",
        en: "You don’t need the crew’s permission — just consideration for your neighbor.",
        kk: "Экипаждың рұқсаты керек емес — көршіге деген ізет керек.",
      },
    ],
    kind: "hard",
  },
  {
    id: "trip-window-shade",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "airplane",
    title: {
      ru: "Шторка перед посадкой",
      en: "The window shade before landing",
      kk: "Қонар алдындағы терезе қалқаны",
    },
    rule: {
      ru: "Просьба экипажа о безопасности важнее чужого сна",
      en: "A crew safety request outranks a neighbor’s nap",
      kk: "Экипаждың қауіпсіздік туралы өтініші өзгенің ұйқысынан маңызды",
    },
    question: {
      ru: "Ты у окна, сосед Тимур спит, шторка закрыта. Перед посадкой бортпроводник просит всех поднять шторки. Что сделаешь?",
      en: "You’re in the window seat, your neighbor Oliver is asleep, and the shade is down. Before landing, the flight attendant asks everyone to open their shades. What do you do?",
      kk: "Терезе жанында отырсың, көршің Мейрам ұйықтап жатыр, қалқан жабық. Қонар алдында бортсерік барлығынан қалқандарды ашуды сұрайды. Не істейсің?",
    },
    options: [
      {
        ru: "Тихо подниму шторку — это требование безопасности",
        en: "Quietly open the shade — it’s a safety requirement",
        kk: "Қалқанды ақырын ашамын — бұл қауіпсіздік талабы",
      },
      {
        ru: "Оставлю закрытой — Тимур спит, а лететь пару минут",
        en: "Leave it down — Oliver’s asleep and it’s only a few minutes",
        kk: "Жабық қалдырамын — Мейрам ұйықтап жатыр, бірнеше минут қана қалды",
      },
      {
        ru: "Разбужу Тимура и спрошу, можно ли поднять",
        en: "Wake Oliver and ask if I may open it",
        kk: "Мейрамды оятып, ашуға бола ма деп сұраймын",
      },
      {
        ru: "Подниму наполовину — так всем будет нормально",
        en: "Open it halfway — a fair compromise for everyone",
        kk: "Жартылай ашамын — бәріне де ыңғайлы болады",
      },
    ],
    correct: 0,
    why: {
      ru: "На взлёте и посадке шторки поднимают, чтобы экипаж видел, что происходит снаружи, а глаза пассажиров привыкли к свету. Это не вопрос вкуса, а безопасность: спрашивать соседа не нужно, достаточно сделать это тихо.",
      en: "Shades go up for takeoff and landing so the crew can see outside and passengers’ eyes adjust to the light. It’s a safety rule, not a matter of taste: no need to ask your neighbor, just do it quietly.",
      kk: "Ұшу мен қону кезінде қалқандарды ашады: экипаж сыртта не болып жатқанын көруі, ал жолаушылардың көзі жарыққа үйренуі керек. Бұл талғам емес, қауіпсіздік мәселесі — көршіден сұраудың қажеті жоқ, тек ақырын ашсаң болды.",
    },
  },
  {
    id: "trip-tip-japan",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "restaurant",
    title: {
      ru: "Как позвать официанта",
      en: "Getting the server’s attention",
      kk: "Даяшыны қалай шақыру керек",
    },
    rule: {
      ru: "Официанта подзывают взглядом и лёгким жестом руки — не щелчком, свистом или криком",
      en: "Catch the server’s eye and raise a hand slightly — no snapping, whistling or shouting",
      kk: "Даяшыны көзқараспен және қолды сәл көтеріп шақырады — шырт етіп, ысқырып не айқайлап емес",
    },
    question: {
      ru: "Ты в кафе, пора попросить счёт. Официант обслуживает соседний столик в другом конце зала. Как его позовёшь?",
      en: "You’re in a café and it’s time to ask for the bill. The server is busy at a table on the other side of the room. How do you get their attention?",
      kk: "Кафедесің, шот сұрайтын уақыт болды. Даяшы залдың арғы шетіндегі үстелге қызмет көрсетіп жүр. Оны қалай шақырасың?",
    },
    options: [
      {
        ru: "Щёлкну пальцами — так он быстрее заметит",
        en: "Snap my fingers — they’ll notice faster",
        kk: "Саусағымды шырт еткіземін — тезірек байқайды",
      },
      {
        ru: "Позову через зал: «Официант, счёт, пожалуйста!»",
        en: "Call across the room: “Waiter, the bill, please!”",
        kk: "Зал арқылы дауыстап: «Даяшы, шотты әкеліңізші!» — деймін",
      },
      {
        ru: "Схожу за ним на кухню — так будет быстрее",
        en: "Go and find them in the kitchen — it’ll be quicker",
        kk: "Оны асүйден іздеп барамын — солай тезірек болады",
      },
      {
        ru: "Дождусь, когда он посмотрит, и слегка подниму руку",
        en: "Wait until they look my way and raise my hand slightly",
        kk: "Ол бері қарағанда, қолымды сәл көтеремін",
      },
    ],
    correct: 3,
    why: {
      ru: "Официант — не прислуга, которую подзывают щелчком. Взгляд и спокойный жест понятны в любом кафе и никого не отвлекают. Крик через зал мешает всем гостям, а поход на кухню — персоналу: туда гостям не стоит заходить.",
      en: "A server isn’t someone you summon with a snap. Eye contact and a calm gesture are understood in any café and distract no one. Shouting across the room disturbs every guest, and walking into the kitchen gets in the staff’s way — guests don’t belong there.",
      kk: "Даяшы — шырт етіп шақыратын қызметші емес. Көзқарас пен сабырлы ишара кез келген кафеде түсінікті әрі ешкімді алаңдатпайды. Зал арқылы айқайлау барлық қонаққа кедергі, ал асүйге бару — қызметкерлерге: қонақтың онда кіргені жөн емес.",
    },
    notes: [
      {
        ru: "Щелчок звучит как приказ — это унизительно для человека.",
        en: "A snap sounds like an order — it’s demeaning.",
        kk: "Шырт ету бұйрық сияқты естіледі — бұл адамды кемсітеді.",
      },
      {
        ru: "Крик через зал мешает всем, кто сидит рядом.",
        en: "Shouting across the room bothers everyone nearby.",
        kk: "Зал арқылы айқайлау маңайдағылардың бәріне кедергі.",
      },
      {
        ru: "Кухня — рабочая зона, гостям туда не нужно.",
        en: "The kitchen is a work area — guests don’t go there.",
        kk: "Асүй — жұмыс аймағы, қонаққа онда кірудің қажеті жоқ.",
      },
      {
        ru: "Верно: спокойно, заметно и с уважением к его работе.",
        en: "Right: calm, visible and respectful of their work.",
        kk: "Дұрыс: сабырлы, көрнекі әрі оның жұмысына құрметпен.",
      },
    ],
  },
  {
    id: "trip-tip-usa",
    audience: { ages: ["young", "adult", "senior"], focus: ["social"] },
    icon: "hourglass",
    title: {
      ru: "Медленная кухня",
      en: "A slow kitchen",
      kk: "Баяу асхана",
    },
    rule: {
      ru: "Не срывайся на том, кто не виноват: недовольство — спокойно и по адресу",
      en: "Don’t take it out on someone who isn’t to blame: raise complaints calmly and with the right person",
      kk: "Кінәсіз адамға ашуыңды төкпе: наразылығыңды сабырмен әрі тиісті адамға айт",
    },
    question: {
      ru: "Ты в кафе. Официантка Вика была вежлива и внимательна, но блюда несли очень долго — кухня явно не справлялась. Как поступишь?",
      en: "You’re at a café. Your server Megan was polite and attentive, but the food took ages — the kitchen was clearly swamped. What do you do?",
      kk: "Кафедесің. Даяшы Айжан сыпайы әрі ықыласты болды, бірақ тағамды өте ұзақ әкелді — асхана үлгермей жатқаны анық. Қалай істейсің?",
    },
    options: [
      {
        ru: "Вежливо, но прямо скажу Вике, что так долго нельзя",
        en: "Tell Megan politely but firmly that this is far too slow",
        kk: "Айжанға сыпайы, бірақ ашық: бұлай ұзақ болмайды деймін",
      },
      {
        ru: "Поблагодарю Вику, а о задержке скажу администратору",
        en: "Thank Megan, and mention the delay to the manager",
        kk: "Айжанға алғыс айтып, кешігу туралы әкімшіге айтамын",
      },
      {
        ru: "Оставлю Вике меньше чаевых — пусть знает, что было долго",
        en: "Leave Megan a smaller tip so she knows it was slow",
        kk: "Айжанға шайпұлды азырақ қалдырамын — ұзақ болғанын білсін",
      },
      {
        ru: "Напишу честный отзыв о долгом ожидании и упомяну Вику",
        en: "Write an honest review about the wait and mention Megan by name",
        kk: "Ұзақ күту туралы шынайы пікір жазып, Айжанның атын атаймын",
      },
    ],
    correct: 1,
    why: {
      ru: "Медленная кухня — не вина официанта, и наказывать Вику за чужую работу несправедливо. Её вежливость стоит отдельного «спасибо». Если задержка правда испортила вечер, честнее спокойно сказать об этом администратору — он может что-то изменить.",
      en: "A slow kitchen isn’t the server’s fault, and punishing Megan for someone else’s work is unfair. Her politeness deserves its own “thank you”. If the delay really spoiled your evening, it’s fairer to calmly tell the manager — they can actually change something.",
      kk: "Асхананың баяулығы — даяшының кінәсі емес, Айжанды өзгенің жұмысы үшін жазалау әділетсіз. Оның сыпайылығы бөлек «рахметке» лайық. Кешігу кешіңді шынымен бұзса, мұны әкімшіге сабырмен айтқан әділірек — ол бірдеңені өзгерте алады.",
    },
    notes: [
      {
        ru: "Вика выслушает упрёк за то, в чём не виновата.",
        en: "Megan gets blamed for something that wasn’t her fault.",
        kk: "Айжан өзі кінәлі емес нәрсе үшін сөгіс естиді.",
      },
      {
        ru: "Верно: ты отделяешь работу официанта от работы кухни.",
        en: "Right: you separate the server’s work from the kitchen’s.",
        kk: "Дұрыс: даяшының жұмысын асхананың жұмысынан ажыраттың.",
      },
      {
        ru: "Чаевые — за работу Вики, а медлила кухня.",
        en: "Tips are for Megan’s work — it was the kitchen that was slow.",
        kk: "Шайпұл — Айжанның еңбегі үшін, ал баяулаған — асхана.",
      },
      {
        ru: "Публичный удар по человеку, который как раз старался.",
        en: "A public blow to the one person who was actually trying.",
        kk: "Дәл тырысқан адамға жария соққы.",
      },
    ],
    kind: "hard",
  },
  {
    id: "trip-hotel-buffet",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "cafe",
    title: {
      ru: "Завтрак «шведский стол»",
      en: "The breakfast buffet",
      kk: "«Швед үстелі» таңғы асы",
    },
    rule: {
      ru: "Бери столько, сколько съешь на месте, — и подходи ещё",
      en: "Take what you’ll eat there — and go back for more",
      kk: "Сол жерде жейтініңді ғана ал — қажет болса тағы кел",
    },
    question: {
      ru: "В отеле завтрак — «шведский стол», впереди долгая экскурсия. Хочется взять с собой булочки и фрукты на обед. Как поступишь?",
      en: "Your hotel has a breakfast buffet, and a long tour is ahead. You’d like to take some pastries and fruit along for lunch. What do you do?",
      kk: "Қонақүйде таңғы ас — «швед үстелі», алда ұзақ экскурсия. Түскі асқа тоқаш пен жеміс ала кеткің келеді. Не істейсің?",
    },
    options: [
      {
        ru: "Возьму пакет и наберу на весь день — завтрак же оплачен",
        en: "Grab a bag and stock up for the day — breakfast is paid for",
        kk: "Пакетке бір күнге жетерлік саламын — таңғы ас төленген ғой",
      },
      {
        ru: "Положу пару булочек в сумку, пока никто не видит",
        en: "Slip a couple of pastries into my bag when no one’s looking",
        kk: "Ешкім көрмей тұрғанда сөмкеге бір-екі тоқаш саламын",
      },
      {
        ru: "Поем тут, а в дорогу попрошу ланч-бокс или куплю еду",
        en: "Eat here, and ask for a packed lunch or buy food for the road",
        kk: "Осында жеймін, ал жолға ланч-бокс сұраймын не тамақ сатып аламын",
      },
      {
        ru: "Наложу тарелку с горкой, чтобы не ходить дважды",
        en: "Pile my plate high so I don’t have to go twice",
        kk: "Екі рет бармас үшін тәрелкеге толтыра саламын",
      },
    ],
    correct: 2,
    why: {
      ru: "Оплачен завтрак в зале, а не еда на весь день: выносить с буфета в большинстве отелей не принято, а иногда прямо запрещено. Многие отели по просьбе собирают ланч-бокс. А за столом лучше брать понемногу и подходить ещё — так меньше выбрасывают.",
      en: "You paid for breakfast in the dining room, not food for the whole day: taking food from the buffet isn’t done in most hotels and is sometimes forbidden. Many hotels will pack a lunch box on request. And at the buffet, take small portions and go back — less food gets thrown away.",
      kk: "Төленгені — залдағы таңғы ас, бүкіл күннің тамағы емес: көп қонақүйде буфеттен тамақ алып шығу қабылданбайды, кей жерде тіпті тыйым салынған. Көп қонақүй сұрасаң, жолға ланч-бокс дайындап береді. Ал үстелден аздап алып, қайта барған дұрыс — азық аз ысырап болады.",
    },
  },
  {
    id: "trip-hotel-noise",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "bed",
    title: {
      ru: "Шумные соседи в отеле",
      en: "Noisy hotel neighbors",
      kk: "Қонақүйдегі шулы көршілер",
    },
    rule: {
      ru: "Попроси вежливо лично или через ресепшн — не стучи в стену",
      en: "Ask politely in person or via reception — don’t bang on the wall",
      kk: "Өзің сыпайы сұра немесе ресепшн арқылы — қабырғаны ұрма",
    },
    question: {
      ru: "23:30, завтра рано вставать, а в соседнем номере громко играет музыка и смеются. Что сделаешь?",
      en: "It’s 11:30 p.m., you have an early start tomorrow, and the room next door is blasting music and laughing. What do you do?",
      kk: "Сағат 23:30, ертең ерте тұрасың, ал көрші бөлмеде музыка қатты ойнап, күлкі естіледі. Не істейсің?",
    },
    options: [
      {
        ru: "Постучу к ним и спокойно попрошу сделать потише",
        en: "Knock on their door and calmly ask them to keep it down",
        kk: "Есігін қағып, сабырмен тынышырақ болуын сұраймын",
      },
      {
        ru: "Постучу в стену — так поймут и без разговоров",
        en: "Bang on the wall — they’ll get it without a talk",
        kk: "Қабырғаны қағамын — сөзсіз-ақ түсінеді",
      },
      {
        ru: "Позвоню на ресепшн и попрошу их разобраться",
        en: "Call reception and ask them to sort it out",
        kk: "Ресепшнге қоңырау шалып, реттеуін сұраймын",
      },
      {
        ru: "Потерплю — может, у людей праздник, скоро стихнут",
        en: "Put up with it — maybe it’s a party and it’ll end soon",
        kk: "Шыдаймын — мүмкін, той шығар, жақында басылар",
      },
    ],
    correct: [0, 2],
    why: {
      ru: "Подходят оба спокойных пути: короткая вежливая просьба лично часто решает всё за минуту, а ресепшн — правильный выбор, если идти к незнакомцам неуютно или просьба не помогла. Стук в стену злит и ничего не объясняет, а терпеть молча не обязательно: ночью в отелях обычно действуют часы тишины.",
      en: "Both calm routes work: a short, polite request in person often fixes it in a minute, and reception is the right choice if knocking on strangers’ doors feels uncomfortable or asking didn’t help. Banging on the wall angers people without explaining anything, and you don’t have to suffer in silence: hotels usually have quiet hours at night.",
      kk: "Екі сабырлы жол да дұрыс: өзің қысқа әрі сыпайы сұрасаң, мәселе бір минутта шешілуі мүмкін, ал бейтаныс адамдарға бару ыңғайсыз болса не өтінішің көмектеспесе, ресепшнге хабарласқан жөн. Қабырғаны ұру ашуландырады, бірақ ештеңе түсіндірмейді, ал үнсіз шыдау міндетті емес: түнде қонақүйлерде әдетте тыныштық сағаттары болады.",
    },
    notes: [
      {
        ru: "Работает: прямо, вежливо и быстро.",
        en: "Works: direct, polite and quick.",
        kk: "Нәтижелі: тура, сыпайы әрі жылдам.",
      },
      {
        ru: "Пассивная агрессия: соседи скорее разозлятся, чем поймут.",
        en: "Passive-aggressive: they’ll get annoyed rather than get the point.",
        kk: "Жасырын ашу: көршілер түсінгеннен гөрі ашуланады.",
      },
      {
        ru: "Тоже верно: персонал решает такие вопросы каждый день.",
        en: "Also right: staff handle this kind of thing every day.",
        kk: "Бұл да дұрыс: қызметкерлер мұндай мәселені күнде шешеді.",
      },
      {
        ru: "Ты имеешь право на тишину ночью — молчать не нужно.",
        en: "You have a right to quiet at night — no need to stay silent.",
        kk: "Түнде тыныштыққа құқығың бар — үндемей отырудың қажеті жоқ.",
      },
    ],
    kind: "hard",
  },
  {
    id: "trip-theatre-late",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "ticket",
    title: {
      ru: "Опоздание в театр",
      en: "Late for the theatre",
      kk: "Театрға кешіктің",
    },
    rule: {
      ru: "Если опаздываешь — жди, пока капельдинер проведёт тебя в паузу",
      en: "If you’re late, wait for an usher to seat you at a pause",
      kk: "Кешіксең — залдағы қызметкер үзілісте өткізгенше күт",
    },
    question: {
      ru: "Ты приходишь на спектакль на 10 минут позже начала, действие уже идёт. Твоё место — в середине пятого ряда. Как поступишь?",
      en: "You’re 10 minutes late for a play, and the performance has started. Your seat is in the middle of row five. What do you do?",
      kk: "Спектакльге 10 минут кешіктің, қойылым басталып кетті. Орның — бесінші қатардың ортасында. Не істейсің?",
    },
    options: [
      {
        ru: "Быстро пройду к своему месту, извиняясь шёпотом",
        en: "Hurry to my seat, whispering apologies",
        kk: "Сыбырлап кешірім сұрап, орныма тез өтемін",
      },
      {
        ru: "Подожду у входа, пока капельдинер не проведёт",
        en: "Wait by the door until an usher shows me in",
        kk: "Залдағы қызметкер өткізгенше есік алдында күтемін",
      },
      {
        ru: "Подсвечу себе телефоном, чтобы быстрее найти ряд",
        en: "Use my phone light to find my row faster",
        kk: "Қатарымды тез табу үшін телефонмен жарық түсіремін",
      },
      {
        ru: "Тихо сяду на любое свободное место у прохода",
        en: "Quietly take any free aisle seat on my own",
        kk: "Өтпе жолдағы кез келген бос орынға ақырын отырамын",
      },
    ],
    correct: 1,
    why: {
      ru: "Многие театры пускают опоздавших только в удобный момент — в паузе или в антракте, а иногда временно сажают на ближайшее свободное место. Пробираться через ряд во время действия или светить телефоном — мешать и залу, и актёрам. Когда и куда тебе пройти, решает капельдинер.",
      en: "Many theatres admit latecomers only at a suitable moment — a pause or the interval — and sometimes seat them temporarily in the nearest free seat. Squeezing along a row mid-scene or using your phone light disturbs both the audience and the actors. The usher decides when and where you go.",
      kk: "Көп театр кешіккендерді тек ыңғайлы сәтте — үзілісте не антрактта кіргізеді, кейде уақытша ең жақын бос орынға отырғызады. Қойылым кезінде қатардан қысылып өту не телефонмен жарық түсіру залға да, актерлерге де кедергі. Қашан және қайда өтетініңді залдағы қызметкер шешеді.",
    },
  },
  {
    id: "trip-concert-applause",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "musical-notes",
    title: {
      ru: "Аплодисменты на концерте",
      en: "Applause at a concert",
      kk: "Концерттегі қол шапалақ",
    },
    rule: {
      ru: "В классике хлопают после всего произведения, а не между частями",
      en: "In classical music, applaud after the whole work, not between movements",
      kk: "Классикада бөлімдер арасында емес, шығарма толық біткенде қол соғады",
    },
    question: {
      ru: "Ты на симфоническом концерте. Оркестр закончил яркую быструю часть, и в зале стало тихо. Пара человек рядом уже готова хлопать. Что сделаешь?",
      en: "You’re at a symphony concert. The orchestra finishes a bright, fast section and the hall goes quiet. A couple of people nearby are about to clap. What do you do?",
      kk: "Симфониялық концерттесің. Оркестр жарқын, жылдам бөлімді аяқтап, залда тыныштық орнады. Қасыңдағы бір-екі адам қол соғуға дайын. Не істейсің?",
    },
    options: [
      {
        ru: "Подожду: возможно, это пауза между частями",
        en: "Wait: this may be a pause between movements",
        kk: "Күтемін: бұл бөлімдер арасындағы үзіліс болуы мүмкін",
      },
      {
        ru: "Похлопаю — музыканты заслужили поддержку",
        en: "Clap — the musicians deserve support",
        kk: "Қол соғамын — музыканттар қолдауға лайық",
      },
      {
        ru: "Крикну «Браво!», чтобы подбодрить оркестр",
        en: "Shout “Bravo!” to cheer the orchestra on",
        kk: "Оркестрді демеу үшін «Браво!» деп айқайлаймын",
      },
      {
        ru: "Поддержу тех, кто начал, — молчать неловко",
        en: "Join those who start — staying silent feels awkward",
        kk: "Бастағандарға қосыламын — үндемеу ыңғайсыз",
      },
    ],
    correct: 0,
    why: {
      ru: "Подвох: тишина — ещё не конец. Симфония обычно состоит из нескольких частей, и между ними принято не хлопать, чтобы не разрывать произведение. Ориентир — дирижёр: пока он не опустил руки и не повернулся к залу, музыка продолжается. Сомневаешься — вступай, когда хлопает весь зал.",
      en: "The catch: silence isn’t the end yet. A symphony usually has several movements, and it’s customary not to clap between them so the work isn’t broken up. Watch the conductor: until they lower their arms and turn to the audience, the music goes on. When in doubt, join in when the whole hall applauds.",
      kk: "Тұзақ: тыныштық — әлі соңы емес. Симфония әдетте бірнеше бөлімнен тұрады, шығарманы бөлшектемеу үшін олардың арасында қол соқпайды. Дирижерге қара: ол қолын түсіріп, залға бұрылмайынша, музыка жалғасып жатыр. Күмәнің болса, бүкіл зал қол соққанда қосыл.",
    },
    notes: [
      {
        ru: "Верно: пауза между частями — тоже часть музыки.",
        en: "Right: the pause between movements is part of the music.",
        kk: "Дұрыс: бөлімдер арасындағы үзіліс те — музыканың бір бөлігі.",
      },
      {
        ru: "Искренне, но обрывает произведение на середине.",
        en: "Sincere, but it cuts the piece off halfway.",
        kk: "Шын ниетпен, бірақ шығарманы ортасынан үзеді.",
      },
      {
        ru: "Ещё громче нарушает паузу, задуманную композитором.",
        en: "Breaks the composer’s intended pause even louder.",
        kk: "Композитор ойлаған үзілісті одан да қатты бұзады.",
      },
      {
        ru: "Пара человек — ещё не зал: смотри на дирижёра, а не на соседей.",
        en: "A couple of people aren’t the hall: watch the conductor, not your neighbors.",
        kk: "Бір-екі адам — бүкіл зал емес: көршіге емес, дирижерге қара.",
      },
    ],
    kind: "trick",
  },
  {
    id: "trip-photo-people",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "camera",
    title: {
      ru: "Фото незнакомых людей",
      en: "Photographing strangers",
      kk: "Бейтаныс адамдарды суретке түсіру",
    },
    rule: {
      ru: "Хочешь снять человека — сначала спроси и прими «нет»",
      en: "Want to photograph someone? Ask first, and accept a “no”",
      kk: "Адамды суретке түсіргің келсе — алдымен сұра және «жоқ» дегенін қабылда",
    },
    question: {
      ru: "В поездке на рынке пожилой торговец в ярком наряде раскладывает специи. Очень хочется его сфотографировать. Как поступишь?",
      en: "On a trip, at a market, an elderly vendor in bright clothes is arranging spices. You really want to take his photo. What do you do?",
      kk: "Сапарда базарда ашық түсті киім киген қарт саудагер дәмдеуіштерін жайып жатыр. Оны суретке түсіргің келеді. Не істейсің?",
    },
    options: [
      {
        ru: "Сниму издалека на зум, чтобы его не смущать",
        en: "Shoot from afar with the zoom so as not to embarrass him",
        kk: "Ыңғайсыздандырмас үшін алыстан зуммен түсіремін",
      },
      {
        ru: "Улыбнусь и жестом спрошу, можно ли снять",
        en: "Smile and ask with a gesture if I can take a photo",
        kk: "Күлімсіреп, ыммен суретке түсіруге бола ма деп сұраймын",
      },
      {
        ru: "Быстро сфотографирую, а потом покажу ему снимок",
        en: "Snap a quick photo, then show it to him",
        kk: "Тез суретке түсіріп, кейін оған көрсетемін",
      },
      {
        ru: "Куплю специи, пообщаюсь и спрошу, можно ли снять",
        en: "Buy some spices, chat, then ask if I may take a photo",
        kk: "Дәмдеуіш сатып алып, сөйлесіп, суретке түсіруге бола ма деп сұраймын",
      },
    ],
    correct: [1, 3],
    why: {
      ru: "Подходят оба варианта, где ты спрашиваешь до съёмки: жест с улыбкой понятен без слов, а покупка и разговор делают просьбу естественной. Главное — принять отказ. Многие люди не любят, когда их снимают, а некоторые торговцы просят за фото небольшую плату — это тоже нормальный ответ.",
      en: "Both options where you ask before shooting work: a smile and a gesture need no words, and buying something and chatting make the request feel natural. What matters is accepting a refusal. Many people dislike being photographed, and some vendors ask for a small fee — that’s a fair answer too.",
      kk: "Түсірмес бұрын сұрайтын екі нұсқа да дұрыс: күлкі мен ым сөзсіз түсінікті, ал сатып алып, сөйлескен соң өтініш табиғи естіледі. Ең бастысы — бас тартса, қабылдау. Көп адам суретке түсірілгенді ұнатпайды, ал кейбір саудагерлер сурет үшін аздаған ақы сұрайды — бұл да қалыпты жауап.",
    },
    notes: [
      {
        ru: "Тайная съёмка — неуважение, даже если её не заметили.",
        en: "Secret photos are disrespectful, even if you go unnoticed.",
        kk: "Жасырын түсіру — байқамаса да, құрметсіздік.",
      },
      {
        ru: "Верно: разрешение спрошено, отказ можно принять.",
        en: "Right: you asked first, and a refusal is easy to accept.",
        kk: "Дұрыс: рұқсат сұралды, бас тартса да қабылдауға болады.",
      },
      {
        ru: "Согласие после снимка уже ничего не решает.",
        en: "Consent after the photo is taken doesn’t count.",
        kk: "Суреттен кейінгі келісім енді ештеңе шешпейді.",
      },
      {
        ru: "Тоже хорошо: сначала знакомство, потом просьба.",
        en: "Also good: connection first, request second.",
        kk: "Бұл да жақсы: алдымен танысу, сосын өтініш.",
      },
    ],
  },
  {
    id: "trip-not-understood",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "language",
    title: {
      ru: "Тебя не понимают",
      en: "When you’re not understood",
      kk: "Сені түсінбесе",
    },
    rule: {
      ru: "Не повышай голос — смени способ: адрес, карта, переводчик",
      en: "Don’t raise your voice — switch tools: address, map, translator",
      kk: "Дауысыңды көтерме — тәсілді ауыстыр: мекенжай, карта, аудармашы",
    },
    question: {
      ru: "Ты в другой стране ищешь свой отель. Спрашиваешь прохожую по-английски, а она растерянно качает головой. Что дальше?",
      en: "You’re abroad looking for your hotel. You asked a passer-by in English, and she shakes her head, confused. What next?",
      kk: "Шетелде қонақүйіңді іздеп жүрсің. Өтіп бара жатқан әйелден ағылшынша сұрадың, ол түсінбей басын шайқайды. Енді не істейсің?",
    },
    options: [
      {
        ru: "Повторю медленнее и громче — так точно поймёт",
        en: "Repeat it slower and louder — that should do it",
        kk: "Баяуырақ әрі қаттырақ қайталаймын — енді түсінеді",
      },
      {
        ru: "Объясню подробнее, другими словами и попроще",
        en: "Explain in more detail, using simpler words",
        kk: "Басқа, қарапайым сөздермен толығырақ түсіндіремін",
      },
      {
        ru: "Покажу адрес на экране или фразу в переводчике",
        en: "Show her the address on my screen or a phrase in a translator app",
        kk: "Экраннан мекенжайды не аудармашыдағы сөйлемді көрсетемін",
      },
      {
        ru: "Поблагодарю и уйду, чтобы не создавать неловкость",
        en: "Thank her and walk away to avoid awkwardness",
        kk: "Ыңғайсыз болмасын деп, алғыс айтып, кетіп қаламын",
      },
    ],
    correct: 2,
    why: {
      ru: "Громкость не помогает понять чужой язык, а только смущает человека. Лучше перейти на то, что понятно без слов: адрес на местном языке, карта, переводчик. Не сработало — поблагодари и спроси в магазине или кафе, где к таким вопросам привыкли.",
      en: "Volume doesn’t help anyone understand a foreign language; it just makes them uncomfortable. Switch to what works without words: the address in the local language, a map, a translator app. If that fails, thank her and ask in a shop or café, where people are used to such questions.",
      kk: "Қатты сөйлеу бөтен тілді түсінуге көмектеспейді, тек адамды қысылтады. Сөзсіз түсінікті нәрсеге көшкен дұрыс: жергілікті тілдегі мекенжай, карта, аудармашы. Бұл да көмектеспесе — алғыс айтып, мұндай сұраққа үйреніп қалған дүкен не кафеден сұра.",
    },
  },
  {
    id: "trip-temple-dress",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "footsteps",
    title: {
      ru: "Правила места важнее погоды",
      en: "The venue’s rules beat the weather",
      kk: "Ауа райынан гөрі орынның тәртібі маңызды",
    },
    rule: {
      ru: "Если у места есть свои правила для посетителей, соблюдай их — даже в жару и даже ненадолго",
      en: "If a place has rules for visitors, follow them — even in the heat, even for a short visit",
      kk: "Орынның келушілерге арналған тәртібі болса, оны сақта — тіпті ыстықта да, аз уақытқа келсең де",
    },
    question: {
      ru: "Жара, на тебе шорты и шлёпанцы. На входе в старинный дворец-музей смотритель протягивает тебе бахилы и просит надеть их поверх обуви. Как поступишь?",
      en: "It’s hot, and you’re in shorts and flip-flops. At the entrance to an old palace museum, an attendant hands you shoe covers and asks you to put them on. What do you do?",
      kk: "Ыстық, үстіңде шорт, аяғыңда шәркей. Ежелгі сарай-мұражайдың кіреберісінде қызметкер саған бахила беріп, аяқ киіміңнің сыртынан киюді сұрайды. Не істейсің?",
    },
    options: [
      {
        ru: "Откажусь: на шлёпанцах бахилы всё равно не держатся",
        en: "Decline: shoe covers won’t stay on flip-flops anyway",
        kk: "Бас тартамын: шәркейге бахила бәрібір тұрмайды",
      },
      {
        ru: "Надену бахилы и буду соблюдать правила музея",
        en: "Put on the shoe covers and follow the museum’s rules",
        kk: "Бахиланы киіп, мұражайдың тәртібін сақтаймын",
      },
      {
        ru: "Пройду быстро, пока никто толком не заметил",
        en: "Walk through quickly before anyone really notices",
        kk: "Ешкім байқамай тұрғанда тез өтіп кетемін",
      },
      {
        ru: "Попрошу пропустить так — я же всего на пять минут",
        en: "Ask to be let in as I am — it’s only for five minutes",
        kk: "Осы күйімде кіргізуді сұраймын — бар болғаны бес минутқа ғой",
      },
    ],
    correct: 1,
    why: {
      ru: "Правила места касаются всех посетителей, включая туристов и тех, кто «всего на пять минут». Бахилы берегут старинный паркет, и их выдают на входе именно для этого. Надеть их — значит проявить уважение к месту, к тем, кто его хранит, и к другим посетителям.",
      en: "A venue’s rules apply to every visitor, tourists and “just five minutes” visitors included. Shoe covers protect the old parquet floors, and that’s exactly why they’re handed out at the door. Putting them on shows respect for the place, for the people who look after it and for other visitors.",
      kk: "Орынның тәртібі барлық келушіге, соның ішінде туристерге де, «бес минутқа ғана» келгендерге де қатысты. Бахила ежелгі паркетті сақтайды, оны кіреберісте дәл осы үшін береді. Оны кию — сол орынға, оны күтіп-баптайтындарға және басқа келушілерге деген құрмет.",
    },
  },
  {
    id: "trip-gesture-ok",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "hand-right",
    title: {
      ru: "Жесты за границей",
      en: "Gestures abroad",
      kk: "Шетелдегі ымдар",
    },
    rule: {
      ru: "Привычный жест за границей может значить другое — благодари словами",
      en: "A familiar gesture can mean something else abroad — thank with words",
      kk: "Шетелде таныс ым басқа мағына беруі мүмкін — сөзбен алғыс айт",
    },
    question: {
      ru: "Ты за границей. Таксист помог донести тяжёлые чемоданы до двери. Хочешь показать, что всё отлично. Как?",
      en: "You’re abroad. Your taxi driver helped carry your heavy suitcases to the door. You want to show that everything was great. How?",
      kk: "Шетелдесің. Такси жүргізушісі ауыр чемодандарыңды есікке дейін жеткізіп берді. Бәрі керемет екенін білдіргің келеді. Қалай?",
    },
    options: [
      {
        ru: "Покажу привычный знак «окей» — его все понимают",
        en: "Make the familiar “OK” sign — everyone understands it",
        kk: "Таныс «окей» белгісін көрсетемін — оны бәрі түсінеді",
      },
      {
        ru: "Скажу «спасибо» по-своему — интонация всё объяснит",
        en: "Say “thank you” in my language — the tone will explain",
        kk: "Өз тілімде «рақмет» деймін — интонациядан түсінеді",
      },
      {
        ru: "Улыбнусь и скажу «спасибо» на местном языке",
        en: "Smile and say “thank you” in the local language",
        kk: "Күлімсіреп, жергілікті тілде «рақмет» деймін",
      },
      {
        ru: "Скажу «спасибо» и для ясности покажу «окей»",
        en: "Say “thanks” and add the “OK” sign to be clear",
        kk: "«Рақмет» деп, түсінікті болу үшін «окей» белгісін көрсетемін",
      },
    ],
    correct: 2,
    why: {
      ru: "Подвох в самом жесте: привычные знаки вроде «окей» или поднятого большого пальца в разных местах понимают по-разному — где-то даже как грубость. Слова надёжнее жестов, поэтому лучший выбор — улыбка и «спасибо» на местном языке.",
      en: "The catch is the gesture itself: familiar signs like “OK” or a thumbs-up are read differently in different places — sometimes even as rude. Words are safer than gestures, so the best choice is a smile and a thank-you in the local language.",
      kk: "Тұзақ ымның өзінде: «окей» не бас бармақты көтеру сияқты таныс белгілерді әр жерде әртүрлі түсінеді — кей жерде тіпті дөрекілік деп қабылдайды. Сөз ымнан сенімдірек, сондықтан ең дұрысы — күлкі мен жергілікті тілдегі «рақмет».",
    },
    notes: [
      {
        ru: "Рискованно: где-то этот жест считают обидным — ровно наоборот твоему замыслу.",
        en: "Risky: in some places this gesture is offensive — the exact opposite of what you meant.",
        kk: "Қауіпті: кей жерде бұл ым қорлайтын саналады — ойыңа мүлде қарама-қарсы.",
      },
      {
        ru: "Не грубо, но слабее: местное «спасибо» звучит теплее.",
        en: "Not rude, but weaker: a local “thank you” lands warmer.",
        kk: "Дөрекі емес, бірақ әлсіздеу: жергілікті «рақмет» жылырақ естіледі.",
      },
      {
        ru: "Верно: улыбка и местное «спасибо» понятны и приятны везде.",
        en: "Right: a smile and a local “thanks” are clear and friendly anywhere.",
        kk: "Дұрыс: күлкі мен жергілікті «рақмет» кез келген жерде түсінікті әрі жағымды.",
      },
      {
        ru: "Вежливое слово не исправит грубый жест.",
        en: "A polite word won’t fix a rude gesture.",
        kk: "Сыпайы сөз дөрекі ымды түзей алмайды.",
      },
    ],
    kind: "trick",
  },
  {
    id: "trip-guide-mistake",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "flag",
    title: {
      ru: "Гид ошибся",
      en: "The guide got it wrong",
      kk: "Гид қателесті",
    },
    rule: {
      ru: "Поправляй тактично: наедине или вопросом, не уличая при всех",
      en: "Correct tactfully: in private or as a question, never as a public catch",
      kk: "Әдеппен түзет: оңаша не сұрақ ретінде, жұрт алдында әшкерелемей",
    },
    question: {
      ru: "На экскурсии гид Олег называет неправильный год постройки крепости. Ты точно знаешь верную дату. Что сделаешь?",
      en: "On a tour, your guide Mark gives the wrong year the fortress was built. You know the correct date for sure. What do you do?",
      kk: "Экскурсияда гид Серік қамалдың салынған жылын қате айтады. Сен дұрыс жылды нақты білесің. Не істейсің?",
    },
    options: [
      {
        ru: "Сразу поправлю при всех — люди должны знать правду",
        en: "Correct Mark right away in front of the group — people deserve the facts",
        kk: "Бүкіл топтың алдында бірден түзетемін — адамдар шындықты білуі керек",
      },
      {
        ru: "Подойду к Олегу после рассказа и скажу наедине",
        en: "Go up to Mark after the talk and mention it privately",
        kk: "Әңгімеден кейін Серікке жеке барып, оңаша айтамын",
      },
      {
        ru: "Промолчу — не хочу сбивать гида из-за такой мелочи",
        en: "Say nothing — I don’t want to throw the guide off over such a small detail",
        kk: "Үндемеймін — ұсақ нәрсе үшін гидті шатастырғым келмейді",
      },
      {
        ru: "Спрошу вслух: «Мне попадалась другая дата — какая верная?»",
        en: "Ask aloud: “I’ve seen a different date — which one is right?”",
        kk: "Дауыстап сұраймын: «Маған басқа жыл кездескен еді — қайсысы дұрыс?»",
      },
    ],
    correct: [1, 3],
    why: {
      ru: "Подходят оба способа, которые сохраняют лицо гида: разговор наедине — самый мягкий, а вопрос вместо обвинения даёт Олегу шанс проверить себя без унижения. Резкая поправка при группе выставляет человека некомпетентным, а молчание оставляет ошибку в головах всей группы.",
      en: "Both ways that let the guide save face work: a private word is the gentlest, and a question instead of an accusation gives Mark a chance to check without being embarrassed. A blunt public correction makes the guide look incompetent, while silence leaves the mistake in everyone’s heads.",
      kk: "Гидтің беделін сақтайтын екі тәсіл де дұрыс: оңаша сөйлесу — ең жұмсағы, ал айыптаудың орнына сұрақ қою Серікке ұялмай, өзін тексеруге мүмкіндік береді. Топтың алдында қатаң түзету адамды білімсіз етіп көрсетеді, ал үнсіздік қатені бүкіл топтың есінде қалдырады.",
    },
    notes: [
      {
        ru: "Факт верный, но форма унижает гида перед группой.",
        en: "The fact is right, but the delivery humiliates the guide.",
        kk: "Дерек дұрыс, бірақ айту тәсілі гидті топ алдында қорлайды.",
      },
      {
        ru: "Верно: ошибка исправлена, а гид не теряет лицо.",
        en: "Right: the mistake gets fixed and the guide keeps face.",
        kk: "Дұрыс: қате түзелді, гидтің беделі де сақталды.",
      },
      {
        ru: "Вежливо, но неправда так и останется у всех в головах.",
        en: "Polite, but the wrong fact stays in everyone’s heads.",
        kk: "Сыпайы, бірақ қате дерек бәрінің есінде қалады.",
      },
      {
        ru: "Тоже верно: вопрос даёт гиду проверить себя без неловкости.",
        en: "Also right: a question lets the guide check without awkwardness.",
        kk: "Бұл да дұрыс: сұрақ гидке ыңғайсызданбай тексеруге мүмкіндік береді.",
      },
    ],
    kind: "hard",
  },
  {
    id: "trip-train-table",
    audience: { ages: ["teen", "young", "adult", "senior"], focus: ["social"] },
    icon: "train",
    title: {
      ru: "Столик в поезде",
      en: "The table on a sleeper train",
      kk: "Пойыздағы үстел",
    },
    rule: {
      ru: "Днём столик в купе общий, но присесть на чужую полку — спроси",
      en: "By day the table is shared, but ask before sitting on someone’s berth",
      kk: "Күндіз үстел ортақ, бірақ біреудің сөресіне отырар алдында сұра",
    },
    question: {
      ru: "Ты едешь в купе на верхней полке. Время обеда, а внизу сидит Айгерим — у неё нижнее место. Где ты поешь?",
      en: "You’re on the upper berth in a sleeper compartment. It’s lunchtime, and Hannah, who has the lower berth, is sitting below. Where do you eat?",
      kk: "Купеде жоғарғы сөреде келе жатырсың. Түскі ас уақыты, ал төменде Айгерім отыр — оның орны төменгі сөреде. Қай жерде тамақтанасың?",
    },
    options: [
      {
        ru: "Спрошу Айгерим, можно ли присесть к столику",
        en: "Ask Hannah if I can sit at the table",
        kk: "Айгерімнен үстелге отыруға бола ма деп сұраймын",
      },
      {
        ru: "Поем наверху, чтобы никого не беспокоить",
        en: "Eat up on my berth so I don’t bother anyone",
        kk: "Ешкімді мазаламас үшін жоғарыда тамақтанамын",
      },
      {
        ru: "Просто сяду внизу — днём столик же общий",
        en: "Just sit down below — by day the table is shared",
        kk: "Жай ғана төменге отырамын — күндіз үстел ортақ қой",
      },
      {
        ru: "Поем стоя в коридоре — там никому не мешаю",
        en: "Eat standing in the corridor — I’m in nobody’s way there",
        kk: "Дәлізде тұрып жеймін — онда ешкімге кедергі емеспін",
      },
    ],
    correct: 0,
    why: {
      ru: "В поездах днём столик принято делить на всё купе, и пассажиры верхних полок едят внизу. Но нижняя полка — это всё-таки чьё-то место для сна, поэтому короткое «Можно присесть?» делает всё по-человечески. Есть наверху неудобно, да и легко что-нибудь уронить на соседей.",
      en: "On trains, the table is shared by the whole compartment during the day, and upper-berth passengers eat downstairs. But the lower berth is still someone’s bed, so a quick “Mind if I sit here?” keeps things friendly. Eating up top is awkward, and it’s easy to drop something on the people below.",
      kk: "Пойызда күндіз үстелді бүкіл купе бөлісіп пайдаланады, жоғарғы сөредегілер төменде тамақтанады. Бірақ төменгі сөре — бәрібір біреудің ұйықтайтын орны, сондықтан «Отыруға бола ма?» деген қысқа сұрақ бәрін адамгершілікпен шешеді. Жоғарыда тамақтану ыңғайсыз, оның үстіне төмендегілерге бірдеңе түсіріп алу оңай.",
    },
  },
];
