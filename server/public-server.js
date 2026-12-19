
import express from "express";
import cors from "cors";
import db from "../database/db.js";

const app = express();
const PORT = 5001;

app.use(cors());

// PUBLIC HOME
app.get("/", (req, res) => {
  res.json({
    message: "LibraryHub Public API is running!",
    access: "Read-only"
  });
});

// PUBLIC BOOKS ONLY
app.get("/api/books", (req, res) => {
  try {
    const books = db.prepare(`
      SELECT
        id,
        title,
        author,
        translator,
        language,
        category,
        section
      FROM books
      ORDER BY id DESC
    `).all();

    res.json({
      message: "Public books loaded successfully!",
      total: books.length,
      books
    });

  } catch (error) {
    console.error("PUBLIC BOOKS ERROR:", error);

    res.status(500).json({
      message: "Could not load public books."
    });
  }
});

// START PUBLIC SERVER
app.listen(PORT, () => {
  console.log(
    `LibraryHub Public API running at http://localhost:${PORT}`
  );
});
