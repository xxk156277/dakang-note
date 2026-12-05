console.log('start');

async function request() {
  console.log('request');

  try {
    const value = await Promise.resolve('data');
    console.log(value);
    throw new Error('fail');
  } catch {
    console.log('catch');
    return 'fallback';
  } finally {
    console.log('finally');

    Promise.resolve().then(() => {
      console.log('finally-micro');
    });
  }
}

request().then((value) => {
  console.log(value);
});

Promise.resolve()
  .then(() => {
    console.log('p1');
  })
  .then(() => {
    console.log('p2');
  });

queueMicrotask(() => {
  console.log('qm');
});

console.log('end');
