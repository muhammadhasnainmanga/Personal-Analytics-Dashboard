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

function PhoneGlyph({ name }) {
  const props = { width: 21, height: 21, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'bluetooth') return <svg {...props}><path d="M7 7 17 17l-5 4V3l5 4L7 17" /></svg>;
  if (name === 'torch') return <svg {...props}><path d="M9 3h6l2 5-5 4-5-4 2-5Z" /><path d="M12 12v5m-3 4h6m-5-4h3" /></svg>;
  if (name === 'wifi') return <svg {...props}><path d="M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 3a4 4 0 0 1 6 0" /><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" /></svg>;
  if (name === 'dnd') return <svg {...props}><path d="M12 3 20 7v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4Z" /><path d="M8 12h8" /></svg>;
  if (name === 'dark') return <svg {...props}><path d="M20 15.2A8 8 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z" /></svg>;
  if (name === 'rotation') return <svg {...props}><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.7 9a7 7 0 0 1 11.8-2L20 12M4 12l2.5 5a7 7 0 0 0 11.8-2" /></svg>;
  if (name === 'vibrate') return <svg {...props}><rect x="8" y="3" width="8" height="18" rx="2" /><path d="M4 7v10m16-10v10M2 9v6m20-6v6" /></svg>;
  if (name === 'screenshot') return <svg {...props}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 9h.01M21 15l-5-5L6 20" /></svg>;
  if (name === 'find') return <svg {...props}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3m10 7h-3M12 22v-3M2 12h3" /></svg>;
  if (name === 'play') return <svg {...props}><path d="M8 5v14l11-7L8 5Z" /></svg>;
  if (name === 'next') return <svg {...props}><path d="M5 5v14l10-7L5 5Zm11 0v14m4-14v14" /></svg>;
  if (name === 'previous') return <svg {...props}><path d="M19 5v14L9 12l10-7ZM8 5v14M4 5v14" /></svg>;
  if (name === 'mute') return <svg {...props}><path d="M4 10v4h4l5 4V6l-5 4H4Zm13-1 5 6m0-6-5 6" /></svg>;
  return <svg {...props}><circle cx="12" cy="12" r="8" /></svg>;
}

function BatteryGauge({ battery }) {
  const level = Number.isInteger(battery?.level) ? Math.max(0, Math.min(100, battery.level)) : null;
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  const offset = level == null ? circumference : circumference * (1 - level / 100);
  return <div className="battery-gauge-wrap">
    <svg className="battery-gauge" viewBox="0 0 112 112" role="img" aria-label={level == null ? 'Battery status unavailable' : `Battery ${level} percent`}>
      <circle className="battery-gauge-track" cx="56" cy="56" r={radius} />
      <circle className="battery-gauge-progress" cx="56" cy="56" r={radius} strokeDasharray={circumference} strokeDashoffset={offset} transform="rotate(-90 56 56)" />
      {level != null && level > 0 && <circle className="battery-gauge-knob" cx={56 + radius * Math.cos((level / 100 * 360 - 90) * Math.PI / 180)} cy={56 + radius * Math.sin((level / 100 * 360 - 90) * Math.PI / 180)} r="5" />}
      <text className="battery-gauge-value" x="56" y="58">{level == null ? '—' : `${level}%`}</text>
    </svg>
    <div className="battery-gauge-caption"><strong>Battery</strong><span>{battery?.charging ? 'Charging' : battery ? 'Not charging' : 'Unavailable'}</span>{battery?.temperatureC != null && <span>{Number(battery.temperatureC).toFixed(1)}°C</span>}</div>
  </div>;
}

function formatBytes(value) {
  if (!Number.isFinite(value)) return '—';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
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
  const [phonePendingAction, setPhonePendingAction] = useState('');
  const dataQueryRef = useRef(`${site}:${range}`);
  const [phoneActionMessage, setPhoneActionMessage] = useState('');
  const [phoneScreenshotUrl, setPhoneScreenshotUrl] = useState('');
  const [phoneScreenshotState, setPhoneScreenshotState] = useState('');
  const [phoneFiles, setPhoneFiles] = useState([]);
  const [phoneFileError, setPhoneFileError] = useState('');
  const [phoneUploadRows, setPhoneUploadRows] = useState([]);
  const [phoneFilesSending, setPhoneFilesSending] = useState(false);
  const [phoneVolumeDraft, setPhoneVolumeDraft] = useState(0);
  const [phoneBrightnessDraft, setPhoneBrightnessDraft] = useState(0);
  const phoneSliderTimerRef = useRef(null);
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
    const queryKey = `${site}:${range}`;
    if (dataQueryRef.current !== queryKey) {
      dataQueryRef.current = queryKey;
      setData(null);
    }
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
  useEffect(() => {
    if (data?.volume?.value != null) setPhoneVolumeDraft(data.volume.value);
    if (data?.brightness?.value != null) setPhoneBrightnessDraft(data.brightness.value);
  }, [data?.volume?.value, data?.brightness?.value]);
  useEffect(() => () => window.clearTimeout(phoneSliderTimerRef.current), []);
  useEffect(() => () => { if (phoneScreenshotUrl) URL.revokeObjectURL(phoneScreenshotUrl); }, [phoneScreenshotUrl]);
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
  const runPhoneAction = async (action, params = {}) => {
    setPhoneCommandPending(true);
    setPhonePendingAction(action);
    setPhoneActionMessage('Sending command to your laptop…');
    try {
      const response = await fetch(`${API_BASE}/api/phone/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, params }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || result.error || 'Phone command failed');
      if (action === 'set_bluetooth' && result.result?.verified === true && typeof result.result.state === 'boolean') {
        setData(current => current ? { ...current, bluetooth: result.result.state } : current);
      }
      if (action === 'set_volume' && result.result?.verified === true && Number.isFinite(result.result.value)) {
        setPhoneVolumeDraft(result.result.value);
        setData(current => current?.volume ? { ...current, volume: { ...current.volume, value: result.result.value } } : current);
      }
      if (action === 'set_brightness' && result.result?.verified === true && Number.isInteger(result.result.value)) {
        setPhoneBrightnessDraft(result.result.value);
        setData(current => current?.brightness ? { ...current, brightness: { ...current.brightness, value: result.result.value, auto: false } } : current);
      }
      if (action === 'restore_auto_brightness' && result.result?.verified === true) {
        setData(current => current?.brightness ? { ...current, brightness: { ...current.brightness, auto: true } } : current);
      }
      setPhoneActionMessage(result.result?.message || 'Phone command completed.');
      setRefreshKey(value => value + 1);
    } catch (error) {
      setPhoneActionMessage(error.message || 'Phone command failed.');
      setRefreshKey(value => value + 1);
    } finally { setPhoneCommandPending(false); setPhonePendingAction(''); }
  };
  const schedulePhoneSlider = (action, value) => {
    window.clearTimeout(phoneSliderTimerRef.current);
    phoneSliderTimerRef.current = window.setTimeout(() => { void runPhoneAction(action, { value: Number(value) }); }, 450);
  };
  const capturePhoneScreenshot = async () => {
    setPhoneScreenshotState('Capturing…');
    setPhoneActionMessage('');
    try {
      const response = await fetch(`${API_BASE}/api/phone/screenshot`, { method: 'POST', cache: 'no-store' });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error?.message || error.error || 'Screenshot failed.');
      }
      const blob = await response.blob();
      if (!blob.size || blob.size > 8 * 1024 * 1024) throw new Error('Screenshot is empty or over the 8 MB limit.');
      const nextUrl = URL.createObjectURL(blob);
      setPhoneScreenshotUrl(nextUrl);
      setPhoneScreenshotState('Temporary preview. Not saved to Azure.');
    } catch (error) { setPhoneScreenshotState(error.message || 'Screenshot failed.'); }
  };
  const selectPhoneFiles = filesLike => {
    const selected = [...filesLike];
    const accepted = new Set(['mp3', 'm4a', 'wav', 'flac', 'ogg', 'opus']);
    const total = selected.reduce((sum, file) => sum + file.size, 0);
    const invalid = selected.find(file => !accepted.has(file.name.split('.').pop()?.toLowerCase()) || file.name.includes('..') || /[\\/]/.test(file.name) || file.size > 25 * 1024 * 1024);
    if (invalid) { setPhoneFiles([]); setPhoneFileError(`${invalid.name}: choose MP3, M4A, WAV, FLAC, OGG or OPUS files under 25 MB each.`); return; }
    if (total > 50 * 1024 * 1024) { setPhoneFiles([]); setPhoneFileError('Selected files exceed the 50 MB batch limit.'); return; }
    setPhoneFiles(selected);
    setPhoneUploadRows([]);
    setPhoneFileError('');
  };
  const sendPhoneFiles = async () => {
    if (!phoneFiles.length || phoneFilesSending) return;
    setPhoneFilesSending(true);
    const rows = phoneFiles.map(file => ({ name: file.name, size: file.size, progress: 0, status: 'waiting', message: '' }));
    setPhoneUploadRows(rows);
    for (let index = 0; index < phoneFiles.length; index++) {
      const file = phoneFiles[index];
      setPhoneUploadRows(current => current.map((row, i) => i === index ? { ...row, status: 'sending' } : row));
      const result = await new Promise(resolve => {
        const xhr = new XMLHttpRequest();
        const form = new FormData();
        form.append('file', file, file.name);
        xhr.open('POST', `${API_BASE}/api/phone/files`);
        xhr.responseType = 'json';
        xhr.timeout = 120000;
        xhr.upload.onprogress = event => {
          if (event.lengthComputable) setPhoneUploadRows(current => current.map((row, i) => i === index ? { ...row, progress: Math.round(event.loaded / event.total * 100) } : row));
        };
        xhr.onload = () => {
          const payload = xhr.response;
          const ok = xhr.status >= 200 && xhr.status < 300;
          resolve({ ok, message: ok ? payload?.result?.message || 'Copied and verified.' : payload?.error?.message || 'File transfer failed.' });
        };
        xhr.onerror = () => resolve({ ok: false, message: 'Network error during transfer.' });
        xhr.ontimeout = () => resolve({ ok: false, message: 'File transfer timed out.' });
        xhr.send(form);
      });
      setPhoneUploadRows(current => current.map((row, i) => i === index ? { ...row, progress: result.ok ? 100 : row.progress, status: result.ok ? 'completed' : 'failed', message: result.message } : row));
    }
    setPhoneFilesSending(false);
    setRefreshKey(value => value + 1);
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

          {site === 'phone' && <div className="phone-dashboard">
            <section className="panel phone-overview-panel" aria-labelledby="phone-status-title">
              <div className="section-header"><div><h2 id="phone-status-title">Device status</h2><p>Updated from the laptop agent every 15 seconds.</p></div></div>
              <div className="phone-overview">
                <BatteryGauge battery={data?.battery} />
                <div className="phone-connection-grid">
                  <div className="phone-connection-item"><span>Agent</span><strong className={`phone-state-label ${!apiError && data?.agentOnline ? 'is-connected' : 'is-disconnected'}`}><i aria-hidden="true" />{apiError ? 'Unavailable' : data?.agentOnline ? 'Online' : 'Offline'}</strong><small>{data?.agentLastSeenAt ? `Last heartbeat ${new Date(data.agentLastSeenAt).toLocaleTimeString()}` : 'Laptop agent is not connected'}</small></div>
                  <div className="phone-connection-item"><span>Phone</span><strong className={`phone-state-label ${data?.phoneState === 'connected' ? 'is-connected' : 'is-disconnected'}`}><i aria-hidden="true" />{apiError ? 'Unknown' : data?.phoneState === 'connected' ? 'Connected' : data?.phoneState === 'unauthorized' ? 'Unauthorized' : data?.agentOnline ? 'Offline' : 'Waiting'}</strong><small>{apiError ? 'Phone API could not be reached.' : data?.phoneReason || (data?.phoneCheckedAt ? `Checked ${new Date(data.phoneCheckedAt).toLocaleTimeString()}` : 'Waiting for phone status')}</small></div>
                  <div className="phone-connection-item"><span>Bluetooth</span><strong>{data?.bluetooth == null ? 'Unknown' : data.bluetooth ? 'On' : 'Off'}</strong><small>Verified from Android settings</small></div>
                  <div className="phone-connection-item"><span>Wi‑Fi</span><strong>{data?.wifi == null ? 'Unknown' : data.wifi ? 'On' : 'Off'}</strong><small>Read only; turning it off would cut ADB</small></div>
                </div>
              </div>
              {(!data?.agentOnline || data?.phoneState !== 'connected' || apiError) && <p className="phone-availability-note" role="status">{apiError ? 'Check the Azure phone routes and Cloudflare proxy settings.' : !data?.agentOnline ? 'Laptop agent is offline. Start it on the Windows laptop.' : data?.phoneState === 'unauthorized' ? 'Unlock the phone and approve the ADB authorization prompt.' : data?.phoneReason || 'Phone is not reachable.'}</p>}
            </section>

            <section className="panel phone-controls-panel" aria-labelledby="phone-controls-title">
              <div className="section-header"><div><h2 id="phone-controls-title">Controls</h2><p>Each change is checked against the phone’s reported state.</p></div></div>
              <div className="phone-toggle-grid">
                {[
                  { id: 'bluetooth', label: 'Bluetooth', value: data?.bluetooth, action: 'set_bluetooth' },
                  { id: 'torch', label: 'Torch', value: data?.torch, action: 'set_torch' },
                  { id: 'wifi', label: 'Wi‑Fi', value: data?.wifi, readOnly: true },
                  { id: 'dnd', label: 'Do Not Disturb', value: data?.dnd, action: 'set_dnd' },
                  { id: 'dark', label: 'Dark mode', value: data?.darkMode, action: 'set_dark_mode' },
                  { id: 'rotation', label: 'Rotation lock', value: data?.rotationLocked, action: 'set_rotation_lock' },
                ].map(control => <div className="phone-control" key={control.id}>
                  <button type="button" className={`phone-round-control ${control.value === true ? 'is-on' : ''} ${phonePendingAction === control.action ? 'is-pending' : ''}`} aria-label={`${control.label}: ${phonePendingAction === control.action ? 'updating' : control.value == null ? 'unknown' : control.value ? 'on' : 'off'}`} aria-busy={phonePendingAction === control.action} aria-pressed={control.value === true} title={control.readOnly ? 'Wi‑Fi status only; off would disconnect ADB' : `${control.label} ${control.value ? 'off' : 'on'}`} disabled={control.readOnly || control.value == null || !data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={() => runPhoneAction(control.action, { enabled: control.value !== true })}><PhoneGlyph name={control.id} /></button>
                  <strong>{control.label}</strong><span>{phonePendingAction === control.action ? 'Updating…' : control.value == null ? control.readOnly ? 'Status only' : 'Unknown' : control.value ? 'On' : 'Off'}</span>
                </div>)}
                <div className="phone-control"><button type="button" className="phone-round-control" aria-label="Vibrate 500 milliseconds" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={() => runPhoneAction('vibrate', { durationMs: 500 })}><PhoneGlyph name="vibrate" /></button><strong>Vibrate</strong><span>500 ms</span></div>
                <div className="phone-control"><button type="button" className="phone-round-control" aria-label="Capture temporary screenshot" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={capturePhoneScreenshot}><PhoneGlyph name="screenshot" /></button><strong>Screenshot</strong><span>Temporary</span></div>
                <div className="phone-control"><button type="button" className="phone-round-control" aria-label="Find my phone" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={() => runPhoneAction('find_phone')}><PhoneGlyph name="find" /></button><strong>Find phone</strong><span>Sound + vibrate</span></div>
              </div>
              <div className="phone-vibration-choices" aria-label="Vibration duration"><span>Vibration</span>{[200, 500, 2000, 10000].map(ms => <button key={ms} type="button" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={() => runPhoneAction('vibrate', { durationMs: ms })}>{ms >= 1000 ? `${ms / 1000}s` : `${ms}ms`}</button>)}</div>

              <div className="phone-slider-grid">
                <label className="phone-slider"><span><strong>Media volume</strong><b>{data?.volume?.value == null ? '—' : `${phoneVolumeDraft}%`}</b></span><input type="range" min="0" max="100" step="1" value={phoneVolumeDraft} disabled={!data?.agentOnline || data?.phoneState !== 'connected' || data?.volume == null || phoneCommandPending} onChange={event => { const value = event.target.value; setPhoneVolumeDraft(Number(value)); schedulePhoneSlider('set_volume', value); }} /><small>Phone read-back: {data?.volume?.value == null ? 'unknown' : `${data.volume.value}%`}</small></label>
                <label className="phone-slider"><span><strong>Brightness</strong><b>{data?.brightness?.value == null ? '—' : phoneBrightnessDraft}</b></span><input type="range" min="0" max="255" step="1" value={phoneBrightnessDraft} disabled={!data?.agentOnline || data?.phoneState !== 'connected' || data?.brightness == null || data?.brightness?.auto || phoneCommandPending} onChange={event => { const value = event.target.value; setPhoneBrightnessDraft(Number(value)); schedulePhoneSlider('set_brightness', value); }} /><small>{data?.brightness?.auto ? 'Auto mode is on.' : data?.brightness ? `Manual mode · phone read-back ${data.brightness.value}` : 'Phone read-back unavailable'}</small><button type="button" className="phone-text-button" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || data?.brightness?.auto || phoneCommandPending} onClick={() => runPhoneAction('restore_auto_brightness')}>Restore auto brightness</button></label>
              </div>
              <div className="phone-media-row"><span>Media</span><button type="button" aria-label="Play or pause" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={() => runPhoneAction('media_control', { control: 'play_pause' })}><PhoneGlyph name="play" /></button><button type="button" aria-label="Previous track" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={() => runPhoneAction('media_control', { control: 'previous' })}><PhoneGlyph name="previous" /></button><button type="button" aria-label="Next track" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneCommandPending} onClick={() => runPhoneAction('media_control', { control: 'next' })}><PhoneGlyph name="next" /></button><button type="button" className="phone-mute-button" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || data?.volume?.muted == null || phoneCommandPending} onClick={() => runPhoneAction('toggle_mute')}><PhoneGlyph name="mute" />{data?.volume?.muted ? 'Unmute' : 'Mute'}</button></div>
              <p className={`phone-command-message ${phoneActionMessage && !/verified|set to|on\.|off\.|sent:|requested/i.test(phoneActionMessage) ? 'is-error' : ''}`} role="status">{phoneCommandPending ? 'Sending command…' : phoneActionMessage || 'Action results appear here after phone read-back.'}</p>
            </section>

            <section className="panel phone-file-panel" aria-labelledby="phone-files-title">
              <div className="section-header"><div><h2 id="phone-files-title">Send audio to Music</h2><p>MP3, M4A, WAV, FLAC, OGG or OPUS · 25 MB each · 50 MB per batch.</p></div></div>
              <div className="phone-file-pickers"><label className="phone-picker-button">Choose audio files<input type="file" multiple accept=".mp3,.m4a,.wav,.flac,.ogg,.opus,audio/*" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneFilesSending} onChange={event => selectPhoneFiles(event.target.files || [])} /></label><label className="phone-picker-button">Choose folder<input type="file" multiple webkitdirectory="" directory="" accept=".mp3,.m4a,.wav,.flac,.ogg,.opus,audio/*" disabled={!data?.agentOnline || data?.phoneState !== 'connected' || phoneFilesSending} onChange={event => selectPhoneFiles(event.target.files || [])} /></label><span>{phoneFiles.length ? `${phoneFiles.length} files · ${formatBytes(phoneFiles.reduce((sum, file) => sum + file.size, 0))}` : 'Nothing selected'}</span></div>
              {phoneFileError && <p className="phone-inline-error" role="alert">{phoneFileError}</p>}
              {!!phoneFiles.length && <ul className="phone-file-list">{phoneFiles.map((file, index) => { const row = phoneUploadRows[index]; return <li key={`${file.name}-${file.lastModified}-${index}`}><div><strong>{file.name}</strong><span>{formatBytes(file.size)}{row?.message ? ` · ${row.message}` : ''}</span></div>{row ? <div className={`phone-file-progress ${row.status}`} role="progressbar" aria-valuenow={row.progress} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${row.progress}%` }} /></div> : <span className="phone-file-state">Ready</span>}</li>; })}</ul>}
              <button type="button" className="refresh-button phone-send-button" disabled={!phoneFiles.length || phoneFilesSending || !data?.agentOnline || data?.phoneState !== 'connected'} onClick={sendPhoneFiles}>{phoneFilesSending ? 'Sending files…' : `Send ${phoneFiles.length ? phoneFiles.length : ''} to Music`}</button>
              <p className="phone-file-note">Files stream through memory, land in <code>/sdcard/Music/</code>, and are removed from the agent’s temporary folder after each attempt.</p>
            </section>

            <section className="panel phone-screenshot-panel" aria-labelledby="phone-screenshot-title">
              <div className="section-header"><div><h2 id="phone-screenshot-title">Screenshot</h2><p>{phoneScreenshotState || 'A new capture replaces the current temporary preview.'}</p></div></div>
              {phoneScreenshotUrl ? <div className="phone-screenshot-preview"><img src={phoneScreenshotUrl} alt="Temporary screenshot of the phone screen" /><button type="button" className="phone-text-button" onClick={() => { URL.revokeObjectURL(phoneScreenshotUrl); setPhoneScreenshotUrl(''); setPhoneScreenshotState('Preview cleared from this browser.'); }}>Clear preview</button></div> : <div className="phone-screenshot-empty">No screenshot captured</div>}
            </section>

            <section className="panel phone-audit-panel" aria-labelledby="phone-audit-title">
              <div className="section-header"><div><h2 id="phone-audit-title">Recent actions</h2><p>Latest 30 actions in this Azure process. They clear if Azure restarts.</p></div></div>
              {data?.audit?.length ? <ul className="phone-audit-list">{data.audit.map((entry, index) => <li key={`${entry.at}-${index}`}><time dateTime={entry.at}>{new Date(entry.at).toLocaleTimeString()}</time><strong>{entry.action.replaceAll('_', ' ')}</strong><span className={`phone-audit-status ${entry.status}`}>{entry.status}</span><small>{entry.message || 'No result detail'}</small></li>)}</ul> : <p className="phone-audit-empty">No phone actions yet.</p>}
            </section>
          </div>}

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
