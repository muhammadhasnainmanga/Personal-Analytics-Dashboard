import 'dotenv/config';
import { queue } from './queue.js';
import { db } from './db.js';
import { events } from './model.js';

async function flush() {
  while (true) {
    const received = await queue.receiveMessages({ numberOfMessages: 32, visibilityTimeout: 60 });
    const messages = received.receivedMessageItems;
    if (!messages.length) return;
    const rows = messages.map(message => {
      const event = JSON.parse(message.messageText);
      return { ...event, at: new Date(event.at) };
    });
    await db.insert(events).values(rows).onConflictDoNothing();
    await Promise.all(messages.map(message => queue.deleteMessage(message.messageId, message.popReceipt)));
    if (messages.length < 32) return;
  }
}

export function startWorker() {
  async function run() {
    try { await flush(); } catch (error) { console.error('Batch flush failed', error); }
    setTimeout(run, 15000);
  }
  run();
}
