import type { Lang } from "@/context/LangContext";

type L = { ru: string; en: string; kk: string };

/** Short description of each Show Time topic (by module number), shown on the theme preview. */
export const SHOWTIME_DESCRIPTIONS: Record<number, L> = {
  1: {
    ru: "Речь о первом шаге: уверенность не приходит к тому, кто ждёт. Призыв начать сейчас.",
    en: "A speech about the first step: confidence never comes to those who wait. A call to start now.",
    kk: "Алғашқы қадам туралы сөз: сенімділік күтіп отырғанға келмейді. Қазір бастауға шақыру.",
  },
  2: {
    ru: "О том, что за любым результатом стоит образ мыслей, и как научиться думать глубже.",
    en: "How the way we think shapes every result, and why it pays to think deeper than the moment requires.",
    kk: "Кез келген нәтиженің артында ойлау тәсілі тұратыны және тереңірек ойлауды қалай үйренуге болатыны туралы.",
  },
  3: {
    ru: "Жизнь говорит с нами событиями, встречами и мелочами. Спокойная речь о том, как научиться её слышать.",
    en: "Life speaks to us through events, encounters and small details. A calm talk about learning to listen.",
    kk: "Өмір бізбен оқиғалар мен ұсақ-түйек арқылы сөйлеседі. Оны естуді үйрену туралы байсалды сөз.",
  },
  4: {
    ru: "Уверенность не дана с рождения, она собирается из сделанного. Речь о внутреннем голосе и шагах к нему.",
    en: "Confidence isn't innate; it's built from what you've done. A talk about the inner voice, step by step.",
    kk: "Сенімділік туа берілмейді, ол істелген істен жиналады. Ішкі дауыс пен оған апаратын қадамдар туралы.",
  },
  5: {
    ru: "Тёплая речь о маленьких радостях обычного дня и о том, что счастье в умении их замечать.",
    en: "A warm talk about the small joys of an ordinary day, and how happiness lies in noticing them.",
    kk: "Қарапайым күннің кішкентай қуаныштары және бақыт соларды байқай білуде екені туралы жылы сөз.",
  },
  6: {
    ru: "Настоящая сила тихая: подниматься после падений и действовать, когда страшно.",
    en: "Real strength is quiet: getting back up after a fall and acting even when you're afraid.",
    kk: "Нағыз күш тыныш болады: құлағаннан кейін тұру және қорықсаңыз да әрекет ету.",
  },
  7: {
    ru: "Доброта кажется наивной, но это одна из самых сильных форм влияния. Речь о силе тёплого слова.",
    en: "Kindness can look naive, yet it's one of the strongest forces we have. A talk on the power of a kind word.",
    kk: "Мейірім аңғал көрінгенімен, ең күшті ықпалдың бірі. Жылы сөздің құдіреті туралы сөз.",
  },
  8: {
    ru: "Лёгкий собеседник не самый красноречивый, а тот, кто умеет слушать. Речь о даре внимания.",
    en: "The easiest person to talk to isn't the most eloquent but the one who listens. A talk on the gift of attention.",
    kk: "Сөйлесуге жеңіл адам ең шешені емес, тыңдай білетіні. Зейін қою қасиеті туралы сөз.",
  },
  9: {
    ru: "Слова не исчезают: одна фраза может окрылить или остановить на годы. Речь об ответственности за сказанное.",
    en: "Words don't vanish: one phrase can lift someone up or hold them back for years. On responsibility for words.",
    kk: "Сөз жоғалмайды: бір ауыз сөз қанат бітіруі не жылдарға тоқтатуы мүмкін. Айтылған сөзге жауапкершілік туралы.",
  },
  10: {
    ru: "Лёгкая речь об улыбке: она ничего не стоит, но за секунду меняет разговор и настроение.",
    en: "A light talk about smiling: it costs nothing, yet changes a conversation and a mood in a second.",
    kk: "Жымиыс туралы жеңіл сөз: ол тегін, бірақ әңгіме мен көңіл-күйді бір сәтте өзгертеді.",
  },
  11: {
    ru: "О выборе между коротким путём и честностью: у лжи отложенная цена, а доверие не купить.",
    en: "On choosing between the shortcut and honesty: dishonesty has a delayed price, and trust can't be bought.",
    kk: "Қысқа жол мен адалдық арасындағы таңдау туралы: өтіріктің бағасы кейін төленеді, сенімді сатып алу мүмкін емес.",
  },
  12: {
    ru: "Глядя на звёзды, мы смотрим в прошлое. Задумчивая речь о небе, которое напоминает, как велик мир.",
    en: "Looking at the stars, we look into the past. A reflective talk about a sky that reminds us how vast the world is.",
    kk: "Жұлдыздарға қарап, біз өткенге қараймыз. Әлемнің қаншалықты кең екенін еске салатын аспан туралы ойлы сөз.",
  },
  13: {
    ru: "Люди помнят не наши должности, а то, как мы с ними говорили. Речь о следе, который мы оставляем сегодня.",
    en: "People remember not our titles but how we spoke to them. A talk about the mark we leave on others today.",
    kk: "Адамдар лауазымымызды емес, өздерімен қалай сөйлескенімізді есте сақтайды. Бүгін қалдыратын ізіміз туралы.",
  },
  14: {
    ru: "Длинный путь проходят не рывком, а тысячами обычных дней. Речь о том, чтобы просто не останавливаться.",
    en: "Long roads are travelled not in one leap but in thousands of ordinary days. A talk about simply not stopping.",
    kk: "Ұзақ жол бір серпіліспен емес, мыңдаған қарапайым күнмен өтіледі. Тоқтамай жүру туралы сөз.",
  },
  15: {
    ru: "Дети задают сотни вопросов в день, взрослые почти ни одного. Речь о любопытстве как двигателе открытий.",
    en: "Kids ask hundreds of questions a day, adults almost none. A talk about curiosity as the engine of discovery.",
    kk: "Балалар күніне жүздеген сұрақ қояды, ересектер бірін де қоймайды дерлік. Ашылымдарды қозғайтын қызығушылық туралы.",
  },
  16: {
    ru: "От рождения Вселенной до первой ноты: речь о силе начала и о решимости изменить что-то в себе.",
    en: "From the birth of the Universe to a first note: a talk about the power of beginnings and deciding to change.",
    kk: "Әлемнің пайда болуынан алғашқы нотаға дейін: бастаудың күші және өзіңізді өзгертуге бел буу туралы.",
  },
  17: {
    ru: "Почему мы считаем десятками и боимся числа 13. Любопытная речь о магии цифр и честности статистики.",
    en: "Why we count in tens and fear the number 13. A curious talk about the magic of numbers and honest statistics.",
    kk: "Неге ондықпен санаймыз және 13 санынан қорқамыз. Сандардың сиқыры мен статистиканың адалдығы туралы қызықты сөз.",
  },
  18: {
    ru: "Наука не свод ответов, а привычка задавать вопросы и проверять очевидное. Речь о жажде знания.",
    en: "Science isn't a set of answers but a habit of asking questions and testing the obvious. A talk on curiosity.",
    kk: "Ғылым дайын жауаптар емес, сұрақ қойып, айқын нәрсені тексеру әдеті. Білімге құштарлық туралы сөз.",
  },
  19: {
    ru: "Искусство говорит то, что не помещается в слова. Речь о том, зачем оно нужно и почему не устаревает.",
    en: "Art says what words can't hold. A talk about why we need it and why it never grows old.",
    kk: "Өнер сөзге сыймайтынды айтады. Оның не үшін қажет екені және неге ескірмейтіні туралы сөз.",
  },
  20: {
    ru: "Первое впечатление складывается за минуту и держится годами. Речь о том, как не застрять в чужом образе.",
    en: "A first impression forms in a minute and lasts for years. A talk about not getting stuck in snap judgements.",
    kk: "Алғашқы әсер бір минутта қалыптасып, жылдар бойы сақталады. Оның тұтқынында қалмау туралы сөз.",
  },
  21: {
    ru: "Большие перемены начинаются с маленького решения. Речь о внимании к выборам, которые делаешь сегодня.",
    en: "Big changes start with one small decision. A talk about paying attention to the choices you make today.",
    kk: "Үлкен өзгерістер кішкентай шешімнен басталады. Бүгін жасайтын таңдауларыңызға мән беру туралы сөз.",
  },
  22: {
    ru: "Предок кита ушёл с суши в океан и стал великаном. Речь о смелости выбрать путь, которым не идёт никто.",
    en: "The whale's ancestor left land for the ocean and became a giant. A talk about daring to take an untrodden path.",
    kk: "Киттің арғы тегі құрлықтан мұхитқа кетіп, алыпқа айналды. Ешкім бармаған жолды таңдау батылдығы туралы.",
  },
  23: {
    ru: "Устаём мы не от объёма информации, а от борьбы за наше внимание. Речь о жизни в XXI веке.",
    en: "We're tired not by the amount of information but by the fight for our attention. A talk about 21st-century life.",
    kk: "Бізді ақпарат көлемі емес, зейініміз үшін күрес шаршатады. XXI ғасырдағы өмір туралы сөз.",
  },
  24: {
    ru: "Секунд у всех поровну, а час бывает разной длины. Речь о том, как мы ощущаем и тратим время.",
    en: "Everyone gets the same seconds, yet an hour can feel any length. A talk about how we sense and spend time.",
    kk: "Секунд бәрімізге тең, ал бір сағат әртүрлі ұзақтықта болады. Уақытты қалай сезінетініміз бен жұмсайтынымыз туралы.",
  },
  25: {
    ru: "Самая загадочная вселенная находится у нас в голове. Речь-удивление о тайнах человеческого мозга.",
    en: "The most mysterious universe is inside our heads. A talk full of wonder about the secrets of the brain.",
    kk: "Ең жұмбақ әлем біздің басымызда. Адам миының құпиялары туралы таңданысқа толы сөз.",
  },
  26: {
    ru: "Каждую ночь мозг строит целые миры. Задумчивая речь о снах как о честном разговоре с самим собой.",
    en: "Every night the brain builds whole worlds. A reflective talk about dreams as an honest talk with yourself.",
    kk: "Ми әр түнде тұтас әлемдер құрады. Түс өзіңізбен шынайы сұхбат екені туралы ойлы сөз.",
  },
  27: {
    ru: "Эратосфен измерил Землю палкой и тенью, а споры не утихают. Речь о смелости выйти за свои представления.",
    en: "Eratosthenes measured the Earth with a stick and a shadow, yet people still argue. On daring to question beliefs.",
    kk: "Эратосфен Жерді таяқ пен көлеңкемен өлшеді, ал дау әлі басылмайды. Өз түсінігіңізден шығу батылдығы туралы.",
  },
  28: {
    ru: "Выход в открытый космос и чувство бесконечности. Речь о желании выйти за пределы известного.",
    en: "A spacewalk and the feeling of infinity. A talk about the urge to go beyond the known.",
    kk: "Ашық ғарышқа шығу және шексіздік сезімі. Белгілінің шегінен шығуға деген құштарлық туралы сөз.",
  },
  29: {
    ru: "Атмосферная речь о древнем человеке, впервые задумавшемся о мире, и о беспокойстве, что ведёт нас вперёд.",
    en: "An atmospheric talk about the first human to wonder about the world, and the restlessness that drives us on.",
    kk: "Әлем туралы алғаш ойланған көне адам және бізді алға жетелейтін мазасыздық туралы әсерлі сөз.",
  },
  30: {
    ru: "Огонь подарил человеку свет, тепло и чувство, что он не один. Атмосферная речь о рождении огня.",
    en: "Fire gave humans light, warmth and the sense of not being alone. An atmospheric talk about the birth of fire.",
    kk: "От адамға жарық, жылу және жалғыз емес екенін сезінуді сыйлады. Оттың тууы туралы әсерлі сөз.",
  },
  31: {
    ru: "Главное в первой речи не гладкость, а то, что ты хочешь сказать. Речь о смысле вместо идеальной дикции.",
    en: "What matters in a first speech isn't flawless delivery but having something to say. Meaning over polish.",
    kk: "Алғашқы сөзде басты нәрсе мүдірмеу емес, не айтқыңыз келетіні. Мінсіз дикциядан гөрі мағына туралы.",
  },
  32: {
    ru: "Одну фразу можно сказать пятью способами. Речь о том, как подстраиваться под собеседника, не теряя себя.",
    en: "One sentence can be said five ways. A talk about adapting to your listener without losing yourself.",
    kk: "Бір сөйлемді бес түрлі айтуға болады. Өзіңізді жоғалтпай, әңгімелесушіге бейімделу туралы сөз.",
  },
  33: {
    ru: "Человек без клыков и когтей стал сильным благодаря рукам и труду. Речь о характере, рождённом в работе.",
    en: "With no fangs or claws, humans grew strong through their hands and work. A talk about character forged by effort.",
    kk: "Азуы да, тырнағы да жоқ адам қолы мен еңбегі арқасында күшейді. Еңбекте шыңдалған мінез туралы сөз.",
  },
  34: {
    ru: "Почему бешбармак варят в одном котле, а пасту сушат. Речь о том, как кухня рассказывает историю народа.",
    en: "Why beshbarmak is cooked in one pot and pasta is dried. A talk about how cuisine tells a people's story.",
    kk: "Бешбармақ неге бір қазанда пісіріледі, ал паста неге кептіріледі. Ас мәзірі халық тарихын қалай баяндайтыны туралы.",
  },
  35: {
    ru: "Поколения спорят не о вкусах, а о том, что каждое считает опасным. Речь о понимании старших и младших.",
    en: "Generations argue not about taste but about what each finds dangerous. A talk about understanding one another.",
    kk: "Буындар талғам туралы емес, әрқайсысы қауіпті деп санайтын нәрсе туралы дауласады. Бір-бірін түсіну туралы сөз.",
  },
  36: {
    ru: "Одна песня возвращает в прошлое быстрее фотографии. Личная речь о музыке, которую не объяснить словами.",
    en: "One song takes you back faster than any photo. A personal talk about music that words can't explain.",
    kk: "Бір ән өткенге суреттен де жылдам апарады. Сөзбен түсіндіруге келмейтін музыка туралы жеке сөз.",
  },
  37: {
    ru: "Один и тот же фильм с годами становится другим, потому что меняемся мы. Речь о любимом кино.",
    en: "The same film becomes a different one over the years because we change. A talk about a favourite movie.",
    kk: "Бір фильм жылдар өте басқаша болып көрінеді, өйткені біз өзгереміз. Сүйікті фильм туралы сөз.",
  },
  38: {
    ru: "Wi-Fi это обычное радио. Лёгкая познавательная речь о том, как он работает и почему роутер стоит переставить.",
    en: "Wi-Fi is just radio. A light, informative talk about how it works and why you should move your router.",
    kk: "Wi-Fi дегеніміз кәдімгі радио. Оның қалай жұмыс істейтіні және роутерді неге ауыстыру керегі туралы жеңіл сөз.",
  },
  39: {
    ru: "Дети перенимают не наставления, а поступки. Речь о том, что на самом деле передаётся между поколениями.",
    en: "Children pick up actions, not lectures. A talk about what really gets passed down between generations.",
    kk: "Балалар ақыл-кеңесті емес, істі қабылдайды. Буыннан буынға шын мәнінде не берілетіні туралы сөз.",
  },
  40: {
    ru: "ИИ из фантастики стал частью жизни. Речь о том, что важна не технология, а то, в чьих она руках.",
    en: "AI has moved from science fiction into our pockets. A talk about how what matters is whose hands hold the tool.",
    kk: "Жасанды интеллект фантастикадан өмірге енді. Маңыздысы технология емес, оның кімнің қолында екені туралы.",
  },
  41: {
    ru: "Мы во многом состоим из людей рядом с нами. Речь о том, как окружение незаметно нас формирует.",
    en: "We're largely made of the people around us. A talk about how our circle quietly shapes who we become.",
    kk: "Біз көбіне айналамыздағы адамдардан құраламыз. Ортаның бізді байқатпай қалай қалыптастыратыны туралы.",
  },
  42: {
    ru: "Мозг перестаёт показывать привычное, и мир тускнеет. Спокойная речь о том, как снова учиться видеть.",
    en: "The brain stops showing us what's familiar, and the world fades. A calm talk about learning to see again.",
    kk: "Ми үйреншікті нәрсені көрсетуді доғарады, әлем солғындайды. Қайтадан көруді үйрену туралы байсалды сөз.",
  },
  43: {
    ru: "У идеи нет веса и цены, но из неё рождаются книги и города. Речь о том, как беречь свои мысли.",
    en: "An idea has no weight or price, yet books and cities grow from it. A talk about valuing your own thoughts.",
    kk: "Идеяның салмағы да, бағасы да жоқ, бірақ одан кітаптар мен қалалар туады. Өз ойларыңызды бағалау туралы.",
  },
  44: {
    ru: "Мастера ошибались больше всех. Ободряющая речь о том, что единственный настоящий провал — не попробовать.",
    en: "Masters failed more than anyone. An encouraging talk: the only real failure is never trying.",
    kk: "Шеберлер бәрінен көп қателескен. Жалғыз нағыз сәтсіздік — байқап көрмеу екені туралы жігерлі сөз.",
  },
  45: {
    ru: "Работа готова, а отдать её страшно. Речь о перфекционизме и о смелости показать своё творение миру.",
    en: "The work is done, but letting it go is scary. A talk about perfectionism and the courage to share your creation.",
    kk: "Жұмыс дайын, бірақ оны беру қорқынышты. Перфекционизм және туындыңызды көрсету батылдығы туралы сөз.",
  },
  46: {
    ru: "Будущее приходит быстрее, чем мы замечаем. Речь о том, что технологии важны тем, ради чего их включают.",
    en: "The future arrives faster than we notice. A talk about how technology matters only for what we use it for.",
    kk: "Болашақ біз байқағаннан жылдам келеді. Технологияның мәні оны не үшін қолданатынымызда екені туралы.",
  },
  47: {
    ru: "Право говорить то, что думаешь, дороже золота. Серьёзная речь о свободе слова и о том, почему её беречь.",
    en: "The right to say what you think is worth more than gold. A serious talk about free speech and protecting it.",
    kk: "Ойыңызды айту құқығы алтыннан қымбат. Сөз бостандығы және оны неге сақтау керегі туралы салмақты сөз.",
  },
  48: {
    ru: "Реклама продаёт не товар, а образ того, кем ты станешь. Речь о том, как устроен маркетинг.",
    en: "Ads sell not a product but an image of who you'll become. A talk about how marketing really works.",
    kk: "Жарнама тауарды емес, сіз кім боласыз деген бейнені сатады. Маркетингтің қалай құрылғаны туралы сөз.",
  },
  49: {
    ru: "В трудный день помогает не совет, а смех. Лёгкая речь о юморе как о лекарстве.",
    en: "On a hard day, laughter helps more than advice. A light-hearted talk about humour as medicine.",
    kk: "Қиын күні кеңес емес, күлкі көмектеседі. Әзілдің ем екені туралы көңілді сөз.",
  },
  50: {
    ru: "От рисунка на стене пещеры до наших дней знание передаётся из рук в руки. Речь о радости учиться всю жизнь.",
    en: "From a line on a cave wall to today, knowledge passes from hand to hand. A talk about lifelong learning.",
    kk: "Үңгір қабырғасындағы сызықтан бүгінге дейін білім қолдан-қолға беріледі. Өмір бойы оқу туралы сөз.",
  },
  51: {
    ru: "Мечта не далёкая картинка, а компас, который задаёт направление. Вдохновляющая речь о своей мечте.",
    en: "A dream isn't a distant picture but a compass that sets your direction. An inspiring talk about your dream.",
    kk: "Арман алыстағы сурет емес, бағыт беретін компас. Арманыңыз туралы шабыттандыратын сөз.",
  },
  52: {
    ru: "Скорость важна, только когда ты уже в пути. Речь о том, что медленное движение лучше идеального стояния.",
    en: "Speed only matters once you're moving. A talk about how slow progress beats a perfect standstill.",
    kk: "Жылдамдық тек жолға шыққанда маңызды. Баяу қозғалыс мінсіз тұрып қалудан жақсы екені туралы сөз.",
  },
  53: {
    ru: "Самое трудное в спорте — прийти. Энергичная речь о том, как регулярность меняет отношение к трудному.",
    en: "The hardest part of training is showing up. An energetic talk about how consistency changes your view of hard things.",
    kk: "Спорттағы ең қиыны — келу. Тұрақтылық қиындыққа көзқарасты қалай өзгертетіні туралы жігерлі сөз.",
  },
  54: {
    ru: "Машина считает быстрее, но не создаёт из пустоты. Речь о том, почему творчество незаменимо.",
    en: "Machines calculate faster but can't create from nothing. A talk about why human creativity is irreplaceable.",
    kk: "Машина жылдам есептейді, бірақ бостан жаңа нәрсе жасай алмайды. Шығармашылықтың орны неге бөлек екені туралы.",
  },
  55: {
    ru: "Мир огромен, а мы ходим одной тропинкой. Вдохновляющая речь о том, чтобы пробовать новое и открываться людям.",
    en: "The world is huge, yet we walk the same path. An inspiring talk about trying new things and meeting new people.",
    kk: "Әлем ұлан-ғайыр, ал біз бір соқпақпен жүреміз. Жаңаны байқап, адамдарға ашылу туралы шабыттандыратын сөз.",
  },
  56: {
    ru: "Любовь не подчиняется расчёту и толкает на поступки. Тёплая речь о силе любви и несказанных словах.",
    en: "Love defies calculation and moves people to act. A warm talk about the power of love and words left unsaid.",
    kk: "Махаббат есепке бағынбайды, адамды іске итермелейді. Махаббат күші мен айтылмай қалған сөздер туралы жылы сөз.",
  },
  57: {
    ru: "Нас тянет и вперёд, и назад. Речь о том, как идти в будущее, взяв с собой лучшее из прошлого.",
    en: "We're pulled both forward and back. A talk about heading into the future while taking the best of the past.",
    kk: "Бізді алға да, артқа да тартады. Өткеннің ең жақсысын ала отырып, болашаққа қадам басу туралы сөз.",
  },
  58: {
    ru: "Мир кажется слишком большим, чтобы его менять. Речь о том, что перемены начинаются с одного человека.",
    en: "The world seems too big to change. A talk about how every change starts with one person.",
    kk: "Әлем өзгертуге тым үлкен көрінеді. Әр өзгеріс бір адамнан басталатыны туралы сөз.",
  },
  59: {
    ru: "У каждого свой успех. Речь о том, что важно не как далеко ты ушёл, а насколько честно шёл своей дорогой.",
    en: "Success looks different for everyone. A talk about how honestly you walk your own path, not how far.",
    kk: "Әркімнің табысы өзінше. Қаншалықты алысқа емес, өз жолыңызбен қаншалықты адал жүргеніңіз туралы сөз.",
  },
  60: {
    ru: "Каждое утро ты выбираешь, каким быть. Уверенная речь о том, что сила решать всегда внутри.",
    en: "Every morning you choose who to be. A confident talk about the power of choice being within you.",
    kk: "Әр таң сайын қандай болатыныңызды өзіңіз таңдайсыз. Шешім қабылдау күші ішіңізде екені туралы сенімді сөз.",
  },
  61: {
    ru: "Одну новость можно сказать так, что она встревожит или успокоит. Речь о власти формулировок.",
    en: "The same news can be phrased to alarm or to reassure. A talk about the power of how we frame things.",
    kk: "Бір жаңалықты алаңдататындай да, тыныштандыратындай да айтуға болады. Сөз саптаудың күші туралы.",
  },
  62: {
    ru: "Ярлыки поколений экономят время, но мешают видеть людей. Ироничная речь о миллениалах и стереотипах.",
    en: "Generational labels save time but hide real people. A wry talk about millennials and stereotypes.",
    kk: "Буын жапсырмалары уақыт үнемдегенімен, адамды көруге кедергі. Миллениалдар мен стереотиптер туралы әзіл аралас сөз.",
  },
  63: {
    ru: "За успехом стоит не вдохновение, а ежедневная работа. Речь о самодисциплине и деле жизни.",
    en: "Behind success lies not inspiration but daily work. A talk about self-discipline and your life's work.",
    kk: "Табыстың артында шабыт емес, күнделікті еңбек тұр. Өзін-өзі тәртіпке салу және өмірлік іс туралы сөз.",
  },
  64: {
    ru: "Слава тает, а вложенное в дело остаётся на века. Речь об искусстве и следе, который мы дарим миру.",
    en: "Fame fades, but what we put into our work lasts for centuries. A talk about art and the mark we give the world.",
    kk: "Даңқ өшеді, ал іске салынған жан ғасырларға қалады. Өнер және әлемге сыйлайтын ізіміз туралы сөз.",
  },
  65: {
    ru: "Путь человечества от костра до звёзд. Возвышенная речь о том, что мы не зрители, а участники истории.",
    en: "Humanity's journey from the campfire to the stars. An uplifting talk: we aren't spectators but participants.",
    kk: "Адамзаттың оттан жұлдыздарға дейінгі жолы. Біз көрермен емес, тарихтың қатысушысы екеніміз туралы асқақ сөз.",
  },
  66: {
    ru: "«Завтра» вмещает все отложенные дела. Речь о том, что будущее собирается из сегодняшних часов.",
    en: "\"Tomorrow\" holds every postponed task. A talk about how the future is made of today's hours.",
    kk: "«Ертең» барлық кейінге қалдырылған істі сыйғызады. Болашақ бүгінгі сағаттардан құралатыны туралы сөз.",
  },
  67: {
    ru: "Всем важно быть замеченным. Речь о балансе между жаждой признания и внутренним ощущением ценности.",
    en: "Everyone wants to be noticed. A talk about balancing the need for recognition with a sense of your own worth.",
    kk: "Әркімге байқалу маңызды. Мойындалуға деген құштарлық пен ішкі құндылық сезімінің тепе-теңдігі туралы сөз.",
  },
};

/** Kids speeches that differ in topic from the adult one (only modules whose kid speech is about something else). */
export const SHOWTIME_KID_DESCRIPTIONS: Record<number, L> = {
  47: {
    ru: "Как сказать своё мнение и никого не обидеть. Речь с простыми правилами честного и вежливого спора.",
    en: "How to speak your mind without hurting anyone. A talk with simple rules for honest, polite disagreement.",
    kk: "Ешкімді ренжітпей пікір айту туралы. Адал әрі сыпайы пікірталастың қарапайым ережелері бар сөз.",
  },
  56: {
    ru: "Забота ничего не ждёт взамен. Тёплая речь о маленьких добрых делах, которые меняют чей-то день.",
    en: "Caring expects nothing in return. A warm talk about small kind deeds that change someone's day.",
    kk: "Қамқорлық орнына ештеңе күтпейді. Біреудің күнін өзгертетін кішкентай жақсы істер туралы жылы сөз.",
  },
};

export function showtimeDescription(module: number, lang: Lang, kid = false): string | null {
  const entry = (kid ? SHOWTIME_KID_DESCRIPTIONS[module] : undefined) ?? SHOWTIME_DESCRIPTIONS[module];
  return entry?.[lang] ?? null;
}
