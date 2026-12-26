// «Настройки → Политика конфиденциальности» — the policy lives inside the app,
// no external link. Formal tone, no names of providers (owner's decision,
// 07.12.2026). Keep it true to what the app does: profile and progress in the
// cloud account, voice sent to our server for analysis and not kept, own
// recordings on the device, camera only for an optional profile selfie,
// store purchases, local reminders. The update date goes at the very end.
import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useTheme } from "@/context/ThemeContext";
import { useLang, pickLang, type Lang } from "@/context/LangContext";
import { rs } from "@/lib/responsive";

const UPDATED: Record<Lang, string> = {
  ru: "Дата последнего обновления: 11 декабря 2026 г.",
  en: "Last updated: December 11, 2026",
  kk: "Соңғы жаңартылған күні: 2026 жылғы 11 желтоқсан",
};

type Section = { h: string; p: string[] };

const POLICY: Record<Lang, { intro: string; sections: Section[] }> = {
  ru: {
    intro:
      "Настоящая Политика конфиденциальности определяет порядок обработки и защиты данных пользователей мобильного приложения King Speech (далее — «Приложение»). Используя Приложение, вы подтверждаете, что ознакомились с настоящей Политикой и принимаете её условия.",
    sections: [
      {
        h: "1. Общие положения",
        p: [
          "Приложение предназначено для развития навыков устной речи и публичных выступлений.",
          "Мы обрабатываем только те данные, которые необходимы для работы Приложения, и не используем их в целях, не указанных в настоящей Политике.",
        ],
      },
      {
        h: "2. Состав обрабатываемых данных",
        p: [
          "Данные учётной записи: имя, адрес электронной почты и способ входа (электронная почта, Google или Apple).",
          "Данные профиля: возраст или дата рождения, форма обращения и ответы на вопросы анкеты при регистрации.",
          "Данные об использовании: пройденные уровни, оценки, внутриигровые монеты, серия занятий и настройки Приложения.",
          "Голосовые записи, сделанные во время выполнения заданий.",
          "Фотография профиля — только в случае, если вы самостоятельно её загрузите.",
        ],
      },
      {
        h: "3. Цели обработки",
        p: [
          "Предоставление доступа к учётной записи и сохранение прогресса на разных устройствах.",
          "Анализ речи и формирование персональных рекомендаций и заданий.",
          "Подбор содержания и уровня сложности в соответствии с возрастом пользователя.",
          "Обеспечение работы подписок и внутриигровых покупок.",
          "Отправка напоминаний о занятиях, если вы их включили.",
        ],
      },
      {
        h: "4. Голосовые записи",
        p: [
          "Для оценки выступления запись голоса передаётся на сервер Приложения по защищённому соединению. Запись автоматически преобразуется в текст и анализируется, после чего результат возвращается в Приложение.",
          "Для этого используются сторонние сервисы, в том числе сервисы искусственного интеллекта: OpenAI преобразует запись в текст, Anthropic оценивает речь по этому тексту и готовит советы, Apple распознаёт слова на экране в отдельных заданиях. После входа Приложение рассказывает об этом и спрашивает ваше согласие; записи передаются на анализ, только если вы его приняли. Анализ речи можно в любой момент отключить в Настройках → «Анализ речи»; тогда записи никуда не передаются, а оценки становятся менее точными.",
          "Записи не хранятся на сервере после завершения анализа, не прослушиваются сотрудниками и не используются в рекламных целях.",
          "Записи, которые вы сохраняете самостоятельно (дневник, библиотека, выступления), хранятся только в памяти вашего устройства.",
        ],
      },
      {
        h: "5. Камера и фотографии",
        p: [
          "Доступ к камере или фотогалерее запрашивается только при смене фотографии профиля и только с вашего разрешения. Приложение не ведёт видеозапись и не использует камеру в упражнениях.",
        ],
      },
      {
        h: "6. Хранение и защита данных",
        p: [
          "Данные передаются только по зашифрованным каналам связи и хранятся в защищённой инфраструктуре с ограниченным доступом.",
          "Доступ к данным вашей учётной записи есть только у вас.",
          "Данные хранятся до удаления учётной записи. После удаления они уничтожаются без возможности восстановления.",
        ],
      },
      {
        h: "7. Передача данных",
        p: [
          "Мы не продаём, не сдаём в аренду и не передаём персональные данные третьим лицам в коммерческих или рекламных целях.",
          "Для выполнения отдельных технических функций — входа в учётную запись, хранения данных, распознавания речи и проверки покупок — используются доверенные технические сервисы, связанные обязательствами о конфиденциальности. Они получают только данные, необходимые для выполнения конкретной функции.",
          "Данные могут быть раскрыты только в случаях, прямо предусмотренных законом.",
        ],
      },
      {
        h: "8. Покупки",
        p: [
          "Оплата подписок и монет производится через App Store. Приложение не получает и не хранит данные банковских карт — мы получаем только подтверждение совершённой покупки.",
          "В бесплатной версии показывается реклама Google AdMob. Объявления неперсонализированные: мы не включаем отслеживание между приложениями и не передаём рекламной сети ваши записи, тексты или данные профиля. Сервис может получать технические данные устройства (например, IP-адрес и тип устройства), чтобы показать объявление и защититься от мошенничества. В Королевской подписке рекламы нет.",
        ],
      },
      {
        h: "9. Уведомления",
        p: [
          "Напоминания формируются непосредственно на вашем устройстве и не требуют передачи данных. Вы можете выключить их или изменить время в Настройках.",
        ],
      },
      {
        h: "10. Права пользователя",
        p: [
          "Вы вправе в любой момент изменить имя, возраст и форму обращения: Настройки → Аккаунт.",
          "Вы вправе удалить учётную запись и все связанные с ней данные: Настройки → Аккаунт → Удалить аккаунт. Удаление является необратимым.",
          "Вы вправе отозвать доступ к микрофону, камере и уведомлениям в настройках устройства.",
        ],
      },
      {
        h: "11. Изменение Политики",
        p: [
          "Мы вправе вносить изменения в настоящую Политику. Актуальная редакция всегда доступна в Приложении. Продолжение использования Приложения после изменений означает согласие с новой редакцией.",
        ],
      },
      {
        h: "12. Детям и родителям",
        p: [
          "King Speech безопасен для детей. В Приложении нет переписки и общения с другими пользователями, публичных профилей и материалов, не предназначенных для детской аудитории.",
          "Для игроков младше 14 лет Приложение автоматически включает детский режим: тексты, вопросы и задания подобраны по возрасту, а оценки становятся мягче и начинаются с поддержки.",
          "Приложение помогает ребёнку с раннего возраста развивать навыки общения: говорить чётко и уверенно, не бояться выступать перед людьми, ясно выражать мысли и расширять словарный запас. Эти навыки пригодятся в учёбе, дружбе и будущей профессии.",
          "У детей мы обрабатываем только данные, необходимые для работы Приложения. Родитель может в любой момент удалить учётную запись ребёнка и все связанные с ней данные в Настройках.",
        ],
      },
      {
        h: "13. Контакты",
        p: [
          "По вопросам, связанным с обработкой персональных данных, а также с запросами на их изменение или удаление, вы можете написать нам: info@allkey.kz.",
        ],
      },
    ],
  },
  en: {
    intro:
      "This Privacy Policy sets out how the data of users of the King Speech mobile application (the “App”) is processed and protected. By using the App you confirm that you have read this Policy and accept its terms.",
    sections: [
      {
        h: "1. General",
        p: [
          "The App is designed to develop spoken communication and public speaking skills.",
          "We process only the data needed for the App to work and do not use it for any purpose not stated in this Policy.",
        ],
      },
      {
        h: "2. Data we process",
        p: [
          "Account data: name, email address and sign-in method (email, Google or Apple).",
          "Profile data: age or date of birth, form of address and your sign-up survey answers.",
          "Usage data: completed levels, scores, in-game coins, practice streak and App settings.",
          "Voice recordings made while completing tasks.",
          "Profile photo — only if you upload one yourself.",
        ],
      },
      {
        h: "3. Purposes",
        p: [
          "Providing access to your account and keeping your progress across devices.",
          "Analysing your speech and preparing personal advice and tasks.",
          "Matching content and difficulty to the user's age.",
          "Running subscriptions and in-app purchases.",
          "Sending practice reminders if you have turned them on.",
        ],
      },
      {
        h: "4. Voice recordings",
        p: [
          "To grade a performance, the voice recording is sent to the App's server over a secure connection. It is automatically converted to text and analysed, and the result is returned to the App.",
          "This uses third-party services, including artificial intelligence services: OpenAI converts the recording to text, Anthropic scores the speech from that text and writes the tips, and Apple recognises the words shown on screen in some tasks. After you sign in, the App explains this and asks for your consent; recordings are sent for analysis only if you accept. You can turn speech analysis off at any time in Settings → «Speech analysis»; recordings are then not sent anywhere, and scores become less accurate.",
          "Recordings are not kept on the server after the analysis, are not listened to by staff and are never used for advertising.",
          "Recordings you choose to save (diary, library, performances) are stored only on your device.",
        ],
      },
      {
        h: "5. Camera and photos",
        p: [
          "Access to the camera or photo library is requested only when you change your profile photo and only with your permission. The App does not record video and does not use the camera in exercises.",
        ],
      },
      {
        h: "6. Storage and security",
        p: [
          "Data is transmitted only over encrypted connections and stored in a secure infrastructure with restricted access.",
          "Only you have access to the data in your account.",
          "Data is kept until you delete your account. After deletion it is destroyed and cannot be recovered.",
        ],
      },
      {
        h: "7. Sharing",
        p: [
          "We do not sell, rent or share personal data with third parties for commercial or advertising purposes.",
          "Certain technical functions — sign-in, data storage, speech recognition and purchase validation — rely on trusted technical services bound by confidentiality obligations. They receive only the data needed for that specific function.",
          "Data may be disclosed only where expressly required by law.",
        ],
      },
      {
        h: "8. Purchases",
        p: [
          "Subscriptions and coins are paid through the App Store. The App never receives or stores card details — we only receive a confirmation of the purchase.",
          "The free version shows Google AdMob ads. They are non-personalised: we do not enable cross-app tracking and never pass your recordings, texts or profile data to the ad network. The service may receive technical device data (such as IP address and device type) to serve an ad and prevent fraud. The Royal subscription has no ads.",
        ],
      },
      {
        h: "9. Notifications",
        p: [
          "Reminders are created directly on your device and require no data transfer. You can turn them off or change the time in Settings.",
        ],
      },
      {
        h: "10. Your rights",
        p: [
          "You may change your name, age and form of address at any time: Settings → Account.",
          "You may delete your account and all related data: Settings → Account → Delete account. Deletion is permanent.",
          "You may revoke access to the microphone, camera and notifications in your device settings.",
        ],
      },
      {
        h: "11. Changes to this Policy",
        p: [
          "We may update this Policy. The current version is always available in the App. Continuing to use the App after changes means you accept the updated version.",
        ],
      },
      {
        h: "12. For children and parents",
        p: [
          "King Speech is safe for children. The App has no messaging or contact with other users, no public profiles and no content unsuitable for young audiences.",
          "For players under 14 the App switches on a kids' mode: texts, questions and tasks are matched to their age, and grading is gentler and always starts with encouragement.",
          "The App helps children build communication skills from an early age: speaking clearly and confidently, not being afraid to perform in front of others, expressing their thoughts and growing their vocabulary — skills that help at school, with friends and in their future careers.",
          "For children we process only the data the App needs to work. A parent can delete the child's account and all related data at any time in Settings.",
        ],
      },
      {
        h: "13. Contact",
        p: [
          "For any questions about how your personal data is processed, or to request that it be changed or deleted, write to us at info@allkey.kz.",
        ],
      },
    ],
  },
  kk: {
    intro:
      "Осы Құпиялылық саясаты King Speech мобильді қосымшасы (бұдан әрі — «Қосымша») пайдаланушыларының деректерін өңдеу және қорғау тәртібін белгілейді. Қосымшаны пайдалана отырып, сіз осы Саясатпен танысқаныңызды және оның шарттарын қабылдайтыныңызды растайсыз.",
    sections: [
      {
        h: "1. Жалпы ережелер",
        p: [
          "Қосымша ауызша сөйлеу және көпшілік алдында сөз сөйлеу дағдыларын дамытуға арналған.",
          "Біз тек Қосымшаның жұмысына қажетті деректерді өңдейміз және оларды осы Саясатта көрсетілмеген мақсаттарға пайдаланбаймыз.",
        ],
      },
      {
        h: "2. Өңделетін деректер",
        p: [
          "Есептік жазба деректері: аты, электрондық пошта мекенжайы және кіру тәсілі (электрондық пошта, Google немесе Apple).",
          "Профиль деректері: жасы немесе туған күні, қаратпа түрі және тіркелу кезіндегі сауалнама жауаптары.",
          "Пайдалану деректері: өтілген деңгейлер, бағалар, ойын ішіндегі тиындар, сабақ сериясы және Қосымша баптаулары.",
          "Тапсырмаларды орындау кезінде жасалған дауыс жазбалары.",
          "Профиль фотосы — тек өзіңіз жүктеген жағдайда.",
        ],
      },
      {
        h: "3. Өңдеу мақсаттары",
        p: [
          "Есептік жазбаға кіруді қамтамасыз ету және прогресті әртүрлі құрылғыларда сақтау.",
          "Сөйлеуді талдау және жеке кеңестер мен тапсырмалар дайындау.",
          "Мазмұн мен күрделілік деңгейін пайдаланушының жасына сәйкес таңдау.",
          "Жазылымдар мен ойын ішіндегі сатып алулардың жұмысын қамтамасыз ету.",
          "Егер қосқан болсаңыз, сабақ туралы еске салғыштар жіберу.",
        ],
      },
      {
        h: "4. Дауыс жазбалары",
        p: [
          "Сөзді бағалау үшін дауыс жазбасы қорғалған байланыс арқылы Қосымша серверіне жіберіледі. Жазба автоматты түрде мәтінге айналып, талданады, содан кейін нәтиже Қосымшаға қайтарылады.",
          "Бұл үшін үшінші тарап қызметтері, соның ішінде жасанды интеллект қызметтері қолданылады: OpenAI жазбаны мәтінге айналдырады, Anthropic осы мәтін бойынша сөзді бағалап, кеңестер дайындайды, Apple кейбір тапсырмаларда экрандағы сөздерді таниды. Кіргеннен кейін Қосымша бұл туралы айтып, келісіміңізді сұрайды; жазбалар талдауға тек сіз келіскен жағдайда жіберіледі. Сөзді талдауды кез келген уақытта Баптаулар → «Сөзді талдау» бөлімінде өшіруге болады; сонда жазбалар ешқайда жіберілмейді, ал бағалар дәлдігі төмендейді.",
          "Талдау аяқталғаннан кейін жазбалар серверде сақталмайды, қызметкерлер оларды тыңдамайды және жарнамаға пайдаланылмайды.",
          "Өзіңіз сақтаған жазбалар (күнделік, кітапхана, сөз сөйлеулер) тек құрылғыңыздың жадында сақталады.",
        ],
      },
      {
        h: "5. Камера және фотосуреттер",
        p: [
          "Камераға немесе фотогалереяға рұқсат тек профиль фотосын өзгерткенде және тек сіздің келісіміңізбен сұралады. Қосымша бейнежазба жүргізбейді және жаттығуларда камераны пайдаланбайды.",
        ],
      },
      {
        h: "6. Деректерді сақтау және қорғау",
        p: [
          "Деректер тек шифрланған байланыс арналары арқылы беріледі және қолжетімділігі шектеулі қорғалған инфрақұрылымда сақталады.",
          "Есептік жазбаңыздың деректеріне тек сізде ғана қолжетімділік бар.",
          "Деректер есептік жазба жойылғанға дейін сақталады. Жойылғаннан кейін олар қалпына келтіру мүмкіндігінсіз жойылады.",
        ],
      },
      {
        h: "7. Деректерді беру",
        p: [
          "Біз жеке деректерді сатпаймыз, жалға бермейміз және коммерциялық немесе жарнамалық мақсатта үшінші тұлғаларға бермейміз.",
          "Жекелеген техникалық функцияларды — есептік жазбаға кіруді, деректерді сақтауды, сөйлеуді тануды және сатып алуларды тексеруді — орындау үшін құпиялылық міндеттемелерімен байланысты сенімді техникалық сервистер пайдаланылады. Олар тек нақты функцияға қажетті деректерді ғана алады.",
          "Деректер тек заңда тікелей көзделген жағдайларда ғана ашылуы мүмкін.",
        ],
      },
      {
        h: "8. Сатып алулар",
        p: [
          "Жазылымдар мен тиындар App Store арқылы төленеді. Қосымша банк картасының деректерін алмайды және сақтамайды — біз тек сатып алу расталғаны туралы хабар аламыз.",
          "Тегін нұсқада Google AdMob жарнамасы көрсетіледі. Жарнама жекелендірілмеген: біз қолданбалар арасында бақылауды қоспаймыз және жарнама желісіне жазбаларыңызды, мәтіндеріңізді немесе профиль деректерін бермейміз. Сервис жарнаманы көрсету және алаяқтықтан қорғау үшін құрылғының техникалық деректерін (мысалы, IP-мекенжай мен құрылғы түрі) алуы мүмкін. Корольдік жазылымда жарнама жоқ.",
        ],
      },
      {
        h: "9. Хабарландырулар",
        p: [
          "Еске салғыштар тікелей құрылғыңызда жасалады және деректерді беруді қажет етпейді. Оларды Баптауларда өшіруге немесе уақытын өзгертуге болады.",
        ],
      },
      {
        h: "10. Пайдаланушы құқықтары",
        p: [
          "Сіз кез келген уақытта атыңызды, жасыңызды және қаратпа түрін өзгерте аласыз: Баптаулар → Аккаунт.",
          "Сіз есептік жазбаны және оған байланысты барлық деректерді жоя аласыз: Баптаулар → Аккаунт → Аккаунтты жою. Жою қайтарылмайды.",
          "Сіз микрофонға, камераға және хабарландыруларға рұқсатты құрылғы баптауларында қайтарып ала аласыз.",
        ],
      },
      {
        h: "11. Саясатты өзгерту",
        p: [
          "Біз осы Саясатқа өзгерістер енгізуге құқылымыз. Өзекті нұсқасы әрқашан Қосымшада қолжетімді. Өзгерістерден кейін Қосымшаны пайдалануды жалғастыру жаңа нұсқамен келісетініңізді білдіреді.",
        ],
      },
      {
        h: "12. Балалар мен ата-аналарға",
        p: [
          "King Speech балалар үшін қауіпсіз. Қосымшада басқа пайдаланушылармен хат алмасу немесе байланыс, жария профильдер және балаларға арналмаған материалдар жоқ.",
          "14 жасқа толмаған ойыншылар үшін Қосымша балалар режимін автоматты түрде қосады: мәтіндер, сұрақтар мен тапсырмалар жасына қарай таңдалады, ал бағалау жұмсағырақ болып, әрқашан қолдау сөзінен басталады.",
          "Қосымша балаға ерте жастан қарым-қатынас дағдыларын дамытуға көмектеседі: анық әрі сенімді сөйлеуге, адамдар алдында сөйлеуден қорықпауға, ойын айқын жеткізуге және сөздік қорын байытуға. Бұл дағдылар оқуда, достықта және болашақ мамандықта пайдалы.",
          "Балалардан біз тек Қосымшаның жұмысына қажетті деректерді өңдейміз. Ата-ана кез келген уақытта Баптауларда баланың есептік жазбасын және оған байланысты барлық деректерді жоя алады.",
        ],
      },
      {
        h: "13. Байланыс",
        p: [
          "Жеке деректерді өңдеуге қатысты сұрақтар бойынша, сондай-ақ оларды өзгерту немесе жою туралы сұраныспен бізге жазыңыз: info@allkey.kz.",
        ],
      },
    ],
  },
};

export default function PrivacyScreen() {
  const { theme } = useTheme();
  const { lang } = useLang();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const doc = POLICY[lang] ?? POLICY.ru;

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings" as any);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { marginTop: topPad }]}>
        <Pressable onPress={back} hitSlop={12} style={styles.backBtn} accessibilityLabel={pickLang(lang, { ru: "Назад", en: "Back", kk: "Артқа" })}>
          <Ionicons name="chevron-back" size={rs(24)} color={theme.text} />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: rs(24), paddingBottom: bottomPad + rs(40) }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.Text entering={FadeInDown.duration(400)} style={[styles.title, { color: theme.text }]}>
          {pickLang(lang, { ru: "Политика\nконфиденциальности", en: "Privacy policy", kk: "Құпиялылық\nсаясаты" })}
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(80).duration(400)} style={[styles.intro, { color: theme.text }]}>
          {doc.intro}
        </Animated.Text>
        {doc.sections.map((s, i) => (
          <Animated.View key={s.h} entering={FadeInDown.delay(120 + i * 30).duration(400)} style={styles.section}>
            <Text style={[styles.h, { color: theme.text }]}>{s.h}</Text>
            {s.p.map((line) => (
              <Text key={line} style={[styles.p, { color: theme.textMuted }]}>
                {line}
              </Text>
            ))}
          </Animated.View>
        ))}
        <Text style={[styles.updated, { color: theme.textMuted }]}>{UPDATED[lang] ?? UPDATED.ru}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 44, justifyContent: "center" },
  backBtn: { position: "absolute", left: 14, top: 6, width: 32, height: 32, justifyContent: "center" },
  // two lines on purpose: «конфиденциальности» alone is wider than a phone at 30pt
  title: { fontSize: rs(26), lineHeight: rs(32), fontFamily: "Geologica_800ExtraBold", marginTop: rs(8), maxWidth: 520 },
  intro: { fontSize: rs(15), lineHeight: rs(23), fontFamily: "Geologica_500Medium", marginTop: rs(20), maxWidth: 560 },
  section: { marginTop: rs(28), maxWidth: 560 },
  h: { fontSize: rs(16), fontFamily: "Geologica_700Bold", marginBottom: rs(6) },
  p: { fontSize: rs(14), lineHeight: rs(21), fontFamily: "Geologica_400Regular", marginTop: rs(6) },
  updated: { fontSize: rs(13), fontFamily: "Geologica_500Medium", marginTop: rs(36), maxWidth: 560 },
});
