/**
 * Interpola posições de entidades remotas (20hz -> 60fps)
 * @module systems/InterpolationSystem
 */
const BUFFER_MS = 100;

export class InterpolationSystem {
  constructor() {
    this.buffers = new Map();
  }

  pushState(entityId, x, y, direction, timestamp = Date.now()) {
    if (!this.buffers.has(entityId)) {
      this.buffers.set(entityId, []);
    }
    const buf = this.buffers.get(entityId);
    buf.push({ x, y, direction, timestamp });
    while (buf.length > 3) buf.shift();
  }

  interpolate(entityId, entity, renderTimestamp = Date.now()) {
    const buf = this.buffers.get(entityId);
    if (!buf || buf.length < 2) return;
    const targetTime = renderTimestamp - BUFFER_MS;
    let a = buf[0], b = buf[1];
    for (let i = 1; i < buf.length; i++) {
      if (buf[i].timestamp >= targetTime) {
        b = buf[i];
        a = buf[i - 1];
        break;
      }
      a = buf[i];
    }
    const dt = b.timestamp - a.timestamp;
    const t = dt > 0 ? Math.min(1, (targetTime - a.timestamp) / dt) : 1;
    entity.x = a.x + (b.x - a.x) * t;
    entity.y = a.y + (b.y - a.y) * t;
    if (entity.setDirection) entity.setDirection(b.direction || 'down');
  }

  remove(entityId) {
    this.buffers.delete(entityId);
  }
}
