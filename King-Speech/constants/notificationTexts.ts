// Local reminder texts (lib/notifications picks one per day by scenario).
//
// Placeholders: {name} — the player's first name (lines with it are skipped
// when the name is unknown), {n} — the streak length. Gender forms use the
// app-wide `{male|female}` template (lib/gender → gx).
// `adult: true` marks jokes that don't suit children (work, coffee, dates…).
import type { Lang } from "@/context/LangContext";

export type ReminderScenario =
  | "practice"
  | "oscar"
  | "showtime"
  | "tongue"
  | "interview"
  | "reading"
  | "morning"
  | "day"
  | "evening"
  | "weekend"
  | "streak"
  | "comeback"
  | "reward";

export type ReminderLine = { title: string; body: string; adult?: boolean };

type Texts = Record<ReminderScenario, ReminderLine[]>;

const ru: Texts = {
  practice: [
    { title: "Сцена ждёт 🎤", body: "Пять минут практики — и голос звучит увереннее. Заглянешь?" },
    { title: "Минутка для голоса", body: "Одна скороговорка сегодня — плюс к уверенности завтра." },
    { title: "Голос просится наружу", body: "Он весь день молчал на совещаниях. Дай ему сказать своё!", adult: true },
    { title: "Микрофон заскучал", body: "Он уже пробовал разговаривать сам с собой. Получается так себе." },
    { title: "{name}, есть пять минут?", body: "Ровно столько нужно, чтобы речь стала чуточку лучше." },
    { title: "Тренировка без спортзала", body: "Ни гантелей, ни абонемента. Только ты и твой голос." },
    { title: "Король не молчит 👑", body: "А королева тем более. Пора на тренировку." },
    { title: "Сегодняшний уровень", body: "Он лёгкий. Наверное. Проверишь?" },
    { title: "Слова сами себя не скажут", body: "Хотя Оскар пытался их уговорить. Нужна твоя помощь." },
    { title: "Маленький шаг для голоса", body: "Огромный — для твоей уверенности. Один уровень, и свобод{ен|на}." },
    { title: "Время звучать", body: "Всего один уровень — и можно гордо закрыть приложение." },
    { title: "Речь как мышца", body: "Её тоже надо качать. Сегодня день дикции." },
  ],
  oscar: [
    { title: "Оскар скучает", body: "Он приготовил новое задание. Пора на тренировку!" },
    { title: "Оскар репетирует без тебя", body: "И, честно говоря, у него выходит хуже. Спасай." },
    { title: "Сообщение от Оскара", body: "«Я протёр корону и настроил микрофон. Где ты?»" },
    { title: "Оскар написал речь", body: "Длинную. Очень. Приходи, пока он не начал читать её вслух." },
    { title: "Оскар волнуется", body: "Он думает, что ты нашёл{|ла} другого тренера по речи 🥲" },
    { title: "Оскар выучил новую скороговорку", body: "Говорит, ты её не повторишь. Докажи обратное." },
    { title: "Оскар на связи", body: "Анализ речи готов к работе. Не хватает только твоего голоса." },
    { title: "Оскар держит место в первом ряду", body: "Шоу не начнётся, пока не выйдешь ты." },
  ],
  showtime: [
    { title: "Зал полон 🎭", body: "Зрители уже расселись в Show Time. Выходи на сцену!" },
    { title: "Овации ждут", body: "Публика в Show Time разминает ладони. Не заставляй её ждать." },
    { title: "Свет, камера, ты!", body: "Сегодня отличный день для выступления в Show Time." },
    { title: "Кто-то в зале кашлянул", body: "Это намёк. Пора начинать выступление." },
    { title: "Сцена свободна", body: "Редкий случай. Займи её, пока не передумали." },
    { title: "Билеты распроданы", body: "Все пришли послушать тебя. Show Time ждёт." },
  ],
  tongue: [
    { title: "Шла Саша по шоссе…", body: "…и спросила, где ты пропадаешь. Скороговорки ждут!" },
    { title: "Язык, на разминку!", body: "Три скороговорки — и он слушается как миленький." },
    { title: "Карл всё ещё у Клары", body: "А ты ещё не повторил{|а} это без запинки. Попробуем?" },
    { title: "Дикция зовёт", body: "Сегодня в меню: свежие скороговорки, подаются быстро." },
    { title: "Бык тупогуб…", body: "…тупогубенький бычок. Слабо сказать это три раза?" },
    { title: "Проверка на скорость", body: "Сможешь быстрее, чем вчера? Скороговорки ждут." },
  ],
  interview: [
    { title: "Вопрос на засыпку", body: "Оскар приготовил вопрос для интервью. Ответишь?" },
    { title: "Собеседование через 5 минут", body: "Шутка. Но потренироваться отвечать уверенно — не шутка.", adult: true },
    { title: "Тебя хотят услышать", body: "Новые вопросы в интервью. Без «эээ» и «ну», договорились?" },
    { title: "Микрофон у тебя", body: "Интервью начинается. Отвечай так, будто это прямой эфир." },
    { title: "Без слов-паразитов", body: "Сегодняшний челлендж: ответить на вопрос без единого «как бы»." },
    { title: "Что скажешь?", body: "Хороший ответ рождается на тренировке. Интервью ждёт." },
  ],
  reading: [
    { title: "Книга ждёт голоса 📖", body: "Прочитай отрывок вслух — Оскар оценит выразительность." },
    { title: "Классика на бис", body: "Пушкин написал. Тебе осталось прочитать красиво." },
    { title: "Читаем с чувством", body: "С толком, с расстановкой. Новый текст уже на месте." },
    { title: "Пауза — это сила", body: "Сегодня учимся держать паузы. Начнём с чтения?" },
    { title: "Голосом, не глазами", body: "Читать про себя умеют все. Вслух — сила. Попробуешь?" },
  ],
  morning: [
    { title: "Доброе утро ☀️", body: "Голос после сна хрипит? Разогрей его за пару минут." },
    { title: "Утренняя распевка", body: "Пока чайник закипает, успеешь одну скороговорку." },
    { title: "Начни день с голоса", body: "Пара минут разминки — и весь день звучишь увереннее." },
    { title: "Кофе и дикция", body: "Отличное сочетание для бодрого утра.", adult: true },
    { title: "Утро — время звучать", body: "Пока все молчат, ты уже тренируешься. Красиво." },
  ],
  day: [
    { title: "Перерыв на голос", body: "Пять минут посреди дня — и ты снова в форме." },
    { title: "Обеденная тренировка", body: "Пока все листают ленту, ты прокачиваешь речь." },
    { title: "Середина дня", body: "Самое время для одной быстрой тренировки." },
    { title: "Перемена!", body: "Пять минут на скороговорку — и обратно к делам." },
  ],
  evening: [
    { title: "Вечерняя сцена 🌙", body: "День позади, а голос ещё не потренировался." },
    { title: "Перед сном — пару слов", body: "Одна тренировка, и можно спать с чистой совестью." },
    { title: "Последний акт дня", body: "Выйди на сцену хотя бы на один уровень." },
    { title: "Вечер без тренировки?", body: "Оскар такого не одобряет. Пять минут — и свобод{ен|на}." },
    { title: "Финальный выход", body: "Закрой день красиво: одна тренировка и аплодисменты." },
  ],
  weekend: [
    { title: "Выходной для голоса? Нет!", body: "Голос не берёт выходных. Зато тренировка короткая." },
    { title: "Субботнее шоу", body: "Отличный день, чтобы выступить в Show Time без спешки." },
    { title: "Воскресная разминка", body: "Подготовь голос к новой неделе. Пять минут." },
    { title: "Выходные — время побед", body: "Пройди уровень, пока никто не отвлекает." },
  ],
  streak: [
    { title: "🔥 {n} дн. подряд!", body: "Не дай серии погаснуть — одной тренировки достаточно." },
    { title: "Серия на кону", body: "{n} дн. подряд — это мощно. Сегодня продолжаем?" },
    { title: "Огонёк ждёт 🔥", body: "Твоя серия {n} дн. держится на тебе. Пять минут — и она жива." },
    { title: "Не сломай серию", body: "{n} дн. работы не должны пропасть из-за одного вечера." },
    { title: "{name}, серия {n} дн.!", body: "Оскар впечатлён. Давай сделаем её ещё длиннее." },
    { title: "Почти рекорд", body: "Ещё один день — и серия станет ещё внушительнее. Вперёд!" },
  ],
  comeback: [
    { title: "Мы скучали 💛", body: "Голос не забывает тренировки. Вернись — начнём с лёгкого." },
    { title: "Оскар держал место", body: "Твой уровень никуда не делся. Продолжим с того же места?" },
    { title: "Давно не слышались", body: "Пара минут — и ты снова в форме. Заглянешь?" },
    { title: "Сцена пустует без тебя", body: "Зрители спрашивают, когда следующее выступление." },
    { title: "{name}, возвращайся", body: "Без тебя здесь слишком тихо. Даже Оскар перешёл на шёпот." },
    { title: "Новый старт", body: "Неважно, сколько был перерыв. Важно, что сегодня ты снова звучишь." },
  ],
  reward: [
    { title: "Награда дня готова 👑", body: "Монеты ждут — забери их, пока день не закончился." },
    { title: "Твои монеты на месте", body: "Ежедневная награда ещё не забрана. Не теряй серию!" },
    { title: "Сундук не заперт", body: "Ежедневная награда ждёт. Один тап — и монеты твои." },
    { title: "Монеты скучают", body: "Они лежат в сундуке и звенят от нетерпения 💰" },
    { title: "Бесплатные монеты!", body: "Без подвоха. Просто зайди и забери награду дня." },
    { title: "Казна пополняется", body: "Королевская награда дня ждёт своего хозяина 👑" },
  ],
};

const en: Texts = {
  practice: [
    { title: "The stage is waiting 🎤", body: "Five minutes of practice and your voice sounds surer. Drop in?" },
    { title: "A minute for your voice", body: "One tongue twister today, more confidence tomorrow." },
    { title: "Your voice wants out", body: "It sat quiet in meetings all day. Let it speak!", adult: true },
    { title: "The mic is bored", body: "It tried talking to itself. It didn't go well." },
    { title: "{name}, got five minutes?", body: "That's all it takes to make your speech a little better." },
    { title: "A workout, no gym", body: "No weights, no membership. Just you and your voice." },
    { title: "Royalty doesn't mumble 👑", body: "Time for today's practice." },
    { title: "Today's level", body: "It's an easy one. Probably. Want to check?" },
    { title: "Words won't say themselves", body: "Oscar tried to talk them into it. He needs your help." },
    { title: "One small step for your voice", body: "One giant leap for your confidence. Just one level." },
    { title: "Time to sound great", body: "One level, then you can close the app with pride." },
    { title: "Speech is a muscle", body: "It needs training too. Today is diction day." },
  ],
  oscar: [
    { title: "Oscar misses you", body: "He has a new task ready. Time to train!" },
    { title: "Oscar is rehearsing alone", body: "Honestly, he's worse at it than you. Come rescue him." },
    { title: "A message from Oscar", body: "\"I polished my crown and set up the mic. Where are you?\"" },
    { title: "Oscar wrote a speech", body: "A long one. Very. Come before he starts reading it aloud." },
    { title: "Oscar is worried", body: "He thinks you've found another speech coach 🥲" },
    { title: "Oscar learned a new tongue twister", body: "He says you can't repeat it. Prove him wrong." },
    { title: "Oscar is online", body: "Speech analysis is ready. All it needs is your voice." },
    { title: "Oscar saved you a front-row seat", body: "The show won't start until you walk out." },
  ],
  showtime: [
    { title: "Full house 🎭", body: "The audience is seated in Show Time. Take the stage!" },
    { title: "Applause is waiting", body: "The Show Time crowd is warming up their hands." },
    { title: "Lights, camera, you!", body: "Great day for a Show Time performance." },
    { title: "Someone in the hall coughed", body: "That's a hint. Time to start your speech." },
    { title: "The stage is free", body: "That's rare. Grab it before someone else does." },
    { title: "Sold out", body: "Everyone came to hear you. Show Time is waiting." },
  ],
  tongue: [
    { title: "She sells sea shells…", body: "…and asks where you've been. Tongue twisters are waiting!" },
    { title: "Tongue, warm up!", body: "Three tongue twisters and it'll do exactly what you say." },
    { title: "Peter Piper is still picking", body: "And you still haven't said it without a slip. Try?" },
    { title: "Diction is calling", body: "Today's menu: fresh tongue twisters, served fast." },
    { title: "Red lorry, yellow lorry…", body: "Bet you can't say it three times fast." },
    { title: "Speed check", body: "Can you beat yesterday's pace? Tongue twisters await." },
  ],
  interview: [
    { title: "A tricky question", body: "Oscar prepared an interview question. Will you answer?" },
    { title: "Job interview in 5 minutes", body: "Kidding. But practising confident answers is no joke.", adult: true },
    { title: "They want to hear you", body: "New interview questions. No \"um\" or \"like\", deal?" },
    { title: "The mic is yours", body: "The interview is starting. Answer like you're live." },
    { title: "No filler words", body: "Today's challenge: answer without a single \"you know\"." },
    { title: "What do you say?", body: "Good answers are made in practice. Your interview awaits." },
  ],
  reading: [
    { title: "A book needs your voice 📖", body: "Read a passage aloud — Oscar will rate your expression." },
    { title: "Classics, encore", body: "The author wrote it. You just need to read it beautifully." },
    { title: "Read with feeling", body: "Slowly, clearly, with intent. A new text is ready." },
    { title: "A pause is power", body: "Today we practise pauses. Start with reading?" },
    { title: "With your voice, not your eyes", body: "Anyone can read silently. Aloud is the skill. Try it?" },
  ],
  morning: [
    { title: "Good morning ☀️", body: "Voice still sleepy? Warm it up in a couple of minutes." },
    { title: "Morning vocal warm-up", body: "One tongue twister while the kettle boils." },
    { title: "Start the day with your voice", body: "A short warm-up and you'll sound surer all day." },
    { title: "Coffee and diction", body: "A great combo for a bright morning.", adult: true },
    { title: "Mornings are for sounding good", body: "Everyone's quiet and you're already training. Nice." },
  ],
  day: [
    { title: "Voice break", body: "Five minutes in the middle of the day and you're back in shape." },
    { title: "Lunchtime practice", body: "While others scroll, you level up your speech." },
    { title: "Midday", body: "Perfect time for one quick practice." },
    { title: "Break time!", body: "Five minutes for a tongue twister, then back to it." },
  ],
  evening: [
    { title: "Evening stage 🌙", body: "The day is done, but your voice hasn't trained yet." },
    { title: "A few words before bed", body: "One practice and you can sleep with a clear conscience." },
    { title: "The day's final act", body: "Step on stage for at least one level." },
    { title: "An evening without practice?", body: "Oscar doesn't approve. Five minutes and you're free." },
    { title: "Final bow", body: "End the day well: one practice and a round of applause." },
  ],
  weekend: [
    { title: "A day off for your voice? Nope!", body: "Voices don't take weekends. The practice is short, though." },
    { title: "Saturday show", body: "A great day for an unhurried Show Time performance." },
    { title: "Sunday warm-up", body: "Get your voice ready for the new week. Five minutes." },
    { title: "Weekends are for wins", body: "Clear a level while nobody's distracting you." },
  ],
  streak: [
    { title: "🔥 {n} days in a row!", body: "Don't let the streak go out — one practice is enough." },
    { title: "Streak on the line", body: "{n} days in a row is impressive. Keep going today?" },
    { title: "The flame is waiting 🔥", body: "Your {n}-day streak depends on you. Five minutes keeps it alive." },
    { title: "Don't break the streak", body: "{n} days of work shouldn't vanish over one evening." },
    { title: "{name}, {n}-day streak!", body: "Oscar is impressed. Let's make it even longer." },
    { title: "Almost a record", body: "One more day and your streak looks even better. Go!" },
  ],
  comeback: [
    { title: "We missed you 💛", body: "Your voice remembers the practice. Come back — we'll start easy." },
    { title: "Oscar kept your seat", body: "Your level is right where you left it. Pick up from there?" },
    { title: "Long time no hear", body: "A couple of minutes and you're back in shape. Drop in?" },
    { title: "The stage is empty without you", body: "The audience keeps asking when your next show is." },
    { title: "{name}, come back", body: "It's too quiet here. Even Oscar started whispering." },
    { title: "A fresh start", body: "It doesn't matter how long the break was. Today you sound again." },
  ],
  reward: [
    { title: "Today's reward is ready 👑", body: "Your coins are waiting — grab them before the day ends." },
    { title: "Your coins are here", body: "You haven't claimed today's reward. Keep the streak going!" },
    { title: "The chest is unlocked", body: "Today's reward is waiting. One tap and the coins are yours." },
    { title: "The coins are restless", body: "They're jingling in the chest, waiting for you 💰" },
    { title: "Free coins!", body: "No catch. Just open the app and claim today's reward." },
    { title: "The treasury is filling up", body: "The royal reward of the day awaits its owner 👑" },
  ],
};

const kk: Texts = {
  practice: [
    { title: "Сахна күтіп тұр 🎤", body: "Бес минут жаттығу — дауысың сенімдірек естіледі. Кіресің бе?" },
    { title: "Дауысқа бір минут", body: "Бүгін бір жаңылтпаш — ертең көбірек сенім." },
    { title: "Дауыс сыртқа сұранып тұр", body: "Күні бойы жиналыста үнсіз отырды. Енді сөйлесін!", adult: true },
    { title: "Микрофон зерігіп қалды", body: "Өзімен-өзі сөйлесіп көрді. Онша жақсы шықпады." },
    { title: "{name}, бес минутың бар ма?", body: "Сөзің сәл жақсаруы үшін дәл осынша уақыт керек." },
    { title: "Спортзалсыз жаттығу", body: "Гантель де, абонемент те жоқ. Тек сен және дауысың." },
    { title: "Патша үндемей қалмайды 👑", body: "Бүгінгі жаттығуға уақыт келді." },
    { title: "Бүгінгі деңгей", body: "Ол оңай. Шамасы. Тексеріп көресің бе?" },
    { title: "Сөздер өздігінен айтылмайды", body: "Оскар оларды көндіруге тырысты. Сенің көмегің керек." },
    { title: "Дауысқа кішкентай қадам", body: "Сенімділікке үлкен секіріс. Тек бір деңгей." },
    { title: "Әдемі естілетін уақыт", body: "Бір деңгей — сосын қосымшаны мақтанышпен жаба бер." },
    { title: "Сөз де бұлшықет сияқты", body: "Оны да жаттықтыру керек. Бүгін — дикция күні." },
  ],
  oscar: [
    { title: "Оскар сені сағынды", body: "Ол жаңа тапсырма дайындады. Жаттығуға уақыт келді!" },
    { title: "Оскар сенсіз дайындалып жатыр", body: "Шынын айтсақ, одан нашар шығып жатыр. Құтқар!" },
    { title: "Оскардан хабарлама", body: "«Тәжімді жылтыратып, микрофонды баптадым. Қайдасың?»" },
    { title: "Оскар сөз жазды", body: "Ұзақ. Өте ұзақ. Ол дауыстап оқи бастағанша кел." },
    { title: "Оскар уайымдап жүр", body: "Басқа шешендік жаттықтырушы тауып алдың ба деп ойлайды 🥲" },
    { title: "Оскар жаңа жаңылтпаш жаттады", body: "Сен қайталай алмайсың дейді. Керісінше дәлелде." },
    { title: "Оскар байланыста", body: "Сөзді талдау дайын. Тек сенің дауысың жетпей тұр." },
    { title: "Оскар саған алдыңғы қатардан орын сақтады", body: "Сен шықпайынша шоу басталмайды." },
  ],
  showtime: [
    { title: "Зал толы 🎭", body: "Show Time көрермендері жайғасып отыр. Сахнаға шық!" },
    { title: "Қошемет күтіп тұр", body: "Show Time көрермендері алақандарын дайындап жатыр." },
    { title: "Жарық, камера, сен!", body: "Бүгін Show Time-да өнер көрсетуге тамаша күн." },
    { title: "Залда біреу жөтелді", body: "Бұл — белгі. Сөзіңді бастайтын уақыт келді." },
    { title: "Сахна бос", body: "Бұл сирек болады. Басқа біреу алғанша үлгер." },
    { title: "Билеттер сатылып кетті", body: "Бәрі сені тыңдауға келді. Show Time күтіп тұр." },
  ],
  tongue: [
    { title: "Тілге жаттығу!", body: "Үш жаңылтпаш — және тілің айтқаныңды істейді." },
    { title: "Дикция шақырып тұр", body: "Бүгінгі мәзірде: жаңа жаңылтпаштар, жылдам беріледі." },
    { title: "Жылдамдықты тексеру", body: "Кешегіден жылдамырақ айта аласың ба? Жаңылтпаштар күтеді." },
    { title: "Сөз сүрінбесін", body: "Бір жаңылтпашты үш рет қатесіз айтып көр." },
    { title: "Тіл ұшында", body: "Жаңа жаңылтпаштар дайын. Сүрінбей айта аласың ба?" },
    { title: "Дикцияға бес минут", body: "Таза сөз — сенімді сөз. Жаңылтпаштан бастайық." },
  ],
  interview: [
    { title: "Қиын сұрақ", body: "Оскар сұхбатқа сұрақ дайындады. Жауап бересің бе?" },
    { title: "Сұхбатқа 5 минут қалды", body: "Әзіл. Бірақ сенімді жауап беруге жаттығу — әзіл емес.", adult: true },
    { title: "Сені естігісі келеді", body: "Сұхбатта жаңа сұрақтар. «Эээ» мен «енді»-сіз, келістік пе?" },
    { title: "Микрофон сенде", body: "Сұхбат басталды. Тікелей эфирдегідей жауап бер." },
    { title: "Арам сөзсіз", body: "Бүгінгі челлендж: бір де «әлгі» айтпай жауап беру." },
    { title: "Не айтасың?", body: "Жақсы жауап жаттығуда туады. Сұхбат күтіп тұр." },
  ],
  reading: [
    { title: "Кітап дауысыңды күтеді 📖", body: "Үзіндіні дауыстап оқы — Оскар мәнерлілігіңді бағалайды." },
    { title: "Классика тағы да", body: "Автор жазып қойды. Саған тек әдемі оқу қалды." },
    { title: "Сезіммен оқимыз", body: "Асықпай, анық, мәнерлеп. Жаңа мәтін дайын." },
    { title: "Кідіріс — күш", body: "Бүгін кідірісті ұстауды үйренеміз. Оқудан бастаймыз ба?" },
    { title: "Көзбен емес, дауыспен", body: "Іштей оқуды бәрі біледі. Дауыстап оқу — шеберлік." },
  ],
  morning: [
    { title: "Қайырлы таң ☀️", body: "Дауыс әлі ұйқылы ма? Екі минутта қыздырып ал." },
    { title: "Таңғы жаттығу", body: "Шәйнек қайнағанша бір жаңылтпаш айтып үлгересің." },
    { title: "Күнді дауыстан баста", body: "Қысқа жаттығу — күні бойы сенімді естілесің." },
    { title: "Кофе және дикция", body: "Сергек таң үшін тамаша үйлесім.", adult: true },
    { title: "Таң — естілетін уақыт", body: "Бәрі үнсіз, ал сен жаттығып жатырсың. Керемет." },
  ],
  day: [
    { title: "Дауысқа үзіліс", body: "Күннің ортасында бес минут — және қайта формадасың." },
    { title: "Түскі жаттығу", body: "Басқалар лента ақтарып отырғанда, сен сөзіңді шыңдайсың." },
    { title: "Күннің ортасы", body: "Бір жылдам жаттығуға ең қолайлы уақыт." },
    { title: "Үзіліс!", body: "Жаңылтпашқа бес минут — сосын қайта іске." },
  ],
  evening: [
    { title: "Кешкі сахна 🌙", body: "Күн өтті, ал дауысың әлі жаттыққан жоқ." },
    { title: "Ұйқы алдында бір-екі сөз", body: "Бір жаттығу — және таза ар-ұжданмен ұйықта." },
    { title: "Күннің соңғы көрінісі", body: "Кем дегенде бір деңгейге сахнаға шық." },
    { title: "Жаттығусыз кеш пе?", body: "Оскар мұны құптамайды. Бес минут — және боссың." },
    { title: "Соңғы шығу", body: "Күнді әдемі аяқта: бір жаттығу және қошемет." },
  ],
  weekend: [
    { title: "Дауысқа демалыс па? Жоқ!", body: "Дауыс демалыс алмайды. Есесіне жаттығу қысқа." },
    { title: "Сенбілік шоу", body: "Show Time-да асықпай өнер көрсетуге тамаша күн." },
    { title: "Жексенбілік жаттығу", body: "Дауысыңды жаңа аптаға дайында. Бес минут." },
    { title: "Демалыс — жеңіс уақыты", body: "Ешкім алаңдатпай тұрғанда бір деңгейден өт." },
  ],
  streak: [
    { title: "🔥 Қатарынан {n} күн!", body: "Серия сөнбесін — бір жаттығу жеткілікті." },
    { title: "Серия қауіпте", body: "Қатарынан {n} күн — бұл керемет. Бүгін жалғастырамыз ба?" },
    { title: "От күтіп тұр 🔥", body: "{n} күндік серияң саған байланысты. Бес минут — және ол тірі." },
    { title: "Серияны үзбе", body: "{n} күндік еңбек бір кештің кесірінен жоғалмасын." },
    { title: "{name}, {n} күндік серия!", body: "Оскар таң қалды. Оны одан да ұзартайық." },
    { title: "Рекордқа жақын", body: "Тағы бір күн — және серияң одан да әсерлі. Алға!" },
  ],
  comeback: [
    { title: "Сені сағындық 💛", body: "Дауыс жаттығуды ұмытпайды. Орал — оңайынан бастаймыз." },
    { title: "Оскар орныңды сақтады", body: "Деңгейің орнында тұр. Тоқтаған жерден жалғастырамыз ба?" },
    { title: "Көптен бері естілмедің", body: "Бір-екі минут — және қайта формадасың. Кіресің бе?" },
    { title: "Сенсіз сахна бос", body: "Көрермендер келесі шығуың қашан деп сұрап жатыр." },
    { title: "{name}, орал", body: "Мұнда тым тыныш. Тіпті Оскар сыбырлап сөйлей бастады." },
    { title: "Жаңа бастама", body: "Үзіліс қанша болғаны маңызды емес. Маңыздысы — бүгін қайта естілесің." },
  ],
  reward: [
    { title: "Күн сыйлығы дайын 👑", body: "Тиындар күтіп тұр — күн біткенше алып үлгер." },
    { title: "Тиындарың осында", body: "Бүгінгі сыйлық әлі алынған жоқ. Серияны үзбе!" },
    { title: "Сандық ашық", body: "Күн сыйлығы күтіп тұр. Бір рет бас — тиындар сенікі." },
    { title: "Тиындар шыдамсыз", body: "Сандықта сыңғырлап, сені күтіп жатыр 💰" },
    { title: "Тегін тиындар!", body: "Ешқандай айласыз. Кіріп, күн сыйлығын ал." },
    { title: "Қазына толып жатыр", body: "Патшалық күн сыйлығы иесін күтіп тұр 👑" },
  ],
};

export const REMINDER_TEXTS: Record<Lang, Texts> = { ru, en, kk };
