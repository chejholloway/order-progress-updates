import {
  type Event,
  type EventType,
  type Notification,
  type OrderState,
  eventTypeToStage,
  getStageIndex,
  isStageTransition,
} from "./types.js"

export class NotificationEngine {
  private orders: Map<string, OrderState> = new Map()
  private seen_event_ids: Set<string> = new Set()
  private immediate_queue: Notification[] = []
  private digest_queue: Map<string, Event[]> = new Map()

  processEvents(events: Event[]): {
    immediate: Notification[]
    digests: Map<string, Event[]>
  } {
    const sortedEvents = this.sortEventsByOrder(events)

    for (const event of sortedEvents) {
      this.processEvent(event)
    }

    return {
      immediate: this.immediate_queue,
      digests: this.digest_queue,
    }
  }

  private sortEventsByOrder(events: Event[]): Event[] {
    const byOrder: Map<string, Event[]> = new Map()

    for (const event of events) {
      if (!byOrder.has(event.order_id)) {
        byOrder.set(event.order_id, [])
      }
      byOrder.get(event.order_id)!.push(event)
    }

    const sorted: Event[] = []
    for (const orderEvents of byOrder.values()) {
      orderEvents.sort((a, b) => {
        const timeCmp = new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime()
        if (timeCmp !== 0) return timeCmp
        return events.indexOf(a) - events.indexOf(b)
      })
      sorted.push(...orderEvents)
    }

    return sorted
  }

  private processEvent(event: Event): void {
    if (this.seen_event_ids.has(event.event_id)) {
      return
    }
    this.seen_event_ids.add(event.event_id)

    const order = this.getOrCreateOrder(event)
    const category = this.categorizeEvent(event.type)

    if (category === "never") {
      return
    }

    if (isStageTransition(event.type)) {
      const newStage = eventTypeToStage(event.type)
      if (newStage && getStageIndex(newStage) > getStageIndex(order.lifecycle_stage)) {
        order.lifecycle_stage = newStage

        if (category === "immediate") {
          this.queueImmediate(event, order)
        }
      }
      return
    }

    if (event.type === "items_counted") {
      const counts = event.data.counts as Record<string, number>
      order.items_counted = Object.values(counts).reduce((a, b) => a + b, 0)
      if (category === "immediate") {
        this.queueImmediate(event, order)
      }
      return
    }

    if (event.type === "item_needs_attention") {
      const itemId = event.data.item_id as string
      const reason = event.data.reason as string
      order.attention_items.set(itemId, reason)
      if (category === "immediate") {
        this.queueImmediate(event, order)
      }
      return
    }

    if (event.type === "item_digitized") {
      const itemId = event.data.item_id as string
      order.digitized_items.add(itemId)
      if (order.attention_items.has(itemId)) {
        order.attention_items.delete(itemId)
      }
      if (category === "digest") {
        const digestKey = `${event.order_id}:${event.occurred_at.split("T")[0]}`
        if (!this.digest_queue.has(digestKey)) {
          this.digest_queue.set(digestKey, [])
        }
        this.digest_queue.get(digestKey)!.push(event)
      }
      return
    }
  }

  private getOrCreateOrder(event: Event): OrderState {
    if (!this.orders.has(event.order_id)) {
      this.orders.set(event.order_id, {
        order_id: event.order_id,
        customer_id: event.customer_id,
        lifecycle_stage: "initial",
        items_counted: null,
        digitized_items: new Set(),
        attention_items: new Map(),
        last_notification_date: new Map(),
      })
    }
    return this.orders.get(event.order_id)!
  }

  private categorizeEvent(eventType: EventType): "immediate" | "digest" | "never" {
    const immediate = [
      "box_received",
      "items_counted",
      "order_quality_checked",
      "order_ready",
      "box_shipped_back",
      "item_needs_attention",
    ]
    if (immediate.includes(eventType)) {
      return "immediate"
    }
    if (eventType === "item_digitized") {
      return "digest"
    }
    return "never"
  }

  private queueImmediate(event: Event, order: OrderState): void {
    const title = this.getTitleForEvent(event)
    const body = this.getBodyForEvent(event, order)

    this.immediate_queue.push({
      order_id: event.order_id,
      event_id: event.event_id,
      type: "immediate",
      timestamp: event.occurred_at,
      title,
      body,
      event_type: event.type,
    })
  }

  private getTitleForEvent(event: Event): string {
    const titles: Record<EventType, string> = {
      box_received: "Your order has arrived",
      items_counted: "We counted your items",
      item_digitized: "Item digitized",
      item_needs_attention: "Item needs attention",
      order_quality_checked: "Quality check complete",
      order_ready: "Your order is ready",
      box_shipped_back: "Your order has shipped",
    }
    return titles[event.type]
  }

  private getBodyForEvent(event: Event, order: OrderState): string {
    const reasonCodeMap: Record<string, string> = {
      tape_broken_repairing: "cassette damage - we are repairing it",
      cannot_play_mold: "mold or deterioration - we are treating it",
      film_degraded: "film degradation - we are restoring it",
      water_damage: "water damage - we are restoring it",
    }

    switch (event.type) {
      case "box_received":
        return "We have received your box and will begin processing."
      case "items_counted":
        const counts = event.data.counts as Record<string, number>
        const total = Object.values(counts).reduce((a, b) => a + b, 0)
        return `We counted ${total} items in your order.`
      case "item_needs_attention":
        const reasonCode = event.data.reason as string
        const humanReason = reasonCodeMap[reasonCode] || reasonCode
        const label = (event.data.label as string) || "An item"
        return `${label} needs attention: ${humanReason}. We are working on it.`
      case "order_quality_checked":
        return "Your items have passed quality review."
      case "order_ready":
        return "Your digitized order is ready. We will ship it back soon."
      case "box_shipped_back":
        return "Your order has been shipped back to you."
      default:
        return ""
    }
  }
}
