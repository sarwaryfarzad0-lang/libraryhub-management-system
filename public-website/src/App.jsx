
import { useEffect, useMemo, useState } from 'react';
import './App.css';

// Local development API.
// We will configure the public server address when publishing.
const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5001/api/books';

const STORAGE_KEY = 'libraryhub_public_books';

function getSavedBooks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) return null;

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    console.error('Could not read saved books:', error);
    return null;
  }
}

function App() {
  const [books, setBooks] = useState(() => getSavedBooks() || []);
  const [hasSavedCatalogue] = useState(() => getSavedBooks() !== null);

  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('All');
  const [section, setSection] = useState('All');

  const [loading, setLoading] = useState(
    () => getSavedBooks() === null
  );

  const [error, setError] = useState('');
  const [isOnline, setIsOnline] = useState(
    () => navigator.onLine
  );
  const [lastSync, setLastSync] = useState('');

  // Download the latest catalogue from the server.
  async function loadBooks() {
    if (!navigator.onLine) {
      setIsOnline(false);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_URL, {
        method: 'GET',
        headers: {
          Accept: 'application/json'
        },
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error(
          `Server returned error ${response.status}`
        );
      }

      const data = await response.json();

      if (!Array.isArray(data.books)) {
        throw new Error('Invalid book catalogue response.');
      }

      // Update the visible catalogue.
      setBooks(data.books);

      // Save the catalogue for future offline visits.
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(data.books)
        );
      } catch (storageError) {
        console.error(
          'Could not save catalogue locally:',
          storageError
        );
      }

      setLastSync(new Date().toLocaleTimeString());
      setError('');
      setIsOnline(true);

    } catch (err) {
      console.error('Catalogue synchronization failed:', err);

      setIsOnline(navigator.onLine);

      if (!hasSavedCatalogue) {
        setError(
          'Could not connect to the library catalogue. Please check your internet connection and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  // Monitor internet connection and synchronize automatically.
  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
      loadBooks();
    }

    function handleOffline() {
      setIsOnline(false);
      setLoading(false);
      setError('');
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Load the newest catalogue when the website opens.
    loadBooks();

    // Check for updates every 60 seconds.
    const interval = setInterval(() => {
      if (navigator.onLine) {
        loadBooks();
      }
    }, 60000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  // Available languages.
  const languages = [
    'All',
    ...new Set(
      books.map(book => book.language).filter(Boolean)
    )
  ];

  // Available sections.
  const sections = [
    'All',
    ...new Set(
      books.map(book => book.section).filter(Boolean)
    )
  ];

  // Search and filter books.
  const filteredBooks = useMemo(() => {
    return books.filter(book => {
      const query = search.toLowerCase().trim();

      const matchesSearch =
        (book.title || '').toLowerCase().includes(query) ||
        (book.author || '').toLowerCase().includes(query) ||
        (book.translator || '').toLowerCase().includes(query) ||
        (book.category || '').toLowerCase().includes(query);

      const matchesLanguage =
        language === 'All' ||
        book.language === language;

      const matchesSection =
        section === 'All' ||
        book.section === section;

      return (
        matchesSearch &&
        matchesLanguage &&
        matchesSection
      );
    });
  }, [books, search, language, section]);

  return (
    <div className="website">

      {/* NAVIGATION */}
      <nav className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon">L</span>
          <span>
            Library<span className="brand-light">Hub</span>
          </span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#collection">Book Collection</a>
          <a href="#about">About</a>
        </div>

        <a href="#collection" className="nav-button">
          Explore Books
        </a>
      </nav>

      {/* CONNECTION STATUS */}
      <div
        className={`connection-status ${
          isOnline ? 'online' : 'offline'
        }`}
      >
        <span className="connection-dot"></span>

        {isOnline ? 'Online' : 'Offline Mode'}

        {!isOnline && books.length > 0 && (
          <span> — Showing saved catalogue</span>
        )}
      </div>

      <main>

        {/* HERO SECTION */}
        <section className="hero-section" id="home">
          <div className="hero-content">
            <span className="eyebrow">
              YOUR GATEWAY TO KNOWLEDGE
            </span>

            <h1>
              Discover Your Next
              <span> Great Read.</span>
            </h1>

            <p>
              Explore our growing collection of books,
              discover new authors and find knowledge
              in every page.
            </p>

            <a href="#collection" className="hero-button">
              Explore Our Collection →
            </a>

            <div className="hero-stats">
              <div>
                <strong>{books.length}</strong>
                <span>Available Books</span>
              </div>

              <div>
                <strong>{sections.length - 1}</strong>
                <span>Sections</span>
              </div>

              <div>
                <strong>{languages.length - 1}</strong>
                <span>Languages</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="book-decoration book-one">
              BOOK
            </div>

            <div className="book-decoration book-two">
              KNOWLEDGE
            </div>

            <div className="book-decoration book-three">
              READ
            </div>

            <div className="hero-circle">
              <span>📚</span>
            </div>
          </div>
        </section>

        {/* BOOK COLLECTION */}
        <section
          className="collection-section"
          id="collection"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                EXPLORE AND DISCOVER
              </span>

              <h2>Our Book Collection</h2>

              <p>
                Find the right book for your next learning journey.
              </p>
            </div>

            <div className="book-count">
              {filteredBooks.length} Books Found
            </div>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="filters">
            <div className="search-box">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search by title, author or translator..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              value={language}
              onChange={e => setLanguage(e.target.value)}
            >
              {languages.map(item => (
                <option key={item} value={item}>
                  {item === 'All'
                    ? 'All Languages'
                    : item}
                </option>
              ))}
            </select>

            <select
              value={section}
              onChange={e => setSection(e.target.value)}
            >
              {sections.map(item => (
                <option key={item} value={item}>
                  {item === 'All'
                    ? 'All Sections'
                    : item}
                </option>
              ))}
            </select>
          </div>

          {/* SYNCHRONIZATION INFORMATION */}
          {lastSync && (
            <p className="sync-information">
              Last catalogue synchronization: {lastSync}
            </p>
          )}

          {/* LOADING */}
          {loading && (
            <div className="message">
              Loading your library...
            </div>
          )}

          {/* ERROR */}
          {error && (
            <div className="message error">
              {error}

              <button onClick={loadBooks}>
                Try Again
              </button>
            </div>
          )}

          {/* EMPTY RESULTS */}
          {!loading &&
            !error &&
            filteredBooks.length === 0 && (
              <div className="message">
                No books found. Try another search.
              </div>
            )}

          {/* BOOK CARDS */}
          {!loading && (
            <div className="books-grid">
              {filteredBooks.map(book => (
                <article
                  className="book-card"
                  key={book.id}
                >
                  <div className="book-cover">
                    <span className="cover-symbol">
                      ▤
                    </span>

                    <span className="cover-label">
                      LIBRARYHUB COLLECTION
                    </span>

                    <h3>{book.title}</h3>

                    <span className="cover-bottom">
                      {book.language || 'Book'}
                    </span>
                  </div>

                  <div className="book-information">
                    <span className="book-category">
                      {book.category || 'General'}
                    </span>

                    <h3>{book.title}</h3>

                    <p>
                      <strong>Author:</strong>{' '}
                      {book.author || 'Not specified'}
                    </p>

                    {book.translator && (
                      <p>
                        <strong>Translator:</strong>{' '}
                        {book.translator}
                      </p>
                    )}

                    <div className="book-footer">
                      <span>
                        {book.section || 'General Section'}
                      </span>

                      <span>
                        {book.language || 'Unknown'}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ABOUT */}
        <section className="about-section" id="about">
          <span className="eyebrow">
            ABOUT LIBRARYHUB
          </span>

          <h2>Knowledge Has No Limits.</h2>

          <p>
            LibraryHub brings books and readers together.
            Our goal is to make discovering and exploring
            knowledge simple for everyone.
          </p>
        </section>

      </main>

      {/* FOOTER */}
      <footer>
        <div className="brand">
          <span className="brand-icon">L</span>

          <span>
            Library<span className="brand-light">Hub</span>
          </span>
        </div>

        <p>
          © 2026 LibraryHub. All rights reserved.
        </p>
      </footer>

    </div>
  );
}

export default App;
