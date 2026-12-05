class SchedulerByMy {
  constructor(max) {
    this.max = max;
    this.queue = [];
    this.isRunning = 0;
  }

  add(task) {
    return new Promise((resolve, reject) => {
      const runTask = () => {
        this.isRunning++;
        task()
          .then(resolve, reject)
          .finally(() => {
            this.isRunning--;
            const nextTask = this.queue.shift();
            nextTask?.();
          });
      };

      if (this.isRunning < this.max) runTask();
      else this.queue.push(runTask);
    });
  }
}

const scheduler = new SchedulerByMy(1);
scheduler.add(() => {
  throw new Error('sync fail');
}).catch((error) => console.log('first:', error.message));

scheduler.add(() => Promise.resolve('second')).then((value) => console.log(value));

setTimeout(() => {
  console.log('running:', scheduler.isRunning, 'queued:', scheduler.queue.length);
}, 0);
