import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
const API_BASE = import.meta.env.PROD ? '' : 'http://127.0.0.1:4317';

const navItems = [
  { id: 'pastpaper', label: 'Past Paper', icon: 'paper' },
  { id: 'portfolio', label: 'Portfolio', icon: 'portfolio' },
  { id: 'barber', label: 'Barber', icon: 'barber' },
  { id: 'youtube', label: 'YouTube', icon: 'youtube' },
  { id: 'youtube2', label: 'Islamic Audios', icon: 'youtube' },
  { id: 'links', label: 'Tracked Links', icon: 'links' },
  { id: 'phone', label: 'Phone', icon: 'phone' },
];

const pages = ['Home', 'Papers', 'Books', 'Notes', 'Quiz', 'Developer'];
const resources = [
  { name: 'Papers', detail: 'Open and download clicks' },
  { name: 'Books', detail: 'Open and download clicks' },
  { name: 'Notes', detail: 'Open and download clicks' },
];
const projects = [
  { id: 'pastpaper', label: 'Past Paper' },
  { id: 'barber', label: 'Barber Appointment' },
  { id: 'safekitchen', label: 'SafeKitchen' },
];
const contacts = ['Resume', 'Email', 'LinkedIn'];
const dateRanges = [
  { days: '1', label: '24 hours' },
  { days: '7', label: '7 days' },
  { days: '28', label: '28 days' },
  { days: '0', label: 'Lifetime' },
];

function Icon({ name }) {
  const props = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'paper') return <svg {...props}><path d="M4 12.5C7 4.5 17 4.5 20 12.5" /><circle cx="12" cy="12.6" r="2.6" fill="currentColor" stroke="none" /></svg>;
  if (name === 'portfolio') return <svg {...props} viewBox="0 0 64 64" stroke="none" fill="currentColor"><path d="M13 19h5v11h11V19h5v27h-5V35H18v11h-5zM36 45V19h4l7 13 7-13h4v26h-5V29l-6 11-6-11v16z" /></svg>;
  if (name === 'barber') return <svg {...props} viewBox="0 0 32 32"><circle cx="6.5" cy="9" r="4" strokeWidth="2.4" /><circle cx="6.5" cy="23" r="4" strokeWidth="2.4" /><path d="M10 11.4 27 3.5M10 20.6 27 28.5M13.4 16h.1" strokeWidth="2.4" /></svg>;
  if (name === 'links') return <svg {...props}><path d="M10 13a5 5 0 0 0 7 .4l2-2a5 5 0 0 0-7-7l-1.2 1.2" /><path d="M14 11a5 5 0 0 0-7-.4l-2 2a5 5 0 0 0 7 7l1.2-1.2" /></svg>;
  if (name === 'phone') return <svg {...props}><rect x="6.5" y="2.5" width="11" height="19" rx="2.2" /><path d="M10 5.5h4M11 18.5h2" /></svg>;
  return <svg {...props}><path d="M21 8.5a3 3 0 0 0-2.1-2.1C17 6 12 6 12 6s-5 0-6.9.4A3 3 0 0 0 3 8.5 31 31 0 0 0 3 15.5a3 3 0 0 0 2.1 2.1C7 18 12 18 12 18s5 0 6.9-.4a3 3 0 0 0 2.1-2.1 31 31 0 0 0 0-7Z" /><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" /></svg>;
}

function CollapseIcon({ collapsed }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /><path d={collapsed ? 'm14 9 3 3-3 3' : 'm17 9-3 3 3 3'} /></svg>;
}

function MenuIcon({ open }) {
  return <svg className={`menu-glyph ${open ? 'is-open' : ''}`} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path className="menu-line menu-line-top" d="M4 7h16" /><path className="menu-line menu-line-middle" d="M4 12h16" /><path className="menu-line menu-line-bottom" d="M4 17h16" /></svg>;
}

function AnimatedNumber({ value, compact = false }) {
  const target = Number(value);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!Number.isFinite(target)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(target); return; }
    let frame;
    const started = performance.now();
    const from = 0;
    const duration = 720;
    const step = now => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(from + (target - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return compact
    ? new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(shown)
    : Math.round(shown).toLocaleString();
}

export default function App() {
  const [site, setSite] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('site');
    return ['pastpaper', 'portfolio', 'barber', 'youtube', 'youtube2', 'links', 'phone'].includes(requested) ? requested : 'pastpaper';
  });
  const workspace = navItems.find(item => item.id === site);
  const [range, setRange] = useState('7');
  const rangeLabel = dateRanges.find(option => option.days === range)?.label || '7 days';
  const [data, setData] = useState(null);
  const [apiError, setApiError] = useState(false);
  const [youtubeConnecting, setYoutubeConnecting] = useState(false);
  const [youtubeExpandedVideos, setYoutubeExpandedVideos] = useState(() => new Set());
  const [youtubeConnectError, setYoutubeConnectError] = useState('');
  const [youtubeNotice] = useState(() => new URLSearchParams(window.location.search).get('oauth'));
  const [youtubeOAuthError] = useState(() => new URLSearchParams(window.location.search).get('oauth_error') || '');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [lastFetched, setLastFetched] = useState(null);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkSaving, setLinkSaving] = useState(false);
  const [linkMessage, setLinkMessage] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [linkToDelete, setLinkToDelete] = useState(null);
  const [linkDeleting, setLinkDeleting] = useState(false);
  const [linkDeleteError, setLinkDeleteError] = useState('');
  const [linkActionMessage, setLinkActionMessage] = useState('');
  const [phoneCommandPending, setPhoneCommandPending] = useState(false);
  const [phoneActionMessage, setPhoneActionMessage] = useState('');
  const selectSite = nextSite => {
    if (nextSite === site) return;
    window.clearTimeout(rangeCloseTimerRef.current);
    setRangeOpen(false);
    setData(null);
    setApiError(false);
    setSite(nextSite);
  };
  useEffect(() => {
    const url = new URL(window.location.href);
    if (site === 'pastpaper') url.searchParams.delete('site');
    else url.searchParams.set('site', site);
    url.searchParams.delete('oauth');
    url.searchParams.delete('oauth_error');
    window.history.replaceState(null, '', url);
    setResetOpen(false);
  }, [site]);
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
  useEffect(() => {
    if (!menuOpen || !window.matchMedia('(max-width: 640px)').matches) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [menuOpen]);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true');
  const [rangeOpen, setRangeOpen] = useState(false);
  const rangeRef = useRef(null);
  const rangeTriggerRef = useRef(null);
  const rangeCloseTimerRef = useRef(null);
  const selectRange = days => {
    window.clearTimeout(rangeCloseTimerRef.current);
    setRange(days);
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 170;
    rangeCloseTimerRef.current = window.setTimeout(() => {
      setRangeOpen(false);
      rangeTriggerRef.current?.focus();
    }, delay);
  };
  useEffect(() => () => window.clearTimeout(rangeCloseTimerRef.current), []);
  useEffect(() => {
    const closeOnOutsideClick = event => {
      if (!rangeRef.current?.contains(event.target)) setRangeOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, []);
  useEffect(() => {
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      window.clearTimeout(rangeCloseTimerRef.current);
      setMenuOpen(false);
      setRangeOpen(false);
      if (rangeRef.current?.contains(document.activeElement)) rangeTriggerRef.current?.focus();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, []);
  useEffect(() => {
    let active = true;
    setData(null);
    const load = async () => {
      if (active) setFetching(true);
      try {
        const endpoint = site === 'phone' ? `${API_BASE}/api/phone/status` : site === 'links' ? `${API_BASE}/api/links?days=${range}` : `${API_BASE}/api/summary?site=${site}&days=${range}`;
        const response = await fetch(endpoint, { cache: 'no-store' });
        if (!response.ok) throw new Error('Summary unavailable');
        const next = await response.json();
        if (site === 'links') {
          const pending = JSON.parse(sessionStorage.getItem('pending-tracked-links') || '[]');
          const deleted = new Set(JSON.parse(sessionStorage.getItem('deleted-tracked-links') || '[]'));
          const missing = pending.filter(link => !deleted.has(link.id) && !next.links.some(saved => saved.id === link.id));
          next.links = [...next.links.filter(link => !deleted.has(link.id)), ...missing.map(link => ({ ...link, clicks: next.counts?.[link.id] || 0 }))].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          sessionStorage.setItem('pending-tracked-links', JSON.stringify(missing));
        }
        if (active) { setData(next); setApiError(false); setLastFetched(new Date()); }
      } catch { if (active) setApiError(true); }
      finally { if (active) setFetching(false); }
    };
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, site === 'phone' ? 15000 : 30000);
    const onVisible = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [site, range, refreshKey]);
  const reset = async () => {
    setResetting(true);
    try {
      const response = await fetch(`${API_BASE}/api/events?site=${site}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Reset failed');
      const fresh = await fetch(`${API_BASE}/api/summary?site=${site}&days=${range}`);
      if (!fresh.ok) throw new Error('Summary unavailable');
      setData(await fresh.json());
      setApiError(false);
      setResetOpen(false);
    } catch { setApiError(true); }
    finally { setResetting(false); }
  };
  const connectYoutube = async () => {
    setYoutubeConnecting(true);
    setYoutubeConnectError('');
    try {
      const response = await fetch(`${API_BASE}/api/youtube/connect?channel=${site}`, { method: 'POST', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not start YouTube connection');
      const destination = new URL(result.authorizationUrl);
      if (destination.protocol !== 'https:' || destination.hostname !== 'accounts.google.com') throw new Error('Invalid Google sign-in address');
      window.location.assign(destination.href);
    } catch (error) {
      setYoutubeConnectError(error.message);
      setYoutubeConnecting(false);
    }
  };
  const addLink = async event => {
    event.preventDefault();
    setLinkSaving(true);
    setLinkMessage('');
    try {
      const response = await fetch(`${API_BASE}/api/links`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: linkTitle, url: linkUrl }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not add link');
      setData(current => ({ links: [result.link, ...(current?.links || [])] }));
      const pending = JSON.parse(sessionStorage.getItem('pending-tracked-links') || '[]');
      sessionStorage.setItem('pending-tracked-links', JSON.stringify([result.link, ...pending].slice(0, 50)));
      setLinkTitle('');
      setLinkUrl('');
      setLinkMessage('Link created. Copy its tracked URL to share it. It may take a moment to work everywhere.');
    } catch (error) { setLinkMessage(error.message); }
    finally { setLinkSaving(false); }
  };
  const copyLink = async link => {
    try { await navigator.clipboard.writeText(link.trackedUrl); setCopiedId(link.id); }
    catch { setLinkMessage('Copy failed. Select the tracked URL below to copy it.'); }
  };
  const removeLink = async () => {
    if (!linkToDelete) return;
    setLinkDeleting(true);
    setLinkDeleteError('');
    try {
      const response = await fetch(`${API_BASE}/api/links?id=${linkToDelete.id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not delete link. Please try again.');
      const deleted = JSON.parse(sessionStorage.getItem('deleted-tracked-links') || '[]');
      sessionStorage.setItem('deleted-tracked-links', JSON.stringify([...new Set([linkToDelete.id, ...deleted])].slice(0, 100)));
      const pending = JSON.parse(sessionStorage.getItem('pending-tracked-links') || '[]');
      sessionStorage.setItem('pending-tracked-links', JSON.stringify(pending.filter(link => link.id !== linkToDelete.id)));
      setData(current => ({ ...current, links: current.links.filter(link => link.id !== linkToDelete.id) }));
      setLinkActionMessage('Link deleted. Its tracked URL may take a moment to stop working everywhere.');
      setLinkToDelete(null);
    } catch (error) { setLinkDeleteError(error.message); }
    finally { setLinkDeleting(false); }
  };
  const runPhoneAction = async action => {
    setPhoneCommandPending(true);
    setPhoneActionMessage('Sending command to your laptop…');
    try {
      const response = await fetch(`${API_BASE}/api/phone/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, params: {} }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || result.error?.message || 'Phone command failed');
      setPhoneActionMessage(result.result?.message || 'Phone action completed.');
      setRefreshKey(value => value + 1);
    } catch (error) {
      setPhoneActionMessage(error.message || 'Phone command failed.');
      setRefreshKey(value => value + 1);
    } finally { setPhoneCommandPending(false); }
  };
  const count = value => apiError || data == null || value == null ? '—' : Number(value).toLocaleString();
  const failureCount = Object.values(data?.loadFailures || {}).reduce((sum, value) => sum + Number(value || 0), 0);
  return (
    <div className="shell">
      <button className={`mobile-scrim ${menuOpen ? 'is-visible' : ''}`} type="button" aria-label="Close navigation" tabIndex={menuOpen ? 0 : -1} onClick={() => setMenuOpen(false)} />
      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-head"><div className="brand"><span className="brand-mark">T</span><span className="brand-name">Tracker<span className="brand-light">Dashboard</span></span></div><button type="button" className="collapse-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(value => { localStorage.setItem('sidebar-collapsed', String(!value)); return !value; })}><CollapseIcon collapsed={collapsed} /></button></div>
        <div className="nav-caption">WORKSPACES</div>
        <nav aria-label="Workspaces">
          {navItems.map(item => <button key={item.label} className={`nav-item ${site === item.id ? 'active' : ''}`} type="button" aria-label={item.label} title={collapsed ? item.label : undefined} aria-current={site === item.id ? 'page' : undefined} onClick={() => selectSite(item.id)}>
            <Icon name={item.icon} /><span className="nav-label">{item.label}</span>
          </button>)}
        </nav>
        <div className="sidebar-bottom"><span className="status-dot" /> Awaiting connection</div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button className="menu-button" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><MenuIcon open={menuOpen} /></button>
          <div className="breadcrumb">Workspaces <span>/</span> <strong>{workspace.label}</strong></div>
          <span className="topbar-label">{site === 'phone' ? apiError ? 'Phone status unavailable' : data?.agentOnline ? 'Laptop agent online' : 'Laptop agent offline' : apiError ? 'Analytics unavailable' : data ? 'Analytics connected' : 'Connecting to analytics'}</span>
        </header>
        <main className="content">
          <div className="page-heading">
            <div><h1>{site === 'links' ? 'Track your links' : site === 'phone' ? 'Phone control' : `${workspace.label} activity`}</h1><p className="intro">{site === 'pastpaper' ? 'Page visits and study actions, grouped by what students use.' : site === 'portfolio' ? 'Visits, contact actions and project interest.' : site === 'barber' ? 'Visits to the public Home and Appointment pages.' : site === 'links' ? 'Create a shareable link and see how many times it was opened.' : site === 'phone' ? 'Check your Android phone and send approved actions through your Windows laptop.' : `Current subscribers and channel lifetime views and comments for ${site === 'youtube2' ? 'Islamic Audios 23' : 'Top3 Horror'}.`}</p></div>
            {!['youtube', 'phone'].includes(site) && <div className="range-control" ref={rangeRef}><span id="range-label">Date range</span><div className="range-picker"><button ref={rangeTriggerRef} className="range-trigger" type="button" aria-labelledby="range-label range-value" aria-expanded={rangeOpen} aria-haspopup="listbox" onClick={() => { window.clearTimeout(rangeCloseTimerRef.current); setRangeOpen(value => !value); }} onKeyDown={event => { if (event.key === 'Escape') setRangeOpen(false); }}><span id="range-value">{rangeLabel}</span><span className="chevron" aria-hidden="true" /></button><div className={`range-options ${rangeOpen ? 'is-open' : ''}`} role="listbox" aria-label="Date range" aria-hidden={!rangeOpen} inert={!rangeOpen}>{dateRanges.map(option => <button key={option.days} type="button" role="option" tabIndex={rangeOpen ? 0 : -1} aria-selected={range === option.days} onClick={() => selectRange(option.days)}>{option.label}<span className="range-check" aria-hidden="true">✓</span></button>)}</div></div></div>}
          </div>

          <div className="tracker-tools"><span role="status">{site === 'phone' ? apiError ? 'Could not fetch phone status.' : lastFetched ? `Status checked ${lastFetched.toLocaleTimeString()}` : 'Checking phone connection…' : apiError ? site.startsWith('youtube') ? 'Could not fetch YouTube stats.' : 'Could not fetch activity.' : lastFetched ? `Last fetched ${lastFetched.toLocaleTimeString()}` : 'Loading activity…'}</span><div className="tracker-actions"><button type="button" className="refresh-button" onClick={() => setRefreshKey(value => value + 1)} disabled={fetching}>{fetching ? 'Fetching…' : 'Refresh now'}</button>{!['youtube', 'youtube2', 'links', 'phone'].includes(site) && <button type="button" className="reset-button" onClick={() => setResetOpen(true)} disabled={!data || resetting}>Reset data</button>}</div></div>

          {site !== 'phone' && <section className={`metrics ${site.startsWith('youtube') ? 'metrics-three' : ''}`} aria-label="Summary metrics">
            {(site === 'links' ? [['Tracked links', 'Created links', data?.links?.length], ['Total clicks', rangeLabel, data?.links?.reduce((sum, link) => sum + link.clicks, 0)]] : site.startsWith('youtube') ? [['Subscribers', data?.subscriberCountRounded ? 'Rounded by YouTube' : 'Current channel count', data?.subscribers], ['Lifetime watch hours', 'YouTube Analytics', data?.lifetimeWatchHours], ['Total views', data?.analyticsThrough ? `Processed through ${data.analyticsThrough}` : 'Channel lifetime', data?.totalViews], ['Comments', data?.analyticsThrough ? `Processed through ${data.analyticsThrough}` : 'Public videos', data?.totalComments]] : [['Total visits', rangeLabel, data?.totalVisits], site === 'barber' ? ['Appointment visits', 'Booking page', data?.pages?.Appointment] : ['Tracked actions', site === 'portfolio' ? 'Contacts and projects' : 'Resources and links', data?.totalActions]]).map(([label, hint, value]) => <div className="metric" key={label}><p>{label}</p><strong>{apiError || data == null || value == null ? '—' : <AnimatedNumber value={value} compact={label === 'Subscribers' && data?.subscriberCountRounded} />}</strong><span>{hint}</span></div>)}
          </section>}

          {site === 'phone' && <section className="panel phone-panel" aria-labelledby="phone-status-title">
            <div className="section-header"><div><h2 id="phone-status-title">Phone connection</h2><p>Azure connects to the Windows agent; the agent reaches your phone over Wi‑Fi ADB.</p></div><span className={`phone-state-pill ${data?.phoneState === 'connected' ? 'is-connected' : data?.phoneState === 'unauthorized' ? 'is-warning' : ''}`}>{apiError ? 'Unavailable' : data?.phoneState || 'Checking'}</span></div>
            <div className="phone-status-grid">
              <div><span>Laptop agent</span><strong className={data?.agentOnline ? 'phone-good' : 'phone-muted'}>{apiError ? 'Unknown' : data?.agentOnline ? 'Online' : 'Offline'}</strong><small>{data?.agentLastSeenAt ? `Seen ${new Date(data.agentLastSeenAt).toLocaleTimeString()}` : 'Start the agent on your laptop'}</small></div>
              <div><span>Android phone</span><strong className={data?.phoneState === 'connected' ? 'phone-good' : 'phone-muted'}>{apiError ? 'Unknown' : data?.phoneState === 'connected' ? 'Connected' : data?.phoneState === 'unauthorized' ? 'ADB needs approval' : 'Offline'}</strong><small>{data?.phoneEndpoint || 'Configured on the laptop agent'}</small></div>
              <div><span>Battery</span><strong>{data?.battery?.level == null ? '—' : `${data.battery.level}%`}</strong><small>{data?.battery ? `${data.battery.charging ? 'Charging' : 'Not charging'}${data.battery.temperatureC == null ? '' : ` · ${data.battery.temperatureC.toFixed(1)}°C`}` : 'Available when phone is connected'}</small></div>
            </div>
            <div className="phone-actions"><div><h3>Approved action</h3><p>Volume Up sends one Android key event through ADB.</p></div><button type="button" className="refresh-button phone-action-button" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending || apiError} onClick={() => runPhoneAction('volume_up')}>{phoneCommandPending ? 'Sending…' : 'Volume up'}</button></div>
            <p className={`phone-command-message ${phoneActionMessage && !/completed|increased/i.test(phoneActionMessage) ? 'is-error' : ''}`} role="status">{phoneActionMessage || (data?.lastCommand ? `Last command: ${data.lastCommand.status}${data.lastCommand.error?.message ? ` · ${data.lastCommand.error.message}` : ''}` : 'No phone command sent in this session.')}</p>
            {data?.phoneState === 'unauthorized' && <p className="phone-help" role="status">Unlock your phone and approve the USB debugging authorization prompt. After a phone restart, Wi‑Fi ADB may need to be enabled again over USB.</p>}
            {apiError && <p className="phone-help is-error" role="alert">Phone API could not be reached. Check the Cloudflare Pages Azure proxy settings and confirm the Azure app has the Phone agent settings.</p>}
          </section>}

          {(site === 'pastpaper' || site === 'portfolio') && <details className="audience-details">
            <summary>Audience <span>{data?.audience?.available ? `${count(data.audience.uniqueVisitors)} unique · ${count(data.audience.newVisitors)} new · ${count(data.audience.returningVisitors)} returning` : 'Visitor metrics waiting for Neon update'}</span></summary>
            {data?.audience?.available && <div className="audience-breakdown"><span>Sessions <b>{count(data.audience.sessions)}</b></span><span>Mobile <b>{count(data.audience.devices.mobile)}</b></span><span>Tablet <b>{count(data.audience.devices.tablet)}</b></span><span>Desktop <b>{count(data.audience.devices.desktop)}</b></span><span>Unknown <b>{count(data.audience.devices.unknown)}</b></span></div>}
          </details>}

          {site === 'pastpaper' && <><div className="section-grid">
            <section className="panel activity-panel" aria-labelledby="activity-title">
              <div className="section-header"><div><h2 id="activity-title">Page visits</h2><p>Each main page has its own count.</p></div></div>
              <ul className="category-list page-list">{pages.map(page => <li key={page}><div><strong>{page}</strong></div><span className="category-count">{count(data?.pages?.[page])}</span></li>)}</ul>
            </section>
            <section className="panel categories-panel" aria-labelledby="categories-title">
              <div className="section-header"><div><h2 id="categories-title">Resource activity</h2><p>Open and download clicks by type.</p></div></div>
              <ul className="category-list">{resources.map(category => { const resource = data?.resources?.[category.name.toLowerCase().slice(0, -1)]; return <li key={category.name}><div><strong>{category.name}</strong><span>{count(resource?.opens)} opens · {count(resource?.downloads)} download clicks</span></div><span className="category-count">{count(resource?.total)}</span></li>; })}</ul>
            </section>
          </div>

          <section className="panel events-panel" aria-labelledby="events-title"><div className="section-header"><div><h2 id="events-title">Other actions</h2><p>Quiz starts and outgoing links.</p></div></div><ul className="category-list other-list"><li><div><strong>Quiz starts</strong><span>{count(data?.quizCompletions)} completed · Friendly {count(data?.quizModes?.friendly)} · Exam {count(data?.quizModes?.exam)}</span></div><span className="category-count">{count(data?.quizStarts)}</span></li><li><div><strong>WhatsApp group</strong><span>Group link clicks</span></div><span className="category-count">{count(data?.groupClicks)}</span></li><li><div><strong>Profile links</strong><span>GitHub, LinkedIn and others</span></div><span className="category-count">{count(Object.values(data?.profiles || {}).reduce((a, b) => a + b, 0))}</span></li></ul><details className="profile-details"><summary>Profile link breakdown</summary><ul className="category-list">{Object.entries(data?.profiles || {}).map(([name, value]) => <li key={name}><div><strong>{name}</strong></div><span className="category-count">{count(value)}</span></li>)}</ul></details></section></>}
          {site === 'portfolio' && <div className="section-grid">
            <section className="panel activity-panel" aria-labelledby="contacts-title"><div className="section-header"><div><h2 id="contacts-title">Contact actions</h2><p>Clicks on your contact links.</p></div></div><ul className="category-list page-list">{contacts.map(name => <li key={name}><div><strong>{name}</strong></div><span className="category-count">{count(data?.contacts?.[name])}</span></li>)}</ul></section>
            <section className="panel categories-panel" aria-labelledby="projects-title"><div className="section-header"><div><h2 id="projects-title">Projects</h2><p>Project card and link clicks.</p></div></div><ul className="category-list">{projects.map(project => <li key={project.id}><div><strong>{project.label}</strong></div><span className="category-count">{count(data?.projects?.[project.id])}</span></li>)}</ul><details className="profile-details"><summary>Click breakdown</summary><ul className="category-list">{projects.map(project => { const item = data?.projectBreakdown?.[project.id]; return <li key={project.id}><div><strong>{project.label}</strong><span>Expanded {count(item?.expanded)} · Live {count(item?.live)} · GitHub {count(item?.source)} · Explored {count(item?.explored)} · Selected {count(item?.selected)} · Other {count(item?.other)}</span></div><span className="category-count">{count(data?.projects?.[project.id])}</span></li>; })}</ul><p className="portfolio-engagement-meta">Sections: {Object.entries(data?.sections || {}).map(([name, value]) => `${name} ${count(value)}`).join(' · ')}. 3D section opens: {count(data?.sectionOpens)}. 3D / Portfolio views: {count(data?.viewModes?.['3d'])} / {count(data?.viewModes?.portfolio)}. Certificate opens: {count(data?.certificateOpens)}. GitHub / LeetCode / Codeforces / HackerRank: {count(data?.profileClicks?.GitHub)} / {count(data?.profileClicks?.LeetCode)} / {count(data?.profileClicks?.Codeforces)} / {count(data?.profileClicks?.HackerRank)}.</p></details></section>
          </div>}
          {(site === 'pastpaper' || site === 'portfolio') && data && <details className="audience-details technical-details"><summary>Content loading issues <span>{count(failureCount)}</span></summary>{failureCount > 0 && <ul>{Object.entries(data.loadFailures || {}).map(([name, value]) => <li key={name}>{name.replaceAll('_', ' ')} <b>{count(value)}</b></li>)}</ul>}</details>}
          {site === 'barber' && <section className="panel events-panel" aria-labelledby="barber-pages-title"><div className="section-header"><div><h2 id="barber-pages-title">Page visits</h2><p>Public pages only.</p></div></div><ul className="category-list page-list">{['Home', 'Appointment'].map(page => <li key={page}><div><strong>{page}</strong></div><span className="category-count">{count(data?.pages?.[page])}</span></li>)}</ul></section>}
          {site.startsWith('youtube') && <>
            <section className="panel events-panel" aria-labelledby="youtube-channel-title">
              <div className="section-header"><div><h2 id="youtube-channel-title">{site === 'youtube2' ? 'Islamic Audios 23' : 'Top3 Horror'}</h2><p>Channel lifetime totals and Shorts analytics from YouTube. Recent analytics can take a few days to process.</p></div></div>
              <div className="youtube-actions"><a className="youtube-channel-link" href={`https://www.youtube.com/@${site === 'youtube2' ? 'IslamicAudios23' : 'Top3_Horror'}`} target="_blank" rel="noreferrer">Open channel ↗</a><button type="button" className="refresh-button" onClick={connectYoutube} disabled={youtubeConnecting}>{youtubeConnecting ? 'Opening Google…' : data?.analyticsConnected ? 'Reconnect YouTube' : 'Connect YouTube'}</button></div>
              <p className={`youtube-status ${youtubeConnectError || youtubeOAuthError || data?.analyticsError || youtubeNotice === 'denied' ? 'is-error' : ''}`} role="status">{youtubeConnectError || youtubeOAuthError || data?.analyticsError || (youtubeNotice === 'denied' ? 'Google authorization was denied. Allow the requested YouTube read-only permissions and reconnect.' : data?.analyticsConnected ? 'YouTube Analytics connected.' : 'Connect your channel to show private analytics.')}</p>
            </section>
            <section className="youtube-video-grid" aria-label="Channel Shorts">
              {data?.videosUnavailable && <p className="youtube-video-error" role="status">Shorts analytics could not be fetched. {data.videosError || 'Refresh to retry.'}</p>}
              {(data?.videos || []).filter(video => (video.durationSeconds == null || video.durationSeconds <= 180)).map(video => {
                const expanded = youtubeExpandedVideos.has(video.id);
                return <article className={`youtube-video-card ${expanded ? 'is-expanded' : ''}`} key={video.id}>
                  <div className="youtube-video-cover">
                    {!expanded ? <><img src={video.thumbnail} alt="" loading="lazy" /><button type="button" aria-label={`Show analytics for ${video.title}`} onClick={() => setYoutubeExpandedVideos(current => new Set(current).add(video.id))}>Analytics</button></> : <div className="youtube-video-stats">
                      <strong>Short analytics</strong>
                      <span>Views <b>{Number(video.views).toLocaleString()}</b></span><span>Watch hours <b>{Number(video.watchHours).toLocaleString(undefined,{maximumFractionDigits:1})}</b></span>
                      <span>Avg view duration <b>{Math.floor(video.averageViewDuration/60)}:{String(Math.floor(video.averageViewDuration%60)).padStart(2,'0')}</b></span><span>Avg viewed <b>{Number(video.averageViewPercentage).toFixed(1)}%</b></span>
                      <span>Likes <b>{Number(video.likes).toLocaleString()}</b></span><span>Comments <b>{Number(video.comments).toLocaleString()}</b></span><span>Subscribers gained <b>{Number(video.subscribersGained).toLocaleString()}</b></span>
                      <button className="youtube-video-close" type="button" onClick={() => setYoutubeExpandedVideos(current => { const next = new Set(current); next.delete(video.id); return next; })}>Back to thumbnail</button>
                    </div>}
                  </div>
                  {!expanded && <><h3>{video.title}</h3><a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">Open Short ↗</a></>}
                </article>;
              })}
            </section>
          </>}
          {site === 'links' && <div className="links-layout">
            <section className="panel link-create-panel" aria-labelledby="create-link-title"><div className="section-header"><div><h2 id="create-link-title">Add a link</h2><p>Use the new tracked URL wherever you want to count clicks.</p></div></div><form className="link-form" onSubmit={addLink}><label htmlFor="link-url">Destination URL</label><input id="link-url" type="url" placeholder="https://example.com/page" value={linkUrl} onChange={event => setLinkUrl(event.target.value)} required maxLength={2000} /><label htmlFor="link-title">Heading <span>(optional)</span></label><input id="link-title" type="text" placeholder="Example: My latest project" value={linkTitle} onChange={event => setLinkTitle(event.target.value)} maxLength={100} /><button type="submit" disabled={linkSaving}>{linkSaving ? 'Creating…' : 'Create tracked link'}</button><p role="status" className="link-message">{linkMessage}</p></form></section>
            <section className="panel link-list-panel" aria-labelledby="link-list-title"><div className="section-header"><div><h2 id="link-list-title">Your links</h2><p>Click counts for {rangeLabel.toLowerCase()} update when you refresh this page.</p></div></div><p role="status" className="link-action-message">{linkActionMessage}</p>{!data?.links?.length ? <p className="link-empty">No links yet. Add one to get started.</p> : <ul className="tracked-links">{data.links.map(link => <li key={link.id}><div className="link-details"><strong>{link.title || link.url}</strong>{link.title && <span className="link-destination">{link.url}</span>}<a href={link.trackedUrl} target="_blank" rel="noreferrer">{link.trackedUrl}</a></div><div className="link-count"><strong>{Number(link.clicks).toLocaleString()}</strong><span>clicks</span></div><div className="link-controls"><button type="button" className="link-copy" onClick={() => copyLink(link)}>{copiedId === link.id ? 'Copied' : 'Copy link'}</button><button type="button" className="link-delete" onClick={() => { setLinkDeleteError(''); setLinkToDelete(link); }}>Delete</button></div></li>)}</ul>}</section>
          </div>}
          {linkToDelete && <div className="reset-overlay" role="presentation"><div className="reset-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-link-title"><h2 id="delete-link-title">Delete this tracked link?</h2><p><strong>{linkToDelete.title || linkToDelete.url}</strong> will disappear from the dashboard. People using its tracked URL will no longer reach the destination. This may take a short time everywhere.</p>{linkDeleteError && <p role="alert" className="link-delete-error">{linkDeleteError}</p>}<div><button type="button" onClick={() => setLinkToDelete(null)} disabled={linkDeleting}>Cancel</button><button type="button" className="link-delete-confirm" onClick={removeLink} disabled={linkDeleting}>{linkDeleting ? 'Deleting…' : 'Delete link'}</button></div></div></div>}
          {resetOpen && <div className="reset-overlay" role="presentation"><div className="reset-dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Reset {workspace.label} counts?</h2><p>Visible counts will start again from zero. This cannot be undone in the dashboard.</p><div><button type="button" onClick={() => setResetOpen(false)} disabled={resetting}>Cancel</button><button type="button" className="reset-confirm" onClick={reset} disabled={resetting}>{resetting ? 'Resetting…' : 'Reset counts'}</button></div></div></div>}
        </main>
      </div>
    </div>
  );
}
