class EventEmitter {
  constructor() {
    this.map = new Map();
  }
  on(event, listener) {
    if (!this.map.has(event)) this.map.set(event, []);
    this.map.set(event, [...this.map.get(event), listener]);
  }
  off(event, listener) {
    if (!this.map.has(event)) return;
    const fns = this.map.get(event);
    this.map.set(event, fns.filter((item) => item !== listener));
  }
  emit(event, ...args) {
    const fns = this.map.get(event) || [];
    fns.forEach((fn) => fn(...args));
  }
  once(event, listener) {
    const fun = (...args) => {
      this.off(event, fun);
      listener(...args);
    };
    this.on(event, fun);
  }
}

const emitter = new EventEmitter();
emitter.on('normal', (a, b) => console.log('normal args:', a, b));
emitter.emit('normal', 1, 2);
emitter.once('once', (value) => console.log('once arg:', value));
emitter.emit('once', 3);
emitter.emit('once', 4);

let recursiveCount = 0;
emitter.once('recursive', () => {
  recursiveCount++;
  emitter.emit('recursive');
});
emitter.emit('recursive');
console.log('recursive count:', recursiveCount);

const removed = () => console.log('should not print');
emitter.on('off', removed);
emitter.off('off', removed);
emitter.emit('off');
