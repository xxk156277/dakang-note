function addStrings(a, b) {
  let res = '';
  let temp = 0;
  let indexA = a.length - 1;
  let indexB = b.length - 1;

  while (indexA >= 0 || indexB >= 0) {
    const numA = indexA >= 0 ? a[indexA] - '0' : 0;
    const numB = indexB >= 0 ? b[indexB] - '0' : 0;
    const sum = numA + numB + temp;
    res = (sum % 10) + res;
    temp = Math.floor(sum / 10);
    indexA--;
    indexB--;
  }

  if (temp > 0) res = temp + res;
  return res;
}

for (const [a, b] of [['999', '1'], ['00012', '008'], ['0', '0'], ['000', '000']]) {
  console.log(a, '+', b, '=', addStrings(a, b));
}
