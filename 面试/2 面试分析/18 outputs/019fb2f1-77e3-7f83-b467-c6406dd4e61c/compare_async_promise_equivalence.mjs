function run(label, makeRequest) {
  console.log(`--- ${label} ---`);

  makeRequest().then((value) => {
    console.log(value);
  });

  Promise.resolve()
    .then(() => console.log('p1'))
    .then(() => console.log('p2'));

  queueMicrotask(() => console.log('qm'));
  console.log('end');
}

run('async-await', async () => {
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
    Promise.resolve().then(() => console.log('finally-micro'));
  }
});

setTimeout(() => {
  run('new-promise-adoption', () =>
    new Promise((resolve) => {
      console.log('request');
      resolve(Promise.resolve('data'));
    }).then((value) => {
      try {
        console.log(value);
        throw new Error('fail');
      } catch {
        console.log('catch');
        return 'fallback';
      } finally {
        console.log('finally');
        Promise.resolve().then(() => console.log('finally-micro'));
      }
    }),
  );
}, 0);
