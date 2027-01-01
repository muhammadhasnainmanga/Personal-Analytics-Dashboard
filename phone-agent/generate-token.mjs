import { randomBytes, createHash } from 'node:crypto';

const token = randomBytes(32).toString('base64url');
const hash = createHash('sha256').update(token).digest('hex');
console.log(`AGENT_DEVICE_TOKEN=${token}`);
console.log(`PHONE_AGENT_TOKEN_SHA256=${hash}`);
console.log('Copy the token only into phone-agent/.env on your laptop. Copy the hash only into Azure App Settings.');
