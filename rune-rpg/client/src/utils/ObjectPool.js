/**
 * Object Pool para reduzir GC pressure
 * Usar para: DamageNumbers, Partículas, Projéteis
 * @module utils/ObjectPool
 */
export class ObjectPool {
  constructor(factory, reset, initialSize = 10) {
    this.factory = factory;
    this.reset = reset;
    this.pool = [];
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(factory());
    }
  }

  acquire() {
    if (this.pool.length > 0) {
      return this.pool.pop();
    }
    return this.factory();
  }

  release(obj) {
    if (this.reset) this.reset(obj);
    this.pool.push(obj);
  }

  get size() {
    return this.pool.length;
  }
}
