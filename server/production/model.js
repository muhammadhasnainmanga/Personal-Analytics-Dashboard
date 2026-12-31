import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';

export const events = pgTable('tracker_events', {
  eventId: uuid('event_id').primaryKey(),
  site: text('site').notNull(),
  type: text('event_type').notNull(),
  page: text('page'),
  resourceType: text('resource_type'),
  resourceId: text('resource_id'),
  profile: text('profile'),
  visitorId: text('visitor_id'),
  sessionId: text('session_id'),
  deviceType: text('device_type'),
  at: timestamp('occurred_at', { withTimezone: true }).notNull(),
}, table => [
  index('tracker_events_site_time_idx').on(table.site, table.at),
  index('tracker_events_site_visitor_time_idx').on(table.site, table.visitorId, table.at),
]);

export const control = pgTable('tracker_control', {
  site: text('site').primaryKey(),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
});

export const integrations = pgTable('tracker_integrations', {
  provider: text('provider').primaryKey(),
  refreshTokenEncrypted: text('refresh_token_encrypted').notNull(),
  channelId: text('channel_id').notNull(),
  connectedAt: timestamp('connected_at', { withTimezone: true }).notNull(),
});

const types = new Set(['page_view', 'resource_open', 'resource_download', 'quiz_start', 'quiz_complete', 'group_click', 'profile_click', 'load_failure']);
const pages = new Set(['Home', 'Papers', 'Books', 'Notes', 'Quiz', 'Developer']);
const resources = new Set(['paper', 'book', 'note']);
const profiles = new Set(['GitHub', 'LinkedIn', 'WhatsApp', 'Portfolio', 'LeetCode', 'Codeforces', 'HackerRank', 'Other']);
const portfolioProjects = new Set(['pastpaper', 'barber', 'safekitchen']);
const portfolioContacts = new Set(['Resume', 'Email', 'LinkedIn']);
const barberPages = new Set(['Home', 'Appointment']);
const visitorIdPattern = /^[a-f0-9-]{36}$/i;
const safeEventIdPattern = /^[a-z0-9_-]{1,80}$/i;
const deviceTypes = new Set(['mobile', 'tablet', 'desktop', 'unknown']);

const portfolioEventTypes = new Set([
  'page_view', 'contact_click', 'project_click', 'project_expand', 'project_live_click',
  'project_repo_click', 'project_explore_click', 'project_select', 'section_open',
  'section_view', 'view_switch', 'certificate_open', 'profile_click', 'load_failure',
]);

export function validateEvent(input, site = 'pastpaper') {
  if (!input || typeof input !== 'object') return null;
  if (site === 'pastpaper' && !types.has(input.type)) return null;
  if (site === 'portfolio' && !portfolioEventTypes.has(input.type)) return null;
  if (site === 'barber' && input.type !== 'page_view') return null;
  if (site === 'links' && (input.type !== 'link_click' || !/^[a-f0-9]{16}$/.test(String(input.resourceId || '')))) return null;
  if (!['pastpaper', 'portfolio', 'barber', 'links'].includes(site)) return null;
  const event = { eventId: crypto.randomUUID(), site, type: input.type, page: null, resourceType: null, resourceId: null, profile: null, visitorId: null, sessionId: null, deviceType: null, at: new Date() };
  if (visitorIdPattern.test(String(input.visitorId || ''))) event.visitorId = String(input.visitorId).toLowerCase();
  if (visitorIdPattern.test(String(input.sessionId || ''))) event.sessionId = String(input.sessionId).toLowerCase();
  if (deviceTypes.has(input.deviceType)) event.deviceType = input.deviceType;
  if (input.type === 'page_view') {
    const allowedPages = site === 'pastpaper' ? pages : site === 'barber' ? barberPages : new Set(['Home']);
    if (!allowedPages.has(input.page)) return null;
    event.page = input.page;
  } else if (input.type === 'resource_open' || input.type === 'resource_download') {
    if (!resources.has(input.resourceType) || !/^[a-zA-Z0-9_-]{1,100}$/.test(String(input.resourceId || ''))) return null;
    event.resourceType = input.resourceType;
    event.resourceId = String(input.resourceId);
  } else if (input.type === 'profile_click') {
    if (!profiles.has(input.profile)) return null;
    event.profile = input.profile;
  } else if (input.type === 'contact_click') {
    if (!portfolioContacts.has(input.profile)) return null;
    event.profile = input.profile;
  } else if (input.type === 'project_click') {
    if (!portfolioProjects.has(input.resourceId)) return null;
    event.resourceType = 'project';
    event.resourceId = input.resourceId;
  } else if (['project_expand', 'project_live_click', 'project_repo_click', 'project_explore_click', 'project_select'].includes(input.type)) {
    if (site !== 'portfolio' || !portfolioProjects.has(input.resourceId)) return null;
    event.resourceType = 'project';
    event.resourceId = input.resourceId;
  } else if (input.type === 'section_open' || input.type === 'section_view') {
    if (site !== 'portfolio' || !['projects', 'skills', 'about', 'achievements', 'education', 'interests', 'contact'].includes(input.resourceId)) return null;
    event.resourceType = 'section';
    event.resourceId = input.resourceId;
  } else if (input.type === 'view_switch') {
    if (site !== 'portfolio' || !['3d', 'portfolio'].includes(input.resourceId)) return null;
    event.resourceType = 'view';
    event.resourceId = input.resourceId;
  } else if (input.type === 'certificate_open') {
    if (site !== 'portfolio' || !safeEventIdPattern.test(String(input.resourceId || ''))) return null;
    event.resourceType = 'certificate';
    event.resourceId = input.resourceId;
  } else if (input.type === 'quiz_complete') {
    if (site !== 'pastpaper' || !['friendly', 'exam'].includes(input.resourceId)) return null;
    event.resourceType = 'quiz';
    event.resourceId = input.resourceId;
  } else if (input.type === 'load_failure') {
    const kinds = site === 'pastpaper' ? ['paper', 'book', 'note', 'quiz'] : site === 'portfolio' ? ['site'] : [];
    if (!kinds.includes(input.resourceType) || !safeEventIdPattern.test(String(input.resourceId || ''))) return null;
    event.resourceType = input.resourceType;
    event.resourceId = String(input.resourceId);
  } else if (input.type === 'link_click') {
    event.resourceId = input.resourceId;
  }
  return event;
}

export function emptySummary(site = 'pastpaper') {
  if (site === 'portfolio') return {
    totalVisits: 0, totalActions: 0,
    audience: { available: false, uniqueVisitors: 0, newVisitors: 0, returningVisitors: 0, sessions: 0, devices: { mobile: 0, tablet: 0, desktop: 0, unknown: 0 } },
    contacts: Object.fromEntries([...portfolioContacts].map(name => [name, 0])),
    profileClicks: Object.fromEntries(['GitHub', 'LeetCode', 'Codeforces', 'HackerRank'].map(name => [name, 0])),
    projects: Object.fromEntries([...portfolioProjects].map(id => [id, 0])),
    projectBreakdown: Object.fromEntries([...portfolioProjects].map(id => [id, { expanded: 0, live: 0, source: 0, explored: 0, selected: 0, other: 0 }])),
    sections: { projects: 0, skills: 0, about: 0, achievements: 0, education: 0, interests: 0, contact: 0 }, sectionOpens: 0,
    viewModes: { '3d': 0, portfolio: 0 }, certificateOpens: 0, loadFailures: {},
    updatedAt: null,
  };
  if (site === 'barber') return {
    totalVisits: 0, pages: Object.fromEntries([...barberPages].map(page => [page, 0])), updatedAt: null,
  };
  return {
    totalVisits: 0, totalActions: 0,
    audience: { available: false, uniqueVisitors: 0, newVisitors: 0, returningVisitors: 0, sessions: 0, devices: { mobile: 0, tablet: 0, desktop: 0, unknown: 0 } },
    pages: Object.fromEntries([...pages].map(page => [page, 0])),
    resources: Object.fromEntries([...resources].map(type => [type, { total: 0, opens: 0, downloads: 0 }])),
    quizStarts: 0, quizCompletions: 0, quizModes: { friendly: 0, exam: 0 }, groupClicks: 0,
    profiles: Object.fromEntries([...profiles].map(name => [name, 0])),
    loadFailures: {},
    updatedAt: null,
  };
}
