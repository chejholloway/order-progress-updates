import { Event, Notification } from './types.js';
import fs from 'fs';
import path from 'path';

export interface DigestMetadata {
  order_id: string;
  date: string;
  items_counted: number | null;
  digitized_items: Set<string>;
  attention_items: Map<string, string>;
}

export class DigestRenderer {
  renderDigestHTML(
    order_id: string,
    date: string,
    events: Event[],
    metadata: DigestMetadata
  ): string {
    const item_labels: Map<string, string> = new Map();
    const digitized_today: Set<string> = new Set();
    let recovery_arcs: Array<{ item_id: string; label: string }> = [];

    for (const event of events) {
      if (event.type === 'item_digitized') {
        const item_id = event.data.item_id as string;
        const label = (event.data.label as string) || '';
        digitized_today.add(item_id);
        if (label) {
          item_labels.set(item_id, label);
        }
      }
    }

    for (const item_id of digitized_today) {
      if (metadata.attention_items.has(item_id)) {
        const label = item_labels.get(item_id) || '';
        recovery_arcs.push({ item_id, label });
      }
    }

    const total_digitized = metadata.digitized_items.size;
    const total_items = metadata.items_counted || 0;
    const remaining_items = total_items - total_digitized;

    let progress_text = '';
    if (total_items > 0) {
      progress_text = `${total_digitized} of ${total_items} items digitized`;
      if (remaining_items > 0) {
        progress_text += ` (${remaining_items} remaining)`;
      }
    } else {
      progress_text = `${digitized_today.size} items digitized today`;
    }

    let digitized_list = '';
    if (digitized_today.size > 0) {
      const labeled = Array.from(digitized_today).filter(id => item_labels.has(id));
      const unlabeled = Array.from(digitized_today).filter(id => !item_labels.has(id));

      if (labeled.length > 0) {
        digitized_list += '<p>Items completed:</p><ul>';
        for (const item_id of labeled) {
          digitized_list += `<li>${item_labels.get(item_id)}</li>`;
        }
        digitized_list += '</ul>';
      }

      if (unlabeled.length > 0) {
        digitized_list += `<p>${unlabeled.length} additional items digitized.</p>`;
      }
    }

    let recovery_html = '';
    if (recovery_arcs.length > 0) {
      recovery_html = '<p><strong>Good news:</strong> ';
      recovery_html += recovery_arcs
        .map(arc => {
          const label = arc.label ? ` (${arc.label})` : '';
          return `item${label} has been repaired and digitized`;
        })
        .join('; ');
      recovery_html += '</p>';
    }

    let attention_status = '';
    for (const [item_id, reason] of metadata.attention_items) {
      if (!digitized_today.has(item_id)) {
        const label = item_labels.get(item_id) || 'An item';
        attention_status += `<p><strong>Still in care:</strong> ${label} (${reason}).</p>`;
      }
    }

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Order ${order_id} - ${date}</title>
  <style>
    body { font-family: sans-serif; max-width: 600px; margin: 2rem auto; padding: 0 1rem; }
    h1 { color: #333; }
    p { color: #555; line-height: 1.6; }
    .footer { color: #999; font-size: 0.9em; margin-top: 2rem; border-top: 1px solid #eee; padding-top: 1rem; }
  </style>
</head>
<body>
  <h1>Order ${order_id}</h1>
  <p><strong>Progress Update — ${date}</strong></p>
  ${progress_text ? `<p>${progress_text}</p>` : ''}
  ${digitized_list}
  ${recovery_html}
  ${attention_status}
  <div class="footer">
    <p>This is an automated update from LegacyBox. Reply to this message if you have questions.</p>
  </div>
</body>
</html>`;

    return html;
  }

  renderNotificationHTML(notification: Notification): string {
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${notification.title}</title>
  <style>
    body { font-family: sans-serif; max-width: 600px; margin: 2rem auto; padding: 0 1rem; }
    h1 { color: #333; }
    p { color: #555; line-height: 1.6; }
    .footer { color: #999; font-size: 0.9em; margin-top: 2rem; border-top: 1px solid #eee; padding-top: 1rem; }
  </style>
</head>
<body>
  <h1>${notification.title}</h1>
  <p>${notification.body}</p>
  <div class="footer">
    <p>Order: ${notification.order_id} | Event: ${notification.event_id}</p>
    <p>This is an automated update from LegacyBox. Reply to this message if you have questions.</p>
  </div>
</body>
</html>`;

    return html;
  }

  writeDigestFiles(
    digests: Map<string, Event[]>,
    output_dir: string,
    metadata_map: Map<string, DigestMetadata>
  ): void {
    if (!fs.existsSync(output_dir)) {
      fs.mkdirSync(output_dir, { recursive: true });
    }

    for (const [key, events] of digests) {
      const [order_id, date] = key.split(':');
      const metadata = metadata_map.get(order_id) || {
        order_id,
        date,
        items_counted: null,
        digitized_items: new Set(),
        attention_items: new Map(),
      };

      const html = this.renderDigestHTML(order_id, date, events, metadata);
      const filename = `digest_${order_id}_${date}.html`;
      const filepath = path.join(output_dir, filename);

      fs.writeFileSync(filepath, html, 'utf-8');
      console.log(`Wrote ${filepath}`);
    }
  }

  writeNotificationFiles(
    notifications: Notification[],
    output_dir: string
  ): void {
    if (!fs.existsSync(output_dir)) {
      fs.mkdirSync(output_dir, { recursive: true });
    }

    for (const notif of notifications) {
      const html = this.renderNotificationHTML(notif);
      const filename = `notification_${notif.order_id}_${notif.event_id}.html`;
      const filepath = path.join(output_dir, filename);

      fs.writeFileSync(filepath, html, 'utf-8');
    }
  }
}
