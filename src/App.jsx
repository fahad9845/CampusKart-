import { useEffect, useMemo, useState } from 'react';
import { categories, categoryIcons, conditions } from './data';
import {
  clearLocalData,
  getSession,
  loadData,
  prepareImage,
  saveData,
  setSession,
  SESSION_KEY
} from './storage';

const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(value);

function consumeFlash() {
  try {
    const message = sessionStorage.getItem('campuskart-flash') || '';
    sessionStorage.removeItem('campuskart-flash');
    return message;
  } catch {
    return '';
  }
}

function redirect(path, message = '') {
  if (message) {
    try {
      sessionStorage.setItem('campuskart-flash', message);
    } catch {
      // Navigation still works when session storage is unavailable.
    }
  }
  window.location.assign(path);
}

function Header({ user, onLogout }) {
  return (
    <header className="site-header">
      <nav className="container nav-wrap" aria-label="Main navigation">
        <a className="brand" href="/">
          <span className="brand-mark">C<span>↗</span></span>Campus<span>Kart</span>
        </a>
        <div className="nav-links">
          <a href="/products">Explore</a>
          {user ? (
            <>
              <a href="/dashboard">My dashboard</a>
              {user.role === 'admin' && <a href="/admin">Admin</a>}
              <a href="/profile">Profile</a>
              <button type="button" className="nav-button" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <a href="/login">Log in</a>
              <a href="/register">Register</a>
            </>
          )}
          <a className="btn btn-primary" href={user ? '/products/new' : '/login'}>＋ Sell a product</a>
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div><a className="brand" href="/">Campus<span>Kart</span></a><p>Less spending. More campus living.</p></div>
        <span>Made for students. Built for second chances.</span>
        <span>© {new Date().getFullYear()} CampusKart</span>
      </div>
    </footer>
  );
}

function ProductCard({ product }) {
  return (
    <article className="product-card">
      <a className="card-image" href={`/products/${product.id}`}>
        <img src={product.image} alt={product.name} loading="lazy" />
        <span className="condition-tag">{product.condition}</span>
      </a>
      <div className="card-content">
        <span className="eyebrow">{product.category}</span>
        <h3><a href={`/products/${product.id}`}>{product.name}</a></h3>
        <div className="card-price">{money(product.price)}</div>
        <div className="card-meta">
          <span>⌖ {product.college}</span>
          <span>{new Date(product.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        </div>
      </div>
    </article>
  );
}

function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      <span aria-hidden="true">⌕</span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}

function Status({ children }) {
  return <span className="status-pill">{children}</span>;
}

function HomePage({ user, products }) {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q')?.trim() || '';
  const category = params.get('category') || '';
  const college = params.get('college')?.trim() || '';
  const min = params.get('min') || '';
  const max = params.get('max') || '';
  const sort = params.get('sort') || '';
  const minValue = min === '' ? null : Number(min);
  const maxValue = max === '' ? null : Number(max);
  const filterError = (minValue !== null && (!Number.isFinite(minValue) || minValue < 0 || minValue > 1000000))
    || (maxValue !== null && (!Number.isFinite(maxValue) || maxValue < 0 || maxValue > 1000000))
    ? 'Enter a valid price between 0 and 1,000,000.'
    : minValue !== null && maxValue !== null && minValue > maxValue
      ? 'Minimum price cannot exceed maximum price.'
      : '';
  const available = products.filter(product => product.status === 'available');
  const filtered = filterError ? [] : available.filter(product => (
    (!q || product.name.toLowerCase().includes(q.toLowerCase()))
    && (!category || product.category === category)
    && (!college || product.college.toLowerCase().includes(college.toLowerCase()))
    && (minValue === null || product.price >= minValue)
    && (maxValue === null || product.price <= maxValue)
  ));
  filtered.sort((a, b) => sort === 'low'
    ? a.price - b.price
    : sort === 'high'
      ? b.price - a.price
      : new Date(b.createdAt) - new Date(a.createdAt));
  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.max(1, Math.min(pages, Number.parseInt(params.get('page'), 10) || 1));
  const pageProducts = filtered.slice((page - 1) * pageSize, page * pageSize);
  const isFiltered = Boolean(q || category || college || min || max);
  const featured = available.filter(product => product.featured).slice(0, 4);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ q, category, college, min, max, sort })) {
    if (value) query.set(key, value);
  }
  const pageUrl = nextPage => {
    const next = new URLSearchParams(query);
    next.set('page', String(nextPage));
    return `/products?${next.toString()}#listings`;
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-kicker"><span className="live-dot" /> YOUR CAMPUS. YOUR MARKETPLACE.</span>
            <h1>Good finds.<br />Great <span>campus life.</span></h1>
            <p>From first-year books to your next favourite gadget.<br />Buy and sell pre-loved essentials, right on campus.</p>
            <form action="/products" className="hero-search" role="search">
              <span aria-hidden="true">⌕</span>
              <input aria-label="Search products" name="q" defaultValue={q} placeholder="What are you looking for?" />
              <button className="btn btn-primary">Search</button>
            </form>
            <div className="hero-perks"><span>✓ Student to student</span><span>✓ Meet on campus</span><span>✓ No platform fees</span></div>
          </div>
          <div className="hero-art">
            <div className="art-circle" />
            <img src="/images/campus-essentials.svg" alt="Illustration of books, headphones and a backpack" />
            <div className="floating-note"><span>↻</span><div><strong>New semester. Second chances.</strong><small>Good for your pocket. Better for the planet.</small></div></div>
          </div>
        </div>
      </section>

      <section className="container category-section">
        <div className="section-title"><div><span className="eyebrow">FIND YOUR NEXT ESSENTIAL</span><h2>Shop by category</h2></div><a href="/products#listings">Browse everything ↗</a></div>
        <div className="category-grid">
          {categories.map((item, index) => (
            <a key={item} className={`category-tile${category === item ? ' active' : ''}`} href={`/products?category=${encodeURIComponent(item)}#listings`}>
              <span>{categoryIcons[index]}</span><strong>{item}</strong>
            </a>
          ))}
        </div>
      </section>

      <section className="container listing-section" id="listings">
        <div className="section-title">
          <div><span className="eyebrow">FRESH FINDS AROUND YOU</span><h2>{isFiltered ? 'Find your perfect match' : 'Recently added'}</h2><p>{filtered.length} available {filtered.length === 1 ? 'listing' : 'listings'} from the campus community</p></div>
        </div>
        <form action="/products#listings" className="filter-bar">
          <div><label htmlFor="filter-q">Search</label><input id="filter-q" name="q" defaultValue={q} placeholder="Product name" /></div>
          <div><label htmlFor="category">Category</label><select id="category" name="category" defaultValue={category}><option value="">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select></div>
          <div><label htmlFor="college">Campus</label><input id="college" name="college" defaultValue={college} placeholder="College name" /></div>
          <div className="price-filter"><label htmlFor="min">Price range (₹)</label><div><input id="min" type="number" name="min" min="0" max="1000000" defaultValue={min} placeholder="Min" step="0.01" /><input aria-label="Maximum price" type="number" name="max" min="0" max="1000000" defaultValue={max} placeholder="Max" step="0.01" /></div></div>
          <div><label htmlFor="sort">Sort by</label><select name="sort" id="sort" defaultValue={sort}><option value="">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div>
          <button className="btn btn-primary">Apply</button><a className="filter-reset" href="/products#listings">Reset</a>
        </form>
        {filterError && <div className="alert alert-danger" role="alert">{filterError}</div>}
        {pageProducts.length ? (
          <>
            <div className="product-grid">{pageProducts.map(product => <ProductCard key={product.id} product={product} />)}</div>
            {pages > 1 && <nav className="pagination-row" aria-label="Product pages">{page > 1 && <a className="btn btn-outline-primary" href={pageUrl(page - 1)}>← Previous</a>}<span>Page {page} of {pages}</span>{page < pages && <a className="btn btn-outline-primary" href={pageUrl(page + 1)}>Next →</a>}</nav>}
          </>
        ) : !filterError ? (
          <EmptyState title="No finds just yet">Try another search or be the first to list something on campus.<a href={user ? '/products/new' : '/register'} className="btn btn-primary">Sell a product</a></EmptyState>
        ) : null}
      </section>

      {!isFiltered && featured.length > 0 && <section className="container listing-section"><div className="section-title"><div><span className="eyebrow">WORTH A SECOND LOOK</span><h2>Featured finds</h2></div></div><div className="product-grid">{featured.map(product => <ProductCard key={product.id} product={product} />)}</div></section>}
      <section className="container"><div className="sell-banner"><div><span className="eyebrow">PASS IT ON</span><h2>Your unused stuff.<br />Someone’s next great find.</h2><p>Make a little space. Earn a little extra. Help a fellow student.</p></div><a className="btn btn-light" href={user ? '/products/new' : '/login'}>Create your first listing ↗</a></div></section>
    </>
  );
}

function AuthPage({ register, onLogin, onRegister }) {
  const [error, setError] = useState('');
  const submit = event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const result = register ? onRegister(values) : onLogin(values);
    if (result.error) setError(result.error);
    else redirect(result.path, result.message);
  };

  return (
    <div className="container auth-layout">
      <aside><span className="eyebrow">THE SMARTER WAY TO CAMPUS</span><h1>Small prices.<br />Big possibilities.</h1><p>Your next chapter starts with your campus community.</p><img src="/images/campus-essentials.svg" alt="Student essentials" /></aside>
      <section className="panel">
        <span className="eyebrow">CAMPUSKART COMMUNITY</span>
        <h2>{register ? 'Join your campus community' : 'Welcome back'}</h2>
        <p className="muted">{register ? 'Create an account to start buying and selling.' : 'Log in to find your next campus essential.'}</p>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <form className="stack-form" onSubmit={submit}>
          {register && <><label>Full name<input name="name" required minLength="2" maxLength="80" autoComplete="name" placeholder="Your full name" /></label><label>College name<input name="college" required minLength="2" maxLength="120" placeholder="e.g. RV College of Engineering" /></label></>}
          <label>Email address<input name="email" type="email" required maxLength="254" autoComplete="email" placeholder="you@college.edu" /></label>
          <label>Password<input name="password" type="password" required minLength="8" maxLength="72" autoComplete={register ? 'new-password' : 'current-password'} placeholder="At least 8 characters" /></label>
          <button className="btn btn-primary">{register ? 'Create account' : 'Log in'} →</button>
        </form>
        <p className="auth-switch">{register ? 'Already part of the community?' : 'New to CampusKart?'} <a href={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</a></p>
        {!register && <div className="demo-credentials"><strong>Demo accounts</strong><span>Student: demo1@campuskart.example / CampusKartDemo1!</span><span>Admin: admin@campuskart.demo / CampusKartAdmin!</span></div>}
      </section>
    </div>
  );
}

function ProductForm({ user, product, onSave }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    try {
      const file = form.elements.image.files[0];
      const image = file ? await prepareImage(file) : product?.image;
      if (!image) throw new Error('Upload a JPEG, PNG or WebP product image.');
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        price: Number(values.price),
        category: values.category,
        condition: values.condition,
        college: values.college.trim(),
        contact: values.contact.trim(),
        image
      };
      if (payload.name.length < 3 || payload.name.length > 100) throw new Error('Product name must be 3–100 characters.');
      if (payload.description.length < 10 || payload.description.length > 3000) throw new Error('Description must be 10–3,000 characters.');
      if (!Number.isFinite(payload.price) || payload.price < 1 || payload.price > 1000000 || Math.round(payload.price * 100) !== payload.price * 100) throw new Error('Enter a price from ₹1 to ₹10,00,000 with at most two decimal places.');
      if (!categories.includes(payload.category) || !conditions.includes(payload.condition)) throw new Error('Choose a valid category and condition.');
      if (!/^\+?[0-9]{10,14}$/.test(payload.contact)) throw new Error('Enter a valid contact number with 10–14 digits.');
      const result = onSave(payload);
      if (result.ok) redirect('/dashboard', result.message);
      else setError(result.error);
    } catch (validationError) {
      setError(validationError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="container page-section narrow">
      <a className="back-link" href="/dashboard">← Back to dashboard</a>
      <span className="eyebrow">PASS SOMETHING GOOD ALONG</span>
      <h1>{product ? 'Edit your listing' : 'Give it a second campus life'}</h1>
      <p className="muted">A few details are all it takes to find a new home for your essentials.</p>
      <form className="panel stack-form" onSubmit={submit}>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <label>Product name<input name="name" defaultValue={product?.name || ''} required minLength="3" maxLength="100" placeholder="e.g. Engineering Mathematics textbook" /></label>
        <label>Description<textarea name="description" rows="5" defaultValue={product?.description || ''} required minLength="10" maxLength="3000" placeholder="Tell students about the item, its age and any signs of use." /></label>
        <div className="form-grid">
          <label>Price (₹)<input type="number" name="price" min="1" max="1000000" step="0.01" defaultValue={product?.price || ''} required /></label>
          <label>Category<select name="category" defaultValue={product?.category || ''} required><option value="">Choose a category</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
          <label>Condition<select name="condition" defaultValue={product?.condition || 'Good'} required>{conditions.map(item => <option key={item}>{item}</option>)}</select></label>
          <label>College name<input name="college" defaultValue={product?.college || user.college} required minLength="2" maxLength="120" /></label>
        </div>
        <label>Contact number<input name="contact" type="tel" defaultValue={product?.contact || ''} required pattern="\+?[0-9]{10,14}" placeholder="10–14 digits, optional + prefix" /><small>Only shown to buyers whose purchase requests you accept.</small></label>
        <label>Product image<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!product} /><small>JPEG, PNG or WebP · maximum 5 MB. Images are resized and stored in this browser.</small></label>
        {product && <img className="upload-preview" src={product.image} alt="Current product" />}
        <div className="form-actions"><button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : product ? 'Save changes →' : 'Publish listing →'}</button><a className="btn btn-outline-secondary" href="/dashboard">Cancel</a></div>
      </form>
    </section>
  );
}

function ProfilePage({ user, onSave }) {
  const [error, setError] = useState('');
  const submit = event => {
    event.preventDefault();
    const result = onSave(Object.fromEntries(new FormData(event.currentTarget)));
    if (result.ok) redirect('/dashboard', 'Your profile was updated.');
    else setError(result.error);
  };

  return (
    <section className="container page-section narrow">
      <a className="back-link" href="/dashboard">← Back to dashboard</a>
      <span className="eyebrow">YOUR CAMPUS PROFILE</span><h1>Edit your profile</h1>
      <form className="panel stack-form" onSubmit={submit}>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <label>Full name<input name="name" defaultValue={user.name} required minLength="2" maxLength="80" /></label>
        <label>Email address<input name="email" type="email" defaultValue={user.email} required maxLength="254" /></label>
        <label>College name<input name="college" defaultValue={user.college} required minLength="2" maxLength="120" /></label>
        <div className="form-actions"><button className="btn btn-primary">Save profile</button><a className="btn btn-outline-secondary" href="/dashboard">Cancel</a></div>
      </form>
    </section>
  );
}

function Dashboard({ user, data, onDelete, onSold, onRespond }) {
  const listings = data.products.filter(product => product.sellerId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const received = data.requests.filter(request => request.sellerId === user.id);
  const sent = data.requests.filter(request => request.buyerId === user.id);
  const available = listings.filter(product => product.status === 'available').length;
  const sold = listings.length - available;
  const pending = received.filter(request => request.status === 'pending').length;

  return (
    <section className="container page-section">
      <div className="section-title"><div><span className="eyebrow">HELLO, {user.name.toUpperCase()}</span><h1>Your campus corner</h1><p>{user.email} · {user.college}</p></div><div className="dashboard-actions"><a className="btn btn-outline-primary" href="/profile">Edit profile</a><a className="btn btn-primary" href="/products/new">＋ Add a listing</a></div></div>
      <div className="stats-grid"><div><span>My listings</span><strong>{listings.length}</strong></div><div><span>Available</span><strong>{available}</strong></div><div><span>Sold</span><strong>{sold}</strong></div><div><span>Pending requests</span><strong>{pending}</strong></div></div>
      <h2>My listed products</h2>
      {listings.length === 0 ? <EmptyState title="Your first listing starts here">Books gathering dust? A calculator you no longer need?<a href="/products/new" className="btn btn-primary">List something</a></EmptyState> : (
        <div className="table-responsive panel table-panel"><table className="table"><thead><tr><th>Product</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {listings.map(product => <tr key={product.id}><td><a className="table-product" href={`/products/${product.id}`}><img src={product.image} alt="" />{product.name}</a></td><td>{money(product.price)}</td><td><Status>{product.status}</Status></td><td><div className="table-actions"><a className="btn btn-sm btn-outline-primary" href={`/products/${product.id}/edit`}>Edit</a>{product.status === 'available' && <button className="btn btn-sm btn-outline-success" onClick={() => onSold(product.id)}>Mark sold</button>}<button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(product.id)}>Delete</button></div></td></tr>)}
        </tbody></table></div>
      )}
      <div className="request-columns">
        <section><h2>Received requests</h2>{received.length === 0 && <div className="panel muted">Purchase requests from other students will appear here.</div>}
          {received.map(request => {
            const product = data.products.find(item => item.id === request.productId);
            const buyer = data.users.find(item => item.id === request.buyerId);
            return <article className="panel request-card" key={request.id}><h3>{product?.name || 'Removed listing'}</h3><p>{buyer?.name || 'Former student'} · {buyer?.college || ''}</p><Status>{request.status}</Status>{request.status === 'pending' && product?.status === 'available' && buyer?.active && <div className="table-actions mt-3"><button className="btn btn-sm btn-primary" onClick={() => onRespond(request.id, 'accepted')}>Accept</button><button className="btn btn-sm btn-outline-secondary" onClick={() => onRespond(request.id, 'rejected')}>Reject</button></div>}</article>;
          })}
        </section>
        <section><h2>Sent requests</h2>{sent.length === 0 && <div className="panel muted">Found something you like? Send a request from its listing.</div>}
          {sent.map(request => {
            const product = data.products.find(item => item.id === request.productId);
            const seller = data.users.find(item => item.id === request.sellerId);
            return <article className="panel request-card" key={request.id}><h3>{product?.name || 'Removed listing'}</h3><p>Seller: {seller?.name || 'Former student'}</p><Status>{request.status}</Status>{product && seller?.active && <a className="request-link" href={`/products/${product.id}`}>{request.status === 'accepted' ? 'View seller contact' : 'View product'} →</a>}</article>;
          })}
        </section>
      </div>
    </section>
  );
}

function ProductPage({ product, seller, user, request, onRequest }) {
  if (!product || !seller?.active) return <NotFound />;
  const owner = user?.id === seller.id;
  const canSeeContact = owner || request?.status === 'accepted';
  return (
    <section className="container page-section">
      <a className="back-link" href="/products">← Back to all finds</a>
      <div className="detail-grid">
        <div className="detail-image"><img src={product.image} alt={product.name} /></div>
        <div><span className="eyebrow">{product.category}</span><h1>{product.name}</h1>
          <div className="detail-tags"><span className="badge text-bg-light">{product.condition}</span><span className={`badge ${product.status === 'sold' ? 'text-bg-secondary' : 'text-bg-success'}`}>{product.status}</span></div>
          <div className="detail-price">{money(product.price)}</div><p className="description">{product.description}</p>
          <div className="seller-box"><span className="avatar">{seller.name[0]}</span><div><strong>{seller.name}</strong><p>{product.college}</p></div></div>
          {owner ? <a className="btn btn-primary" href={`/products/${product.id}/edit`}>Edit your listing</a>
            : canSeeContact ? <div className="alert alert-success"><strong>Request accepted!</strong><p>Arrange your campus meetup with the seller.</p><a className="btn btn-success" href={`tel:${product.contact}`}>Call {product.contact}</a></div>
              : request ? <div className="alert alert-info">Your purchase request is <strong>{request.status}</strong>.{request.status === 'pending' && ' The seller’s phone number will appear here after acceptance.'}</div>
                : product.status === 'sold' ? <div className="alert alert-secondary">This item has found a new home.</div>
                  : user ? <button className="btn btn-primary btn-lg w-100" onClick={() => onRequest(product)}>Send purchase request →</button>
                    : <a className="btn btn-primary btn-lg w-100" href="/login">Log in to request this item</a>}
          <div className="meetup-note"><strong>Made for campus meetups</strong><p>Meet in a public place, check the item, and pay the seller directly. CampusKart does not collect payments.</p></div>
        </div>
      </div>
    </section>
  );
}

function AdminPage({ data, onToggle, onRemove, onReset }) {
  const students = data.users.filter(user => user.role === 'student').sort((a, b) => a.name.localeCompare(b.name));
  const products = [...data.products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const available = products.filter(product => product.status === 'available').length;
  const sold = products.length - available;
  return (
    <section className="container page-section">
      <span className="eyebrow">ADMINISTRATION</span><h1>Campus overview</h1><p className="muted">Keep your student marketplace welcoming and useful.</p>
      <div className="stats-grid"><div><span>Registered students</span><strong>{students.length}</strong></div><div><span>Total products</span><strong>{products.length}</strong></div><div><span>Available products</span><strong>{available}</strong></div><div><span>Sold products</span><strong>{sold}</strong></div></div>
      <h2>Manage students</h2><p className="muted">Disabling an account prevents access and hides its listings. You can enable it again.</p>
      <div className="panel table-panel table-responsive"><table className="table"><thead><tr><th>Student</th><th>Email</th><th>College</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {students.map(student => <tr key={student.id}><td>{student.name}</td><td>{student.email}</td><td>{student.college}</td><td>{student.active ? 'Active' : 'Disabled'}</td><td><button className="btn btn-sm btn-outline-primary" onClick={() => onToggle(student.id)}>{student.active ? 'Disable' : 'Enable'}</button></td></tr>)}
        {students.length === 0 && <tr><td colSpan="5">No students have registered yet.</td></tr>}
      </tbody></table></div>
      <h2>Manage listings</h2><div className="panel table-panel table-responsive"><table className="table"><thead><tr><th>Product</th><th>Seller</th><th>Price</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {products.map(product => <tr key={product.id}><td><a href={`/products/${product.id}`}>{product.name}</a></td><td>{data.users.find(user => user.id === product.sellerId)?.name || 'Former student'}</td><td>{money(product.price)}</td><td>{product.status}</td><td><button className="btn btn-sm btn-outline-danger" onClick={() => onRemove(product.id)}>Remove</button></td></tr>)}
        {products.length === 0 && <tr><td colSpan="5">No product listings yet.</td></tr>}
      </tbody></table></div>
      <div className="demo-reset-panel"><div><strong>Reset demo data</strong><p>Restore the sample students and listings in this browser.</p></div><button className="btn btn-outline-danger" onClick={onReset}>Reset local data</button></div>
    </section>
  );
}

function NotFound() {
  return <section className="container page-section"><div className="empty-state"><span>↗</span><h1>Page not found</h1><p>The page or listing you are looking for does not exist.</p><a href="/" className="btn btn-primary">Back to marketplace</a></div></section>;
}

function StorageError({ message }) {
  const reset = () => {
    try {
      clearLocalData();
      window.location.assign('/');
    } catch (error) {
      window.alert(`Browser storage is unavailable: ${error.message}`);
    }
  };
  return <main className="container page-section"><div className="empty-state"><h1>CampusKart could not load</h1><p>{message}</p><p>Enable browser LocalStorage, then reload. Resetting removes only CampusKart demo data from this browser.</p><button className="btn btn-primary" onClick={reset}>Reset CampusKart data</button></div></main>;
}

export default function App() {
  const [initial] = useState(() => {
    try {
      return { data: loadData(), error: '' };
    } catch (error) {
      return { data: null, error: error.message };
    }
  });
  const [data, setData] = useState(initial.data);
  const [sessionId, setSessionId] = useState(() => {
    try {
      return getSession();
    } catch {
      return null;
    }
  });
  const [flash, setFlash] = useState(consumeFlash);
  const user = useMemo(() => data?.users.find(item => item.id === sessionId && item.active) || null, [data, sessionId]);
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const productId = path.match(/^\/products\/([^/]+)(?:\/edit)?$/)?.[1];
  const product = productId ? data?.products.find(item => item.id === productId) : null;
  const request = user && product ? data?.requests.find(item => item.productId === product.id && item.buyerId === user.id) : null;

  useEffect(() => {
    document.title = `${path === '/' ? 'Good finds. Great campus life.' : path.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'CampusKart'} · CampusKart`;
  }, [path]);

  useEffect(() => {
    if (sessionId && !user) {
      try {
        window.localStorage.removeItem(SESSION_KEY);
      } catch {
        // Inactive accounts remain unauthenticated even if storage cleanup is unavailable.
      }
      setSessionId(null);
    }
  }, [sessionId, user]);

  useEffect(() => {
    if (data && !user && ['/dashboard', '/admin', '/profile', '/products/new'].includes(path)) {
      redirect('/login', 'Please log in to continue.');
    }
  }, [data, path, user]);

  function commit(update) {
    try {
      const next = update(data);
      saveData(next);
      setData(next);
      return true;
    } catch (error) {
      setFlash(error.message);
      return false;
    }
  }

  function login(values) {
    const email = String(values.email || '').trim().toLowerCase();
    const match = data.users.find(item => item.email.toLowerCase() === email && item.password === values.password);
    if (!match || !match.active) return { error: 'Email or password is incorrect, or this account is disabled.' };
    try {
      setSession(match.id);
    } catch (error) {
      return { error: `Could not save your demo login in this browser: ${error.message}` };
    }
    return { path: match.role === 'admin' ? '/admin' : '/dashboard', message: `Welcome back, ${match.name}.` };
  }

  function register(values) {
    const name = String(values.name || '').trim();
    const email = String(values.email || '').trim().toLowerCase();
    const college = String(values.college || '').trim();
    const password = String(values.password || '');
    if (name.length < 2 || name.length > 80 || college.length < 2 || college.length > 120 || password.length < 8 || new TextEncoder().encode(password).length > 72) {
      return { error: 'Check the name, college and password requirements, then try again.' };
    }
    if (data.users.some(item => item.email.toLowerCase() === email)) return { error: 'This email is already registered. Please log in.' };
    const newUser = { id: crypto.randomUUID(), name, email, college, password, role: 'student', active: true };
    if (!commit(current => ({ ...current, users: [...current.users, newUser] }))) return { error: 'Your account could not be saved in browser storage.' };
    try {
      setSession(newUser.id);
    } catch (error) {
      return { error: `Account created, but the login could not be saved: ${error.message}` };
    }
    return { path: '/dashboard', message: 'Your CampusKart account is ready.' };
  }

  function saveProduct(values, existing) {
    const id = existing?.id || crypto.randomUUID();
    const saved = commit(current => {
      const products = existing
        ? current.products.map(item => item.id === id ? { ...item, ...values } : item)
        : [...current.products, { ...values, id, sellerId: user.id, status: 'available', featured: false, createdAt: new Date().toISOString() }];
      return { ...current, products };
    });
    return saved
      ? { ok: true, message: existing ? 'Listing updated.' : 'Your listing is live!' }
      : { ok: false, error: 'The listing could not be saved. Remove a large image or reset browser data and try again.' };
  }

  function saveProfile(values) {
    const name = String(values.name || '').trim();
    const email = String(values.email || '').trim().toLowerCase();
    const college = String(values.college || '').trim();
    if (name.length < 2 || name.length > 80 || college.length < 2 || college.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Enter a valid name, email address and college.' };
    }
    if (data.users.some(item => item.id !== user.id && item.email.toLowerCase() === email)) return { ok: false, error: 'That email is already used by another account.' };
    return commit(current => ({ ...current, users: current.users.map(item => item.id === user.id ? { ...item, name, email, college } : item) }))
      ? { ok: true }
      : { ok: false, error: 'Your profile could not be saved in browser storage.' };
  }

  function sendRequest(listing) {
    if (!user || listing.status !== 'available' || listing.sellerId === user.id) {
      setFlash('You cannot request this product.');
      return;
    }
    if (data.requests.some(item => item.productId === listing.id && item.buyerId === user.id)) {
      setFlash('You have already requested this product.');
      return;
    }
    const requestData = { id: crypto.randomUUID(), productId: listing.id, sellerId: listing.sellerId, buyerId: user.id, status: 'pending', createdAt: new Date().toISOString() };
    if (commit(current => ({ ...current, requests: [...current.requests, requestData] }))) redirect(`/products/${listing.id}`, 'Request sent! The seller can accept it from their dashboard.');
  }

  function respondToRequest(id, status) {
    if (!['accepted', 'rejected'].includes(status)) return;
    if (commit(current => ({ ...current, requests: current.requests.map(item => item.id === id && item.status === 'pending' ? { ...item, status } : item) }))) {
      setFlash(status === 'accepted' ? 'Request accepted.' : 'Request rejected.');
    }
  }

  function deleteProduct(id) {
    if (!window.confirm('Delete this listing and its purchase requests?')) return;
    commit(current => ({
      ...current,
      products: current.products.filter(item => item.id !== id),
      requests: current.requests.filter(item => item.productId !== id)
    }));
  }

  function markSold(id) {
    if (commit(current => ({
      ...current,
      products: current.products.map(item => item.id === id ? { ...item, status: 'sold' } : item),
      requests: current.requests.map(item => item.productId === id && item.status === 'pending' ? { ...item, status: 'rejected' } : item)
    }))) setFlash('Marked as sold. Pending requests were closed.');
  }

  function toggleStudent(id) {
    const student = data.users.find(item => item.id === id && item.role === 'student');
    if (!student || !window.confirm(`${student.active ? 'Disable' : 'Enable'} ${student.name}?`)) return;
    if (commit(current => ({
      ...current,
      users: current.users.map(item => item.id === id ? { ...item, active: !item.active } : item)
    }))) setFlash(student.active ? 'Student account disabled.' : 'Student account enabled.');
  }

  function resetDemo() {
    if (!window.confirm('Reset all CampusKart data in this browser to the original demo students and listings?')) return;
    try {
      clearLocalData();
      window.location.assign('/');
    } catch (error) {
      setFlash(`Could not reset browser data: ${error.message}`);
    }
  }

  function logout() {
    try {
      window.localStorage.removeItem(SESSION_KEY);
      redirect('/', 'You have been logged out.');
    } catch (error) {
      setFlash(`Could not clear this browser session: ${error.message}`);
    }
  }

  if (!data) return <StorageError message={initial.error} />;

  const activeUsers = data.users.filter(item => item.active);
  const visibleProducts = data.products.filter(item => activeUsers.some(activeUser => activeUser.id === item.sellerId));
  let page;
  if (path === '/' || path === '/products') page = <HomePage user={user} products={visibleProducts} />;
  else if (path === '/login') page = <AuthPage onLogin={login} />;
  else if (path === '/register') page = <AuthPage register onRegister={register} />;
  else if (path === '/dashboard') page = user ? <Dashboard user={user} data={data} onDelete={deleteProduct} onSold={markSold} onRespond={respondToRequest} /> : <NotFound />;
  else if (path === '/profile') page = user ? <ProfilePage user={user} onSave={saveProfile} /> : <NotFound />;
  else if (path === '/admin') page = user?.role === 'admin' ? <AdminPage data={data} onToggle={toggleStudent} onRemove={deleteProduct} onReset={resetDemo} /> : <NotFound />;
  else if (path === '/products/new') page = user ? <ProductForm user={user} onSave={values => saveProduct(values)} /> : <AuthPage onLogin={login} />;
  else if (productId && path === `/products/${productId}/edit`) {
    const ownedProduct = data.products.find(item => item.id === productId && item.sellerId === user?.id);
    page = user && ownedProduct ? <ProductForm user={user} product={ownedProduct} onSave={values => saveProduct(values, ownedProduct)} /> : <NotFound />;
  } else if (productId && path === `/products/${productId}`) {
    const detailProduct = data.products.find(item => item.id === productId);
    const seller = data.users.find(item => item.id === detailProduct?.sellerId);
    const ownRequest = user && detailProduct ? data.requests.find(item => item.productId === detailProduct.id && item.buyerId === user.id) : null;
    page = <ProductPage product={detailProduct} seller={seller} user={user} request={ownRequest} onRequest={sendRequest} />;
  } else page = <NotFound />;

  return (
    <>
      <Header user={user} onLogout={logout} />
      {flash && <div className="container pt-3"><div className="alert alert-info alert-dismissible" role="status">{flash}<button className="btn-close" aria-label="Dismiss" onClick={() => setFlash('')} /></div></div>}
      <main>{page}</main>
      <Footer />
    </>
  );
}
