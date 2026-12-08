// Original applied practice written for each language. A third value declares US keyboard use in mixed passages.
export type SourcePassage = [string, string, true?]

export const additionalEnglish: SourcePassage[] = [
  ['A return label', 'Write your return address above the delivery address. Check the building number against your order before you seal the envelope.'],
  ['A borrowed charger', "Nadia left her charger in the lab. I wrote, \"I'll bring it to the front desk after class.\""],
  ['A grocery list', 'We need 2 lemons, 4 onions, and a bag of rice. Put the heavy items at the bottom of the basket.'],
  ['Opening the office', 'Turn on the front lights and place the visitor book by the door. Leave the spare key in the locked drawer.'],
  ['Setting a meeting time', 'Can we move our meeting from Tuesday to Thursday? Please send a reply before 3:30 so I can reserve the room.'],
  ['An attendance note', 'Three students arrived after the lecture began. I recorded their names and asked each student to check the spelling.'],
  ['A job attachment', 'I attached my CV and a short work sample. The email subject gives the position number and my full name.'],
  ['A request for service', 'The printer takes paper from tray 2, but the screen still shows an empty tray. Record the error before rebooting the printer.'],
  ['Recording a delivery', 'Enter parcel 04 on the first line. Add the delivery time and ask the recipient to sign beside the room number.'],
  ['Returning borrowed books', 'The desk opens at 9:00 on Saturday. If a book is overdue, bring your library card and ask about the return record.'],
  ['Lab safety notes', 'We unplugged the device and moved it away from the sink. The inventory sheet records the serial number, the missing part, and who reported it.'],
  ['A message about a delay', "Dear Ms. Rahimi, I won't reach the office by 8:30. The road near the bridge is closed. I'll send the revised schedule as soon as I arrive."],
  ['Accurate measurements', 'The first sample measured 12.5 cm, and the second measured 13 cm. Before filing the report, check that each result uses the same unit.'],
  ['Revising a shared file', 'Save the revised budget as Budget March 04. Keep the earlier draft in the archive, and write a short note explaining which totals changed.'],
  ['Preparing a small workshop', 'Ask each participant to bring one question and a notebook. Print 12 copies of the guide, label the cables, and leave 10 minutes at the end for discussion.']
]

export const additionalPashto: SourcePassage[] = [
  ['د ورور لپاره یادښت', 'وروره، د دروازې کلۍ په المارۍ کې ده. د شپې له خوا دروازه په کلۍ وتړه.'],
  ['ښار ته تګ', 'ښکلی سهار و. زه له خپلې خور سره ښار ته لاړم او هغې هلته شین څادر واخیست.'],
  ['د څاه اوبه', 'څاه ژوره ده. د اوبو سطل د څاه تر څنګ کېږده او رسۍ په لاس کې ټینګه ونیسه.'],
  ['د ډوډۍ وار', 'د تنور مخې ته څو کسان ولاړ وو. ما خپله ډوډۍ واخیسته او پاتې پیسې مې وشمېرلې.'],
  ['پر کاغذ نوم', 'خپل نوم په روښانه لیک ولیکئ. وروسته د پلار نوم او د کور پته هم ورزیاته کړئ.'],
  ['د درس پوښتنې', 'ښاغلي ښوونکي وویل چې هر زده کوونکی دې یوه لنډه پوښتنه ولیکي. زما پوښتنه د باران د اوبو په اړه وه.'],
  ['له ملګري سره ژمنه', 'ما خپل ملګري ته وویل چې له غرمې وروسته به راشم. ما د هغه کور ته د تلو لار په کتابچه کې ولیکله.'],
  ['د پوهنتون فورمه', 'د فورمې په سر کې د پوهنځي نوم ولیکئ. د نېټې او لاسلیک لپاره تش ځایونه د پاڼې په پای کې دي.'],
  ['د کوچني دوکان حساب', 'د ورځې په پای کې دوه کسان حساب ګوري. یو کس بیې لولي او بل کس شمېرې له رسیدونو سره پرتله کوي.'],
  ['د غره لمن', 'موږ د غره په لمن کې لږ تم شوو. د تیږو تر شا مو د چینې اوبه ولیدلې او خپلې بوتلې مو ډکې کړې.'],
  ['د غونډې بدله نېټه', 'د غونډې نېټه ۱۴۰۵/۰۹/۱۸ ده. د ګډون لپاره خپل نوم د دفتر په فورمه کې ولیکئ، بیا د PDF کاپي ځان سره وساتئ.', true],
  ['د غوښتنلیک ضمیمه', 'د غوښتنلیک له لېږلو مخکې CV ورسره ونښلوئ. د اړیکې شمېره ۰۷۹۰۱۲۳۴۵۶ ده او وروستۍ ورځ ۱۴۰۵/۱۰/۰۲ ده.', true],
  ['د ټولګي د وسایلو نوملړ', 'د لابراتوار په نوملړ کې ۱۲ موږکان او ۸ کیبورډونه ثبت دي. USB کیبلونه په دوهم صندوق کې دي، د کتنې نېټه ۱۴۰۵/۰۹/۲۱ ده.', true],
  ['د څېړنې پوښتنلیک', 'په هره پاڼه کې د ګډونوال شمېره ولیکئ. که کوم ځواب پاتې وي، بېرته پوښتنه وکړئ او تش ځای په خپله خوښه مه ډکوئ.'],
  ['د راپور سمون', 'د راپور په لومړۍ بڼه کې د کلي نوم ناسم لیکل شوی و. ما له اصلي لېست سره وکوت، نوم مې سم کړ او د بدلون سبب مې په وروستي یادښت کې ولیکه.']
]

export const additionalDari: SourcePassage[] = [
  ['اول صبح', 'صبح زود به دکان می‌روم. برای چای نان تازه می‌خرم و پیش از درس به خانه می‌آیم.'],
  ['گم شدن کتابچه', 'کتابچه‌ام را در صنف جا گذاشتم. زهره آن را از روی میز برداشت و در بکس خود گذاشت.'],
  ['خرید از نانوایی', 'از نانوایی ۳ نان خریدم. نان‌وا باقی پول را شمرد و رسید را به دستم داد.'],
  ['حویلی مکتب', 'پیش از آغاز درس، در حویلی منتظر استاد ماندیم. همصنفی‌ام از من یک قلم خواست.'],
  ['کلید اتاق', 'کلید اتاق استاد روی میز است. لطفاً بعد از پایان کار آن را به محافظ بسپارید.'],
  ['یادداشت برای همکار', 'امروز ساعت ۹ به دفتر می‌روم. اگر مراجعه‌کننده زودتر رسید، نام و شماره‌اش را ثبت کنید.'],
  ['یک فورم ساده', 'در سطر اول نام خود را بنویسید. شماره تماس و تاریخ را در خانه‌های جداگانه وارد کنید.'],
  ['یک روز در شفاخانه', 'پرستار نام مریض را از روی فورم خواند. بعد شماره اتاق و وقت ملاقات را برای خانواده یادداشت کرد.'],
  ['تقسیم کار صنف', 'هر گروه یک بخش تحقیق را می‌نویسد. روز پنجشنبه نوشته‌ها را می‌خوانیم و برای گزارش نهایی یکجا می‌سازیم.'],
  ['کارگاه نجاری', 'نجار اندازه تخته را دوباره بررسی کرد. او جای پیچ‌ها را با قلم نشانی کرد تا شاگردش در جای درست سوراخ کند.'],
  ['درخواست کتاب از کتابخانه', 'در تاریخ ۱۴۰۵/۰۹/۱۸ به کتابخانه می‌روم. دو جلد کتاب را با کارت ID می‌گیرم و مدت امانت را در تقویم می‌نویسم.', true],
  ['رسید دفتر', 'رسید ۲۵ را با فایل PDF مقایسه کنید. اگر مبلغ فرق دارد، شماره سند و تاریخ ۱۴۰۵/۰۹/۲۱ را به دفتر اطلاع دهید.', true],
  ['ارسال فورم نیروی کار', 'فورم را تا ۱۴۰۵/۱۰/۰۲ بفرستید. در عنوان پیام شماره بست ۱۲ را بنویسید و CV را ضمیمه کنید.', true],
  ['بازبینی یک نمونه', 'پیش از سپردن گزارش، نام‌ها را با لست اصلی مقایسه کردم. نام یک قریه فرق داشت و برای اطمینان از مسئول ساحه پرسیدم.'],
  ['آماده کردن لابراتوار', 'پیش از جلسه، دستگاه‌ها را از نظر شماره و حالت بررسی کردیم. مسئول لابراتوار نتیجه را در جدول نوشت و یک نسخه برای استاد فرستاد.']
]
