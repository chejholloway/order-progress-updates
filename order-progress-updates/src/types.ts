export type EventType = 
  | 'box_received'
  | 'items_counted'
  | 'item_digitized'
  | 'item_needs_attention'
  | 'order_quality_checked'
  | 'order_ready'
  | 'box_shipped_back';

export interface Event {
  event_id: string;
  order_id: string;
  customer_id: string;
  type: EventType;
  occurred_at: string;
  data: Record<string, unknown>;
}

export interface Notification {
  order_id: string;
  event_id: string;
  type: 'immediate' | 'digest';
  timestamp: string;
  title: string;
  body: string;
  event_type: EventType;
}

export interface DigestEntry {
  order_id: string;
  date: string;
  events: Event[];
  timestamp: string;
}

export interface OrderState {
  order_id: string;
  customer_id: string;
  lifecycle_stage: LifecycleStage;
  items_counted: number | null;
  digitized_items: Set<string>;
  attention_items: Map<string, string>;
  last_notification_date: Map<string, string>;
}

export type LifecycleStage = 
  | 'initial'
  | 'box_received'
  | 'items_counted'
  | 'digitizing'
  | 'order_quality_checked'
  | 'order_ready'
  | 'box_shipped_back';

export const LIFECYCLE_STAGES: LifecycleStage[] = [
  'initial',
  'box_received',
  'items_counted',
  'digitizing',
  'order_quality_checked',
  'order_ready',
  'box_shipped_back',
];

export function getStageIndex(stage: LifecycleStage): number {
  return LIFECYCLE_STAGES.indexOf(stage);
}

export function isStageTransition(eventType: EventType): boolean {
  return ['box_received', 'items_counted', 'order_quality_checked', 'order_ready', 'box_shipped_back'].includes(eventType);
}

export function eventTypeToStage(eventType: EventType): LifecycleStage | null {
  const mapping: Record<EventType, LifecycleStage | null> = {
    'box_received': 'box_received',
    'items_counted': 'items_counted',
    'item_digitized': null,
    'item_needs_attention': null,
    'order_quality_checked': 'order_quality_checked',
    'order_ready': 'order_ready',
    'box_shipped_back': 'box_shipped_back',
  };
  return mapping[eventType];
}
