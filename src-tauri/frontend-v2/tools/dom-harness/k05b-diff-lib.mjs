/**
 * k05b-diff-lib.mjs — deterministic LCS diff for the K05B copy gate (verify-k05b-copies.mjs).
 * lcsDiff(pinLines, portLines) returns { pinOnly, portOnly }: pin lines missing from the port and vice versa,
 * each as [1-based line number, text]. Used only for the recorded B-2 exception (k05b-b2-expected-diff.json).
 */
export function lcsDiff(a, b) {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pinOnly = [];
  const portOnly = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      i++;
      j++;
    } else if (j >= m || (i < n && dp[i + 1][j] >= dp[i][j + 1])) {
      pinOnly.push([i + 1, a[i]]);
      i++;
    } else {
      portOnly.push([j + 1, b[j]]);
      j++;
    }
  }
  return { pinOnly, portOnly };
}
