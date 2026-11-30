// Номер WhatsApp учителя: код страны и номер, только цифры
const TEACHER_PHONE = '77057775737';

// Здесь можно добавлять произведения, тесты и комиксы.
const BOOKS = [
 {
  "id": "bezhin-lug",
  "grade": 5,
  "author": "И. С. Тургенев",
  "title": "Бежин луг",
  "status": "ok",
  "file": "books/bezhin-lug.pdf"
 },
 {
  "id": "legenda",
  "grade": 5,
  "author": "Т. Крюкова",
  "title": "Легенда о вольном граде",
  "status": "part",
  "file": "books/legenda.pdf"
 },
 {
  "id": "atlantida",
  "grade": 6,
  "author": "А. Р. Беляев",
  "title": "Последний человек из Атлантиды",
  "status": "ok",
  "file": "books/atlantida.pdf"
 },
 {
  "id": "alisa",
  "grade": 6,
  "author": "Л. Кэрролл",
  "title": "Алиса в стране чудес",
  "status": "ok",
  "file": "books/alisa.pdf"
 },
 {
  "id": "snezhnaya-koroleva",
  "grade": 6,
  "author": "Г. Х. Андерсен",
  "title": "Снежная королева",
  "status": "ok",
  "file": "books/snezhnaya-koroleva.pdf"
 },
 {
  "id": "noch-pered-rozhdestvom",
  "grade": 7,
  "author": "Н. В. Гоголь",
  "title": "Ночь перед Рождеством",
  "status": "ok",
  "file": "books/noch-pered-rozhdestvom.pdf"
 },
 {
  "id": "volokolamskoe-shosse",
  "grade": 7,
  "author": "А. А. Бек",
  "title": "Волоколамское шоссе",
  "status": "ok",
  "file": "books/volokolamskoe-shosse.pdf"
 },
 {
  "id": "za-nami-moskva",
  "grade": 7,
  "author": "Б. Момыш-улы",
  "title": "За нами Москва",
  "status": "ok",
  "file": "books/za-nami-moskva.pdf"
 },
 {
  "id": "kavkazskii-plennik",
  "grade": 7,
  "author": "Л. Н. Толстой",
  "title": "Кавказский пленник",
  "status": "ok",
  "file": "books/kavkazskii-plennik.pdf"
 },
 {
  "id": "gulliver",
  "grade": 7,
  "author": "Дж. Свифт",
  "title": "Путешествия Гулливера",
  "status": "ok",
  "file": "books/gulliver.pdf"
 },
 {
  "id": "slepoi-muzykant",
  "grade": 7,
  "author": "В. Г. Короленко",
  "title": "Слепой музыкант",
  "status": "ok",
  "file": "books/slepoi-muzykant.pdf"
 },
 {
  "id": "chuchelo",
  "grade": 8,
  "author": "В. К. Железников",
  "title": "Чучело",
  "status": "part",
  "file": "books/chuchelo.pdf"
 },
 {
  "id": "deti-granta",
  "grade": 8,
  "author": "Ж. Верн",
  "title": "Дети капитана Гранта",
  "status": "none",
  "file": null
 },
 {
  "id": "syn-vody",
  "grade": 8,
  "author": "Янка Мавр",
  "title": "Сын воды",
  "status": "ok",
  "file": "books/syn-vody.pdf"
 },
 {
  "id": "elektronik",
  "grade": 8,
  "author": "Е. С. Велтистов",
  "title": "Приключения Электроника",
  "status": "none",
  "file": null
 },
 {
  "id": "starosvetskie-pomeshchiki",
  "grade": 8,
  "author": "Н. В. Гоголь",
  "title": "Старосветские помещики",
  "status": "ok",
  "file": "books/starosvetskie-pomeshchiki.pdf"
 },
 {
  "id": "zelenoe-utro",
  "grade": 8,
  "author": "Р. Брэдбери",
  "title": "Зелёное утро",
  "status": "ok",
  "file": "books/zelenoe-utro.pdf"
 },
 {
  "id": "proshchanie-s-materoi",
  "grade": 9,
  "author": "В. Г. Распутин",
  "title": "Прощание с Матёрой",
  "status": "ok",
  "file": "books/proshchanie-s-materoi.pdf"
 },
 {
  "id": "plakha",
  "grade": 9,
  "author": "Ч. Т. Айтматов",
  "title": "Плаха",
  "status": "part",
  "file": "books/plakha.pdf"
 },
 {
  "id": "meshcherskaya-storona",
  "grade": 9,
  "author": "К. Г. Паустовский",
  "title": "Мещорская сторона",
  "status": "ok",
  "file": "books/meshcherskaya-storona.pdf"
 },
 {
  "id": "emshan",
  "grade": 10,
  "author": "М. Симашко",
  "title": "Емшан",
  "status": "none",
  "file": null
 },
 {
  "id": "sobachie-serdce",
  "grade": 10,
  "author": "М. А. Булгаков",
  "title": "Собачье сердце",
  "status": "ok",
  "file": "books/sobachie-serdce.pdf"
 },
 {
  "id": "golova-douelya",
  "grade": 10,
  "author": "А. Р. Беляев",
  "title": "Голова профессора Доуэля",
  "status": "ok",
  "file": "books/golova-douelya.pdf"
 },
 {
  "id": "i-dolshe-veka",
  "grade": 10,
  "author": "Ч. Т. Айтматов",
  "title": "И дольше века длится день",
  "status": "ok",
  "file": "books/i-dolshe-veka.pdf"
 },
 {
  "id": "den-kogda-rukhnul-mir",
  "grade": 11,
  "author": "Р. Сейсенбаев",
  "title": "День, когда рухнул мир",
  "status": "part",
  "file": "books/den-kogda-rukhnul-mir.pdf"
 },
 {
  "id": "slova-nazidaniya",
  "grade": 11,
  "author": "Абай",
  "title": "Слова назидания",
  "status": "ok",
  "file": "books/slova-nazidaniya.pdf"
 }
];

// Готовые комиксы: картинки лежат в comics/<id книги>/01.jpg … 10.jpg и cover.jpg (обложка).
// Чтобы добавить комикс, положите такую же папку и впишите id книги в список.
// У «Головы профессора Доуэля» отдельной обложки нет: она совмещена со страницей 1.
const COMICS = [
  'alisa','bezhin-lug','volokolamskoe-shosse','golova-douelya','den-kogda-rukhnul-mir',
  'zelenoe-utro','i-dolshe-veka','kavkazskii-plennik','slova-nazidaniya','deti-granta',
  'za-nami-moskva','gulliver','meshcherskaya-storona','legenda','noch-pered-rozhdestvom',
  'plakha','atlantida','elektronik','proshchanie-s-materoi','slepoi-muzykant',
  'snezhnaya-koroleva','sobachie-serdce','starosvetskie-pomeshchiki','chuchelo','syn-vody'
].map(id => ({
  id,
  cover: `comics/${id}/${id === 'golova-douelya' ? '01' : 'cover'}.jpg`,
  pages: Array.from({ length: 10 }, (_, i) => `comics/${id}/${String(i + 1).padStart(2, '0')}.jpg`)
}));
