import 'dotenv/config';
import { QueueClient } from '@azure/storage-queue';

if (!process.env.AZURE_STORAGE_CONNECTION_STRING) throw new Error('AZURE_STORAGE_CONNECTION_STRING is required');
export const queue = QueueClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING, process.env.TRACKER_QUEUE_NAME || 'tracker-events');
await queue.createIfNotExists();
