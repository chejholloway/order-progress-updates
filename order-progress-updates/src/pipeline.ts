import fs from 'fs';
import path from 'path';
import { NotificationEngine } from './engine.js';
import { DigestRenderer, DigestMetadata } from './digest.js';
import { Event } from './types.js';

export async function runPipeline(events_file: string, output_dir: string): Promise<void> {
  const content = fs.readFileSync(events_file, 'utf-8');
  const events = JSON.parse(content) as Event[];

  const engine = new NotificationEngine();
  const result = engine.processEvents(events);

  const renderer = new DigestRenderer();

  const metadata_map: Map<string, DigestMetadata> = new Map();
  const orders: Set<string> = new Set();

  for (const event of events) {
    orders.add(event.order_id);
  }

  for (const order_id of orders) {
    const order_events = events.filter(e => e.order_id === order_id);
    
    let items_counted = 0;
    let items_counted_data = null;
    const digitized_items: Set<string> = new Set();
    const attention_items: Map<string, string> = new Map();

    const sorted = order_events.sort((a, b) => {
      return new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime();
    });

    for (const event of sorted) {
      if (event.type === 'items_counted') {
        const counts = event.data.counts as Record<string, number>;
        items_counted = Object.values(counts).reduce((a, b) => a + b, 0);
        items_counted_data = counts;
      } else if (event.type === 'item_digitized') {
        const item_id = event.data.item_id as string;
        digitized_items.add(item_id);
      } else if (event.type === 'item_needs_attention') {
        const item_id = event.data.item_id as string;
        const reason = event.data.reason as string;
        attention_items.set(item_id, reason);
      }
    }

    metadata_map.set(order_id, {
      order_id,
      date: '',
      items_counted: items_counted || null,
      digitized_items,
      attention_items,
    });
  }

  if (!fs.existsSync(output_dir)) {
    fs.mkdirSync(output_dir, { recursive: true });
  }

  renderer.writeDigestFiles(result.digests, path.join(output_dir, 'digests'), metadata_map);
  renderer.writeNotificationFiles(result.immediate, path.join(output_dir, 'notifications'));

  console.log(`\nPipeline complete:`);
  console.log(`  Immediate notifications: ${result.immediate.length}`);
  console.log(`  Digests: ${result.digests.size}`);
  console.log(`  Output directory: ${output_dir}`);
}

const events_file = process.argv[2] || './data/events.json';
const output_dir = process.argv[3] || './output';

runPipeline(events_file, output_dir).catch(err => {
  console.error('Pipeline failed:', err);
  process.exit(1);
});
