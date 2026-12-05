const root = {
  val: 3,
  left: { val: 9, left: null, right: null },
  right: { val: 20, left: null, right: null },
};

const arr = [root];
const p = root;

for (let round = 1; round <= 3; round++) {
  const len = arr.length;
  for (let i = 0; i < len; i++) {
    const node = arr.shift();
    if (node?.left) arr.push(node.left);
    if (node?.right) arr.push(node.right);
    console.log('round', round, 'node:', node?.val, 'queue length:', arr.length);
  }
  console.log('loop condition:', p !== null || arr.length !== 0);
}
