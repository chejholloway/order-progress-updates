import { describe, it, expect } from 'vitest';
import { NotificationEngine } from '../src/engine.js';
import { Event } from '../src/types.js';

describe('NotificationEngine', () => {
  it('deduplicates adjacent event_id duplicates', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'items_counted',
        occurred_at: '2026-12-01T11:00:00Z',
        data: { counts: { VHS: 5 } },
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.immediate.length).toBe(2);
    expect(result.immediate.map(n => n.event_id)).toEqual(['evt_0001', 'evt_0002']);
  });

  it('deduplicates non-adjacent event_id duplicates', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'items_counted',
        occurred_at: '2026-12-01T11:00:00Z',
        data: { counts: { VHS: 5 } },
      },
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.immediate.length).toBe(2);
    expect(result.immediate.map(n => n.event_id)).toEqual(['evt_0001', 'evt_0002']);
  });

  it('processes events in chronological order by occurred_at', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'order_ready',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T09:00:00Z',
        data: {},
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.immediate.length).toBe(2);
    expect(result.immediate[0].event_type).toBe('box_received');
    expect(result.immediate[1].event_type).toBe('order_ready');
  });

  it('handles out-of-order file arrival via occurred_at timestamp', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'order_ready',
        occurred_at: '2026-12-01T15:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'order_quality_checked',
        occurred_at: '2026-12-01T14:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0003',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.immediate.length).toBe(3);
    expect(result.immediate[0].event_type).toBe('box_received');
    expect(result.immediate[1].event_type).toBe('order_quality_checked');
    expect(result.immediate[2].event_type).toBe('order_ready');
  });

  it('isolates orders for two-order customer', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_2',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T11:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0003',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'items_counted',
        occurred_at: '2026-12-01T12:00:00Z',
        data: { counts: { VHS: 5 } },
      },
      {
        event_id: 'evt_0004',
        order_id: 'ord_2',
        customer_id: 'cus_1',
        type: 'items_counted',
        occurred_at: '2026-12-01T13:00:00Z',
        data: { counts: { VHS: 10 } },
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.immediate.length).toBe(4);
    const ord1_notifs = result.immediate.filter(n => n.order_id === 'ord_1');
    const ord2_notifs = result.immediate.filter(n => n.order_id === 'ord_2');

    expect(ord1_notifs.length).toBe(2);
    expect(ord2_notifs.length).toBe(2);
  });

  it('sends item_needs_attention immediately', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'item_needs_attention',
        occurred_at: '2026-12-01T11:00:00Z',
        data: {
          item_id: 'itm_1',
          label: 'Wedding VHS',
          reason: 'tape_broken_repairing',
        },
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.immediate.length).toBe(2);
    expect(result.immediate[1].event_type).toBe('item_needs_attention');
    expect(result.immediate[1].type).toBe('immediate');
  });

  it('clears attention state when item is digitized', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'box_received',
        occurred_at: '2026-12-01T10:00:00Z',
        data: {},
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'item_needs_attention',
        occurred_at: '2026-12-01T11:00:00Z',
        data: {
          item_id: 'itm_1',
          label: 'Wedding VHS',
          reason: 'tape_broken_repairing',
        },
      },
      {
        event_id: 'evt_0003',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'item_digitized',
        occurred_at: '2026-12-01T12:00:00Z',
        data: { item_id: 'itm_1', format: 'VHS', label: 'Wedding VHS' },
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.immediate.length).toBe(2);
    expect(result.immediate[0].event_type).toBe('box_received');
    expect(result.immediate[1].event_type).toBe('item_needs_attention');
    expect(result.digests.size).toBe(1);
  });

  it('accumulates item_digitized into digest per order per day', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'items_counted',
        occurred_at: '2026-12-01T10:00:00Z',
        data: { counts: { VHS: 5 } },
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'item_digitized',
        occurred_at: '2026-12-01T11:00:00Z',
        data: { item_id: 'itm_1', format: 'VHS', label: '' },
      },
      {
        event_id: 'evt_0003',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'item_digitized',
        occurred_at: '2026-12-01T12:00:00Z',
        data: { item_id: 'itm_2', format: 'VHS', label: '' },
      },
      {
        event_id: 'evt_0004',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'item_digitized',
        occurred_at: '2026-12-02T10:00:00Z',
        data: { item_id: 'itm_3', format: 'VHS', label: '' },
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.digests.size).toBe(2);
    expect(result.digests.get('ord_1:2026-12-01')?.length).toBe(2);
    expect(result.digests.get('ord_1:2026-12-02')?.length).toBe(1);
  });

  it('maintains item-key discipline: different orders can have same item_id', () => {
    const events: Event[] = [
      {
        event_id: 'evt_0001',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'items_counted',
        occurred_at: '2026-12-01T10:00:00Z',
        data: { counts: { VHS: 1 } },
      },
      {
        event_id: 'evt_0002',
        order_id: 'ord_2',
        customer_id: 'cus_2',
        type: 'items_counted',
        occurred_at: '2026-12-01T10:00:00Z',
        data: { counts: { VHS: 1 } },
      },
      {
        event_id: 'evt_0003',
        order_id: 'ord_1',
        customer_id: 'cus_1',
        type: 'item_digitized',
        occurred_at: '2026-12-01T11:00:00Z',
        data: { item_id: 'itm_1', format: 'VHS', label: '' },
      },
      {
        event_id: 'evt_0004',
        order_id: 'ord_2',
        customer_id: 'cus_2',
        type: 'item_digitized',
        occurred_at: '2026-12-01T11:00:00Z',
        data: { item_id: 'itm_1', format: 'VHS', label: '' },
      },
    ];

    const engine = new NotificationEngine();
    const result = engine.processEvents(events);

    expect(result.digests.size).toBe(2);
    expect(result.digests.has('ord_1:2026-12-01')).toBe(true);
    expect(result.digests.has('ord_2:2026-12-01')).toBe(true);
  });
});
