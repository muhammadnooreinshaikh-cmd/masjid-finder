import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin, Search, LocateFixed, Clock3, Navigation, MoonStar,
  UserCircle2, LogOut, X, Plus, ShieldCheck, KeyRound, Edit3, Trash2
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase.js';
import DeleteMasjidModal from './components/DeleteMasjidModal.jsx';
import { LegalPageView } from './pages/LegalPages.jsx';

const STORAGE_MASJIDS_KEY = 'mf_demo_masjids_v1';
const STORAGE_USERS_KEY = 'mf_demo_users_v1';
const STORAGE_SESSION_KEY = 'mf_demo_session_v1';

const DEFAULT_MASJIDS = [
  {
    id: 'demo-1',
    owner_id: 'owner-1',
    name: 'Masjid Al-Noor',
    address: 'Station Road, Near Bus Stand',
    city: 'Navsari, Gujarat',
    latitude: 20.9467,
    longitude: 72.952,
    fajr: '05:25 AM',
    zohar: '01:00 PM',
    asar: '04:30 PM',
    magrib: '06:15 PM',
    isha: '07:45 PM',
  },
  {
    id: 'demo-2',
    owner_id: 'owner-2',
    name: 'Jama Masjid',
    address: 'Old City Market Square',
    city: 'Ahmedabad, Gujarat',
    latitude: 23.0241,
    longitude: 72.5868,
    fajr: '05:20 AM',
    zohar: '12:55 PM',
    asar: '04:25 PM',
    magrib: '06:10 PM',
    isha: '07:40 PM',
  },
  {
    id: 'demo-3',
    owner_id: 'owner-3',
    name: 'Masjid-e-Bilal',
    address: 'Ring Road, Near Park',
    city: 'Dahod, Gujarat',
    latitude: 22.8395,
    longitude: 74.2531,
    fajr: '05:30 AM',
    zohar: '01:05 PM',
    asar: '04:35 PM',
    magrib: '06:18 PM',
    isha: '07:50 PM',
  },
];

const PRAYERS = [
  { key: 'fajr', label: 'Fajar' },
  { key: 'zohar', label: 'Zohar' },
  { key: 'asar', label: 'Asar' },
  { key: 'magrib', label: 'Magrib' },
  { key: 'isha', label: 'Isha' },
];

function getDistanceKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some(v => typeof v !== 'number' || Number.isNaN(v))) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getMapsUrl(masjid) {
  if (typeof masjid.latitude === 'number' && typeof masjid.longitude === 'number') {
    return `https://www.google.com/maps/dir/?api=1&destination=${masjid.latitude},${masjid.longitude}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${masjid.name} ${masjid.address} ${masjid.city || ''}`
  )}`;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activePage, setActivePage] = useState('home'); // 'home' | 'about' | 'contact' | 'privacy' | 'disclaimer' | 'terms' | 'cookies'
  const [masjids, setMasjids] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [userCoords, setUserCoords] = useState(null);
  const [locationMsg, setLocationMsg] = useState('');

  // Auth state
  const [sessionUser, setSessionUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [authMsg, setAuthMsg] = useState({ type: '', text: '' });
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  // Delete Masjid modal state
  const [masjidToDelete, setMasjidToDelete] = useState(null);

  // Form states for Login / Signup / Forgot / Reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupMasjidName, setSignupMasjidName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Dashboard modal state (Add / Edit Masjid)
  const [dashOpen, setDashOpen] = useState(false);
  const [dashMsg, setDashMsg] = useState({ type: '', text: '' });
  const [form, setForm] = useState({
    name: '',
    address: '',
    city: '',
    latitude: '',
    longitude: '',
    fajr: '05:20 AM',
    zohar: '01:00 PM',
    asar: '04:30 PM',
    magrib: '06:15 PM',
    isha: '07:45 PM',
  });

  // Load masjids & session + handle Supabase password recovery links
  useEffect(() => {
    let subscription = null;

    async function load() {
      if (isSupabaseConfigured) {
        const hash = window.location.hash || '';
        const search = window.location.search || '';
        const pathname = window.location.pathname || '';
        const isRecoveryUrl =
          hash.includes('type=recovery') ||
          search.includes('type=recovery') ||
          pathname.includes('/reset-password');

        if (isRecoveryUrl) {
          setIsRecoveryMode(true);
          setAuthMsg({ type: '', text: '' });
        }

        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === 'PASSWORD_RECOVERY') {
            setIsRecoveryMode(true);
            setSessionUser(null);
            setAuthMsg({ type: '', text: '' });
            return;
          }
          if (!isRecoveryUrl) {
            setSessionUser(session?.user || null);
          }
        });
        subscription = authListener?.subscription || null;

        const { data } = await supabase.from('masjids').select('*').order('name');
        if (data && data.length) {
          setMasjids(data);
          setSelectedId(data[0].id);
        }

        const { data: sessionData } = await supabase.auth.getSession();
        if (!isRecoveryUrl) {
          setSessionUser(sessionData?.session?.user || null);
        }
      } else {
        const saved = readJson(STORAGE_MASJIDS_KEY, DEFAULT_MASJIDS);
        setMasjids(saved);
        if (saved.length) setSelectedId(saved[0].id);
        const savedUser = readJson(STORAGE_SESSION_KEY, null);
        setSessionUser(savedUser);
      }
    }
    load();

    return () => {
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  const enrichedMasjids = useMemo(() => {
    const q = query.trim().toLowerCase();
    return masjids
      .map(m => ({
        ...m,
        distanceKm: userCoords ? getDistanceKm(userCoords.lat, userCoords.lng, m.latitude, m.longitude) : null,
      }))
      .filter(m => !q || `${m.name} ${m.address} ${m.city || ''}`.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm != null) return -1;
        if (b.distanceKm != null) return 1;
        return a.name.localeCompare(b.name);
      });
  }, [masjids, query, userCoords]);

  const selectedMasjid =
    enrichedMasjids.find(m => m.id === selectedId) || enrichedMasjids[0] || null;

  const ownerMasjid = sessionUser
    ? masjids.find(m => m.owner_id === sessionUser.id) || null
    : null;

  function openPage(page) {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function locateUser(forForm = false) {
    if (!navigator.geolocation) {
      setLocationMsg('Location is not supported by your browser.');
      return;
    }
    if (!forForm) setLocationMsg('Finding your current location...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (forForm) {
          setForm(prev => ({
            ...prev,
            latitude: coords.latitude.toFixed(6),
            longitude: coords.longitude.toFixed(6),
          }));
          setDashMsg({ type: 'success', text: 'Current GPS location added to your masjid!' });
        } else {
          setUserCoords({ lat: coords.latitude, lng: coords.longitude });
          setLocationMsg('Showing nearest masjids sorted by distance.');
        }
      },
      () => {
        const msg = 'Location permission denied. You can still search by masjid name or city.';
        if (forForm) setDashMsg({ type: 'error', text: msg });
        else setLocationMsg(msg);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function openDashboard() {
    setDashMsg({ type: '', text: '' });
    if (ownerMasjid) {
      setForm({
        name: ownerMasjid.name || '',
        address: ownerMasjid.address || '',
        city: ownerMasjid.city || '',
        latitude: ownerMasjid.latitude ?? '',
        longitude: ownerMasjid.longitude ?? '',
        fajr: ownerMasjid.fajr || '05:20 AM',
        zohar: ownerMasjid.zohar || '01:00 PM',
        asar: ownerMasjid.asar || '04:30 PM',
        magrib: ownerMasjid.magrib || '06:15 PM',
        isha: ownerMasjid.isha || '07:45 PM',
      });
    } else {
      setForm({
        name: sessionUser?.user_metadata?.masjid_name || '',
        address: '',
        city: '',
        latitude: '',
        longitude: '',
        fajr: '05:20 AM',
        zohar: '01:00 PM',
        asar: '04:30 PM',
        magrib: '06:15 PM',
        isha: '07:45 PM',
      });
    }
    setDashOpen(true);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthMsg({ type: '', text: '' });
    if (isSupabaseConfigured) {
     const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const msg =
          error.message === 'Invalid login credentials'
            ? 'Account does not exist or password is incorrect. Please create a new account.'
            : error.message;
        return setAuthMsg({ type: 'error', text: msg });
      }
    } else {
      const users = readJson(STORAGE_USERS_KEY, []);
      const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if (!found) return setAuthMsg({ type: 'error', text: 'Invalid email/username or password.' });
      const userObj = { id: found.id, email: found.email, user_metadata: { masjid_name: found.masjidName } };
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(userObj));
      setSessionUser(userObj);
      setAuthOpen(false);
    }
  }

  async function handleSignup(e) {
    e.preventDefault();
    setAuthMsg({ type: '', text: '' });
    if (!signupMasjidName.trim()) return setAuthMsg({ type: 'error', text: 'Please enter your Masjid name.' });
    if (password.length < 6) return setAuthMsg({ type: 'error', text: 'Password must be at least 6 characters.' });

    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { masjid_name: signupMasjidName.trim() } },
      });
      if (error) return setAuthMsg({ type: 'error', text: error.message });
      if (data.user) setSessionUser(data.user);
      setAuthMsg({ type: 'success', text: 'Account created! You can now add your masjid timings.' });
      setAuthOpen(false);
      setTimeout(() => openDashboard(), 150);
    } else {
      const users = readJson(STORAGE_USERS_KEY, []);
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        return setAuthMsg({ type: 'error', text: 'An account with this email already exists.' });
      }
      const newUser = {
        id: 'user-' + Date.now(),
        email: email.trim(),
        password,
        masjidName: signupMasjidName.trim(),
      };
      users.push(newUser);
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
      const userObj = { id: newUser.id, email: newUser.email, user_metadata: { masjid_name: newUser.masjidName } };
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(userObj));
      setSessionUser(userObj);
      setAuthOpen(false);
      setForm(prev => ({ ...prev, name: newUser.masjidName }));
      setDashOpen(true);
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    setAuthMsg({ type: '', text: '' });
    const cleanEmail = email.trim();
    if (!cleanEmail) return setAuthMsg({ type: 'error', text: 'Enter your registered email address.' });

    if (isSupabaseConfigured) {
      const redirectUrl = `${window.location.origin}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: redirectUrl,
      });
      if (error) return setAuthMsg({ type: 'error', text: error.message });
      setAuthMsg({
        type: 'success',
        text: 'Password reset link sent to your email. Click the link in your email to set a new password.',
      });
    } else {
      setAuthMsg({
        type: 'error',
        text: 'Connect Supabase to send password reset emails.',
      });
    }
  }

  async function handleUpdatePassword(e) {
    e.preventDefault();
    setAuthMsg({ type: '', text: '' });
    if (newPassword.length < 6) {
      return setAuthMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
    }
    if (newPassword !== confirmNewPassword) {
      return setAuthMsg({ type: 'error', text: 'Passwords do not match.' });
    }

    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return setAuthMsg({ type: 'error', text: error.message });
      await supabase.auth.signOut();
      setSessionUser(null);
      setIsRecoveryMode(false);
      setNewPassword('');
      setConfirmNewPassword('');
      window.history.replaceState({}, '', '/');
      setAuthTab('login');
      setAuthOpen(true);
      setAuthMsg({
        type: 'success',
        text: 'Password updated successfully! Please log in with your new password.',
      });
    }
  }

  async function handleLogout() {
    if (isSupabaseConfigured) await supabase.auth.signOut();
    else localStorage.removeItem(STORAGE_SESSION_KEY);
    setSessionUser(null);
    setDashOpen(false);
  }

  async function handleSaveMasjid(e) {
    e.preventDefault();
    setDashMsg({ type: '', text: '' });
    if (!form.name.trim() || !form.address.trim()) {
      return setDashMsg({ type: 'error', text: 'Masjid name and address are required.' });
    }
    const lat = form.latitude === '' ? null : Number(form.latitude);
    const lng = form.longitude === '' ? null : Number(form.longitude);

    const payload = {
      owner_id: sessionUser.id,
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      latitude: Number.isFinite(lat) ? lat : null,
      longitude: Number.isFinite(lng) ? lng : null,
      fajr: form.fajr.trim(),
      zohar: form.zohar.trim(),
      asar: form.asar.trim(),
      magrib: form.magrib.trim(),
      isha: form.isha.trim(),
    };

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('masjids')
        .upsert(payload, { onConflict: 'owner_id' })
        .select()
        .single();
      if (error) return setDashMsg({ type: 'error', text: error.message });
      setMasjids(prev => {
        const exists = prev.some(m => m.id === data.id);
        return exists ? prev.map(m => (m.id === data.id ? data : m)) : [data, ...prev];
      });
      setSelectedId(data.id);
      setDashMsg({ type: 'success', text: 'Masjid details and namaz timings saved live!' });
    } else {
      const nextList = [...masjids];
      const idx = nextList.findIndex(m => m.owner_id === sessionUser.id);
      const record = { ...payload, id: idx >= 0 ? nextList[idx].id : 'm-' + Date.now() };
      if (idx >= 0) nextList[idx] = record;
      else nextList.unshift(record);
      setMasjids(nextList);
      setSelectedId(record.id);
      localStorage.setItem(STORAGE_MASJIDS_KEY, JSON.stringify(nextList));
      setDashMsg({ type: 'success', text: 'Saved! Your masjid is now updated in the list.' });
    }
  }

 function handleMasjidDeleted(deletedId) {
    setMasjids(prev => {
      const next = prev.filter(item => item.id !== deletedId);
      if (!isSupabaseConfigured) {
        localStorage.setItem(STORAGE_MASJIDS_KEY, JSON.stringify(next));
      }
      if (selectedId === deletedId) {
        setSelectedId(next[0]?.id || null);
      }
      return next;
    });

    // Clear the Demo Mode user account if not using Supabase
    if (!isSupabaseConfigured && sessionUser) {
      const users = readJson(STORAGE_USERS_KEY, []).filter(u => u.id !== sessionUser.id);
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
      localStorage.removeItem(STORAGE_SESSION_KEY);
    }

    // Automatically log out in UI
    setSessionUser(null);
    setDashOpen(false);
  }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="#top"
          onClick={e => {
            e.preventDefault();
            openPage('home');
          }}
        >
          <span className="brand-mark"><MoonStar size={22} /></span>
          <span>
            Masjid<span className="brand-light">Dekho</span>
            <small>Find nearby masjids &amp; namaz times</small>
          </span>
        </a>
        <nav>
          <span className={`mode-badge ${isSupabaseConfigured ? 'live' : ''}`}>
            {isSupabaseConfigured ? 'Live Database' : 'Demo Mode'}
          </span>
          <a
            className="hide-mobile"
            href="#find"
            onClick={e => {
              e.preventDefault();
              setActivePage('home');
              setTimeout(() => document.getElementById('find')?.scrollIntoView({ behavior: 'smooth' }), 50);
            }}
          >
            Find Masjids
          </a>
          <button type="button" className="link-btn hide-mobile" onClick={() => openPage('about')}>
            About
          </button>
          <button type="button" className="link-btn hide-mobile" onClick={() => openPage('contact')}>
            Contact
          </button>
          {sessionUser ? (
            <>
              <button className="nav-btn primary" onClick={openDashboard}>
                <Edit3 size={15} /> My Masjid
              </button>
              <button className="nav-btn" onClick={handleLogout} title="Log out">
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <button
              className="nav-btn primary"
              onClick={() => {
                setAuthMsg({ type: '', text: '' });
                setAuthTab('login');
                setAuthOpen(true);
              }}
            >
              <UserCircle2 size={16} /> Masjid Login
            </button>
          )}
        </nav>
      </header>

      <main id="top">
        {activePage === 'home' ? (
          <>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow"><span /> Find your place of prayer</div>
                <h1>Nearby Masjids &amp;<br /><em>Daily Namaz Timings</em></h1>
                <p>
                  Search by masjid name or city, or tap <strong>Use My Location</strong> to find nearby masjids,
                  check all 5 daily namaz timings, and open directions directly in Google Maps.
                </p>
                <div className="search-panel">
                  <Search size={18} color="#789187" />
                  <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search masjid name, area, or city..."
                    aria-label="Search Masjid"
                  />
                  <button
                    className="btn-primary"
                    onClick={() => document.getElementById('find')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Search
                  </button>
                </div>
                <div className="location-row">
                  <button className="btn-outline" onClick={() => locateUser(false)}>
                    <LocateFixed size={16} /> Use My Location
                  </button>
                  {locationMsg && <span className="location-msg">{locationMsg}</span>}
                </div>
              </div>

              <div className="hero-card">
                <div className="eyebrow"><span /> For Masjid Committees</div>
                <h3>Add, update &amp; manage your masjid</h3>
                <p>Create an account with your masjid name to update Fajar, Zohar, Asar, Magrib, and Isha timings—or remove your listing anytime.</p>
                <div className="hero-features">
                  <div className="hero-feat"><Clock3 size={16} color="#176447" /> Instant 5-namaz timing updates</div>
                  <div className="hero-feat"><KeyRound size={16} color="#176447" /> Secure login &amp; email password reset</div>
                  <div className="hero-feat"><MapPin size={16} color="#176447" /> One-tap Google Maps directions for guests</div>
                </div>
              </div>
            </section>

            <section className="content-section" id="find">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">DISCOVER</div>
                  <h2>Masjids near you</h2>
                  <p>Click the clock icon to view timings, or the map icon to open Google Maps directions.</p>
                </div>
                <button className="btn-outline" onClick={() => locateUser(false)}>
                  <LocateFixed size={15} /> Sort by nearest
                </button>
              </div>

              <div className="finder-layout">
                <div className="mosque-list">
                  {enrichedMasjids.length ? (
                    enrichedMasjids.map(m => (
                      <div
                        key={m.id}
                        className={`mosque-card ${selectedMasjid?.id === m.id ? 'active' : ''}`}
                        onClick={() => setSelectedId(m.id)}
                      >
                        <span className="mosque-icon"><MoonStar size={21} /></span>
                        <div className="mosque-info">
                          <b>{m.name}</b>
                          <small>{m.address}{m.city ? `, ${m.city}` : ''}</small>
                          <div className="mosque-meta">
                            {m.distanceKm != null && <span>{m.distanceKm.toFixed(1)} km away</span>}
                            <span>Fajar: {m.fajr}</span>
                          </div>
                        </div>
                        <div className="card-actions">
                          <button
                            className="icon-pill"
                            title="View namaz timings"
                            aria-label="View namaz timings"
                            onClick={e => { e.stopPropagation(); setSelectedId(m.id); }}
                          >
                            <Clock3 size={16} />
                          </button>
                          <a
                            className="icon-pill"
                            href={getMapsUrl(m)}
                            target="_blank"
                            rel="noreferrer"
                            title="Open in Google Maps"
                            aria-label="Open in Google Maps"
                            onClick={e => e.stopPropagation()}
                          >
                            <MapPin size={16} />
                          </a>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty-state">No masjids matched your search. Try another city or name.</div>
                  )}
                </div>

                <div className="detail-panel">
                  {selectedMasjid ? (
                    <>
                      <div className="detail-header">
                        <div>
                          <span className="eyebrow">NAMAZ TIMINGS</span>
                          <h3>{selectedMasjid.name}</h3>
                          <p><MapPin size={14} /> {selectedMasjid.address}{selectedMasjid.city ? `, ${selectedMasjid.city}` : ''}</p>
                        </div>
                        {selectedMasjid.distanceKm != null && (
                          <span className="distance-badge">{selectedMasjid.distanceKm.toFixed(1)} km</span>
                        )}
                      </div>
                      <div className="prayer-detail">
                        <div className="prayer-grid">
                          {PRAYERS.map(p => (
                            <div className="prayer-time" key={p.key}>
                              <small>{p.label}</small>
                              <b>{selectedMasjid[p.key]}</b>
                            </div>
                          ))}
                        </div>
                        <div className="detail-actions">
                          <a className="btn-primary" href={getMapsUrl(selectedMasjid)} target="_blank" rel="noreferrer">
                            <Navigation size={16} /> Open in Google Maps
                          </a>
                          {sessionUser && selectedMasjid.owner_id === sessionUser.id && (
                            <>
                              <button className="btn-outline" onClick={openDashboard}>
                                <Edit3 size={16} /> Edit Timings
                              </button>
                              <button
                                className="btn-outline"
                                style={{ color: '#dc2626', borderColor: '#fecaca' }}
                                onClick={() => setMasjidToDelete(selectedMasjid)}
                              >
                                <Trash2 size={16} /> Delete Masjid
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="empty-state">Select a masjid from the list to view its 5 daily namaz timings.</div>
                  )}
                </div>
              </div>
            </section>

            <section className="owner-banner">
              <div>
                <div className="eyebrow"><ShieldCheck size={14} /> MASJID ADMIN</div>
                <h3>Manage your masjid’s daily namaz timings</h3>
                <p>Register with your masjid name, save your GPS location, update timings, or delete your listing anytime.</p>
              </div>
              <button
                className="btn-primary"
                onClick={() => {
                  if (sessionUser) openDashboard();
                  else {
                    setAuthMsg({ type: '', text: '' });
                    setAuthTab('signup');
                    setAuthOpen(true);
                  }
                }}
              >
                <Plus size={16} /> {sessionUser ? 'Manage My Masjid' : 'Register Your Masjid'}
              </button>
            </section>
          </>
        ) : (
          <LegalPageView page={activePage} onBack={() => openPage('home')} />
        )}
      </main>

      <footer style={{ flexWrap: 'wrap', gap: 12 }}>
        <span>© {new Date().getFullYear()} Masjid Dekho — Nearby Masjids &amp; Namaz Timings.</span>
        <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
          <button type="button" className="link-btn" onClick={() => openPage('about')}>About</button>
          <button type="button" className="link-btn" onClick={() => openPage('contact')}>Contact</button>
          <button type="button" className="link-btn" onClick={() => openPage('privacy')}>Privacy Policy</button>
          <button type="button" className="link-btn" onClick={() => openPage('disclaimer')}>Disclaimer</button>
          <button type="button" className="link-btn" onClick={() => openPage('terms')}>Terms</button>
          <button type="button" className="link-btn" onClick={() => openPage('cookies')}>Cookies</button>
        </nav>
      </footer>

      {/* Auth Modal (Login / Signup / Forgot Password via Email Link) */}
      {authOpen && !isRecoveryMode && (
        <div className="modal-backdrop" onClick={() => setAuthOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>
                {authTab === 'login' && 'Masjid Owner Login'}
                {authTab === 'signup' && 'Create Masjid Account'}
                {authTab === 'forgot' && 'Forgot Password'}
              </h3>
              <button className="close-btn" onClick={() => setAuthOpen(false)}><X size={18} /></button>
            </div>

            <div className="tabs">
              <button className={`tab ${authTab === 'login' ? 'active' : ''}`} onClick={() => { setAuthTab('login'); setAuthMsg({ type: '', text: '' }); }}>Login</button>
              <button className={`tab ${authTab === 'signup' ? 'active' : ''}`} onClick={() => { setAuthTab('signup'); setAuthMsg({ type: '', text: '' }); }}>Register</button>
              <button className={`tab ${authTab === 'forgot' ? 'active' : ''}`} onClick={() => { setAuthTab('forgot'); setAuthMsg({ type: '', text: '' }); }}>Forgot Password</button>
            </div>

            {authMsg.text && <div className={`alert ${authMsg.type}`}>{authMsg.text}</div>}

            {authTab === 'login' && (
              <form className="form-grid" onSubmit={handleLogin}>
                <div className="field">
                  <label>Email / Username</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="masjid@example.com" />
                </div>
                <div className="field">
                  <label>Password</label>
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" />
                </div>
                <button className="btn-primary" type="submit">Log In</button>
                <div style={{ textAlign: 'right' }}>
                  <button type="button" className="link-btn" onClick={() => { setAuthTab('forgot'); setAuthMsg({ type: '', text: '' }); }}>
                    Forgot password?
                  </button>
                </div>
              </form>
            )}

            {authTab === 'signup' && (
              <form className="form-grid" onSubmit={handleSignup}>
                <div className="field">
                  <label>Masjid Name</label>
                  <input type="text" required value={signupMasjidName} onChange={e => setSignupMasjidName(e.target.value)} placeholder="e.g. Masjid Al-Noor" />
                </div>
                <div className="field">
                  <label>Email / Username</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="masjid@example.com" />
                </div>
                <div className="field">
                  <label>Password (min 6 characters)</label>
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Create a strong password" />
                </div>
                <button className="btn-primary" type="submit">Create Account</button>
              </form>
            )}

            {authTab === 'forgot' && (
              <form className="form-grid" onSubmit={handleForgotPassword}>
                <div className="field">
                  <label>Registered Email</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="masjid@example.com" />
                </div>
                <button className="btn-primary" type="submit">Send Reset Link</button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Password Recovery Modal */}
      {isRecoveryMode && (
        <div className="modal-backdrop">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Set New Password</h3>
            </div>
            {authMsg.text && <div className={`alert ${authMsg.type}`}>{authMsg.text}</div>}
            <form className="form-grid" onSubmit={handleUpdatePassword}>
              <div className="field">
                <label>New Password (min 6 characters)</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                />
              </div>
              <div className="field">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={e => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                />
              </div>
              <button className="btn-primary" type="submit">Update Password</button>
            </form>
          </div>
        </div>
      )}

      {/* Owner Dashboard Modal (Add / Edit / Delete Masjid & 5 Namaz Timings) */}
      {dashOpen && (
        <div className="modal-backdrop" onClick={() => setDashOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{ownerMasjid ? 'Update My Masjid' : 'Add Your Masjid Details'}</h3>
              <button className="close-btn" onClick={() => setDashOpen(false)}><X size={18} /></button>
            </div>

            {dashMsg.text && <div className={`alert ${dashMsg.type}`}>{dashMsg.text}</div>}

            <form className="form-grid" onSubmit={handleSaveMasjid}>
              <div className="field">
                <label>Masjid Name</label>
                <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Masjid Al-Noor" />
              </div>
              <div className="field">
                <label>Street Address / Area</label>
                <input required value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Station Road, Near Bus Stand" />
              </div>
              <div className="field">
                <label>City &amp; State</label>
                <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="e.g. Navsari, Gujarat" />
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Latitude (GPS)</label>
                  <input value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })} placeholder="20.9467" />
                </div>
                <div className="field">
                  <label>Longitude (GPS)</label>
                  <input value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })} placeholder="72.9520" />
                </div>
              </div>
              <button type="button" className="btn-outline" onClick={() => locateUser(true)}>
                <LocateFixed size={15} /> Auto-fill Current Masjid Location
              </button>

              <div className="form-row-2">
                <div className="field">
                  <label>Fajar</label>
                  <input required value={form.fajr} onChange={e => setForm({ ...form, fajr: e.target.value })} placeholder="05:20 AM" />
                </div>
                <div className="field">
                  <label>Zohar</label>
                  <input required value={form.zohar} onChange={e => setForm({ ...form, zohar: e.target.value })} placeholder="01:00 PM" />
                </div>
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Asar</label>
                  <input required value={form.asar} onChange={e => setForm({ ...form, asar: e.target.value })} placeholder="04:30 PM" />
                </div>
                <div className="field">
                  <label>Magrib</label>
                  <input required value={form.magrib} onChange={e => setForm({ ...form, magrib: e.target.value })} placeholder="06:15 PM" />
                </div>
              </div>
              <div className="field">
                <label>Isha</label>
                <input required value={form.isha} onChange={e => setForm({ ...form, isha: e.target.value })} placeholder="07:45 PM" />
              </div>

              <button className="btn-primary" type="submit">Save Masjid &amp; Timings</button>

              {ownerMasjid && (
                <button
                  type="button"
                  className="btn-outline"
                  style={{ color: '#dc2626', borderColor: '#fecaca', marginTop: 6, justifyContent: 'center' }}
                  onClick={() => setMasjidToDelete(ownerMasjid)}
                >
                  <Trash2 size={15} /> Delete My Masjid Data
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteMasjidModal
        masjid={masjidToDelete}
        user={sessionUser}
        onClose={() => setMasjidToDelete(null)}
        onDeleted={handleMasjidDeleted}
      />
    </div>
  );
}
