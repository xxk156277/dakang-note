function threeSum(nums) {
  const res = [];
  nums.sort((a, b) => a - b);
  for (let i = 0; i < nums.length; i++) {
    if (i !== 0 && nums[i] === nums[i - 1]) continue;
    let left = i + 1;
    let right = nums.length - 1;
    while (left < right) {
      const sum = nums[i] + nums[left] + nums[right];
      if (sum === 0) {
        res.push([nums[i], nums[left], nums[right]]);
        right--;
        while (left < right && nums[right] === nums[right + 1]) right--;
        while (left < right && nums[left] === nums[left - 1]) left--;
      } else if (sum > 0) {
        right--;
      } else {
        left++;
      }
    }
  }
  return res;
}

function brute(nums) {
  const set = new Set();
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      for (let k = j + 1; k < nums.length; k++) {
        if (nums[i] + nums[j] + nums[k] === 0) {
          set.add([nums[i], nums[j], nums[k]].sort((a, b) => a - b).join(','));
        }
      }
    }
  }
  return [...set].sort();
}

function canonical(result) {
  return [...new Set(result.map((triple) => [...triple].sort((a, b) => a - b).join(',')))].sort();
}

const values = [-3, -2, -1, 0, 1, 2, 3];
let checked = 0;
let mismatch = null;

function generate(length, start, current) {
  if (mismatch) return;
  if (current.length === length) {
    checked++;
    const actualRaw = threeSum([...current]);
    const actual = canonical(actualRaw);
    const expected = brute(current);
    const hasDuplicateOutput = actualRaw.length !== actual.length;
    if (JSON.stringify(actual) !== JSON.stringify(expected) || hasDuplicateOutput) {
      mismatch = { input: [...current], actualRaw, expected };
    }
    return;
  }
  for (let i = start; i < values.length; i++) {
    current.push(values[i]);
    generate(length, i, current);
    current.pop();
  }
}

for (let length = 0; length <= 10 && !mismatch; length++) {
  generate(length, 0, []);
}

console.log(JSON.stringify({ checked, mismatch }));
