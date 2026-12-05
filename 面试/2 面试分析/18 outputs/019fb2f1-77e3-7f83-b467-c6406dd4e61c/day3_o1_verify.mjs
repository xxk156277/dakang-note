console.log('start');

function request(name) {
  console.log(`create:${name}`);

  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`done:${name}`);
      resolve(name);
    }, 0);
  });
}

const requestPromise = request('A');

Promise.race([
  requestPromise.then((value) => {
    console.log(`inner:${value}`);
    return value;
  }),
  Promise.resolve('cache'),
]).then((value) => {
  console.log(`race:${value}`);
});

queueMicrotask(() => {
  console.log('micro');
});

setTimeout(() => {
  console.log('timer');
}, 0);

console.log('end');
