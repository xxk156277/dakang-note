class Node {
  constructor(key, value) {
    this.key = key;
    this.value = value;
    this.prev = null;
    this.next = null;
  }
}

class LRUCache {
  constructor(capacity) {
    this.map = new Map();
    this.maxLength = capacity;
    this.head = new Node(0, 0);
    this.tail = new Node(0, 0);
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  remove = function (node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  };

  addHead = function (node) {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next.prev = node;
    this.head.next = node;
  };

  get = function (key) {
    if (!this.map.has(key)) return -1;
    const node = this.map.get(key);
    this.remove(node);
    this.addHead(node);
    return node.value;
  };

  put = function (key, value) {
    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.value = value;
      this.remove(node);
      this.addHead(node);
    } else {
      const newNode = new Node(key, value);
      this.map.set(key, newNode);
      this.addHead(newNode);
      if (this.map.size > this.maxLength) {
        const lastNode = this.tail.prev;
        this.remove(lastNode);
        this.map.delete(lastNode.key);
      }
    }
  };
}

const cache = new LRUCache(2);
cache.put(1, 1);
cache.put(2, 2);
console.log(cache.get(1));
cache.put(3, 3);
console.log(cache.get(2));
cache.put(4, 4);
console.log(cache.get(1), cache.get(3), cache.get(4));

const single = new LRUCache(1);
single.put(1, 1);
single.put(1, 10);
single.put(2, 2);
console.log(single.get(1), single.get(2));
