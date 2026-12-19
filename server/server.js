
import express from "express";
import cors from "cors";
import db from "../database/db.js";

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// HOME
app.get("/", (req, res) => {
  res.json({ message: "LibraryHub Backend is running!" });
});

// ===================================
// BOOK ROUTES
// ===================================

// GET BOOKS
app.get("/api/books", (req, res) => {
  try {
    const books = db.prepare(
      "SELECT * FROM books ORDER BY id DESC"
    ).all();

    res.json({
      message: "Books loaded successfully!",
      books
    });
  } catch (error) {
    console.error("GET BOOKS ERROR:", error);
    res.status(500).json({
      message: "Could not load books.",
      error: error.message
    });
  }
});

// ADD BOOK
app.post("/api/books", (req, res) => {
  try {
    const {
      title,
      author,
      translator,
      language,
      category,
      section
    } = req.body;

    if (!title?.trim() || !author?.trim() || !language) {
      return res.status(400).json({
        message: "Title, author, and language are required."
      });
    }

    const result = db.prepare(`
      INSERT INTO books
      (title, author, translator, language, category, section)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      title.trim(),
      author.trim(),
      translator?.trim() || "",
      language,
      category || "",
      section || ""
    );

    const book = db.prepare(
      "SELECT * FROM books WHERE id = ?"
    ).get(result.lastInsertRowid);

    res.status(201).json({
      message: "Book added successfully!",
      book
    });
  } catch (error) {
    console.error("ADD BOOK ERROR:", error);
    res.status(500).json({
      message: "Could not add book.",
      error: error.message
    });
  }
});

// UPDATE BOOK
app.put("/api/books/:id", (req, res) => {
  try {
    const {
      title,
      author,
      translator,
      language,
      category,
      section
    } = req.body;

    if (!title?.trim() || !author?.trim() || !language) {
      return res.status(400).json({
        message: "Title, author, and language are required."
      });
    }

    const result = db.prepare(`
      UPDATE books
      SET title = ?,
          author = ?,
          translator = ?,
          language = ?,
          category = ?,
          section = ?
      WHERE id = ?
    `).run(
      title.trim(),
      author.trim(),
      translator?.trim() || "",
      language,
      category || "",
      section || "",
      req.params.id
    );

    if (result.changes === 0) {
      return res.status(404).json({ message: "Book not found." });
    }

    const book = db.prepare(
      "SELECT * FROM books WHERE id = ?"
    ).get(req.params.id);

    res.json({
      message: "Book updated successfully!",
      book
    });
  } catch (error) {
    console.error("UPDATE BOOK ERROR:", error);
    res.status(500).json({
      message: "Could not update book.",
      error: error.message
    });
  }
});

// DELETE BOOK
app.delete("/api/books/:id", (req, res) => {
  try {
    const result = db.prepare(
      "DELETE FROM books WHERE id = ?"
    ).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ message: "Book not found." });
    }

    res.json({ message: "Book deleted successfully!" });
  } catch (error) {
    console.error("DELETE BOOK ERROR:", error);
    res.status(500).json({
      message: "Could not delete book.",
      error: error.message
    });
  }
});

// ===================================
// SECTION ROUTES
// ===================================

app.get("/api/sections", (req, res) => {
  try {
    const sections = db.prepare(`
      SELECT sections.*,
        (SELECT COUNT(*) FROM books
         WHERE books.section = sections.name) AS book_count
      FROM sections
      ORDER BY id DESC
    `).all();

    res.json({ message: "Sections loaded successfully!", sections });
  } catch (error) {
    console.error("GET SECTIONS ERROR:", error);
    res.status(500).json({
      message: "Could not load sections.",
      error: error.message
    });
  }
});

app.post("/api/sections", (req, res) => {
  try {
    const { name, information } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        message: "Section name is required."
      });
    }

    const result = db.prepare(`
      INSERT INTO sections (name, information)
      VALUES (?, ?)
    `).run(name.trim(), information || "");

    const section = db.prepare(
      "SELECT * FROM sections WHERE id = ?"
    ).get(result.lastInsertRowid);

    res.status(201).json({
      message: "Section added successfully!",
      section
    });
  } catch (error) {
    console.error("ADD SECTION ERROR:", error);
    res.status(500).json({
      message: "Could not add section.",
      error: error.message
    });
  }
});

app.put("/api/sections/:id", (req, res) => {
  try {
    const { name, information } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        message: "Section name is required."
      });
    }

    const result = db.prepare(`
      UPDATE sections
      SET name = ?, information = ?
      WHERE id = ?
    `).run(name.trim(), information || "", req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ message: "Section not found." });
    }

    res.json({ message: "Section updated successfully!" });
  } catch (error) {
    console.error("UPDATE SECTION ERROR:", error);
    res.status(500).json({
      message: "Could not update section.",
      error: error.message
    });
  }
});

app.delete("/api/sections/:id", (req, res) => {
  try {
    const result = db.prepare(
      "DELETE FROM sections WHERE id = ?"
    ).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ message: "Section not found." });
    }

    res.json({ message: "Section deleted successfully!" });
  } catch (error) {
    console.error("DELETE SECTION ERROR:", error);
    res.status(500).json({
      message: "Could not delete section.",
      error: error.message
    });
  }
});

// ===================================
// MEMBER ROUTES
// ===================================

app.get("/api/members", (req, res) => {
  try {
    const members = db.prepare(
      "SELECT * FROM members ORDER BY id DESC"
    ).all();

    res.json({ message: "Members loaded successfully!", members });
  } catch (error) {
    console.error("GET MEMBERS ERROR:", error);
    res.status(500).json({
      message: "Could not load members.",
      error: error.message
    });
  }
});

app.post("/api/members", (req, res) => {
  try {
    const {
      full_name,
      phone,
      email,
      address,
      member_code
    } = req.body;

    if (!full_name?.trim()) {
      return res.status(400).json({
        message: "Member name is required."
      });
    }

    const result = db.prepare(`
      INSERT INTO members
      (full_name, phone, email, address, member_code)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      full_name.trim(),
      phone || "",
      email || "",
      address || "",
      member_code?.trim() || null
    );

    const member = db.prepare(
      "SELECT * FROM members WHERE id = ?"
    ).get(result.lastInsertRowid);

    res.status(201).json({
      message: "Member added successfully!",
      member
    });
  } catch (error) {
    console.error("ADD MEMBER ERROR:", error);
    res.status(500).json({
      message: "Could not add member.",
      error: error.message
    });
  }
});

app.put("/api/members/:id", (req, res) => {
  try {
    const {
      full_name,
      phone,
      email,
      address,
      member_code
    } = req.body;

    if (!full_name?.trim()) {
      return res.status(400).json({
        message: "Member name is required."
      });
    }

    const result = db.prepare(`
      UPDATE members
      SET full_name = ?,
          phone = ?,
          email = ?,
          address = ?,
          member_code = ?
      WHERE id = ?
    `).run(
      full_name.trim(),
      phone || "",
      email || "",
      address || "",
      member_code?.trim() || null,
      req.params.id
    );

    if (result.changes === 0) {
      return res.status(404).json({ message: "Member not found." });
    }

    res.json({ message: "Member updated successfully!" });
  } catch (error) {
    console.error("UPDATE MEMBER ERROR:", error);
    res.status(500).json({
      message: "Could not update member.",
      error: error.message
    });
  }
});

app.delete("/api/members/:id", (req, res) => {
  try {
    const result = db.prepare(
      "DELETE FROM members WHERE id = ?"
    ).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ message: "Member not found." });
    }

    res.json({ message: "Member deleted successfully!" });
  } catch (error) {
    console.error("DELETE MEMBER ERROR:", error);
    res.status(500).json({
      message: "Could not delete member.",
      error: error.message
    });
  }
});

// START SERVER
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
