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
  if (name === 'music') return <svg {...props}><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>;
  if (name === 'control') return <svg {...props}><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></svg>;
  if (name === 'sound') return <svg {...props}><path d="M4 10v4h4l5 4V6l-5 4H4Z" /><path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" /></svg>;
  if (name === 'screen') return <svg {...props}><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M8 9h.01M21 15l-5-5L6 20" /></svg>;
  if (name === 'back') return <svg {...props}><path d="m15 18-6-6 6-6" /></svg>;
  if (name === 'home') return <svg {...props}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z" /></svg>;
  if (name === 'brightness') return <svg {...props}><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
  return <svg {...props}><circle cx="12" cy="12" r="8" /></svg>;
}

function ConnectionWheel({ title, link, connected, detail }) {
  const radius = 43;
  const length = 2 * Math.PI * radius;
  const dash = connected ? length * .91 : length * .07;
  return <div className={`phone-wheel ${connected ? 'is-connected' : ''}`}>
    <svg viewBox="0 0 108 108" aria-hidden="true">
      <circle className="phone-wheel-track" cx="54" cy="54" r={radius} />
      <circle className="phone-wheel-arc" cx="54" cy="54" r={radius} strokeDasharray={`${dash} ${length - dash}`} transform="rotate(-90 54 54)" />
      <text className="phone-wheel-state" x="54" y="52">{connected ? 'Connected' : 'Not connected'}</text>
      <text className="phone-wheel-link" x="54" y="68">{link}</text>
    </svg>
    <strong>{title}</strong>
    <span>{detail}</span>
  </div>;
}

function PhoneBody({ width, online, children, onHome }) {
  const rotorRef = useRef(null);
  const suppressClickRef = useRef(false);
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, x: 0, y: 0, frame: 0, pointerId: null });
  const depth = width * .1154;
  const handlePointerDown = event => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || event.button > 0 || event.target.closest('button,input,select,textarea')) return;
    const rotor = rotorRef.current;
    if (!rotor) return;
    dragRef.current = { active: true, moved: false, startX: event.clientX, startY: event.clientY, x: 0, y: 0, frame: 0, pointerId: event.pointerId };
    rotor.style.transition = 'none';
  };
  const handlePointerMove = event => {
    const drag = dragRef.current;
    const rotor = rotorRef.current;
    if (!drag.active || !rotor) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    if (!drag.moved) {
      drag.moved = true;
      try { rotor.setPointerCapture(event.pointerId); } catch { /* Keep tracking through the normal pointer sequence. */ }
    }
    drag.x = Math.max(-178, Math.min(178, dx / Math.max(width, 1) * 356));
    drag.y = Math.max(-30, Math.min(30, -dy / Math.max(width * 2.118, 1) * 60));
    if (drag.frame) return;
    drag.frame = requestAnimationFrame(() => {
      drag.frame = 0;
      rotor.style.transform = `rotateX(${drag.y}deg) rotateY(${drag.x}deg)`;
      rotor.style.setProperty('--glare-x', `${50 + drag.x * .22}%`);
      rotor.style.setProperty('--glare-y', `${50 - drag.y * .5}%`);
      rotor.style.setProperty('--phone-shadow-x', `${-drag.x * .16}px`);
      rotor.style.setProperty('--phone-shadow-y', `${12 + drag.y * .35}px`);
    });
  };
  const handlePointerUp = event => {
    const drag = dragRef.current;
    const rotor = rotorRef.current;
    if (!drag.active || !rotor) return;
    drag.active = false;
    if (drag.frame) cancelAnimationFrame(drag.frame);
    if (drag.moved) {
      suppressClickRef.current = true;
      rotor.style.transition = 'transform 900ms cubic-bezier(.2,1.16,.36,1), filter 900ms ease';
      rotor.style.transform = 'rotateX(0deg) rotateY(0deg)';
      rotor.style.setProperty('--glare-x', '55%');
      rotor.style.setProperty('--glare-y', '12%');
      rotor.style.setProperty('--phone-shadow-x', '0px');
      rotor.style.setProperty('--phone-shadow-y', '14px');
      window.setTimeout(() => { suppressClickRef.current = false; }, 0);
    }
    try { rotor.releasePointerCapture(event.pointerId); } catch { /* Pointer capture may already be released. */ }
  };
  return <div className="phone-stage" style={{ '--phone-width': `${width}px`, '--phone-height': `${width * 2.118}px`, '--phone-depth': `${depth}px` }}>
    <div className="phone-rotor" ref={rotorRef} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} onClickCapture={event => { if (suppressClickRef.current) { event.preventDefault(); event.stopPropagation(); suppressClickRef.current = false; } }}>
      <div className="phone-depth-stack" aria-hidden="true">{Array.from({ length: 16 }, (_, index) => <i key={index} style={{ transform: `translateZ(${-depth / 2 + depth * index / 15}px)` }} />)}</div>
      <div className={`phone-face phone-front ${online ? 'is-lit' : 'is-black'}`}>
        <div className="phone-glare" aria-hidden="true" />
        {online ? children : null}
        {online && <button className="phone-home-bar" aria-label="Return to Phone home" onClick={onHome} />}
      </div>
      <div className="phone-face phone-back" aria-hidden="true">
        <div className="phone-camera-pill"><i /><i /></div><span className="phone-camera-flash" /><span className="phone-camera-mic" /><span className="phone-wordmark">vivo</span>
      </div>
      <i className="phone-side-button phone-side-power" aria-hidden="true" /><i className="phone-side-button phone-side-volume-one" aria-hidden="true" /><i className="phone-side-button phone-side-volume-two" aria-hidden="true" /><i className="phone-side-button phone-side-assistant" aria-hidden="true" />
    </div>
  </div>;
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

function PhoneExperience({
  data, apiError, now, phoneWidth, phoneApp, setPhoneApp, phoneCommandPending,
  phonePendingAction, phoneActionMessage, runPhoneAction, phoneVolumeDraft,
  setPhoneVolumeDraft, phoneBrightnessDraft, setPhoneBrightnessDraft,
  commitPhoneSlider, phoneFiles, selectPhoneFiles, phoneFileError,
  phoneUploadRows, phoneFilesSending, sendPhoneFiles, phoneScreenshotState,
  capturePhoneScreenshot, phoneWifiConfirm, setPhoneWifiConfirm,
  phoneDragOver, setPhoneDragOver, terminalEntries, terminalRef, clearTerminal,
}) {
  const connected = !apiError && data?.agentOnline === true && data?.phoneState === 'connected';
  const battery = data?.battery;
  const checkedAt = data?.phoneCheckedAt ? new Date(data.phoneCheckedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '—';
  const batteryLine = battery
    ? `Battery ${battery.level}%, ${battery.charging ? 'charging' : 'not charging'}${battery.temperatureC == null ? '' : `, ${battery.temperatureC.toFixed(1)}°C`}. Checked ${checkedAt}.`
    : `Battery unavailable. Checked ${checkedAt}.`;
  const phoneStateDetail = apiError ? 'Azure API unavailable' : !data?.agentOnline ? 'Start the agent on your laptop' : data?.phoneState === 'unauthorized' ? 'Approve ADB on the phone' : data?.phoneState === 'connected' ? 'ADB read-back live' : 'Phone unreachable; cable may be needed';
  const appTitles = {
    music: ['Music', 'Send audio files to the phone.'],
    control: ['Control', 'System controls and screen levels.'],
    sound: ['Sound', 'Media volume, vibration and playback.'],
    screen: ['Screen', 'Capture a temporary phone screenshot.'],
  };
  const toggleList = [
    { id: 'bluetooth', label: 'Bluetooth', value: data?.bluetooth, action: 'set_bluetooth' },
    { id: 'torch', label: 'Torch', value: data?.torch, action: 'set_torch' },
    { id: 'dark', label: 'Dark mode', value: data?.darkMode, action: 'set_dark_mode' },
    { id: 'dnd', label: 'Focus', value: data?.dnd, action: 'set_dnd' },
    { id: 'rotation', label: 'Rotation lock', value: data?.rotationLocked, action: 'set_rotation_lock' },
    { id: 'wifi', label: 'Wi‑Fi', value: data?.wifi, action: 'set_wifi' },
  ];
  const invokeToggle = control => {
    if (control.value == null || phoneCommandPending) return;
    if (control.id === 'wifi' && control.value === true) { setPhoneWifiConfirm(true); return; }
    void runPhoneAction(control.action, { enabled: control.value !== true });
  };
  const renderToggle = control => <button key={control.id} type="button" className={`phone-toggle ${control.value === true ? 'is-on' : ''} ${phonePendingAction === control.action ? 'is-pending' : ''}`} aria-label={`${control.label}: ${phonePendingAction === control.action ? 'updating' : control.value == null ? 'unknown' : control.value ? 'on' : 'off'}`} aria-pressed={control.value === true} aria-busy={phonePendingAction === control.action} disabled={!connected || control.value == null || phoneCommandPending} onClick={() => invokeToggle(control)}><span className="phone-toggle-circle"><PhoneGlyph name={control.id} /></span><span>{phonePendingAction === control.action ? 'Updating…' : control.label}</span></button>;
  const renderVerticalSlider = ({ label, value, min = 0, max, unit = '', disabled = false, onChange, onCommit, icon }) => <label className={`phone-vertical-slider ${disabled ? 'is-disabled' : ''}`}>
    <b>{Number.isFinite(value) ? `${value}${unit}` : '—'}</b>
    <input aria-label={label} type="range" min={min} max={max} step="1" value={Number.isFinite(value) ? value : min} disabled={disabled} onChange={event => onChange(Number(event.target.value))} onPointerUp={event => onCommit(Number(event.currentTarget.value))} onKeyUp={event => onCommit(Number(event.currentTarget.value))} />
    <span><PhoneGlyph name={icon} />{label}</span>
  </label>;

  const homeApps = [
    { id: 'music', label: 'Music', icon: 'music', tone: 'music' },
    { id: 'control', label: 'Control', icon: 'control', tone: 'control' },
    { id: 'sound', label: 'Sound', icon: 'sound', tone: 'sound' },
    { id: 'screen', label: 'Screen', icon: 'screen', tone: 'screen' },
  ];
  const filesTotal = phoneFiles.reduce((sum, file) => sum + file.size, 0);
  return <div className="phone-console">
    <section className="phone-console-left" aria-label="Phone connection and results">
      <header className="phone-console-heading"><h1>Connection</h1><p>{batteryLine}</p></header>
      <div className="phone-wheels">
        <ConnectionWheel title="Dashboard" link="Azure" connected={!apiError} detail={!apiError ? 'Backend responding' : 'Azure is unavailable'} />
        <ConnectionWheel title="Laptop agent" link="WSS" connected={!apiError && data?.agentOnline === true} detail={!apiError && data?.agentOnline ? 'Heartbeat recent' : 'Start agent on laptop'} />
        <ConnectionWheel title="Phone" link="ADB" connected={connected} detail={connected ? 'Phone read-back live' : phoneStateDetail} />
      </div>
      <section className="phone-terminal" aria-label="Phone action results">
        <header className="phone-terminal-bar"><span className="phone-terminal-dots" aria-hidden="true"><i /><i /><i /></span><strong>phone — result</strong><button type="button" onClick={clearTerminal}>Clear</button></header>
        <div className="phone-terminal-body" ref={terminalRef} role="log" aria-live="polite" aria-relevant="additions text">
          {terminalEntries.map(entry => <div className={`phone-terminal-line ${entry.tone}`} key={entry.id}><span className="phone-terminal-prompt">&gt;</span><time dateTime={entry.at}>{new Date(entry.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</time><b>{entry.action}</b><span>{entry.message || entry.status}</span></div>)}
          {phoneCommandPending && <div className="phone-terminal-line warning"><span className="phone-terminal-prompt">&gt;</span><time>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</time><b>{phonePendingAction.replaceAll('_', ' ') || 'phone'}</b><span>{phoneActionMessage || 'working…'}</span></div>}
          <div className="phone-terminal-cursor"><span>&gt;</span><i /></div>
        </div>
      </section>
    </section>

    <PhoneBody width={phoneWidth} online={connected} onHome={() => setPhoneApp('home')}>
      <div className="phone-screen-content">
        <div className="phone-statusbar"><span>{now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span><i className="phone-dynamic-island" /><span className="phone-status-battery"><span>{battery?.level ?? '—'}%</span><i><b style={{ width: `${battery?.level ?? 0}%` }} /></i></span></div>
        {phoneApp === 'home' ? <>
          <div className="phone-home-clock"><strong>{now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</strong><span>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false })}</span></div>
          <div className="phone-battery-widget"><div><strong>{battery?.level == null ? '—' : `${battery.level}%`}</strong><span>{battery?.charging ? 'Charging' : 'Not charging'}{battery?.temperatureC == null ? '' : ` · ${battery.temperatureC.toFixed(1)}°C`}</span></div><i><b style={{ width: `${battery?.level ?? 0}%` }} /></i></div>
          <div className="phone-app-grid">{homeApps.map(app => <button type="button" className="phone-app-launch" key={app.id} onClick={() => setPhoneApp(app.id)}><span className={`phone-app-icon ${app.tone}`}><PhoneGlyph name={app.icon} /></span><b>{app.label}</b></button>)}</div>
          <div className="phone-page-dots" aria-label="Home screen page 1 of 2"><i className="active" /><i /></div>
          <div className="phone-dock">
            <button type="button" aria-label="Find phone" onClick={() => runPhoneAction('find_phone')}><PhoneGlyph name="find" /></button>
            <button type="button" aria-label="Vibrate" onClick={() => runPhoneAction('vibrate', { durationMs: 500 })}><PhoneGlyph name="vibrate" /></button>
            <button type="button" aria-label="Open Music" onClick={() => setPhoneApp('music')}><PhoneGlyph name="music" /></button>
            <button type="button" aria-label="Toggle torch" aria-pressed={data?.torch === true} onClick={() => runPhoneAction('set_torch', { enabled: data?.torch !== true })}><PhoneGlyph name="torch" /></button>
          </div>
        </> : <>
          <header className="phone-app-header"><button type="button" aria-label="Back to Phone home" onClick={() => setPhoneApp('home')}><PhoneGlyph name="back" /></button><div><h2>{appTitles[phoneApp]?.[0]}</h2><p>{appTitles[phoneApp]?.[1]}</p></div></header>
          {phoneApp === 'music' && <div className="phone-app-scroll phone-music-app">
            <div className={`phone-dropzone ${phoneDragOver ? 'is-dragover' : ''}`} onDragOver={event => { event.preventDefault(); setPhoneDragOver(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPhoneDragOver(false); }} onDrop={event => { event.preventDefault(); setPhoneDragOver(false); selectPhoneFiles(event.dataTransfer.files); }}><PhoneGlyph name="music" /><strong>Drop audio files here</strong><span>MP3, M4A, WAV, FLAC, OGG or OPUS</span><div><label className="phone-file-pick">Choose files<input type="file" multiple accept=".mp3,.m4a,.wav,.flac,.ogg,.opus,audio/*" disabled={!connected || phoneFilesSending} onChange={event => selectPhoneFiles(event.target.files || [])} /></label><label className="phone-file-pick">Choose folder<input type="file" multiple webkitdirectory="" directory="" accept=".mp3,.m4a,.wav,.flac,.ogg,.opus,audio/*" disabled={!connected || phoneFilesSending} onChange={event => selectPhoneFiles(event.target.files || [])} /></label></div><small>Up to 25 MB per file · 50 MB per batch</small></div>
            {phoneFileError && <p className="phone-inline-error" role="alert">{phoneFileError}</p>}
            {!!phoneFiles.length && <div className="phone-music-file-summary">{phoneFiles.length} files · {formatBytes(filesTotal)}</div>}
            {!!phoneFiles.length && <ul className="phone-music-file-list">{phoneFiles.map((file, index) => { const row = phoneUploadRows[index]; return <li key={`${file.name}-${file.lastModified}-${index}`}><div><strong>{file.name}</strong><span>{formatBytes(file.size)}{row?.message ? ` · ${row.message}` : ''}</span></div>{row ? <span className={`phone-file-result ${row.status}`}>{row.status === 'sending' ? `${row.progress}%` : row.status === 'completed' ? 'Verified' : row.status === 'failed' ? 'Failed' : 'Waiting'}</span> : <span className="phone-file-result">Ready</span>}</li>; })}</ul>}
            <button type="button" className="phone-primary-action" disabled={!phoneFiles.length || phoneFilesSending || !connected} onClick={sendPhoneFiles}>{phoneFilesSending ? 'Sending…' : `Send ${phoneFiles.length ? phoneFiles.length : ''} to Music`}</button>
          </div>}
          {phoneApp === 'control' && <div className="phone-app-scroll phone-control-app">
            <div className="phone-control-toggle-grid">{toggleList.map(renderToggle)}</div>
            <div className="phone-frosted-sliders">
              {renderVerticalSlider({ label: 'Brightness', icon: 'brightness', value: phoneBrightnessDraft, max: 255, disabled: !connected || !data?.brightness || phoneCommandPending, onChange: setPhoneBrightnessDraft, onCommit: value => commitPhoneSlider('set_brightness', value) })}
              {renderVerticalSlider({ label: 'Volume', icon: 'sound', value: phoneVolumeDraft, max: 100, unit: '%', disabled: !connected || !data?.volume || phoneCommandPending, onChange: setPhoneVolumeDraft, onCommit: value => commitPhoneSlider('set_volume', value) })}
            </div>
            {data?.brightness?.auto && <p className="phone-auto-indicator">Auto brightness is on</p>}
            <button type="button" className="phone-app-text-action" disabled={!connected || phoneCommandPending || data?.brightness?.auto} onClick={() => runPhoneAction('restore_auto_brightness')}>Restore auto brightness</button>
          </div>}
          {phoneApp === 'sound' && <div className="phone-app-scroll phone-sound-app">
            {renderVerticalSlider({ label: 'Volume', icon: 'sound', value: phoneVolumeDraft, max: 100, unit: '%', disabled: !connected || !data?.volume || phoneCommandPending, onChange: setPhoneVolumeDraft, onCommit: value => commitPhoneSlider('set_volume', value) })}
            <button type="button" className="phone-sound-mute" disabled={!connected || phoneCommandPending || data?.volume?.muted == null} onClick={() => runPhoneAction('toggle_mute')}>{data?.volume?.muted ? 'Unmute' : 'Mute'}</button>
            <div className="phone-sound-segment" aria-label="Vibration duration">{[200, 500, 2000, 10000].map(ms => <button key={ms} type="button" disabled={!connected || phoneCommandPending} onClick={() => runPhoneAction('vibrate', { durationMs: ms })}>{ms >= 1000 ? `${ms / 1000}s` : `${ms}ms`}</button>)}</div>
            <div className="phone-sound-media"><button type="button" aria-label="Previous track" disabled={!connected || phoneCommandPending} onClick={() => runPhoneAction('media_control', { control: 'previous' })}><PhoneGlyph name="previous" /></button><button type="button" aria-label="Play or pause" disabled={!connected || phoneCommandPending} onClick={() => runPhoneAction('media_control', { control: 'play_pause' })}><PhoneGlyph name="play" /></button><button type="button" aria-label="Next track" disabled={!connected || phoneCommandPending} onClick={() => runPhoneAction('media_control', { control: 'next' })}><PhoneGlyph name="next" /></button></div>
          </div>}
          {phoneApp === 'screen' && <div className="phone-app-scroll phone-screen-app"><p>{phoneScreenshotState || 'Capture a temporary image of the connected phone.'}</p><button type="button" className="phone-screen-capture" disabled={!connected || phoneCommandPending} onClick={capturePhoneScreenshot}><PhoneGlyph name="screen" /><span>{phoneCommandPending && phonePendingAction === 'screenshot' ? 'Capturing…' : 'Capture screen'}</span></button><span className="phone-screen-privacy">Screenshot bytes stay in memory until you save or cancel.</span></div>}
        </>}
      </div>
    </PhoneBody>

    {phoneWifiConfirm && <div className="phone-wifi-confirm" role="presentation"><div role="dialog" aria-modal="true" aria-labelledby="phone-wifi-title"><h2 id="phone-wifi-title">Turn Wi‑Fi off?</h2><p>This will disconnect the laptop’s ADB link. You may need to reconnect the phone by cable before remote control works again.</p><div><button type="button" onClick={() => setPhoneWifiConfirm(false)}>Cancel</button><button type="button" className="danger" disabled={phoneCommandPending} onClick={() => { setPhoneWifiConfirm(false); void runPhoneAction('set_wifi', { enabled: false }); }}>Turn off Wi‑Fi</button></div></div></div>}
  </div>;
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
  const [phoneViewerOpen, setPhoneViewerOpen] = useState(false);
  const [phoneViewerZoom, setPhoneViewerZoom] = useState(1);
  const [phoneViewerSaved, setPhoneViewerSaved] = useState(false);
  const [phoneCaptureAt, setPhoneCaptureAt] = useState(null);
  const [phoneCaptureName, setPhoneCaptureName] = useState('');
  const [phoneWifiConfirm, setPhoneWifiConfirm] = useState(false);
  const [phoneApp, setPhoneApp] = useState('home');
  const [phoneNow, setPhoneNow] = useState(() => new Date());
  const [phoneWindowSize, setPhoneWindowSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [phoneDragOver, setPhoneDragOver] = useState(false);
  const [phoneTerminalClearedAt, setPhoneTerminalClearedAt] = useState(0);
  const [phoneLocalAudit, setPhoneLocalAudit] = useState([]);
  const phoneTerminalRef = useRef(null);
  const phoneBusyRef = useRef(false);
  const [phoneFiles, setPhoneFiles] = useState([]);
  const [phoneFileError, setPhoneFileError] = useState('');
  const [phoneUploadRows, setPhoneUploadRows] = useState([]);
  const [phoneFilesSending, setPhoneFilesSending] = useState(false);
  const [phoneVolumeDraft, setPhoneVolumeDraft] = useState(0);
  const [phoneBrightnessDraft, setPhoneBrightnessDraft] = useState(0);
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
  useEffect(() => () => { if (phoneScreenshotUrl) URL.revokeObjectURL(phoneScreenshotUrl); }, [phoneScreenshotUrl]);
  useEffect(() => {
    if (!phoneViewerOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = event => {
      if (event.key === 'Escape') closePhoneViewer();
      if (event.key === '+' || event.key === '=') setPhoneViewerZoom(value => Math.min(4, value + .1));
      if (event.key === '-') setPhoneViewerZoom(value => Math.max(.2, value - .1));
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', onKey); };
  }, [phoneViewerOpen, phoneViewerSaved, phoneScreenshotUrl]);
  useEffect(() => {
    if (site !== 'phone') return undefined;
    const timer = window.setInterval(() => setPhoneNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [site]);
  useEffect(() => {
    if (site !== 'phone') return undefined;
    const resize = () => setPhoneWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize, { passive: true });
    return () => window.removeEventListener('resize', resize);
  }, [site]);
  useEffect(() => {
    if (site === 'phone' && phoneTerminalRef.current) phoneTerminalRef.current.scrollTop = phoneTerminalRef.current.scrollHeight;
  }, [site, data?.audit, phoneLocalAudit, phoneCommandPending, phoneFilesSending]);
  const appendPhoneLocalAudit = (action, status, message) => {
    setPhoneLocalAudit(current => [...current, { id: crypto.randomUUID(), at: new Date().toISOString(), action, status, message }].slice(-100));
  };
  const phoneConnectionRef = useRef(null);
  useEffect(() => {
    if (site !== 'phone' || data == null) return;
    const connected = !apiError && data.agentOnline === true && data.phoneState === 'connected';
    if (phoneConnectionRef.current != null && phoneConnectionRef.current !== connected) appendPhoneLocalAudit('connection', connected ? 'completed' : 'unknown', connected ? 'Phone control reconnected; live state refreshed.' : 'Connection changed; phone action state is not assumed.');
    phoneConnectionRef.current = connected;
  }, [site, apiError, data?.agentOnline, data?.phoneState]);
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
    if (phoneBusyRef.current || data?.busy === true) return;
    phoneBusyRef.current = true;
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
      if (action === 'set_volume' && data?.volume) setPhoneVolumeDraft(data.volume.value);
      if (action === 'set_brightness' && data?.brightness) setPhoneBrightnessDraft(data.brightness.value);
      setPhoneActionMessage(error.message || 'Phone command failed.');
      setRefreshKey(value => value + 1);
    } finally { phoneBusyRef.current = false; setPhoneCommandPending(false); setPhonePendingAction(''); }
  };
  const commitPhoneSlider = (action, value) => {
    if (phoneBusyRef.current) return;
    void runPhoneAction(action, { value: Number(value) });
  };
  const capturePhoneScreenshot = async () => {
    if (phoneBusyRef.current || data?.busy === true) return;
    phoneBusyRef.current = true;
    setPhoneCommandPending(true);
    setPhonePendingAction('screenshot');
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
      setPhoneCaptureAt(new Date());
      setPhoneCaptureName(`phone-screenshot-${new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-')}.png`);
      setPhoneViewerZoom(1);
      setPhoneViewerSaved(false);
      setPhoneScreenshotState('Temporary capture.');
      setPhoneApp('screen');
      setPhoneViewerOpen(true);
    } catch (error) { setPhoneScreenshotState(error.message || 'Screenshot failed.'); }
    finally { phoneBusyRef.current = false; setPhoneCommandPending(false); setPhonePendingAction(''); setRefreshKey(value => value + 1); }
  };
  const discardPhoneScreenshot = (reason = 'Screenshot discarded.') => {
    if (phoneScreenshotUrl) URL.revokeObjectURL(phoneScreenshotUrl);
    setPhoneScreenshotUrl('');
    setPhoneScreenshotState(reason);
    setPhoneViewerOpen(false);
    setPhoneViewerSaved(false);
    appendPhoneLocalAudit('screenshot', 'completed', reason);
  };
  const savePhoneScreenshot = async () => {
    if (!phoneScreenshotUrl) return;
    try {
      if (typeof window.showSaveFilePicker !== 'function') throw new Error('This browser does not support choosing a save folder. Open the dashboard in Chrome or Edge.');
      const handle = await window.showSaveFilePicker({
        suggestedName: phoneCaptureName || 'phone-screenshot.png',
        types: [{ description: 'PNG image', accept: { 'image/png': ['.png'] } }],
      });
      const blob = await (await fetch(phoneScreenshotUrl)).blob();
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      setPhoneViewerSaved(true);
      appendPhoneLocalAudit('screenshot', 'completed', `Saved ${phoneCaptureName} to the selected folder.`);
    } catch (error) {
      if (error?.name !== 'AbortError') setPhoneScreenshotState(error.message || 'Could not save screenshot.');
    }
  };
  const closePhoneViewer = () => {
    if (!phoneViewerSaved) { discardPhoneScreenshot('Screenshot discarded.'); return; }
    if (phoneScreenshotUrl) URL.revokeObjectURL(phoneScreenshotUrl);
    setPhoneScreenshotUrl('');
    setPhoneViewerOpen(false);
    setPhoneScreenshotState('Screenshot saved to your computer.');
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
    if (!phoneFiles.length || phoneFilesSending || phoneBusyRef.current || data?.busy === true) return;
    phoneBusyRef.current = true;
    setPhoneFilesSending(true);
    const rows = phoneFiles.map(file => ({ name: file.name, size: file.size, progress: 0, status: 'waiting', message: '' }));
    setPhoneUploadRows(rows);
    try {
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
    } catch (error) {
      setPhoneUploadRows(current => current.map(row => row.status === 'waiting' || row.status === 'sending' ? { ...row, status: 'failed', message: error.message || 'File transfer failed.' } : row));
    } finally {
      setPhoneFilesSending(false);
      phoneBusyRef.current = false;
      setRefreshKey(value => value + 1);
    }
  };
  const count = value => apiError || data == null || value == null ? '—' : Number(value).toLocaleString();
  const failureCount = Object.values(data?.loadFailures || {}).reduce((sum, value) => sum + Number(value || 0), 0);
  const phoneWidth = phoneWindowSize.width <= 900
    ? Math.min(380, Math.max(250, phoneWindowSize.width - 48))
    : Math.min(430, Math.max(250, (phoneWindowSize.height - 48) / 2.118));
  const terminalCutoff = phoneTerminalClearedAt;
  const phoneTerminalEntries = [
    ...(data?.audit || []).filter(entry => !['sent', 'sending'].includes(entry.status)).map(entry => {
      const warning = entry.status === 'unknown' || /timed out|disconnected|unknown outcome|not verified/i.test(entry.message || '');
      return { ...entry, id: `server-${entry.at}-${entry.action}`, action: entry.action.replaceAll('_', ' '), tone: entry.status === 'failed' && !warning ? 'failure' : warning ? 'warning' : 'success' };
    }),
    ...phoneLocalAudit.map(entry => ({ ...entry, tone: entry.status === 'failed' ? 'failure' : entry.status === 'unknown' ? 'warning' : 'success' })),
  ].filter(entry => new Date(entry.at).getTime() > terminalCutoff).sort((a, b) => new Date(a.at) - new Date(b.at)).slice(-100);
  const clearPhoneTerminal = () => { setPhoneTerminalClearedAt(Date.now()); setPhoneLocalAudit([]); };
  return (
    <div className={`shell ${site === 'phone' ? 'shell-phone' : ''}`}>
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

          {site === 'phone' && <PhoneExperience
            data={data}
            apiError={apiError}
            now={phoneNow}
            phoneWidth={phoneWidth}
            phoneApp={phoneApp}
            setPhoneApp={setPhoneApp}
            phoneCommandPending={phoneCommandPending || phoneFilesSending || data?.busy === true}
            phonePendingAction={phonePendingAction}
            phoneActionMessage={phoneActionMessage}
            runPhoneAction={runPhoneAction}
            phoneVolumeDraft={phoneVolumeDraft}
            setPhoneVolumeDraft={setPhoneVolumeDraft}
            phoneBrightnessDraft={phoneBrightnessDraft}
            setPhoneBrightnessDraft={setPhoneBrightnessDraft}
            commitPhoneSlider={commitPhoneSlider}
            phoneFiles={phoneFiles}
            selectPhoneFiles={selectPhoneFiles}
            phoneFileError={phoneFileError}
            phoneUploadRows={phoneUploadRows}
            phoneFilesSending={phoneFilesSending}
            sendPhoneFiles={sendPhoneFiles}
            phoneScreenshotState={phoneScreenshotState}
            capturePhoneScreenshot={capturePhoneScreenshot}
            phoneWifiConfirm={phoneWifiConfirm}
            setPhoneWifiConfirm={setPhoneWifiConfirm}
            phoneDragOver={phoneDragOver}
            setPhoneDragOver={setPhoneDragOver}
            terminalEntries={phoneTerminalEntries}
            terminalRef={phoneTerminalRef}
            clearTerminal={clearPhoneTerminal}
          />}
          {site === 'phone' && phoneViewerOpen && <div className="phone-viewer" role="dialog" aria-modal="true" aria-label="Phone screenshot viewer">
            <header className="phone-viewer-toolbar"><button type="button" onClick={() => setPhoneViewerZoom(1)}>Fit</button><button type="button" aria-label="Zoom out" onClick={() => setPhoneViewerZoom(value => Math.max(.2, Math.round((value - .1) * 100) / 100))}>−</button><span>{Math.round(phoneViewerZoom * 100)}%</span><button type="button" aria-label="Zoom in" onClick={() => setPhoneViewerZoom(value => Math.min(4, Math.round((value + .1) * 100) / 100))}>+</button><button type="button" aria-label="Close screenshot viewer" onClick={closePhoneViewer}>×</button></header>
            <div className="phone-viewer-image-scroll"><img src={phoneScreenshotUrl} alt="Captured phone screen" style={{ transform: `scale(${phoneViewerZoom})` }} /></div>
            <footer className="phone-viewer-footer"><div><strong>{phoneCaptureName || 'phone-screenshot.png'}</strong><time>{phoneCaptureAt?.toLocaleString() || ''}</time></div><div><button type="button" className="phone-viewer-cancel" onClick={() => discardPhoneScreenshot('Screenshot discarded.')}>Cancel</button><button type="button" className="phone-viewer-save" onClick={savePhoneScreenshot}>{phoneViewerSaved ? 'Saved' : 'Save to computer'}</button></div></footer>
          </div>}          {(site === 'pastpaper' || site === 'portfolio') && <details className="audience-details">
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
