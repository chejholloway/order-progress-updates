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
  const orders: Set<string> = new Set()

  for (const event of events) {
    orders.add(event.order_id)
  }

  for (const orderId of orders) {
    const orderEvents = events.filter(e => e.order_id === orderId)

    let itemsCounted = 0
    let itemsCountedData = null
    const digitizedItems: Set<string> = new Set()
    const attentionItems: Map<string, string> = new Map()

    const sorted = orderEvents.sort((a, b) => {
      return new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime()
    })

    for (const event of sorted) {
      if (event.type === "items_counted") {
        const counts = event.data.counts as Record<string, number>
        itemsCounted = Object.values(counts).reduce((a, b) => a + b, 0)
        itemsCountedData = counts
      } else if (event.type === "item_digitized") {
        const itemId = event.data.item_id as string
        digitizedItems.add(itemId)
      } else if (event.type === "item_needs_attention") {
        const itemId = event.data.item_id as string
        const reason = event.data.reason as string
        attentionItems.set(itemId, reason)
      }
    }

    metadataMap.set(orderId, {
      orderId,
      date: "",
      items_counted: itemsCounted || null,
      digitizedItems,
      attentionItems,
    })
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
