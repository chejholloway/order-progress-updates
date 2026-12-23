import fs from "fs"
import path from "path"
import { type DigestMetadata, DigestRenderer } from "./digest.js"
import { NotificationEngine } from "./engine.js"
import type { Event } from "./types.js"

export async function runPipeline(eventsFile: string, outputDir: string): Promise<void> {
  const content = fs.readFileSync(eventsFile, "utf-8")
  const events = JSON.parse(content) as Event[]

  const engine = new NotificationEngine()
  const result = engine.processEvents(events)

  const renderer = new DigestRenderer()

  const metadataMap: Map<string, DigestMetadata> = new Map()

  const orders: Map<string, Event[]> = new Map()
  for (const event of events) {
    if (!orders.has(event.order_id)) {
      orders.set(event.order_id, [])
    }
    orders.get(event.order_id)!.push(event)
  }

  for (const [orderId, orderEvents] of orders) {
    const sorted = orderEvents.sort((a, b) => {
      return new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime()
    })

    let itemsCounted = 0
    const attentionItems: Map<string, string> = new Map()

    for (const event of sorted) {
      if (event.type === "items_counted") {
        const counts = event.data.counts as Record<string, number>
        itemsCounted = Object.values(counts).reduce((a, b) => a + b, 0)
      } else if (event.type === "item_needs_attention") {
        const itemId = event.data.item_id as string
        const reason = event.data.reason as string
        attentionItems.set(itemId, reason)
      }
    }

    const eventsByDay: Map<string, Event[]> = new Map()
    for (const event of sorted) {
      const day = event.occurred_at.split("T")[0]
      if (!eventsByDay.has(day)) {
        eventsByDay.set(day, [])
      }
      eventsByDay.get(day)!.push(event)
    }

    let cumulativeDigitized: Set<string> = new Set()

    for (const day of Array.from(eventsByDay.keys()).sort()) {
      const dayEvents = eventsByDay.get(day)!

      for (const event of dayEvents) {
        if (event.type === "item_digitized") {
          const itemId = event.data.item_id as string
          cumulativeDigitized.add(itemId)
        }
      }

      const digestKey = `${orderId}:${day}`

      metadataMap.set(digestKey, {
        order_id: orderId,
        date: day,
        items_counted: itemsCounted || null,
        digitized_items: cumulativeDigitized,
        attention_items: attentionItems,
      })
    }
  }

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }

  renderer.writeDigestFiles(result.digests, path.join(outputDir, "digests"), metadataMap)
  renderer.writeNotificationFiles(result.immediate, path.join(outputDir, "notifications"))

  console.log(`\nPipeline complete:`)
  console.log(`  Immediate notifications: ${result.immediate.length}`)
  console.log(`  Digests: ${result.digests.size}`)
  console.log(`  Output directory: ${outputDir}`)
}

const eventsFile = process.argv[2] || "./data/events.json"
const outputDir = process.argv[3] || "./output"

runPipeline(eventsFile, outputDir).catch(err => {
  console.error("Pipeline failed:", err)
  process.exit(1)
})
