// The workspace uses one stable minimum and an exclusive next-major ceiling.
// Fail closed if the manifest switches to an expression this check cannot read.
export function meetsWorkspaceRange(version, range) {
  const actual = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  const bounds = /^>=(\d+)\.(\d+)\.(\d+) <(\d+)$/.exec(range);
  if (!actual || !bounds || Number(actual[1]) >= Number(bounds[4])) return false;
  for (let i = 1; i <= 3; i++) {
    const delta = Number(actual[i]) - Number(bounds[i]);
    if (delta !== 0) return delta > 0;
  }
  return true;
}
