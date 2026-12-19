
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/api";

const emptyBook = {
  title: "",
  author: "",
  translator: "",
  language: "English",
  category: "",
  section: ""
};

const emptySection = { name: "", information: "" };

const emptyMember = {
  full_name: "",
  phone: "",
  email: "",
  address: "",
  member_code: ""
};

function App() {
  const [books, setBooks] = useState([]);
  const [sections, setSections] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activePage, setActivePage] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [languageFilter, setLanguageFilter] = useState("All");
  const [sectionFilter, setSectionFilter] = useState("All");

  const [showBookForm, setShowBookForm] = useState(false);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);

  const [bookForm, setBookForm] = useState({ ...emptyBook });
  const [sectionForm, setSectionForm] = useState({ ...emptySection });
  const [memberForm, setMemberForm] = useState({ ...emptyMember });

  const [editingBookId, setEditingBookId] = useState(null);
  const [editingMemberId, setEditingMemberId] = useState(null);

  // API REQUEST
  async function request(url, options = {}) {
    let response;

    try {
      response = await fetch(url, options);
    } catch {
      throw new Error(
        "Cannot connect to the backend. Make sure your server is running on port 5000."
      );
    }

    const text = await response.text();
    let data = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(
        `Invalid server response. Status: ${response.status}`
      );
    }

    if (!response.ok) {
      throw new Error(data.error || data.message || `Server error: ${response.status}`);
    }

    return data;
  }

  // LOAD DATA
  async function loadBooks() {
    const data = await request(`${API_URL}/books`);
    setBooks(data.books || []);
  }

  async function loadSections() {
    const data = await request(`${API_URL}/sections`);
    setSections(data.sections || []);
  }

  async function loadMembers() {
    const data = await request(`${API_URL}/members`);
    setMembers(data.members || []);
  }

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        loadBooks(),
        loadSections(),
        loadMembers()
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // FORM CHANGES
  function handleBookChange(e) {
    const { name, value } = e.target;
    setBookForm(previous => ({ ...previous, [name]: value }));
  }

  function handleSectionChange(e) {
    const { name, value } = e.target;
    setSectionForm(previous => ({ ...previous, [name]: value }));
  }

  function handleMemberChange(e) {
    const { name, value } = e.target;
    setMemberForm(previous => ({ ...previous, [name]: value }));
  }

  // ADD BOOK
  async function handleAddBook(e) {
    e.preventDefault();

    if (saving) return;

    if (!bookForm.title.trim() || !bookForm.author.trim()) {
      setError("Please enter the book title and author.");
      return;
    }

    if (!bookForm.section) {
      setError("Please select a library section.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await request(`${API_URL}/books`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookForm)
      });

      setBookForm({ ...emptyBook });
      setShowBookForm(false);
      await Promise.all([loadBooks(), loadSections()]);
      setSuccess("Book added successfully!");
    } catch (err) {
      setError(`Could not add book: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  // EDIT BOOK
  function handleEditBook(book) {
    setEditingBookId(book.id);

    setBookForm({
      title: book.title || "",
      author: book.author || "",
      translator: book.translator || "",
      language: book.language || "English",
      category: book.category || "",
      section: book.section || ""
    });

    setShowBookForm(true);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // UPDATE BOOK
  async function handleUpdateBook(e) {
    e.preventDefault();

    if (saving || editingBookId === null) return;

    if (!bookForm.title.trim() || !bookForm.author.trim()) {
      setError("Please enter the book title and author.");
      return;
    }

    if (!bookForm.section) {
      setError("Please select a library section.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await request(
        `${API_URL}/books/${editingBookId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bookForm)
        }
      );

      await Promise.all([loadBooks(), loadSections()]);
      setBookForm({ ...emptyBook });
      setEditingBookId(null);
      setShowBookForm(false);
      setSuccess(result.message || "Book updated successfully!");
    } catch (err) {
      setError(`Update failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  // DELETE BOOK
  async function handleDeleteBook(book) {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${book.title}" by ${book.author}?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(book.id);
    setError("");
    setSuccess("");

    try {
      const result = await request(`${API_URL}/books/${book.id}`, {
        method: "DELETE"
      });

      if (editingBookId === book.id) {
        setEditingBookId(null);
        setBookForm({ ...emptyBook });
        setShowBookForm(false);
      }

      await Promise.all([loadBooks(), loadSections()]);
      setSuccess(result.message || "Book deleted successfully!");
    } catch (err) {
      setError(`Could not delete book: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  }

  function handleCancelBookForm() {
    setBookForm({ ...emptyBook });
    setEditingBookId(null);
    setShowBookForm(false);
    setError("");
  }

  // ADD SECTION
  async function handleAddSection(e) {
    e.preventDefault();

    if (saving) return;

    if (!sectionForm.name.trim()) {
      setError("Please enter a section name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await request(`${API_URL}/sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sectionForm)
      });

      setSectionForm({ ...emptySection });
      setShowSectionForm(false);
      await loadSections();
      setSuccess("Section created successfully!");
    } catch (err) {
      setError(`Could not create section: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  // ADD MEMBER
  async function handleAddMember(e) {
    e.preventDefault();

    if (saving) return;

    if (!memberForm.full_name.trim()) {
      setError("Please enter the member name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await request(`${API_URL}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(memberForm)
      });

      setMemberForm({ ...emptyMember });
      setShowMemberForm(false);
      await loadMembers();
      setSuccess(result.message || "Member added successfully!");
    } catch (err) {
      setError(`Could not add member: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  // EDIT MEMBER
  function handleEditMember(member) {
    setEditingMemberId(member.id);

    setMemberForm({
      full_name: member.full_name || "",
      phone: member.phone || "",
      email: member.email || "",
      address: member.address || "",
      member_code: member.member_code || ""
    });

    setShowMemberForm(true);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // UPDATE MEMBER
  async function handleUpdateMember(e) {
    e.preventDefault();

    if (saving || editingMemberId === null) return;

    if (!memberForm.full_name.trim()) {
      setError("Please enter the member name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await request(
        `${API_URL}/members/${editingMemberId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(memberForm)
        }
      );

      await loadMembers();
      setMemberForm({ ...emptyMember });
      setEditingMemberId(null);
      setShowMemberForm(false);
      setSuccess(result.message || "Member updated successfully!");
    } catch (err) {
      setError(`Could not update member: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  // DELETE MEMBER
  async function handleDeleteMember(member) {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete member "${member.full_name}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(member.id);
    setError("");
    setSuccess("");

    try {
      const result = await request(`${API_URL}/members/${member.id}`, {
        method: "DELETE"
      });

      if (editingMemberId === member.id) {
        setEditingMemberId(null);
        setMemberForm({ ...emptyMember });
        setShowMemberForm(false);
      }

      await loadMembers();
      setSuccess(result.message || "Member deleted successfully!");
    } catch (err) {
      setError(`Could not delete member: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  }

  function handleCancelMemberForm() {
    setMemberForm({ ...emptyMember });
    setEditingMemberId(null);
    setShowMemberForm(false);
    setError("");
  }

  // STATISTICS
  const authors = [
    ...new Set(books.map(book => book.author).filter(Boolean))
  ];

  const bookTypes = [
    ...new Set(books.map(book => book.category).filter(Boolean))
  ];

  const englishBooks = books.filter(book => book.language === "English").length;
  const dariBooks = books.filter(book => book.language === "Dari").length;
  const arabicBooks = books.filter(book => book.language === "Arabic").length;

  // BOOK SEARCH
  const filteredBooks = books.filter(book => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      (book.title || "").toLowerCase().includes(query) ||
      (book.author || "").toLowerCase().includes(query) ||
      (book.translator || "").toLowerCase().includes(query) ||
      (book.section || "").toLowerCase().includes(query) ||
      (book.category || "").toLowerCase().includes(query);

    const matchesLanguage =
      languageFilter === "All" ||
      (book.language || "").toLowerCase() === languageFilter.toLowerCase();

    const matchesSection =
      sectionFilter === "All" ||
      (book.section || "").toLowerCase() === sectionFilter.toLowerCase();

    return matchesSearch && matchesLanguage && matchesSection;
  });

  // MEMBER SEARCH
  const filteredMembers = members.filter(member => {
    const query = search.trim().toLowerCase();

    return (
      (member.full_name || "").toLowerCase().includes(query) ||
      (member.phone || "").toLowerCase().includes(query) ||
      (member.email || "").toLowerCase().includes(query) ||
      (member.address || "").toLowerCase().includes(query) ||
      (member.member_code || "").toLowerCase().includes(query)
    );
  });

  function clearFilters() {
    setSearch("");
    setLanguageFilter("All");
    setSectionFilter("All");
  }

  // NAVIGATION
  function navigate(page) {
    setActivePage(page);
    setSearch("");
    setLanguageFilter("All");
    setSectionFilter("All");
    setError("");
    setSuccess("");
    setShowBookForm(false);
    setShowSectionForm(false);
    setShowMemberForm(false);
    setEditingBookId(null);
    setEditingMemberId(null);
    setBookForm({ ...emptyBook });
    setSectionForm({ ...emptySection });
    setMemberForm({ ...emptyMember });
  }

  // BOOK RECORD
  function renderBook(book) {
    return (
      <div className="book-item" key={book.id}>
        <h3>{book.title}</h3>
        <p><strong>Author:</strong> {book.author}</p>
        <p><strong>Translator:</strong> {book.translator || "Not provided"}</p>
        <p><strong>Language:</strong> {book.language}</p>
        <p><strong>Section:</strong> {book.section || "Not assigned"}</p>

        {book.category && (
          <p><strong>Category:</strong> {book.category}</p>
        )}

        <div className="form-actions">
          <button type="button" onClick={() => handleEditBook(book)}>
            Edit Book
          </button>

          <button
            type="button"
            className="delete-button"
            onClick={() => handleDeleteBook(book)}
            disabled={deletingId !== null}
          >
            {deletingId === book.id ? "Deleting..." : "Delete Book"}
          </button>
        </div>
      </div>
    );
  }

  // MEMBER RECORD
  function renderMember(member) {
    return (
      <div className="book-item" key={member.id}>
        <h3>{member.full_name}</h3>
        <p><strong>Member Code:</strong> {member.member_code || "Not provided"}</p>
        <p><strong>Phone:</strong> {member.phone || "Not provided"}</p>
        <p><strong>Email:</strong> {member.email || "Not provided"}</p>
        <p><strong>Address:</strong> {member.address || "Not provided"}</p>

        <div className="form-actions">
          <button type="button" onClick={() => handleEditMember(member)}>
            Edit Member
          </button>

          <button
            type="button"
            className="delete-button"
            onClick={() => handleDeleteMember(member)}
            disabled={deletingId !== null}
          >
            {deletingId === member.id ? "Deleting..." : "Delete Member"}
          </button>
        </div>
      </div>
    );
  }

  // BOOK FORM
  function renderBookForm() {
    const isEditing = editingBookId !== null;

    return (
      <form
        className="book-form"
        onSubmit={isEditing ? handleUpdateBook : handleAddBook}
      >
        <h2>{isEditing ? "Edit Book Details" : "Add a New Book"}</h2>

        <label>Book Title *</label>
        <input
          name="title"
          value={bookForm.title}
          onChange={handleBookChange}
          placeholder="Enter book title"
          required
        />

        <label>Author *</label>
        <input
          name="author"
          value={bookForm.author}
          onChange={handleBookChange}
          placeholder="Enter author name"
          required
        />

        <label>Translator</label>
        <input
          name="translator"
          value={bookForm.translator}
          onChange={handleBookChange}
          placeholder="Enter translator name"
        />

        <label>Language *</label>
        <select
          name="language"
          value={bookForm.language}
          onChange={handleBookChange}
          required
        >
          <option value="English">English</option>
          <option value="Dari">Dari</option>
          <option value="Arabic">Arabic</option>
        </select>

        <label>Book Type / Category</label>
        <input
          name="category"
          value={bookForm.category}
          onChange={handleBookChange}
          placeholder="Science, History, Literature..."
        />

        <label>Library Section *</label>
        <select
          name="section"
          value={bookForm.section}
          onChange={handleBookChange}
          required
        >
          <option value="">Select a section</option>
          {sections.map(section => (
            <option key={section.id} value={section.name}>
              {section.name}
            </option>
          ))}
        </select>

        {sections.length === 0 && (
          <p>No sections are available. Create a section before adding a book.</p>
        )}

        <div className="form-actions">
          <button
            type="submit"
            disabled={saving || (!isEditing && sections.length === 0)}
          >
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Save Book"}
          </button>

          <button type="button" onClick={handleCancelBookForm} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  // SECTION FORM
  function renderSectionForm() {
    return (
      <form className="book-form" onSubmit={handleAddSection}>
        <h2>Create a New Section</h2>

        <label>Section Name *</label>
        <input
          name="name"
          value={sectionForm.name}
          onChange={handleSectionChange}
          placeholder="Example: IOS Books"
          required
        />

        <label>Information</label>
        <textarea
          name="information"
          value={sectionForm.information}
          onChange={handleSectionChange}
          placeholder="Write information about this section..."
          rows="4"
        />

        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Create Section"}
          </button>

          <button
            type="button"
            onClick={() => setShowSectionForm(false)}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  // MEMBER FORM
  function renderMemberForm() {
    const isEditing = editingMemberId !== null;

    return (
      <form
        className="book-form"
        onSubmit={isEditing ? handleUpdateMember : handleAddMember}
      >
        <h2>{isEditing ? "Edit Member Details" : "Register a New Member"}</h2>

        <label>Full Name *</label>
        <input
          name="full_name"
          value={memberForm.full_name}
          onChange={handleMemberChange}
          placeholder="Enter member's full name"
          required
        />

        <label>Member Code</label>
        <input
          name="member_code"
          value={memberForm.member_code}
          onChange={handleMemberChange}
          placeholder="Example: MEM-001"
        />

        <label>Phone Number</label>
        <input
          name="phone"
          type="tel"
          value={memberForm.phone}
          onChange={handleMemberChange}
          placeholder="Enter phone number"
        />

        <label>Email Address</label>
        <input
          name="email"
          type="email"
          value={memberForm.email}
          onChange={handleMemberChange}
          placeholder="Enter email address"
        />

        <label>Address</label>
        <textarea
          name="address"
          value={memberForm.address}
          onChange={handleMemberChange}
          placeholder="Enter member's address"
          rows="3"
        />

        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Register Member"}
          </button>

          <button
            type="button"
            onClick={handleCancelMemberForm}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>📚 Markazi JK Library</h2>
        <p className="menu-title">MAIN MENU</p>

        <nav>
          <a href="#dashboard" className={activePage === "dashboard" ? "active" : ""} onClick={() => navigate("dashboard")}>▦ Dashboard</a>
          <a href="#books" className={activePage === "books" ? "active" : ""} onClick={() => navigate("books")}>📚 All Books</a>
          <a href="#authors" className={activePage === "authors" ? "active" : ""} onClick={() => navigate("authors")}>✍ Authors</a>
          <a href="#sections" className={activePage === "sections" ? "active" : ""} onClick={() => navigate("sections")}>▤ Sections</a>
          <a href="#members" className={activePage === "members" ? "active" : ""} onClick={() => navigate("members")}>♙ Members</a>
          <a href="#loans" className={activePage === "loans" ? "active" : ""} onClick={() => navigate("loans")}>⇄ Borrow & Return</a>
        </nav>

        <div className="sidebar-bottom">
          Markazi JK Library Management System
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>
              {activePage === "dashboard" && "Dashboard"}
              {activePage === "books" && "All Books"}
              {activePage === "authors" && "Authors"}
              {activePage === "sections" && "Library Sections"}
              {activePage === "members" && "Library Members"}
              {activePage === "loans" && "Borrow & Return"}
            </h1>
            <p>Welcome to Markazi JK Library Management System.</p>
          </div>
          <div className="profile">Library Admin</div>
        </header>

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        {loading ? (
          <div className="empty">
            <h3>Loading your library...</h3>
          </div>
        ) : (
          <>
            {activePage === "dashboard" && (
              <>
                <section className="welcome">
                  <div>
                    <h2>Welcome to Markazi JK Library</h2>
                    <p>
                      Your library, organized. Manage books, authors,
                      sections and members in one place.
                    </p>
                  </div>
                  <span>📖</span>
                </section>

                <section className="stats">
                  <div className="stat-card"><span>📚</span><p>Total Books</p><h2>{books.length}</h2></div>
                  <div className="stat-card"><span>✍️</span><p>Total Authors</p><h2>{authors.length}</h2></div>
                  <div className="stat-card"><span>🗂️</span><p>Total Sections</p><h2>{sections.length}</h2></div>
                  <div className="stat-card"><span>📖</span><p>Book Types</p><h2>{bookTypes.length}</h2></div>
                  <div className="stat-card"><span>♙</span><p>Total Members</p><h2>{members.length}</h2></div>
                </section>

                <section className="content-card">
                  <div className="section-heading">
                    <div>
                      <h2>Collection by Language</h2>
                      <p>Overview of the languages in your collection.</p>
                    </div>
                  </div>

                  <section className="stats">
                    <div className="stat-card"><span>🇬🇧</span><p>English Books</p><h2>{englishBooks}</h2></div>
                    <div className="stat-card"><span>📘</span><p>Dari Books</p><h2>{dariBooks}</h2></div>
                    <div className="stat-card"><span>📗</span><p>Arabic Books</p><h2>{arabicBooks}</h2></div>
                  </section>
                </section>

                <section className="content-card">
                  <div className="section-heading">
                    <div>
                      <h2>Recently Added Books</h2>
                      <p>Your latest library records.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBookId(null);
                        setBookForm({ ...emptyBook });
                        setShowBookForm(!showBookForm);
                        setError("");
                        setSuccess("");
                      }}
                    >
                      {showBookForm ? "Close Form" : "+ Add New Book"}
                    </button>
                  </div>

                  {showBookForm && renderBookForm()}

                  {books.length === 0 ? (
                    <div className="empty">
                      <span>📚</span>
                      <h3>No books added yet</h3>
                      <p>Your library collection will appear here.</p>
                    </div>
                  ) : (
                    <div className="book-list">
                      {books.slice(0, 5).map(renderBook)}
                    </div>
                  )}
                </section>

                <section className="content-card sections-card">
                  <div className="section-heading">
                    <div>
                      <h2>Library Sections</h2>
                      <p>Your organized book collections.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigate("sections");
                        setShowSectionForm(true);
                      }}
                    >
                      + Add Section
                    </button>
                  </div>

                  {sections.length === 0 ? (
                    <div className="empty">
                      <span>🗂️</span>
                      <h3>No sections created yet</h3>
                      <p>Create your first library section.</p>
                    </div>
                  ) : (
                    <div className="book-list">
                      {sections.map(section => (
                        <div className="book-item" key={section.id}>
                          <h3>{section.name}</h3>
                          <p>{section.information || "No information provided."}</p>
                          <p><strong>Books:</strong> {section.book_count || 0}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {activePage === "books" && (
              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h2>All Books</h2>
                    <p>{books.length} books in your library.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBookId(null);
                      setBookForm({ ...emptyBook });
                      setShowBookForm(!showBookForm);
                      setError("");
                      setSuccess("");
                    }}
                  >
                    {showBookForm ? "Close Form" : "+ Add New Book"}
                  </button>
                </div>

                <div className="advanced-search">
                  <input
                    className="search-input"
                    placeholder="Search title, author, translator, category or section..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />

                  <div className="filter-row">
                    <select value={languageFilter} onChange={e => setLanguageFilter(e.target.value)}>
                      <option value="All">All Languages</option>
                      <option value="English">English</option>
                      <option value="Dari">Dari</option>
                      <option value="Arabic">Arabic</option>
                    </select>

                    <select value={sectionFilter} onChange={e => setSectionFilter(e.target.value)}>
                      <option value="All">All Sections</option>
                      {sections.map(section => (
                        <option key={section.id} value={section.name}>{section.name}</option>
                      ))}
                    </select>

                    <button type="button" onClick={clearFilters}>Clear Filters</button>
                  </div>

                  <p className="search-results-count">
                    Showing <strong>{filteredBooks.length}</strong> of <strong>{books.length}</strong> books
                  </p>
                </div>

                {showBookForm && renderBookForm()}

                <div className="book-list">
                  {filteredBooks.length > 0 ? (
                    filteredBooks.map(renderBook)
                  ) : (
                    <div className="empty">
                      <span>🔍</span>
                      <h3>No matching books found.</h3>
                      <p>Try changing your search or filters.</p>
                      <button type="button" onClick={clearFilters}>Clear Filters</button>
                    </div>
                  )}
                </div>
              </section>
            )}

            {activePage === "authors" && (
              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h2>Authors</h2>
                    <p>{authors.length} authors in your collection.</p>
                  </div>
                </div>

                <input
                  className="search-input"
                  placeholder="Search authors..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

                <div className="book-list">
                  {authors.filter(author =>
                    author.toLowerCase().includes(search.toLowerCase())
                  ).map(author => (
                    <div className="book-item" key={author}>
                      <h3>{author}</h3>
                      <p><strong>{books.filter(book => book.author === author).length}</strong> books</p>
                      {books.filter(book => book.author === author).map(book => (
                        <p key={book.id}>📖 {book.title}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activePage === "sections" && (
              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h2>Library Sections</h2>
                    <p>Create and manage your collections.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSectionForm(!showSectionForm);
                      setError("");
                      setSuccess("");
                    }}
                  >
                    {showSectionForm ? "Close Form" : "+ Add Section"}
                  </button>
                </div>

                {showSectionForm && renderSectionForm()}

                {sections.length === 0 ? (
                  <div className="empty">
                    <span>🗂️</span>
                    <h3>No sections created yet</h3>
                    <p>Create your first library section.</p>
                  </div>
                ) : (
                  <div className="book-list">
                    {sections.map(section => {
                      const sectionBooks = books.filter(
                        book => book.section === section.name
                      );

                      return (
                        <div className="book-item" key={section.id}>
                          <h3>{section.name}</h3>
                          <p>{section.information || "No information provided."}</p>
                          <p><strong>Total Books:</strong> {sectionBooks.length}</p>
                          <h4>Books in this section:</h4>

                          {sectionBooks.length > 0 ? (
                            sectionBooks.map(book => (
                              <p key={book.id}>📖 {book.title} — {book.author}</p>
                            ))
                          ) : (
                            <p>No books in this section yet.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {activePage === "members" && (
              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h2>Library Members</h2>
                    <p>{members.length} registered members in your library.</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (showMemberForm) {
                        handleCancelMemberForm();
                      } else {
                        setEditingMemberId(null);
                        setMemberForm({ ...emptyMember });
                        setShowMemberForm(true);
                        setError("");
                        setSuccess("");
                      }
                    }}
                  >
                    {showMemberForm ? "Close Form" : "+ Add New Member"}
                  </button>
                </div>

                {showMemberForm && renderMemberForm()}

                <div className="advanced-search">
                  <input
                    className="search-input"
                    placeholder="Search by name, member code, phone or email..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                  <p className="search-results-count">
                    Showing <strong>{filteredMembers.length}</strong> of <strong>{members.length}</strong> members
                  </p>
                </div>

                <div className="book-list">
                  {filteredMembers.length > 0 ? (
                    filteredMembers.map(renderMember)
                  ) : (
                    <div className="empty">
                      <span>♙</span>
                      <h3>
                        {members.length === 0
                          ? "No members registered yet"
                          : "No matching members found"}
                      </h3>
                      <p>
                        {members.length === 0
                          ? "Add your first library member using the button above."
                          : "Try another name, member code, phone number or email."}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}

            {activePage === "loans" && (
              <section className="content-card empty">
                <span>⇄</span>
                <h2>Borrow & Return</h2>
                <p>
                  Book borrowing and return management will be added
                  in the next development stage.
                </p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
