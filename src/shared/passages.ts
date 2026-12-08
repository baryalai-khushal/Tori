export const languages = ['en-US', 'ps-AF', 'fa-AF'] as const
export type Language = typeof languages[number]
export const languageNames: Record<Language, string> = { 'en-US': 'English', 'ps-AF': 'پښتو', 'fa-AF': 'دری' }
export const direction = (language: Language) => language === 'en-US' ? 'ltr' : 'rtl'
export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

const english = [
  ['At the library', 'I return the book and choose a new one. The library is quiet in the morning.'],
  ['A cup of tea', 'We put the cups on the table. My friend pours tea while I cut the bread.'],
  ['The bus stop', 'The bus stops beside the blue gate. I keep my ticket in my coat pocket.'],
  ['A short note', 'Please leave the key with Sara. I will be home before the evening meal.'],
  ['A garden path', 'We water the small trees before noon. A bird lands near the garden wall.'],
  ['A study partner', 'Our study group meets after class. Each person brings one question, and we take turns explaining our answers.'],
  ['The repair shop', 'The technician labels each cable before opening the case. This saves time when she puts the computer back together.'],
  ['A morning in Kabul', 'Shops open along the road as the city wakes. From the bus window, I can see sunlight on the distant hills.'],
  ['Keeping records', 'Save the invoice with the date and a short description. At the end of the week, compare the entries with your receipts.'],
  ['Planning a visit', 'We agreed to meet at the museum at ten. If the entrance is closed, we will wait near the courtyard.'],
  ['Two copies', 'A backup is useful only if you can restore it. Keep a second copy in a different place, and check a small sample before relying on it.'],
  ['A fair comparison', 'The class recorded the time for each trial. Before comparing results, they checked whether everyone had used the same settings.'],
  ['A project meeting', 'The team assigned each task to one person. On Friday, they will demonstrate the working features and record any remaining defects.'],
  ['A map of the city', 'The marked route looked short, but the footbridge was closed for repairs. We compared another route with the local bus schedule before leaving.'],
  ['Checking a claim', 'A clear report distinguishes a measurement from an estimate. It includes enough detail for another reader to repeat the measurement and see whether the result holds.']
]

const pashto = [
  ['د سهار چای', 'مور چای راوړي. موږ په انګړ کې ناست یو او د ورځې په اړه خبرې کوو.'],
  ['د کتاب دوکان', 'په دوکان کې نوي کتابونه راغلي دي. خور مې د کیسو یو کتاب اخلي.'],
  ['ښوونځي ته لار', 'زموږ ښوونځی بازار ته نږدې دی. زه له خپل ملګري سره په پښو ورځم.'],
  ['د پسرلي باران', 'نن لږ باران وشو. د باغ پاڼې لمدې دي او هوا ښه بوی لري.'],
  ['د کور کلۍ', 'کلۍ پر مېز پرته ده. کله چې له کوره وځې، له ځان سره یې واخله.'],
  ['د ټولګي پوښتنه', 'ښوونکې له موږ وغوښتل چې د لوست په اړه یوه پوښتنه ولیکو. بیا هر زده کوونکي خپله پوښتنه ولوستله.'],
  ['د مېوو بازار', 'په بازار کې مڼې او انار ډېر وو. پلورونکي مېوې په تله وتللې او موږ یې بیې سره پرتله کړې.'],
  ['د کلي مېلمانه', 'مازیګر مو له کلي څخه مېلمانه راغلل. پلار مې د هغوی د سفر حال واخیست او موږ ورته ډوډۍ چمتو کړه.'],
  ['د پوهنتون کتابتون', 'په کتابتون کې د مطالعې لپاره جلا ځای شته. محصلان هلته خپل یادښتونه لولي او د ازموینې لپاره تیاری نیسي.'],
  ['د کار وېش', 'مشرې د اونۍ کارونه په یوه پاڼه کې ولیکل. هر همکار خپل کار وټاکه او د سپارلو نېټه یې یاده کړه.'],
  ['د برېښنا د پرې کېدو پر مهال', 'کله چې برېښنا پرې شوه، موږ خپل کار بند کړ او وسایل مو له برېښنا جلا کړل. تر بېرته راتګ وروسته مو خوندي شوې دوسیې وکتلې.'],
  ['د اوبو لګولو وار', 'بزګرانو پرېکړه وکړه چې د اوبو وارونه ولیکي. که څوک په خپل وار کې اوبه نه شي اخیستلای، ګاونډي ته دې مخکې خبر ورکړي.'],
  ['د سافټویر ازموینه', 'زده کوونکو لومړی د ازموینې شرطونه ولیکل. بیا یې پروګرام وچلاوه، پایلې یې ثبت کړې او هغه تېروتنې یې وښودلې چې بیا تکرارېدې.'],
  ['له کابل څخه سفر', 'موږ د سفر له پیل مخکې د لارې پوښتنه وکړه. د غره په لمن کې واوره وه، نو موټر چلوونکي د درې له لارې تګ غوره کړ.'],
  ['د وینا چمتووالی', 'ویناوالې خپل یادښتونه په لوړ غږ ولوستل او وخت یې وکوت. هغې یوه اوږده بېلګه لنډه کړه څو اورېدونکو ته د پوښتنې لپاره وخت پاتې شي.']
]

const dari = [
  ['صبح در حویلی', 'در حویلی بوی نان تازه می آید. برادرم کنار باغچه نشسته و چای می نوشد.'],
  ['قلم آبی', 'قلم آبی من روی میز است. لطفا آن را برای صنف فردا در بکس بگذار.'],
  ['راه مکتب', 'مکتب در آخر کوچه است. هر صبح از کنار دکان نانوایی می گذرم.'],
  ['باران بهاری', 'امروز باران آرام می بارد. گنجشک ها زیر بام خانه پناه گرفته اند.'],
  ['در کتابخانه', 'مریم یک کتاب داستان گرفت. او باید کتاب را هفته آینده پس بدهد.'],
  ['بازار میوه', 'در بازار از فروشنده قیمت سیب و انار را پرسیدم. او میوه ها را وزن کرد و در یک خریطه گذاشت.'],
  ['یادداشت صنف', 'استاد از ما خواست نتیجه بحث را در یک بند بنویسیم. بعد هر گروه نوشته خود را برای دیگران خواند.'],
  ['دیدار در کابل', 'قرار است پس از درس در نزدیک دروازه دانشگاه همدیگر را ببینیم. اگر دیر رسیدم، در کتابفروشی منتظر بمان.'],
  ['ثبت خرید', 'برای هر خرید مبلغ و تاریخ را در کتابچه ثبت کردم. شنبه رسیدها را با یادداشت های خود مقایسه کردم.'],
  ['کارگاه ترمیم', 'پیش از باز کردن دستگاه، سیم ها را نشانی کردیم. به این ترتیب هنگام بستن دستگاه جای هر سیم روشن بود.'],
  ['نسخه پشتیبان', 'نسخه دوم فایل را روی یک حافظه جداگانه نگه داشتم. سپس چند فایل را باز کردم تا مطمین شوم که نسخه پشتیبان قابل استفاده است.'],
  ['بررسی نتیجه', 'دو گروه یک برنامه را با متن های متفاوت آزمودند. برای مقایسه درست، بار دیگر زمان و نوع متن را در هر دو آزمایش یکسان ساختند.'],
  ['نوبت آب', 'دهقانان برای آبیاری زمین ها یک جدول ساختند. کسی که در نوبت خود آب گرفته نمی تواند، از پیش به همسایه خبر می دهد.'],
  ['آمادگی برای ارائه', 'دانشجو ارائه خود را یک بار با ساعت تمرین کرد. او بخش های طولانی را کوتاه ساخت تا در پایان برای پرسش های صنف وقت کافی بماند.'],
  ['گزارش پروژه', 'گزارش خوب حدس را از اندازه گیری جدا می سازد. نویسنده روش آزمایش را توضیح می دهد تا خواننده بتواند همان آزمایش را دوباره انجام دهد.']
]

export type Passage = { id: string; title: string; text: string; difficulty: Difficulty; language: Language; mixed?: true }
const byLanguage: Record<Language, SourcePassage[]> = {
  'en-US': [...english.map(([title, text]): SourcePassage => [title, text]), ...additionalEnglish],
  'ps-AF': [...pashto.map(([title, text]): SourcePassage => [title, text]), ...additionalPashto],
  'fa-AF': [...dari.map(([title, text]): SourcePassage => [title, text]), ...additionalDari]
}
export const passages: Passage[] = languages.flatMap(language => byLanguage[language].map(([title, text, mixed], index) => ({
  id: `${language}-P${String(index + 1).padStart(2, '0')}`, title, text, language,
  mixed, difficulty: index % 15 < 5 ? 'beginner' : index % 15 < 10 ? 'intermediate' : 'advanced'
})))
import { additionalDari, additionalEnglish, additionalPashto, type SourcePassage } from './additional-passages'
