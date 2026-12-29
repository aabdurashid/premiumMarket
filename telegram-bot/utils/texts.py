"""Bot matnlari uch tilda: (o'zbekcha, ruscha, inglizcha). Yangi matnni shu yerga qo'shing."""
from html import escape
from typing import Any

LANGS = ("uz", "ru", "en")
LANG_NAMES = {"uz": "🇺🇿 O'zbekcha", "ru": "🇷🇺 Русский", "en": "🇬🇧 English"}

_T: dict[str, tuple[str, str, str]] = {
    # Menyu
    "m_shop": ("🛍 Xizmatlar", "🛍 Услуги", "🛍 Services"),
    "m_orders": ("📦 Buyurtmalarim", "📦 Мои заказы", "📦 My orders"),
    "m_support": ("💬 Yordam", "💬 Поддержка", "💬 Support"),
    "m_ai": ("🤖 AI yordamchi", "🤖 AI помощник", "🤖 AI assistant"),
    "m_lang": ("🌐 Til", "🌐 Язык", "🌐 Language"),
    "m_admin": ("🔐 Admin", "🔐 Админ", "🔐 Admin panel"),
    # Umumiy
    "welcome": (
        "👋 Assalomu alaykum, <b>{name}</b>!\n\n<b>PremiumMarket</b> — Telegram Premium, Stars, Boost va boshqa raqamli xizmatlar.\n\nKerakli bo'limni tanlang 👇",
        "👋 Здравствуйте, <b>{name}</b>!\n\n<b>PremiumMarket</b> — Telegram Premium, Stars, Boost и другие цифровые услуги.\n\nВыберите раздел 👇",
        "👋 Hello, <b>{name}</b>!\n\n<b>PremiumMarket</b> — Telegram Premium, Stars, Boost and other digital services.\n\nChoose a section 👇",
    ),
    "menu": ("Asosiy menyu 👇", "Главное меню 👇", "Main menu 👇"),
    "back": ("⬅️ Orqaga", "⬅️ Назад", "⬅️ Back"),
    "cancel": ("❌ Bekor qilish", "❌ Отмена", "❌ Cancel"),
    "cancelled": ("Bekor qilindi.", "Отменено.", "Cancelled."),
    "choose_lang": ("Tilni tanlang:", "Выберите язык:", "Choose a language:"),
    "lang_saved": ("✅ Til o'zgartirildi.", "✅ Язык изменён.", "✅ Language changed."),
    "text_only": ("Iltimos, matn ko'rinishida yozing.", "Пожалуйста, отправьте текст.", "Please send text."),
    "too_long": ("Matn juda uzun: ko'pi bilan {max} belgi.", "Слишком длинный текст: максимум {max} символов.", "Too long: {max} characters at most."),
    "unknown": (
        "Kerakli bo'limni menyudan tanlang 👇\nSavolingiz bo'lsa, «💬 Yordam» tugmasini bosing.",
        "Выберите раздел в меню 👇\nЕсли есть вопрос, нажмите «💬 Поддержка».",
        "Choose a section from the menu 👇\nIf you have a question, tap “💬 Support”.",
    ),
    "outdated": ("Bu tugma eskirgan. Menyudan qaytadan boshlang.", "Кнопка устарела. Начните заново из меню.", "This button has expired. Start again from the menu."),
    "e_server": ("⚠️ Server bilan bog'lanib bo'lmadi. Birozdan keyin urinib ko'ring.", "⚠️ Нет связи с сервером. Попробуйте чуть позже.", "⚠️ Can't reach the server. Please try again shortly."),
    "e_many": ("⏳ Juda ko'p so'rov. Birozdan keyin urinib ko'ring.", "⏳ Слишком много запросов. Попробуйте чуть позже.", "⏳ Too many requests. Please try again shortly."),
    "e_notfound": ("Topilmadi yoki hozir mavjud emas.", "Не найдено или сейчас недоступно.", "Not found or currently unavailable."),
    "e_conflict": ("Holat allaqachon o'zgargan, bu amalni bajarib bo'lmaydi.", "Статус уже изменился, действие недоступно.", "The status has already changed, this action isn't available."),
    "e_denied": ("🚫 Hisobingiz bloklangan yoki bu amal uchun huquq yo'q.", "🚫 Аккаунт заблокирован или нет прав на это действие.", "🚫 Your account is blocked or you don't have permission."),
    # Saytga kirish
    "login_ask": (
        "🔐 <b>PremiumMarket saytiga kirish</b>\n\nSaytga shu Telegram hisobingiz bilan kirmoqchimisiz?\n\n⚠️ Agar hozir saytda o'zingiz kirish tugmasini bosmagan bo'lsangiz, <b>tasdiqlamang</b>: havolani boshqa odam yuborgan bo'lishi mumkin.",
        "🔐 <b>Вход на сайт PremiumMarket</b>\n\nВойти на сайт с этим аккаунтом Telegram?\n\n⚠️ Если вы сами сейчас не нажимали кнопку входа на сайте, <b>не подтверждайте</b>: ссылку мог прислать посторонний.",
        "🔐 <b>Sign in to the PremiumMarket website</b>\n\nSign in with this Telegram account?\n\n⚠️ If you didn't just press the sign-in button on the website yourself, <b>don't confirm</b>: someone else may have sent you this link.",
    ),
    "login_confirmed": (
        "✅ <b>Saytga kirdingiz!</b>\n\nBrauzerga qayting, sahifa o'zi yangilanadi.",
        "✅ <b>Вы вошли на сайт!</b>\n\nВернитесь в браузер, страница обновится сама.",
        "✅ <b>You're signed in!</b>\n\nGo back to your browser, the page will update by itself.",
    ),
    "login_menu": (
        "Xaridni shu yerning o'zida ham qilishingiz mumkin 👇",
        "Покупки можно делать и прямо здесь 👇",
        "You can also shop right here 👇",
    ),
    "login_rejected": ("❌ Saytga kirish bekor qilindi.", "❌ Вход на сайт отменён.", "❌ Website sign-in cancelled."),
    "login_expired": (
        "⌛ Havolaning muddati tugagan yoki u allaqachon ishlatilgan. Saytda kirish tugmasini qaytadan bosing.",
        "⌛ Ссылка устарела или уже использована. Нажмите кнопку входа на сайте ещё раз.",
        "⌛ This link has expired or was already used. Press the sign-in button on the website again.",
    ),
    "login_not_found": (
        "⚠️ Kirish so'rovi topilmadi. Saytda qaytadan urinib ko'ring.",
        "⚠️ Запрос на вход не найден. Попробуйте ещё раз на сайте.",
        "⚠️ Sign-in request not found. Please try again on the website.",
    ),
    # Do'kon
    "categories": ("🛍 <b>Xizmatlar</b>\n\nBo'limni tanlang:", "🛍 <b>Услуги</b>\n\nВыберите раздел:", "🛍 <b>Services</b>\n\nChoose a section:"),
    "empty_shop": ("Hozircha xizmatlar yo'q.", "Пока нет доступных услуг.", "No services available yet."),
    "choose_product": ("Mahsulotni tanlang:", "Выберите товар:", "Choose a product:"),
    "choose_variant": ("Variantni tanlang:", "Выберите вариант:", "Choose an option:"),
    "from_price": ("{price} dan", "от {price}", "from {price}"),
    "custom": ("✍️ O'z miqdorim ({min}–{max})", "✍️ Своё количество ({min}–{max})", "✍️ Custom amount ({min}–{max})"),
    "ask_amount": (
        "<b>{product}</b>\n\nKerakli miqdorni raqam bilan yozing ({min} dan {max} gacha).\n1 dona narxi: {price}",
        "<b>{product}</b>\n\nНапишите нужное количество цифрами (от {min} до {max}).\nЦена за 1 шт.: {price}",
        "<b>{product}</b>\n\nEnter the amount as a number ({min} to {max}).\nPrice per unit: {price}",
    ),
    "bad_amount": ("Faqat {min} dan {max} gacha bo'lgan butun son yozing.", "Введите целое число от {min} до {max}.", "Enter a whole number from {min} to {max}."),
    "pcs": ("{n} ta", "{n} шт.", "{n} pcs"),
    "myself": ("🙋 O'zimga ({username})", "🙋 Себе ({username})", "🙋 For me ({username})"),
    "other_user": ("👤 Boshqa username", "👤 Другой username", "👤 Another username"),
    "ask_other": (
        "👤 <b>Boshqa odamga yuborish</b>\n\nUning Telegram username'ini yozib yuboring.\nMasalan: @username\n\n⚠️ Username'ni diqqat bilan tekshiring: xizmat shu hisobga yuboriladi.",
        "👤 <b>Отправить другому человеку</b>\n\nНапишите его username в Telegram.\nНапример: @username\n\n⚠️ Внимательно проверьте username: услуга придёт на этот аккаунт.",
        "👤 <b>Send to someone else</b>\n\nType their Telegram username.\nFor example: @username\n\n⚠️ Check the username carefully: the service goes to that account.",
    ),
    "summary": (
        "🧾 <b>Buyurtmani tekshiring</b>\n\n📦 {product}\n🔹 {option}\n{details}\n💰 <b>Jami: {total}</b>\n\nTasdiqlash orqali foydalanish shartlariga rozilik bildirasiz.",
        "🧾 <b>Проверьте заказ</b>\n\n📦 {product}\n🔹 {option}\n{details}\n💰 <b>Итого: {total}</b>\n\nПодтверждая, вы соглашаетесь с условиями использования.",
        "🧾 <b>Check your order</b>\n\n📦 {product}\n🔹 {option}\n{details}\n💰 <b>Total: {total}</b>\n\nBy confirming you accept the terms of use.",
    ),
    "confirm": ("✅ Tasdiqlash", "✅ Подтвердить", "✅ Confirm"),
    "ordered": (
        "✅ <b>Buyurtma {number} qabul qilindi!</b>\n\n💰 Summa: {total}\n\nAdministrator tez orada siz bilan bog'lanadi. Holat o'zgarsa, shu yerga xabar keladi.",
        "✅ <b>Заказ {number} принят!</b>\n\n💰 Сумма: {total}\n\nАдминистратор скоро свяжется с вами. Об изменении статуса сообщим здесь.",
        "✅ <b>Order {number} received!</b>\n\n💰 Total: {total}\n\nThe administrator will contact you soon. We'll message you here when the status changes.",
    ),
    "order_failed": ("❗️ Buyurtma qabul qilinmadi:\n{errors}", "❗️ Заказ не принят:\n{errors}", "❗️ The order was not accepted:\n{errors}"),
    # Buyurtmalarim
    "my_orders": ("📦 <b>Buyurtmalarim</b> — jami {total} ta", "📦 <b>Мои заказы</b> — всего {total}", "📦 <b>My orders</b> — {total} in total"),
    "no_orders": ("Sizda hali buyurtma yo'q.", "У вас пока нет заказов.", "You have no orders yet."),
    "view_order": ("📦 Buyurtmani ko'rish", "📦 Открыть заказ", "📦 View order"),
    "order_card": (
        "📦 <b>Buyurtma {number}</b>\n📅 {date}\n📌 Holati: {status}\n💳 To'lov: {payment}\n\n{items}\n\n💰 <b>Jami: {total}</b>",
        "📦 <b>Заказ {number}</b>\n📅 {date}\n📌 Статус: {status}\n💳 Оплата: {payment}\n\n{items}\n\n💰 <b>Итого: {total}</b>",
        "📦 <b>Order {number}</b>\n📅 {date}\n📌 Status: {status}\n💳 Payment: {payment}\n\n{items}\n\n💰 <b>Total: {total}</b>",
    ),
    "cancel_order": ("❌ Buyurtmani bekor qilish", "❌ Отменить заказ", "❌ Cancel order"),
    "cancel_sure": ("Buyurtma {number} bekor qilinsinmi?", "Отменить заказ {number}?", "Cancel order {number}?"),
    "yes_cancel": ("Ha, bekor qilinsin", "Да, отменить", "Yes, cancel it"),
    "f_recipient_username": ("👤 Qabul qiluvchi", "👤 Получатель", "👤 Recipient"),
    "f_channel_link": ("📢 Kanal/guruh", "📢 Канал/группа", "📢 Channel/group"),
    # Holatlar
    "s_NEW": ("🆕 Yangi", "🆕 Новый", "🆕 New"),
    "s_AWAITING_PAYMENT": ("⏳ To'lov kutilmoqda", "⏳ Ожидает оплаты", "⏳ Awaiting payment"),
    "s_PAID": ("💳 To'langan", "💳 Оплачен", "💳 Paid"),
    "s_PROCESSING": ("⚙️ Bajarilmoqda", "⚙️ Выполняется", "⚙️ In progress"),
    "s_COMPLETED": ("✅ Bajarildi", "✅ Выполнен", "✅ Completed"),
    "s_REJECTED": ("⛔️ Rad etildi", "⛔️ Отклонён", "⛔️ Rejected"),
    "s_CANCELLED": ("❌ Bekor qilindi", "❌ Отменён", "❌ Cancelled"),
    "p_PENDING": ("kutilmoqda", "ожидается", "pending"),
    "p_PAID": ("to'langan", "оплачено", "paid"),
    "p_FAILED": ("muvaffaqiyatsiz", "ошибка", "failed"),
    "p_CANCELLED": ("bekor qilingan", "отменена", "cancelled"),
    "p_REFUNDED": ("qaytarilgan", "возвращена", "refunded"),
    # Yordam
    "support_open": (
        "💬 <b>Yordam xizmati</b>\n\nSavolingizni yozing, administrator shu yerda javob beradi.",
        "💬 <b>Поддержка</b>\n\nНапишите вопрос, администратор ответит здесь.",
        "💬 <b>Support</b>\n\nWrite your question and the administrator will reply here.",
    ),
    "support_history": ("Oxirgi xabarlar:", "Последние сообщения:", "Latest messages:"),
    "support_sent": ("✅ Xabaringiz yuborildi. Yana yozishingiz mumkin yoki yakunlang.", "✅ Сообщение отправлено. Можете написать ещё или завершить.", "✅ Message sent. You can write more or finish."),
    "support_done": ("Yakunlash", "Завершить", "Finish"),
    "write_reply": ("✍️ Javob yozish", "✍️ Ответить", "✍️ Reply"),
    "you": ("Siz", "Вы", "You"),
    "operator": ("Administrator", "Администратор", "Administrator"),
    # AI
    "ai_open": (
        "🤖 <b>AI yordamchi</b>\n\nXizmatlar, narxlar yoki buyurtma berish haqida so'rang.",
        "🤖 <b>AI помощник</b>\n\nСпросите об услугах, ценах или оформлении заказа.",
        "🤖 <b>AI assistant</b>\n\nAsk about services, prices or how to order.",
    ),
    "ai_off": (
        "🤖 AI yordamchi hozir ishlamayapti. Savolingizni «💬 Yordam» bo'limiga yozing.",
        "🤖 AI помощник сейчас недоступен. Напишите в раздел «💬 Поддержка».",
        "🤖 The AI assistant is unavailable right now. Please write to “💬 Support”.",
    ),
    # Admin
    "admin_menu": (
        "🔐 <b>Admin panel</b>\n\n🆕 Yangi buyurtmalar: <b>{new}</b>\n⚙️ Bajarilmoqda: <b>{processing}</b>\n💬 Ochiq murojaatlar: <b>{support}</b>",
        "🔐 <b>Админ-панель</b>\n\n🆕 Новые заказы: <b>{new}</b>\n⚙️ Выполняются: <b>{processing}</b>\n💬 Открытые обращения: <b>{support}</b>",
        "🔐 <b>Admin panel</b>\n\n🆕 New orders: <b>{new}</b>\n⚙️ In progress: <b>{processing}</b>\n💬 Open conversations: <b>{support}</b>",
    ),
    "a_all": ("📋 Barcha buyurtmalar", "📋 Все заказы", "📋 All orders"),
    "a_support": ("💬 Murojaatlar", "💬 Обращения", "💬 Conversations"),
    "a_stats": ("📊 Statistika", "📊 Статистика", "📊 Statistics"),
    "a_orders": ("<b>{title}</b> — {total} ta", "<b>{title}</b> — {total}", "<b>{title}</b> — {total}"),
    "a_empty": ("Hozircha bo'sh.", "Пока пусто.", "Nothing here yet."),
    "a_customer": ("👤 Mijoz: {customer}", "👤 Клиент: {customer}", "👤 Customer: {customer}"),
    "a_take": ("⚙️ Ishni boshlash", "⚙️ Начать выполнение", "⚙️ Start"),
    "a_complete": ("✅ Bajarildi", "✅ Выполнен", "✅ Mark completed"),
    "a_reject": ("⛔️ Rad etish", "⛔️ Отклонить", "⛔️ Reject"),
    "a_open": ("📦 Buyurtmani ochish", "📦 Открыть заказ", "📦 Open order"),
    "a_complete_sure": (
        "Buyurtma {number} bajarilgan deb belgilansinmi?\n💳 To'lov holati: <b>{payment}</b>\n\nBuni keyin o'zgartirib bo'lmaydi.",
        "Отметить заказ {number} выполненным?\n💳 Оплата: <b>{payment}</b>\n\nИзменить это потом нельзя.",
        "Mark order {number} as completed?\n💳 Payment: <b>{payment}</b>\n\nThis can't be changed later.",
    ),
    "a_reject_ask": (
        "Buyurtma {number} ni rad etish sababini yozing (mijozga yuboriladi).",
        "Напишите причину отклонения заказа {number} (клиент её увидит).",
        "Write the reason for rejecting order {number} (the customer will see it).",
    ),
    "a_no_reason": ("Sababsiz rad etish", "Отклонить без причины", "Reject without a reason"),
    "a_status_saved": ("✅ Saqlandi, mijozga xabar yuboriladi.", "✅ Сохранено, клиент получит уведомление.", "✅ Saved, the customer will be notified."),
    "a_reply_ask": ("{name} uchun javobni yozing:", "Напишите ответ для {name}:", "Write your reply to {name}:"),
    "a_reply_sent": ("✅ Javob yuborildi.", "✅ Ответ отправлен.", "✅ Reply sent."),
    "a_close": ("🔒 Yopish", "🔒 Закрыть", "🔒 Close"),
    "a_closed": ("🔒 Murojaat yopildi.", "🔒 Обращение закрыто.", "🔒 Conversation closed."),
    "a_open_chat": ("💬 Yozishmani ochish", "💬 Открыть переписку", "💬 Open conversation"),
    "a_stats_text": (
        "📊 <b>Statistika</b>\n\n👥 Mijozlar: {customers}\n📦 Jami buyurtmalar: {orders}\n🕐 Oxirgi 24 soat: {last24h}\n\n{statuses}",
        "📊 <b>Статистика</b>\n\n👥 Клиенты: {customers}\n📦 Всего заказов: {orders}\n🕐 За 24 часа: {last24h}\n\n{statuses}",
        "📊 <b>Statistics</b>\n\n👥 Customers: {customers}\n📦 Total orders: {orders}\n🕐 Last 24 hours: {last24h}\n\n{statuses}",
    ),
    # Telegram buyruqlari tavsifi
    "c_start": ("Asosiy menyu", "Главное меню", "Main menu"),
    "c_shop": ("Xizmatlar", "Услуги", "Services"),
    "c_orders": ("Buyurtmalarim", "Мои заказы", "My orders"),
    "c_support": ("Yordam xizmati", "Поддержка", "Support"),
    "c_lang": ("Tilni o'zgartirish", "Сменить язык", "Change language"),
}


def t(lang: str, key: str, **kw: Any) -> str:
    """Matn. O'zgaruvchilar HTML uchun xavfsizlanadi; tayyor HTML bo'lsa nomi _html bilan beriladi."""
    text = _T[key][LANGS.index(lang) if lang in LANGS else 0]
    if not kw:
        return text
    safe = {k.removesuffix("_html"): (v if k.endswith("_html") else escape(str(v))) for k, v in kw.items()}
    return text.format(**safe)


def has(key: str) -> bool:
    return key in _T


def variants(key: str) -> set[str]:
    """Menyu tugmasi matni barcha tillarda (til almashganda eski klaviatura ham ishlashi uchun)."""
    return set(_T[key])
