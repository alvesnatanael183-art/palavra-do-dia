const ACF_DATA_URL = `${import.meta.env.BASE_URL}data/pt_acf.json`;

type AcfBook = {
  abbrev: string;
  name: string;
  chapters: string[][];
};

export type BibleBook = {
  id: string;
  name: string;
  commonName: string;
  shortName: string;
  order: number;
  numberOfChapters: number;
  totalNumberOfVerses?: number;
};

export type BibleContentItem = {
  type: string;
  number?: number;
  text?: string;
  content?: Array<string | { noteId?: number; text?: string; poem?: number }>;
  paragraph?: string;
};

export type BibleChapter = {
  number: number;
  content: BibleContentItem[];
};

export type VerseRecord = {
  bookId: string;
  bookName: string;
  bookOrder: number;
  chapter: number;
  verse: number;
  text: string;
};

const BOOK_IDS = [
  "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI",
  "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO", "ECC", "SNG", "ISA", "JER",
  "LAM", "EZK", "DAN", "HOS", "JOL", "AMO", "OBA", "JON", "MIC", "NAM", "HAB", "ZEP",
  "HAG", "ZEC", "MAL", "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL",
  "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE",
  "2PE", "1JN", "2JN", "3JN", "JUD", "REV",
] as const;

let booksRequest: Promise<BibleBook[]> | undefined;
let dataRequest: Promise<AcfBook[]> | undefined;
let searchIndexRequest: Promise<VerseRecord[]> | undefined;

async function getData(): Promise<AcfBook[]> {
  if (!dataRequest) {
    dataRequest = fetch(ACF_DATA_URL)
      .then(response => {
        if (!response.ok) throw new Error("Não foi possível carregar a tradução ACF agora.");
        return response.json() as Promise<AcfBook[]>;
      })
      .catch(error => {
        dataRequest = undefined;
        throw error;
      });
  }
  return dataRequest;
}

export function getBooks(): Promise<BibleBook[]> {
  if (!booksRequest) {
    booksRequest = getData()
      .then(data => data.slice(0, 66).map((book, index) => ({
        id: BOOK_IDS[index],
        name: book.name,
        commonName: book.name,
        shortName: book.abbrev.toUpperCase(),
        order: index + 1,
        numberOfChapters: book.chapters.length,
        totalNumberOfVerses: book.chapters.reduce((total, chapter) => total + chapter.length, 0),
      })))
      .catch(error => {
        booksRequest = undefined;
        throw error;
      });
  }
  return booksRequest;
}

export async function getChapter(bookId: string, chapter: number): Promise<{ book: BibleBook; chapter: BibleChapter }> {
  const [data, books] = await Promise.all([getData(), getBooks()]);
  const index = BOOK_IDS.indexOf(bookId as typeof BOOK_IDS[number]);
  const book = books[index];
  const source = data[index];
  if (!book || !source || !source.chapters[chapter - 1]) throw new Error("Capítulo não encontrado.");
  return {
    book,
    chapter: {
      number: chapter,
      content: source.chapters[chapter - 1].map((text, verseIndex) => ({
        type: "verse",
        number: verseIndex + 1,
        text,
      })),
    },
  };
}

export function textFromContent(item: BibleContentItem): string {
  if (typeof item.text === "string") return item.text;
  if (Array.isArray(item.content)) {
    const poetic = item.content.some(part => typeof part === "object" && "poem" in part);
    return item.content.map(part => typeof part === "string" ? part : part.text ?? "").join(poetic ? "\n" : "");
  }
  return "";
}

export function getSearchIndex(onProgress?: (loaded: number, total: number) => void): Promise<VerseRecord[]> {
  if (!searchIndexRequest) {
    searchIndexRequest = Promise.all([getData(), getBooks()])
      .then(([data, books]) => {
        const total = data.reduce((sum, book) => sum + book.chapters.length, 0);
        let loaded = 0;
        const records: VerseRecord[] = [];
        data.slice(0, 66).forEach((book, bookIndex) => {
          book.chapters.forEach((verses, chapterIndex) => {
            verses.forEach((text, verseIndex) => records.push({
              bookId: books[bookIndex].id,
              bookName: books[bookIndex].name,
              bookOrder: bookIndex + 1,
              chapter: chapterIndex + 1,
              verse: verseIndex + 1,
              text,
            }));
            loaded += 1;
            if (loaded % 40 === 0) onProgress?.(loaded, total);
          });
        });
        onProgress?.(total, total);
        return records;
      })
      .catch(error => {
        searchIndexRequest = undefined;
        throw error;
      });
  }
  return searchIndexRequest;
}

export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").replace(/[’']/g, "").replace(/[^a-z0-9:.]+/g, " ").trim();
}

export function findReference(query: string, books: BibleBook[]): { book: BibleBook; chapter: number; verse?: number } | null {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return null;
  const candidates = [...books].sort((a, b) => normalizeText(b.commonName || b.name).length - normalizeText(a.commonName || a.name).length);
  for (const book of candidates) {
    const names = [book.commonName, book.name, book.shortName, ...(book.id === "PSA" ? ["Salmo"] : [])].filter(Boolean).map(normalizeText).sort((a, b) => b.length - a.length);
    const matchedName = names.find(name => normalizedQuery === name || normalizedQuery.startsWith(`${name} `));
    if (!matchedName) continue;
    const tail = normalizedQuery.slice(matchedName.length).trim();
    if (!tail) return { book, chapter: 1 };
    const match = tail.match(/^(\d+)(?:\s*[:.]\s*(\d+))?$/);
    if (!match) continue;
    const chapter = Number(match[1]);
    const verse = match[2] ? Number(match[2]) : undefined;
    if (chapter >= 1 && chapter <= book.numberOfChapters && (!verse || verse > 0)) return { book, chapter, verse };
  }
  return null;
}

export function bookHref(bookId: string, chapter = 1, verse?: number): string {
  const base = `/leitura/${encodeURIComponent(bookId)}/${chapter}`;
  return verse ? `${base}?v=${verse}` : base;
}
