import type { MapState } from "./mindmap.ts";

/** Branch-focus dimming (PO-BF, ADR 0040): classify every topic relative
 *  to the focused branch root. "in" = root + descendants, "ancestor" =
 *  the path above the root (kept one step clearer for orientation),
 *  "out" = everything else. Pure view state — never persisted. */
export type BranchFocusRole = "in" | "ancestor" | "out";

export function branchFocusRoles(state: MapState, focusedBranchId: number | null): Map<number, BranchFocusRole> {
  const roles = new Map<number, BranchFocusRole>();
  if (focusedBranchId === null) return roles;
  const byId = new Map(state.nodes.map((t) => [t.id, t]));
  const root = byId.get(focusedBranchId);
  if (!root) return roles;
  const ancestors = new Set<number>();
  let cur = root.parent;
  while (cur !== 0 && byId.has(cur) && !ancestors.has(cur)) {
    ancestors.add(cur);
    cur = byId.get(cur)!.parent;
  }
  const inBranch = new Set<number>([root.id]);
  const stack = [root.id];
  while (stack.length) {
    const id = stack.pop()!;
    for (const t of state.nodes) {
      if (t.parent === id && !inBranch.has(t.id)) {
        inBranch.add(t.id);
        stack.push(t.id);
      }
    }
  }
  for (const t of state.nodes) roles.set(t.id, inBranch.has(t.id) ? "in" : ancestors.has(t.id) ? "ancestor" : "out");
  return roles;
}
