
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(__dirname, "library.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ===================================
// BOOKS TABLE
// ===================================

db.exec(`
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    isbn TEXT,
    language TEXT NOT NULL,
    category TEXT,
    section TEXT,
    cabinet TEXT,
    shelf TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    translator TEXT DEFAULT ''
  );
`);

// ===================================
// CHECK OLD ISBN RESTRICTION
// ===================================

const indexes = db.pragma("index_list(books)");

const uniqueIsbnIndex = indexes.find(index => {
  if (index.unique !== 1) return false;

  const columns = db.pragma(
    `index_info("${index.name.replace(/"/g, '""')}")`
  );

  return (
    columns.length === 1 &&
    columns[0].name === "isbn"
  );
});

// ===================================
// SAFE DATABASE MIGRATION
// ===================================

if (uniqueIsbnIndex) {
  console.log("Old ISBN restriction found!");
  console.log("Creating database backup...");

  const backupPath = path.join(
    __dirname,
    "library-before-isbn-fix.db"
  );

  await db.backup(backupPath);

  console.log("Database backup created successfully!");

  const columns = db.pragma("table_info(books)");
  const existingColumns = new Set(
    columns.map(column => column.name)
  );

  const requiredColumns = [
    "id",
    "title",
    "author",
    "language"
  ];

  for (const column of requiredColumns) {
    if (!existingColumns.has(column)) {
      throw new Error(
        `Cannot migrate books table: missing ${column} column.`
      );
    }
  }

  const fields = [
    "id",
    "title",
    "author",
    "isbn",
    "language",
    "category",
    "section",
    "cabinet",
    "shelf",
    "created_at",
    "translator"
  ];

  const selectFields = fields.map(field => {
    if (existingColumns.has(field)) {
      return `"${field}"`;
    }

    if (field === "translator") return "''";
    if (field === "created_at") return "CURRENT_TIMESTAMP";

    return "NULL";
  });

  const migrateBooks = db.transaction(() => {
    db.exec(`
      CREATE TABLE books_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        isbn TEXT,
        language TEXT NOT NULL,
        category TEXT,
        section TEXT,
        cabinet TEXT,
        shelf TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        translator TEXT DEFAULT ''
      );
    `);

    db.exec(`
      INSERT INTO books_new (${fields.map(f => `"${f}"`).join(", ")})
      SELECT ${selectFields.join(", ")}
      FROM books;
    `);

    db.exec("DROP TABLE books;");

    db.exec(`
      ALTER TABLE books_new
      RENAME TO books;
    `);
  });

  migrateBooks();

  console.log("ISBN uniqueness restriction removed!");
  console.log("Existing books preserved!");
}

// ===================================
// TRANSLATOR COLUMN
// ===================================

const bookColumns = db.pragma("table_info(books)");

if (!bookColumns.some(column => column.name === "translator")) {
  db.exec(`
    ALTER TABLE books
    ADD COLUMN translator TEXT DEFAULT '';
  `);
}

// ===================================
// SECTIONS TABLE
// ===================================

db.exec(`
  CREATE TABLE IF NOT EXISTS sections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const sectionColumns = db.pragma("table_info(sections)");

if (!sectionColumns.some(column => column.name === "information")) {
  db.exec(`
    ALTER TABLE sections
    ADD COLUMN information TEXT DEFAULT '';
  `);
}

// ===================================
// MEMBERS TABLE
// ===================================

db.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    member_code TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ===================================
// DATABASE STATUS
// ===================================

console.log("LibraryHub database connected successfully!");
console.log("Books, Sections, and Members tables are ready!");
console.log("Translator field is ready!");

export default db;
