import type { Language } from './passages'

export const unitKeys = ['unitOrientation', 'unitReaches', 'unitWords', 'unitEditing', 'unitApplied', 'unitFluency'] as const
export const objectives = [
  ['anchors', 'leftReach', 'rightReach', 'returnHome', 'spaceThumb', 'alternateHands', 'steadyPace', 'repeatKey', 'homeReview', 'restPosition'],
  ['slowReach', 'topReach', 'bottomReach', 'shiftLayer', 'modifierContrast', 'alternateReach', 'preciseKey', 'digitReach', 'layerReview', 'reachReview'],
  ['keyPair', 'wordFamily', 'similarKeys', 'shortWords', 'wordBoundary', 'fingerPair', 'contrastWords', 'predictablePace', 'wordReview', 'cleanWord'],
  ['sentenceEnd', 'sentenceStart', 'punctuationPause', 'repairWord', 'numberLine', 'shortDate', 'quotes', 'spacing', 'twoSentences', 'editingReview'],
  ['message', 'university', 'work', 'form', 'correspondence', 'address', 'schedule', 'inventory', 'request', 'practicalReview'],
  ['accuracy', 'pacedSentence', 'sustainedReview', 'mixedTokens', 'reviewContrast', 'keyReview', 'paragraphRhythm', 'detailCheck', 'longerSample', 'fluencyReview']
] as const

const english: string[][] = [
  ['fj jf ff jj', 'asdf fdsa asdf', 'jkl kjl ljk', 'fg gf hj jh', 'fa ja sa la da', 'aj sk dl fj gh', 'as sad dad fad', 'ss dd ff kk ll', 'ask flask half fall', 'jag dash add hall'],
  ['qa wa ea ra ta', 'quiet wet tree quite', 'zone exit civic box', 'A a J j F f Q q', 'jam Jam ham Ham', 'fresh broth green wheat', 'vex zip mix cozy', '10 29 38 47 56', 'I O P K L M N', 'Quiz: Jump, wave, zip.'],
  ['st ts pl lp cr rc', 'cake bake rake lake', 'form from there three', 'cat dog hen fox', 'red pen blue cup', 'spoon spin step stop', 'quiet quite slate stale', 'we will walk home', 'bring the blue bag', 'she chose a clean sheet'],
  ['Close the door.', 'Cora called Ali.', 'Wait, then turn left.', 'Please check the spelling.', 'Room 3, shelf 12.', 'Date: 2026-12-09.', 'She said, "Wait here."', "I'll take the bus.", 'Read the form. Fill in part 2.', 'Which book did you borrow?'],
  ['Thanks for the notes. I saved a copy.', 'Our lecture starts at 10:15 in room 4.', 'Label the box before sending it upstairs.', 'Name: Sara. Department: Accounts.', 'Dear Ramin, I am writing about parcel 13.', 'Put the street number above the city.', 'Monday 09:00, Wednesday 14:30.', 'Count 4 pens, 7 clips, and 2 folders.', 'Could you send the invoice by noon?', 'Please confirm the address before dispatch.'],
  ['The gate opens when the light turns green.', 'Put the spare batteries in a dry drawer.', 'Before class, check the schedule and set an alarm.', 'File ID 27 (rev 2) arrived at 8:45.', 'Keep the first draft and mark the revised lines.', 'Write the total on the last page of the form.', 'The train paused outside town. We checked the map and called the office.', 'The label says 25 cm, but the shelf is only 21 cm deep.', 'Our team catalogued the samples, photographed the tags, and returned each box to its shelf.', 'The courier left three envelopes at the reception desk. I sorted them by room number and put the urgent one on top.']
]

const pashto: string[][] = [
  ['شس سش شش سس', 'ی ب بی یب', 'ال لا ان نا', 'نم من کم مک', 'شب بس سل لب', 'مل لم تل لت', 'بل ملا بلل', 'نن مم بب لل', 'کمال مکان سلام', 'کباب کتاب اعلان'],
  ['قع عق فغ غف', 'ښت ښل ښګ', 'زړه ړوند ډوډۍ', 'ځای څاه چې', 'ښ ښه ش شل', 'ږغ ژبه غوږ', 'تڼۍ مڼه نښه', '۱ ۲ ۳ ۴ ۵ ۶', 'څنګه څنګ څلور', 'د ښوونځي مخې ته'],
  ['پل پول پلو', 'کور کورونه کلي', 'شپه ښځه شل ښکلې', 'ښه ورځ', 'زما د کور لار', 'زړه لاره لویه ونه', 'ګل کابل ګوته', 'خپل کتاب راوړه', 'ښه شپه او ښکلی سهار', 'زموږ ګاونډی راغی'],
  ['د کور دروازه وتړه.', 'سبا مریم کابل ته ځي.', 'چای، ډوډۍ او مېوه راوړه.', 'زه خپل نوم سم لیکم.', 'په بکس کې ۳ کتابونه دي.', 'نېټه: ۱۴۰۵/۰۹/۱۸.', 'هغه وویل: «دلته کېنه».', 'د کور پته په یوه کرښه ولیکه.', 'ما پاڼه وموندله. هغې کتاب واخیست.', 'دا قلم د چا دی؟'],
  ['سبا راشه، زه به په کور کې یم.', 'زموږ ټولګی په پنځمه خونه کې دی.', 'د دفتر کیلي له ساتونکي واخلئ.', 'نوم: احمد. پوهنځی: کمپیوټر.', 'قدرمن استاد، زما لیک درسره وګورئ.', 'د کور شمېره د کوڅې تر نوم وروسته ولیکئ.', 'غونډه د سهار په ۹ بجو پیلېږي.', 'په المارۍ کې ۴ دوسیې او ۲ کتابچې پرتې دي.', 'ایا د غونډې لنډ یادښت رالېږلای شئ؟', 'مهرباني وکړئ د غوښتنلیک وروستۍ پاڼه هم ولولئ.'],
  ['ښکلی ګل د ښوونځي تر دروازې لاندې پروت و.', 'له باران وروسته د کوڅې ډبرې ښویې وې.', 'پرون مې د بازار له دوکاندار څخه څو پاکې کتابچې واخیستې.', 'د PDF د کتنې نېټه ۱۴۰۵/۰۹/۲۲ ده.', 'د ډوډۍ تر خوړلو مخکې لاسونه ومینځئ.', 'ښاغلي شینواري د غونډې وخت بدل کړ.', 'موږ د چینې پر غاړه لږ کېناستو. وروسته مو د کلي لار ونیوله.', 'د حساب په وروستۍ کرښه کې ۱۲ افغانۍ کمې شوې وې.', 'ما د پوهنتون په انګړ کې خپل ټولګیوال ولیدل او د سبانۍ ازموینې پوښتنې مې ورسره وڅېړلې.', 'مازیګر د مطالعې خونې ته لاړم. د مېز پر سر مې خپله کتابچه پرانیسته او د ورځې مهم ټکي مې ولیکل.']
]

const dari: string[][] = [
  ['شس سش شش سس', 'ی ب بی یب', 'ال لا ان نا', 'من نم کم مک', 'شب بس سل لب', 'مل لم تل لت', 'بل ملا بلل', 'دد نن مم بب', 'کمال مکان سلام', 'کباب کتاب اعلان'],
  ['قع عق فغ غف', 'حخ خح جچ چج', 'ژاله چتر پوش', 'آب آبی آباد', 'یاد يار یک', 'گپ گفت گل', 'پشت پارچه پدر', '۱ ۲ ۳ ۴ ۵ ۶', 'زود روز زور', 'روز روشن بهاری'],
  ['پر پل پلک', 'کار کارگر کارگاه', 'کتاب کباب کتک', 'من کتاب دارم', 'قلم نو را بگیر', 'سبد سیب سبز', 'کاغذ کوچک کج', 'برادر با مادر آمد', 'دکان نزدیک مکتب', 'کتابچه نو روی میز'],
  ['من به مکتب می‌روم.', 'نرگس چای می‌نوشد.', 'نان، پنیر و چای.', 'من نام خود را درست می‌نویسم.', 'در بکس ۴ قلم است.', 'تاریخ: ۱۴۰۵/۰۹/۱۸.', 'استاد گفت: «بخوان».', 'فاصله را پس از کامه بگذارید.', 'دروازه باز بود. ما وارد صنف شدیم.', 'این کتاب از کیست؟'],
  ['تشکر از یادداشت‌ها، امروز به صنف می‌آیم.', 'درس ما در اتاق ۴ به وقت ۱۰ آغاز می‌شود.', 'روی بسته شماره اتاق را بنویسید.', 'نام: زهرا. بخش: اداری.', 'استاد گرامی، لطفاً نوشته پیوست را ببینید.', 'نام ناحیه را در سطر دوم اضافه کنید.', 'وقت مراجعه: دوشنبه، ساعت ۹.', '۶ قلم و ۲ کتابچه برای صنف بیاورید.', 'می‌توانید نسخه دوم فورم را بفرستید؟', 'پیش از سپردن سند، نام‌ها را دوباره بخوانید.'],
  ['بعد از درس به حویلی می‌روم و درختچه‌ها را آب می‌دهم.', 'شاگرد کتابچه‌اش را از داخل بکس بیرون آورد.', 'امروز استاد نرخ دو جنس را روی تخته نوشت و شاگردان نمونه را محاسبه کردند.', 'فایل PDF در تاریخ ۱۴۰۵/۰۹/۲۲ رسید.', 'کیسه کوچک را کنار کلکین بگذارید.', 'برادر کوچک‌ام هر روز یک صفحه داستان می‌خواند.', 'دروازه کتابخانه باز بود. کتاب را پس دادم و کنار کلکین نشستم.', 'در لست ۱۵ نفر ثبت است، اما فقط ۱۲ نفر حاضر بودند.', 'پیش از باران، دهقانان ابزار را در انبار گذاشتند و راه آب را بررسی کردند.', 'مسئول لابراتوار از ما خواست دستگاه‌ها را شماره‌گذاری کنیم. ما جدول را پُر کردیم و نتیجه را برای استاد خواندیم.']
]

export const lessonSamples: Record<Language, string[][]> = { 'en-US': english, 'ps-AF': pashto, 'fa-AF': dari }

export const newCheckpoints: Record<Language, [string, string, string]> = {
  'en-US': ['fall ask glass dash flasks', 'Nora packed a blue bag. She checked the spare pen and left for class.',
    'Please sign the delivery sheet by 14:00. List each package number and send a message if the address is incomplete.'],
  'ps-AF': ['سلام کمال ملال کتاب کباب', 'ښکلې شپه وه. شینواري د خپل کلي د ښوونځي لپاره یو نوی کتاب راوړ.',
    'د دفتر په فورمه کې نوم، پته او د اړیکې شمېره ولیکئ. که یوه کرښه تشه وي، تر سپارلو مخکې یې بشپړه کړئ.'],
  'fa-AF': ['سلام کتاب کباب کمان تماس', 'کتابچه نو را در بکس گذاشتم. از مکتب که آمدم، یادداشت استاد را خواندم.',
    'لطفاً فورم مراجعه را تا ساعت ۱۰ تکمیل کنید. نام، شماره تماس و نشانی را پیش از سپردن با سند اصلی مقایسه کنید.']
}

// Keep the 1.0 lesson IDs for these activities while giving each one its own exercise.
export const revisedLegacyText: Record<Language, { editingCheckpoint: string; accuracy: string }> = {
  'en-US': { editingCheckpoint: 'Ask at desk 5. If the sign says "Closed", take form 2 and return at 14:00.',
    accuracy: 'Keep the blue folder closed until the desk clerk has signed the receipt.' },
  'ps-AF': { editingCheckpoint: 'په ۸ خونه کې کېنئ. که ښوونکی نه وي راغلی، د دروازې پر سر نېټه وګورئ.',
    accuracy: 'ښوونکې شین قلم پر مېز کېښود او شاګرد یې نوم په ښکلي لیک ولیکه.' },
  'fa-AF': { editingCheckpoint: 'در اتاق ۸ منتظر بمانید. اگر در بسته بود، نام و شماره تماس را روی کاغذ بنویسید.',
    accuracy: 'صندوق‌دار رسید را خواند، رقم را دوباره شمرد و پول را در کشو گذاشت.' }
}
