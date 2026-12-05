function flattenDepth(input, depth = Infinity) {
  if (depth < 1) {
    return [...input];
  }

  const res = [];
  for (const item of input) {
    if (Array.isArray(item)) {
      res.push(...flattenDepth(item, depth - 1));
    } else {
      res.push(item);
    }
  }
  return res;
}

const input = [1, [2, [3, [4]]]];
console.log('depth 2:', JSON.stringify(flattenDepth(input, 2)));
console.log('default:', JSON.stringify(flattenDepth(input)));
const depthZero = flattenDepth(input, 0);
console.log('depth 0:', JSON.stringify(depthZero), 'same reference:', depthZero === input);
