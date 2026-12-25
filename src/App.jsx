
import { useEffect, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, CalendarDays,
  Camera, CheckCircle2, ClipboardList, HeartPulse,
  LogOut, Plus, ShieldCheck, Stethoscope,
  UserRound, X, Trash2
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const data = response.status === 204
    ? null
    : await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data?.message || data?.error || 'Something went wrong. Please try again.'
    );
  }

  return data;
}

const dateToday = () => new Date().toISOString().slice(0, 10);

export default function App() {
  const [page, setPage] = useState('home');
  const [role, setRole] = useState('PATIENT');
  const [mode, setMode] = useState('login');

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('wound-user') || 'null');
    } catch {
      return null;
    }
  });

  const [records, setRecords] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    specialty: ''
  });

  const [entry, setEntry] = useState({
    woundLocation: '',
    updateDate: dateToday(),
    notes: ''
  });

  const [photo, setPhoto] = useState(null);

  const flash = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  };

  const updateForm = (key, value) =>
    setForm(old => ({ ...old, [key]: value }));

  const updateEntry = (key, value) =>
    setEntry(old => ({ ...old, [key]: value }));

  async function loadRecords(current = user) {
    if (!current) return;

    try {
      const path = current.role === 'DOCTOR'
        ? '/wounds/doctor'
        : '/wounds/my';

      const data = await request(path, {
        headers: {
          'X-User-Id': current.id
        }
      });

      setRecords(Array.isArray(data) ? data : []);
    } catch (e) {
      flash(e.message);
    }
  }

  useEffect(() => {
    if (user) {
      setPage('dashboard');
      loadRecords(user);
    }
  }, []);

  async function authenticate(e) {
    e.preventDefault();
    setBusy(true);

    try {
      const path = mode === 'register'
        ? '/auth/register'
        : '/auth/login';

      const payload = mode === 'register'
        ? {
            fullName: form.name,
            email: form.email,
            password: form.password,
            role: role,
            specialty: form.specialty
          }
        : {
            email: form.email,
            password: form.password,
            role: role
          };

      const result = await request(path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const account = {
        id: result.id,
        name: result.fullName,
        email: result.email,
        role: result.role
      };

      sessionStorage.setItem('wound-user', JSON.stringify(account));

      setUser(account);
      setPage('dashboard');

      setForm({
        name: '',
        email: '',
        password: '',
        specialty: ''
      });

      flash(
        mode === 'register'
          ? 'Your account has been created.'
          : 'Welcome back.'
      );

      await loadRecords(account);

    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveWound(e) {
    e.preventDefault();
    setBusy(true);

    try {
      const body = new FormData();

      body.append('woundLocation', entry.woundLocation);
      body.append('updateDate', entry.updateDate);
      body.append('notes', entry.notes);

      if (photo) {
        body.append('photo', photo);
      }

      await request('/wounds', {
        method: 'POST',
        headers: {
          'X-User-Id': user.id
        },
        body
      });

      setEntry({
        woundLocation: '',
        updateDate: dateToday(),
        notes: ''
      });

      setPhoto(null);
      setPage('dashboard');

      await loadRecords(user);

      flash('Wound update saved successfully.');

    } catch (e) {
      flash(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function respond(id, responseText) {
    try {
      await request(`/wounds/${id}/response`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': user.id
        },
        body: JSON.stringify({
          response: responseText
        })
      });

      await loadRecords(user);
      flash('Doctor response saved.');

    } catch (e) {
      flash(e.message);
    }
  }

  // DELETE A WOUND RECORD
  async function deleteWound(id, woundLocation) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the wound record "${woundLocation}"? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await request(`/wounds/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Id': user.id
        }
      });

      await loadRecords(user);
      flash('Wound record deleted successfully.');

    } catch (e) {
      flash(e.message);
    }
  }

  function logout() {
    sessionStorage.removeItem('wound-user');
    setUser(null);
    setRecords([]);
    setPage('home');
  }

  const startAuth = (selectedRole, selectedMode) => {
    setRole(selectedRole);
    setMode(selectedMode);

    setForm({
      name: '',
      email: '',
      password: '',
      specialty: ''
    });

    setPage('auth');
  };

  return (
    <div className="app">

      <header className="header">
        <button
          className="brand"
          onClick={() => setPage('home')}
          aria-label="Wound Healing home"
        >
          <span className="brand-mark">
            <HeartPulse size={25} />
          </span>

          <span>
            <strong>Wound Healing</strong>
            <small>Progress Tracker</small>
          </span>
        </button>

        <nav>
          <button onClick={() => setPage('home')}>Home</button>
          <a href="#about" onClick={() => setPage('home')}>About</a>
          <a href="#features" onClick={() => setPage('home')}>Features</a>

          {user ? (
            <button onClick={logout}>
              <LogOut size={16} /> Log out
            </button>
          ) : (
            <button onClick={() => startAuth('PATIENT', 'login')}>
              <UserRound size={16} /> Login
            </button>
          )}
        </nav>
      </header>

      {notice && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {notice}
          <button onClick={() => setNotice('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {page === 'home' && (
        <main>
          <section className="hero">
            <div className="hero-icon">
              <HeartPulse size={48} strokeWidth={1.6} />
            </div>

            <p className="eyebrow">PATIENT & DOCTOR CARE PORTAL</p>

            <h1>
              Wound Healing<br />
              <span>Progress Tracker</span>
            </h1>

            <p className="hero-copy">
              A simple way to record wound updates, follow progress over time
              and stay connected with your care team.
            </p>

            <div className="hero-actions">
              <button
                className="primary"
                onClick={() => setPage('choose')}
              >
                Get Started <ArrowRight size={18} />
              </button>

              <a className="secondary" href="#about">
                Learn More
              </a>
            </div>

            <p className="tagline">
              Track <i>•</i> Monitor <i>•</i> Heal Better
            </p>
          </section>

          <section className="intro" id="about">
            <p className="eyebrow">ABOUT THE PORTAL</p>
            <h2>Care progress, clearly recorded.</h2>
            <p>
              Patients can maintain a dated wound-care journal, while doctors
              can review submitted updates and share follow-up observations.
            </p>
          </section>

          <section className="features" id="features">
            <article>
              <Camera />
              <h3>Progress updates</h3>
              <p>Add dated notes and photos to your wound-care journal.</p>
            </article>

            <article>
              <Activity />
              <h3>Healing timeline</h3>
              <p>Keep previous updates together to review changes over time.</p>
            </article>

            <article>
              <Stethoscope />
              <h3>Doctor review</h3>
              <p>Doctors can review patient entries and share feedback.</p>
            </article>
          </section>

          <footer>
            Wound Healing Progress Tracker
            <span>•</span>
            Better care through clear records.
          </footer>
        </main>
      )}

      {page === 'choose' && (
        <main className="narrow">
          <button className="back" onClick={() => setPage('home')}>
            <ArrowLeft size={16} /> Back
          </button>

          <p className="eyebrow">WELCOME</p>
          <h2>Choose your account</h2>
          <p className="muted">Continue as a patient or a doctor.</p>

          <div className="role-grid">
            <article className="role-card">
              <UserRound />
              <h3>Patient</h3>
              <p>Record wound updates and view doctor feedback.</p>

              <button
                className="primary"
                onClick={() => startAuth('PATIENT', 'login')}
              >
                Patient login <ArrowRight size={16} />
              </button>

              <button
                className="text-button"
                onClick={() => startAuth('PATIENT', 'register')}
              >
                Create patient account
              </button>
            </article>

            <article className="role-card">
              <Stethoscope />
              <h3>Doctor</h3>
              <p>Review patient updates and provide follow-up feedback.</p>

              <button
                className="primary"
                onClick={() => startAuth('DOCTOR', 'login')}
              >
                Doctor login <ArrowRight size={16} />
              </button>

              <button
                className="text-button"
                onClick={() => startAuth('DOCTOR', 'register')}
              >
                Doctor registration
              </button>
            </article>
          </div>
        </main>
      )}

      {page === 'auth' && (
        <main className="narrow">
          <button className="back" onClick={() => setPage('choose')}>
            <ArrowLeft size={16} /> Back
          </button>

          <section className="form-card">
            <div className="form-symbol">
              {role === 'DOCTOR' ? <Stethoscope /> : <UserRound />}
            </div>

            <p className="eyebrow">{role} PORTAL</p>

            <h2>
              {mode === 'login'
                ? 'Welcome back'
                : 'Create your account'}
            </h2>

            <p className="muted">
              {mode === 'login'
                ? 'Sign in to continue to your workspace.'
                : 'Enter your details to register.'}
            </p>

            <div className="switch">
              <button
                className={mode === 'login' ? 'selected' : ''}
                onClick={() => setMode('login')}
              >
                Login
              </button>

              <button
                className={mode === 'register' ? 'selected' : ''}
                onClick={() => setMode('register')}
              >
                Register
              </button>
            </div>

            <form onSubmit={authenticate}>
              {mode === 'register' && (
                <label>
                  Full name
                  <input
                    required
                    value={form.name}
                    onChange={e => updateForm('name', e.target.value)}
                    placeholder="Your full name"
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e => updateForm('email', e.target.value)}
                  placeholder="name@example.com"
                />
              </label>

              <label>
                Password
                <input
                  required
                  minLength="8"
                  type="password"
                  value={form.password}
                  onChange={e => updateForm('password', e.target.value)}
                  placeholder="At least 8 characters"
                />
              </label>

              {mode === 'register' && role === 'DOCTOR' && (
                <label>
                  Medical specialty
                  <input
                    required
                    value={form.specialty}
                    onChange={e => updateForm('specialty', e.target.value)}
                    placeholder="Your specialty"
                  />
                </label>
              )}

              <button className="primary full" disabled={busy}>
                {busy
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Login'
                    : 'Create account'}

                <ArrowRight size={17} />
              </button>
            </form>

            <p className="small-note">
              <ShieldCheck size={15} />
              Use a valid account. Doctor accounts are intended for verified
              healthcare professionals.
            </p>
          </section>
        </main>
      )}

      {page === 'dashboard' && user && (
        <main className="dashboard">
          <div className="dash-top">
            <div>
              <p className="eyebrow">{user.role} WORKSPACE</p>
              <h2>Hello, {user.name}</h2>
              <p className="muted">
                Your wound-care records in one place.
              </p>
            </div>

            <button className="outline-button" onClick={logout}>
              <LogOut size={16} /> Log out
            </button>
          </div>

          {user.role === 'PATIENT' && (
            <div className="dash-actions">
              <button
                className="primary"
                onClick={() => setPage('add')}
              >
                <Plus size={17} /> Add wound update
              </button>
            </div>
          )}

          <div className="record-heading">
            <h3>
              {user.role === 'DOCTOR'
                ? 'Patient updates'
                : 'My wound progress'}
            </h3>

            <button
              className="outline-button"
              onClick={() => loadRecords(user)}
            >
              Refresh
            </button>
          </div>

          {records.length === 0 ? (
            <div className="empty">
              <ClipboardList size={30} />
              <h3>No updates yet</h3>
              <p>
                {user.role === 'DOCTOR'
                  ? 'Patient submissions will appear here.'
                  : 'Add your first dated wound update to begin your journal.'}
              </p>
            </div>
          ) : (
            <div className="records">
              {records.map(r => (
                <Record
                  key={r.id}
                  record={r}
                  doctor={user.role === 'DOCTOR'}
                  onRespond={respond}
                  onDelete={deleteWound}
                />
              ))}
            </div>
          )}

          <p className="disclaimer">
            <ShieldCheck size={16} />
            This portal records observations and supports communication.
            It does not diagnose wounds or replace medical advice.
          </p>
        </main>
      )}

      {page === 'add' && user && (
        <main className="narrow">
          <button
            className="back"
            onClick={() => setPage('dashboard')}
          >
            <ArrowLeft size={16} /> Back to dashboard
          </button>

          <section className="form-card">
            <p className="eyebrow">PATIENT UPDATE</p>
            <h2>Add a wound update</h2>
            <p className="muted">
              Record your observations to share with your doctor.
            </p>

            <form onSubmit={saveWound}>
              <label>
                Wound location
                <input
                  required
                  value={entry.woundLocation}
                  onChange={e => updateEntry('woundLocation', e.target.value)}
                  placeholder="For example, left lower leg"
                />
              </label>

              <label>
                Update date
                <input
                  required
                  type="date"
                  max={dateToday()}
                  value={entry.updateDate}
                  onChange={e => updateEntry('updateDate', e.target.value)}
                />
              </label>

              <label>
                Observations
                <textarea
                  required
                  rows="4"
                  value={entry.notes}
                  onChange={e => updateEntry('notes', e.target.value)}
                  placeholder="Write what you have noticed..."
                />
              </label>

              <label>
                Optional photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={e => setPhoto(e.target.files?.[0] || null)}
                />
              </label>

              <button className="primary full" disabled={busy}>
                {busy ? 'Saving...' : 'Save update'}
                <ArrowRight size={17} />
              </button>
            </form>
          </section>
        </main>
      )}

    </div>
  );
}

function Record({ record, doctor, onRespond, onDelete }) {
  const [reply, setReply] = useState(record.doctorResponse || '');

  return (
    <article className="record">
      <div className="record-meta">
        <b>{record.woundLocation}</b>

        <span>
          <CalendarDays size={14} /> {record.updateDate}
        </span>
      </div>

      <p>{record.notes}</p>

      {record.photoPath && (
        <a
          href={`${API.replace('/api', '')}${record.photoPath}`}
          target="_blank"
          rel="noreferrer"
        >
          View attached photo
        </a>
      )}

      {doctor ? (
        <div className="reply-box">
          <label>
            Doctor follow-up response
            <textarea
              rows="3"
              value={reply}
              onChange={e => setReply(e.target.value)}
              placeholder="Write follow-up observations..."
            />
          </label>

          <button
            className="primary"
            onClick={() => onRespond(record.id, reply)}
          >
            Save response
          </button>
        </div>
      ) : (
        <div className="response">
          {record.doctorResponse ? (
            <>
              <b>Doctor response</b>
              <p>{record.doctorResponse}</p>
            </>
          ) : (
            <span>Awaiting doctor review</span>
          )}
        </div>
      )}

      <div className="record-delete">
        <button
          className="outline-button"
          onClick={() => onDelete(record.id, record.woundLocation)}
        >
          <Trash2 size={16} /> Delete record
        </button>
      </div>
    </article>
  );
}
