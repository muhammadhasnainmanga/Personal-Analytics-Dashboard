import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';

export const events = pgTable('tracker_events', {
  eventId: uuid('event_id').primaryKey(),
  site: text('site').notNull(),
  type: text('event_type').notNull(),
  page: text('page'),
  resourceType: text('resource_type'),
  resourceId: text('resource_id'),
  profile: text('profile'),
  at: timestamp('occurred_at', { withTimezone: true }).notNull(),
}, table => [index('tracker_events_site_time_idx').on(table.site, table.at)]);

export const control = pgTable('tracker_control', {
  site: text('site').primaryKey(),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
});

const types = new Set(['page_view', 'resource_open', 'resource_download', 'quiz_start', 'group_click', 'profile_click']);
const pages = new Set(['Home', 'Papers', 'Books', 'Notes', 'Quiz', 'Developer']);
const resources = new Set(['paper', 'book', 'note']);
const profiles = new Set(['GitHub', 'LinkedIn', 'WhatsApp', 'Portfolio', 'LeetCode', 'Codeforces', 'HackerRank', 'Other']);

export function validateEvent(input) {
  if (!input || typeof input !== 'object' || !types.has(input.type)) return null;
  const event = { eventId: crypto.randomUUID(), site: 'pastpaper', type: input.type, page: null, resourceType: null, resourceId: null, profile: null, at: new Date() };
  if (input.type === 'page_view') {
    if (!pages.has(input.page)) return null;
    event.page = input.page;
  } else if (input.type === 'resource_open' || input.type === 'resource_download') {
    if (!resources.has(input.resourceType) || !/^[a-zA-Z0-9_-]{1,100}$/.test(String(input.resourceId || ''))) return null;
    event.resourceType = input.resourceType;
    event.resourceId = String(input.resourceId);
  } else if (input.type === 'profile_click') {
    if (!profiles.has(input.profile)) return null;
    event.profile = input.profile;
  }
  return event;
}

export function emptySummary() {
  return {
    totalVisits: 0, totalActions: 0,
    pages: Object.fromEntries([...pages].map(page => [page, 0])),
    resources: Object.fromEntries([...resources].map(type => [type, { total: 0, opens: 0, downloads: 0 }])),
    quizStarts: 0, groupClicks: 0,
    profiles: Object.fromEntries([...profiles].map(name => [name, 0])),
    updatedAt: null,
  };
}
