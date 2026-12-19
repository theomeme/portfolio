// Snapshot of the Goodreads shelves, used when the RSS feeds can't be read at build time.
// Covers are Goodreads image URLs; the build loads them straight from Goodreads.
export type Book = {
  title: string;
  author: string;
  link: string;
  cover: string;
};

const G = "https://www.goodreads.com/book/show/";
const C = "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/";

export const snapshotRead: Book[] = [
  { title: "Nada pode me ferir", author: "David Goggins", link: G + "123002416", cover: C + "1677230037l/123002416._SX318_.jpg" },
  { title: "What I Talk About When I Talk About Running", author: "Haruki Murakami", link: G + "2195464", cover: C + "1473397159l/2195464._SY475_.jpg" },
  { title: "Caçando Carneiros", author: "Haruki Murakami", link: G + "22440271", cover: C + "1403050885l/22440271.jpg" },
  { title: "Sobre os ossos dos mortos", author: "Olga Tokarczuk", link: G + "48506862", cover: C + "1571495843l/48506862._SY475_.jpg" },
  { title: "A Deusa em Chamas", author: "R.F. Kuang", link: G + "199288324", cover: C + "1696509004l/199288324._SX318_.jpg" },
  { title: "Admirável Mundo Novo", author: "Aldous Huxley", link: G + "18812820", cover: C + "1582223481l/18812820._SY475_.jpg" },
  { title: "Hyperion", author: "Dan Simmons", link: G + "77566", cover: C + "1792011177l/77566._SY475_.jpg" },
  { title: "Jurassic Park", author: "Michael Crichton", link: G + "40604658", cover: C + "1529604411l/40604658._SY475_.jpg" },
  { title: "O problema dos três corpos", author: "Liu Cixin", link: G + "31673253", cover: C + "1472041925l/31673253.jpg" },
  { title: "O apagamento", author: "Eslen Delanogare", link: G + "242913807", cover: C + "1760727120l/242913807._SX318_.jpg" },
  { title: "Fahrenheit 451", author: "Ray Bradbury", link: G + "16079664", cover: C + "1349924384l/16079664.jpg" },
  { title: "A República do Dragão", author: "R.F. Kuang", link: G + "75362801", cover: C + "1672269679l/75362801._SX318_.jpg" },
  { title: "Vidas Secas", author: "Graciliano Ramos", link: G + "334227", cover: C + "1376282041l/334227.jpg" },
];

export const snapshotReading: Book[] = [
  { title: "A Startup Enxuta", author: "Eric Ries", link: G + "72012351", cover: C + "1677891418l/72012351._SX318_.jpg" },
  { title: "Children of Dune", author: "Frank Herbert", link: G + "44492286", cover: C + "1564783201l/44492286._SY475_.jpg" },
  { title: "Sapiens", author: "Yuval Noah Harari", link: G + "23692271", cover: C + "1703329310l/23692271._SY475_.jpg" },
];
