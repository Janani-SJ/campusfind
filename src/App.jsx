import { useEffect, useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:5000/api/items';
const AUTH_URL = 'http://localhost:5000/api/auth';

const emptyForm = {
  itemName: '',
  description: '',
  category: 'Other',
  type: 'Lost',
  location: '',
  contact: ''
};

function App() {
  // Authentication states
  const [token, setToken] = useState(
    () => localStorage.getItem('campusfind_token') || ''
  );

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('campusfind_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [authMessage, setAuthMessage] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard states
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Login and Signup
  async function handleAuthSubmit(event) {
    event.preventDefault();
    setAuthMessage('');
    setAuthLoading(true);

    try {
      const endpoint =
        authMode === 'login' ? '/login' : '/signup';

      const response = await fetch(`${AUTH_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(authForm)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      if (authMode === 'signup') {
        setAuthMessage('Account created! Please login now.');
        setAuthMode('login');
        setAuthForm({
          name: '',
          email: authForm.email,
          password: ''
        });
      } else {
        localStorage.setItem('campusfind_token', data.token);
        localStorage.setItem(
          'campusfind_user',
          JSON.stringify(data.user)
        );

        setToken(data.token);
        setUser(data.user);
        setAuthMessage('');
      }
    } catch (error) {
      setAuthMessage(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  function handleAuthChange(event) {
    setAuthForm({
      ...authForm,
      [event.target.name]: event.target.value
    });
  }

  function handleLogout() {
    localStorage.removeItem('campusfind_token');
    localStorage.removeItem('campusfind_user');

    setToken('');
    setUser(null);
    setAuthForm({
      name: '',
      email: '',
      password: ''
    });
    setAuthMessage('');
    setMessage('');
  }

  // Fetch items
  async function fetchItems() {
    try {
      const response = await fetch(API_URL, {
  headers: {
    Authorization: `Bearer ${token}`
  }
});

      if (!response.ok) {
        throw new Error('Could not load items');
      }

      const data = await response.json();
      setItems(data);
    } catch (error) {
      setMessage('Could not load items. Check if backend is running.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      setLoading(true);
      fetchItems();
    } else {
      setLoading(false);
    }
  }, [token]);

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  function handleEdit(item) {
    setEditingId(item._id);

    setForm({
      itemName: item.itemName,
      description: item.description,
      category: item.category || 'Other',
      type: item.type,
      location: item.location,
      contact: item.contact
    });

    setMessage('Edit the details in the form above.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setSaving(true);

    try {
      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`
},
          body: JSON.stringify(form)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not save item');
      }

      setMessage(
        editingId
          ? 'Item updated successfully!'
          : 'Item reported successfully!'
      );

      setForm({ ...emptyForm });
      setEditingId(null);
      await fetchItems();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this item report?'
    );

    if (!confirmed) return;

    setMessage('');

    try {
     const response = await fetch(`${API_URL}/${id}`, {
  method: 'DELETE',
  headers: {
    Authorization: `Bearer ${token}`
  }
});

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete item');
      }

      if (editingId === id) {
        cancelEdit();
      }

      setMessage('Item deleted successfully!');
      await fetchItems();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const filteredItems = items.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      (item.itemName || '').toLowerCase().includes(query) ||
      (item.location || '').toLowerCase().includes(query) ||
      (item.category || '').toLowerCase().includes(query);

    const matchesType =
      filterType === 'All' || item.type === filterType;

    return matchesSearch && matchesType;
  });

  // Login / Signup page
  if (!token) {
    return (
      <main className="auth-container">
        <div className="auth-card">
          <p className="eyebrow">CAMPUS COMMUNITY</p>
          <h1>CampusFind</h1>
          <p className="auth-subtitle">
            Lost something? Found something?
            Let's help reunite it with its owner.
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === 'login' ? 'active-tab' : ''}
              onClick={() => {
                setAuthMode('login');
                setAuthMessage('');
              }}
            >
              Login
            </button>

            <button
              type="button"
              className={authMode === 'signup' ? 'active-tab' : ''}
              onClick={() => {
                setAuthMode('signup');
                setAuthMessage('');
              }}
            >
              Sign Up
            </button>
          </div>

          <h2>
            {authMode === 'login' ? 'Welcome Back!' : 'Create Account'}
          </h2>

          <form onSubmit={handleAuthSubmit}>
            {authMode === 'signup' && (
              <label>
                Full Name
                <input
                  type="text"
                  name="name"
                  value={authForm.name}
                  onChange={handleAuthChange}
                  placeholder="Enter your name"
                  required
                />
              </label>
            )}

            <label>
              Email
              <input
                type="email"
                name="email"
                value={authForm.email}
                onChange={handleAuthChange}
                placeholder="Enter your email"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                name="password"
                value={authForm.password}
                onChange={handleAuthChange}
                placeholder="Enter your password"
                minLength={8}
                required
              />
            </label>

            <button type="submit" disabled={authLoading}>
              {authLoading
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Login'
                  : 'Create Account'}
            </button>
          </form>

          {authMessage && (
            <p className="auth-message" role="status">
              {authMessage}
            </p>
          )}

          <p className="auth-footer">
            CampusFind - Your Campus Lost & Found Portal
          </p>
        </div>
      </main>
    );
  }

  // CampusFind dashboard
  return (
    <main className="container">
      <header className="hero">
        <p className="eyebrow">CAMPUS COMMUNITY</p>
        <h1>CampusFind</h1>
        <p>
          Lost something? Found something?
          Help reunite items with their owners.
        </p>

        <div className="welcome-bar">
          <span>Welcome, {user?.name || 'User'}!</span>
          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <section className="form-section">
        <h2>{editingId ? 'Edit Item Report' : 'Report an Item'}</h2>

        <form onSubmit={handleSubmit}>
          <label>
            Item name
            <input
              name="itemName"
              value={form.itemName}
              onChange={handleChange}
              placeholder="e.g. Black Water Bottle"
              required
            />
          </label>

          <label>
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the item"
              required
            />
          </label>

          <label>
            Category
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              <option>Other</option>
              <option>Electronics</option>
              <option>Books</option>
              <option>Accessories</option>
              <option>Bottle</option>
              <option>ID Card</option>
              <option>Keys</option>
            </select>
          </label>

          <label>
            Report type
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
            >
              <option value="Lost">Lost</option>
              <option value="Found">Found</option>
            </select>
          </label>

          <label>
            Location
            <input
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="Where was it lost or found?"
              required
            />
          </label>

          <label>
            Contact
            <input
              name="contact"
              value={form.contact}
              onChange={handleChange}
              placeholder="Email or phone number"
              required
            />
          </label>

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Report'
                  : 'Submit Report'}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel-button"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && <p role="status">{message}</p>}
      </section>

      <section className="items-section">
        <h2>Recently Reported Items</h2>

        <div className="search-filter">
          <input
            type="text"
            placeholder="Search by item, location or category..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={filterType}
            onChange={(event) => setFilterType(event.target.value)}
          >
            <option value="All">All Items</option>
            <option value="Lost">Lost Items</option>
            <option value="Found">Found Items</option>
          </select>
        </div>

        {loading ? (
          <p>Loading items...</p>
        ) : filteredItems.length === 0 ? (
          <p>No matching items found.</p>
        ) : (
          <div className="items-grid">
            {filteredItems.map((item) => (
              <article className="item-card" key={item._id}>
                <span className={`item-type ${item.type.toLowerCase()}`}>
                  {item.type}
                </span>

                <h3>{item.itemName}</h3>
                <p>{item.description}</p>
                <p><strong>Category:</strong> {item.category}</p>
                <p><strong>Location:</strong> {item.location}</p>
                <p><strong>Contact:</strong> {item.contact}</p>

                <small>
                  {new Date(item.createdAt).toLocaleString()}
                </small>

                {String(item.userId) === String(user?._id || user?.id) && (
                  <div className="item-actions">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => handleDelete(item._id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
