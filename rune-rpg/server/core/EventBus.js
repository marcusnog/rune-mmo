/**
 * Pub/Sub interno - wrapper sobre Node EventEmitter
 * @module core/EventBus
 */
import { EventEmitter } from 'events';

export class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(100);
  }

  /**
   * Emite evento com segurança (não propaga erros)
   */
  publish(event, data) {
    try {
      this.emit(event, data);
    } catch (err) {
      console.error('[EventBus]', event, err);
    }
  }

  subscribe(event, handler) {
    this.on(event, handler);
  }

  unsubscribe(event, handler) {
    this.off(event, handler);
  }
}
