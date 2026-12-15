import fs from 'fs';
import { NotificationEngine } from './engine.js';
import { Event } from './types.js';

const events_file = process.argv[2] || './data/events.json';
const content = fs.readFileSync(events_file, 'utf-8');
const events = JSON.parse(content) as Event[];

const engine = new NotificationEngine();
const result = engine.processEvents(events);

console.log('Immediate Notifications:');
result.immediate.forEach(notif => {
  console.log(`  [${notif.order_id}] ${notif.title}`);
});

console.log('\nDigest Queue:');
for (const [key, events] of result.digests) {
  console.log(`  ${key}: ${events.length} items`);
}
