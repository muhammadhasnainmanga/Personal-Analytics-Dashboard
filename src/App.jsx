import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
const API_BASE = import.meta.env.PROD ? '' : 'http://127.0.0.1:4317';

const navItems = [
  { label: 'Past Paper', icon: 'paper', active: true },
  { label: 'Portfolio', icon: 'portfolio' },
  { label: 'Barber', icon: 'barber' },
  { label: 'YouTube', icon: 'youtube' },
];

const pages = ['Home', 'Papers', 'Books', 'Notes', 'Quiz', 'Developer'];
const resources = [
  { name: 'Papers', detail: 'Open and download clicks' },
  { name: 'Books', detail: 'Open and download clicks' },
  { name: 'Notes', detail: 'Open and download clicks' },
];

function Icon({ name }) {
  const props = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'paper') return <svg {...props}><path d="M4 12.5C7 4.5 17 4.5 20 12.5" /><circle cx="12" cy="12.6" r="2.6" fill="currentColor" stroke="none" /></svg>;
  if (name === 'portfolio') return <svg {...props} viewBox="0 0 64 64" stroke="none" fill="currentColor"><path d="M13 19h5v11h11V19h5v27h-5V35H18v11h-5zM36 45V19h4l7 13 7-13h4v26h-5V29l-6 11-6-11v16z" /></svg>;
  if (name === 'barber') return <svg {...props} viewBox="0 0 32 32"><circle cx="6.5" cy="9" r="4" strokeWidth="2.4" /><circle cx="6.5" cy="23" r="4" strokeWidth="2.4" /><path d="M10 11.4 27 3.5M10 20.6 27 28.5M13.4 16h.1" strokeWidth="2.4" /></svg>;
  return <svg {...props}><path d="M21 8.5a3 3 0 0 0-2.1-2.1C17 6 12 6 12 6s-5 0-6.9.4A3 3 0 0 0 3 8.5 31 31 0 0 0 3 15.5a3 3 0 0 0 2.1 2.1C7 18 12 18 12 18s5 0 6.9-.4a3 3 0 0 0 2.1-2.1 31 31 0 0 0 0-7Z" /><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" /></svg>;
}

function CollapseIcon({ collapsed }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /><path d={collapsed ? 'm14 9 3 3-3 3' : 'm17 9-3 3 3 3'} /></svg>;
}

function MenuIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
}

export default function App() {
  const [range, setRange] = useState('7 days');
  const [data, setData] = useState(null);
  const [apiError, setApiError] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [lastFetched, setLastFetched] = useState(null);
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scroller;
    const configure = () => {
      scroller?.destroy();
      scroller = reducedMotion.matches ? null : new Lenis({ duration: 0.6, smoothWheel: true, autoRaf: true });
    };
    configure();
    reducedMotion.addEventListener('change', configure);
    return () => { reducedMotion.removeEventListener('change', configure); scroller?.destroy(); };
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true');
  const [rangeOpen, setRangeOpen] = useState(false);
  const rangeRef = useRef(null);
  useEffect(() => {
    const closeOnOutsideClick = event => {
      if (!rangeRef.current?.contains(event.target)) setRangeOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, []);
  useEffect(() => {
    const closeOnEscape = event => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, []);
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) setFetching(true);
      try {
        const response = await fetch(`${API_BASE}/api/summary?days=${parseInt(range, 10)}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('Summary unavailable');
        const next = await response.json();
        if (active) { setData(next); setApiError(false); setLastFetched(new Date()); }
      } catch { if (active) setApiError(true); }
      finally { if (active) setFetching(false); }
    };
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 30000);
    const onVisible = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [range, refreshKey]);
  const reset = async () => {
    setResetting(true);
    try {
      const response = await fetch(`${API_BASE}/api/events`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Reset failed');
      const fresh = await fetch(`${API_BASE}/api/summary?days=${parseInt(range, 10)}`);
      setData(await fresh.json());
      setApiError(false);
      setResetOpen(false);
    } catch { setApiError(true); }
    finally { setResetting(false); }
  };
  const count = value => apiError || data == null ? '—' : (value ?? 0).toLocaleString();
  return (
    <div className="shell">
      <button className={`mobile-scrim ${menuOpen ? 'is-visible' : ''}`} type="button" aria-label="Close navigation" tabIndex={menuOpen ? 0 : -1} onClick={() => setMenuOpen(false)} />
      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-head"><div className="brand"><span className="brand-mark">T</span><span className="brand-name">Tracker<span className="brand-light">Dashboard</span></span></div><button type="button" className="collapse-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(value => { localStorage.setItem('sidebar-collapsed', String(!value)); return !value; })}><CollapseIcon collapsed={collapsed} /></button></div>
        <div className="nav-caption">WORKSPACES</div>
        <nav aria-label="Workspaces">
          {navItems.map(item => <button key={item.label} className={`nav-item ${item.active ? 'active' : ''}`} type="button" disabled={!item.active} aria-label={item.label} title={collapsed ? item.label : undefined} aria-current={item.active ? 'page' : undefined}>
            <Icon name={item.icon} /><span className="nav-label">{item.label}</span>{!item.active && <span className="soon">Soon</span>}
          </button>)}
        </nav>
        <div className="sidebar-bottom"><span className="status-dot" /> Awaiting connection</div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button className="menu-button" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><MenuIcon /></button>
          <div className="breadcrumb">Workspaces <span>/</span> <strong>Past Paper</strong></div>
          <span className="topbar-label">{apiError ? 'Analytics unavailable' : data ? 'Analytics connected' : 'Connecting to analytics'}</span>
        </header>
        <main className="content">
          <div className="page-heading">
            <div><h1>Past Paper activity</h1><p className="intro">Page visits and study actions, grouped by what students use.</p></div>
            <div className="range-control" ref={rangeRef}><span id="range-label">Date range</span><div className="range-picker"><button className="range-trigger" type="button" aria-labelledby="range-label range-value" aria-expanded={rangeOpen} aria-haspopup="listbox" onClick={() => setRangeOpen(value => !value)} onKeyDown={event => { if (event.key === 'Escape') setRangeOpen(false); }}><span id="range-value">{range}</span><span className="chevron" aria-hidden="true" /></button>{rangeOpen && <div className="range-options" role="listbox" aria-label="Date range">{['7 days', '30 days', '90 days'].map(option => <button key={option} type="button" role="option" aria-selected={range === option} onClick={() => { setRange(option); setRangeOpen(false); }}>{option}{range === option && <span aria-hidden="true">✓</span>}</button>)}</div>}</div></div>
          </div>

          <div className="tracker-tools"><span role="status">{apiError ? 'Could not fetch activity.' : lastFetched ? `Last fetched ${lastFetched.toLocaleTimeString()}` : 'Loading activity…'}</span><div className="tracker-actions"><button type="button" className="refresh-button" onClick={() => setRefreshKey(value => value + 1)} disabled={fetching}>{fetching ? 'Fetching…' : 'Refresh now'}</button><button type="button" className="reset-button" onClick={() => setResetOpen(true)} disabled={!data || resetting}>Reset data</button></div></div>

          <section className="metrics" aria-label="Summary metrics">
            {[['Total visits', `Last ${range}`, data?.totalVisits], ['Tracked actions', 'Resources and links', data?.totalActions]].map(([label, hint, value]) => <div className="metric" key={label}><p>{label}</p><strong>{count(value)}</strong><span>{hint}</span></div>)}
          </section>

          <div className="section-grid">
            <section className="panel activity-panel" aria-labelledby="activity-title">
              <div className="section-header"><div><h2 id="activity-title">Page visits</h2><p>Each main page has its own count.</p></div></div>
              <ul className="category-list page-list">{pages.map(page => <li key={page}><div><strong>{page}</strong></div><span className="category-count">{count(data?.pages?.[page])}</span></li>)}</ul>
            </section>
            <section className="panel categories-panel" aria-labelledby="categories-title">
              <div className="section-header"><div><h2 id="categories-title">Resource activity</h2><p>Open and download clicks by type.</p></div></div>
              <ul className="category-list">{resources.map(category => <li key={category.name}><div><strong>{category.name}</strong><span>{category.detail}</span></div><span className="category-count">{count(data?.resources?.[category.name.toLowerCase().slice(0, -1)]?.total)}</span></li>)}</ul>
            </section>
          </div>

          <section className="panel events-panel" aria-labelledby="events-title"><div className="section-header"><div><h2 id="events-title">Other actions</h2><p>Quiz starts and outgoing links.</p></div></div><ul className="category-list other-list"><li><div><strong>Quiz starts</strong><span>Start Quiz button</span></div><span className="category-count">{count(data?.quizStarts)}</span></li><li><div><strong>WhatsApp group</strong><span>Group link clicks</span></div><span className="category-count">{count(data?.groupClicks)}</span></li><li><div><strong>Profile links</strong><span>GitHub, LinkedIn and others</span></div><span className="category-count">{count(data && Object.values(data.profiles).reduce((a, b) => a + b, 0))}</span></li></ul><details className="profile-details"><summary>Profile link breakdown</summary><ul className="category-list">{Object.entries(data?.profiles || {}).map(([name, value]) => <li key={name}><div><strong>{name}</strong></div><span className="category-count">{count(value)}</span></li>)}</ul></details></section>
          {resetOpen && <div className="reset-overlay" role="presentation"><div className="reset-dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Reset Past Paper counts?</h2><p>Visible counts will start again from zero. This cannot be undone in the dashboard.</p><div><button type="button" onClick={() => setResetOpen(false)} disabled={resetting}>Cancel</button><button type="button" className="reset-confirm" onClick={reset} disabled={resetting}>{resetting ? 'Resetting…' : 'Reset counts'}</button></div></div></div>}
        </main>
      </div>
    </div>
  );
}
