import fs from "fs"
import path from "path"
import type { Event, Notification } from "./types.js"

export interface DigestMetadata {
  order_id: string
  date: string
  items_counted: number | null
  digitized_items: Set<string>
  attention_items: Map<string, string>
}

export class DigestRenderer {
  renderDigestHTML(
    orderId: string,
    date: string,
    events: Event[],
    metadata: DigestMetadata
  ): string {
    const itemLabels: Map<string, string> = new Map()
    const digitizedToday: Set<string> = new Set()
    const recoveryArcs: Array<{ item_id: string; label: string }> = []

    for (const event of events) {
      if (event.type === "item_digitized") {
        const itemId = event.data.item_id as string
        const label = (event.data.label as string) || ""
        digitizedToday.add(itemId)
        if (label) {
          itemLabels.set(itemId, label)
        }
      }
    }

    for (const itemId of digitizedToday) {
      if (metadata.attention_items.has(itemId)) {
        const label = itemLabels.get(itemId) || ""
        recoveryArcs.push({ itemId, label })
      }
    }

    const totalDigitized = metadata.digitized_items.size
    const totalItems = metadata.items_counted || 0
    const remainingItems = totalItems - totalDigitized

    let progressText = ""
    if (totalItems > 0) {
      progressText = `${totalDigitized} of ${totalItems} items digitized`
      if (remainingItems > 0) {
        progressText += ` (${remainingItems} remaining)`
      }
    } else {
      progressText = `${digitizedToday.size} items digitized today`
    }

    let digitizedList = ""
    if (digitizedToday.size > 0) {
      const labeled = Array.from(digitizedToday).filter(id => itemLabels.has(id))
      const unlabeled = Array.from(digitizedToday).filter(id => !itemLabels.has(id))

      if (labeled.length > 0) {
        digitizedList += "<p>Items completed:</p><ul>"
        for (const itemId of labeled) {
          digitizedList += `<li>${itemLabels.get(itemId)}</li>`
        }
        digitizedList += "</ul>"
      }

      if (unlabeled.length > 0) {
        digitizedList += `<p>${unlabeled.length} additional items digitized.</p>`
      }
    }

    let recoveryHtml = ""
    if (recoveryArcs.length > 0) {
      recoveryHtml = "<p><strong>Good news:</strong> "
      recoveryHtml += recoveryArcs
        .map(arc => {
          const label = arc.label ? ` (${arc.label})` : ""
          return `item${label} has been repaired and digitized`
        })
        .join("; ")
      recoveryHtml += "</p>"
    }

    const reasonCodeMap: Record<string, string> = {
      tape_broken_repairing: "cassette damage - we are repairing it",
      cannot_play_mold: "mold or deterioration - we are treating it",
      film_degraded: "film degradation - we are restoring it",
      water_damage: "water damage - we are restoring it",
    }

    let attentionStatus = ""
    for (const [itemId, reason] of metadata.attention_items) {
      if (!digitizedToday.has(itemId)) {
        const label = itemLabels.get(itemId) || "An item"
        const humanReason = reasonCodeMap[reason] || reason
        attentionStatus += `<p><strong>Still in care:</strong> ${label} (${humanReason}).</p>`
      }
    }

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Order ${orderId} - ${date}</title>
  <style>
    body { font-family: sans-serif; max-width: 600px; margin: 2rem auto; padding: 0 1rem; }
    h1 { color: #333; }
    p { color: #555; line-height: 1.6; }
    .footer { color: #999; font-size: 0.9em; margin-top: 2rem; border-top: 1px solid #eee; padding-top: 1rem; }
  </style>
</head>
<body>
  <h1>Order ${orderId}</h1>
  <p><strong>Progress Update — ${date}</strong></p>
  ${progressText ? `<p>${progressText}</p>` : ""}
  ${digitizedList}
  ${recoveryHtml}
  ${attentionStatus}
  <div class="footer">
    <p>This is an automated update from LegacyBox. Reply to this message if you have questions.</p>
  </div>
</body>
</html>`

    return html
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
</html>`

    return html
  }

  writeDigestFiles(
    digests: Map<string, Event[]>,
    outputDir: string,
    metadataMap: Map<string, DigestMetadata>
  ): void {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
    }

    for (const [key, events] of digests) {
      const [orderId, date] = key.split(":")
      const metadata = metadataMap.get(orderId) || {
        orderId,
        date,
        items_counted: null,
        digitized_items: new Set(),
        attention_items: new Map(),
      }

      const html = this.renderDigestHTML(orderId, date, events, metadata)
      const filename = `digest_${orderId}_${date}.html`
      const filepath = path.join(outputDir, filename)

      fs.writeFileSync(filepath, html, "utf-8")
      console.log(`Wrote ${filepath}`)
    }
  }

  writeNotificationFiles(notifications: Notification[], outputDir: string): void {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
    }

    for (const notif of notifications) {
      const html = this.renderNotificationHTML(notif)
      const filename = `notification_${notif.order_id}_${notif.event_id}.html`
      const filepath = path.join(outputDir, filename)

      fs.writeFileSync(filepath, html, "utf-8")
    }
  }
}
