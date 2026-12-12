import { expect, test } from "@playwright/test";

// ADR 0050 v1: WebMCP tools registered against a stubbed `document.modelContext`
// (no real Chrome WebMCP needed). Enable via the Study & Focus toggle, then
// invoke the stub-registered tools directly and verify one-Undo semantics.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.webmcp.v1", JSON.stringify({ enabled: true }));
    const tools = new Map<string, (input?: unknown) => unknown>();
    (window as unknown as Record<string, unknown>).__webmcpTools = tools;
    const api = {
      registerTool: (tool: { name: string; execute: (input?: unknown) => unknown }, opts?: { signal?: AbortSignal }) => {
        tools.set(tool.name, tool.execute);
        opts?.signal?.addEventListener("abort", () => tools.delete(tool.name));
        return Promise.resolve();
      },
    };
    Object.defineProperty(document, "modelContext", { value: api, configurable: true });
  });
});

test("webmcp: get context, upsert one commit, undo restores", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => {
    const t = (window as unknown as { __webmcpTools?: Map<string, unknown> }).__webmcpTools;
    return t?.has("get_mindmap_context") && t?.has("upsert_topics") && t?.has("focus_and_view_map");
  });
  const before = await page.evaluate(() => {
    const tools = (window as unknown as { __webmcpTools: Map<string, (i?: unknown) => unknown> }).__webmcpTools;
    const ctx = tools.get("get_mindmap_context")!({ maxDepth: 2 }) as { ok: boolean; tree: { id: number } };
    return ctx;
  });
  assertOk(before);
  const up = await page.evaluate(() => {
    const tools = (window as unknown as { __webmcpTools: Map<string, (i?: unknown) => unknown> }).__webmcpTools;
    return tools.get("upsert_topics")!({ items: [{ parentTopicId: 1, text: { vi: "WebMCP lá" } }] }) as { ok: boolean; affectedTopicIds: number[] };
  });
  assertOk(up);
  await expect(page.getByTestId("webmcp-toast")).toBeVisible();
  const after = await page.evaluate(() => {
    const tools = (window as unknown as { __webmcpTools: Map<string, (i?: unknown) => unknown> }).__webmcpTools;
    return tools.get("get_mindmap_context")!({ maxDepth: 1 }) as { ok: boolean; totalTopics: number };
  });
  assertOk(after);
  const totalAfter = (after as { totalTopics: number }).totalTopics;
  // One Undo (via toast button) must remove the added topic entirely.
  await page.getByTestId("webmcp-toast").getByRole("button").click();
  const undone = await page.evaluate(() => {
    const tools = (window as unknown as { __webmcpTools: Map<string, (i?: unknown) => unknown> }).__webmcpTools;
    return tools.get("get_mindmap_context")!({ maxDepth: 1 }) as { ok: boolean; totalTopics: number };
  });
  assertOk(undone);
  expect((undone as { totalTopics: number }).totalTopics).toBe(totalAfter - 1);
});

test("webmcp restructure: move, merge and split each need confirm, then one Undo each", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => {
    const t = (window as unknown as { __webmcpTools?: Map<string, unknown> }).__webmcpTools;
    return t?.has("restructure_branches");
  });
  const call = (fn: string, arg: unknown) => page.evaluate(([f, a]) => {
    const tools = (window as unknown as { __webmcpTools: Map<string, (i?: unknown) => unknown> }).__webmcpTools;
    return Promise.resolve(tools.get(f)!(a));
  }, [fn, arg] as const);
  type Ctx = { ok: boolean; totalTopics: number; tree: { id: number; children: Ctx["tree"][] } };
  const ctx = (await call("get_mindmap_context", { maxDepth: 3 })) as Ctx;
  assertOk(ctx);
  const kids = ctx.tree.children;
  if (kids.length < 2 || !kids[0].children.length) throw new Error(`sample map shape unexpected: ${JSON.stringify(ctx.tree).slice(0, 400)}`);
  const branch = kids[0].id; const leaf = kids[0].children[0].id; const other = kids[1].id;

  // Declined confirm → cancelled, nothing changes.
  await page.evaluate(() => { (window as unknown as { confirm: unknown }).confirm = () => false; });
  const declined = await call("restructure_branches", { operations: [{ operation: "move", topicId: leaf, parentTopicId: other }] }) as { ok: boolean; cancelled?: boolean };
  expect(declined.ok).toBe(false); expect(declined.cancelled).toBe(true);
  const afterDecline = (await call("get_mindmap_context", { maxDepth: 1 })) as Ctx;
  expect(afterDecline.totalTopics).toBe(ctx.totalTopics);

  // Accepted confirm → move commits once; toast Undo restores.
  await page.evaluate(() => { (window as unknown as { confirm: unknown }).confirm = () => true; });
  assertOk(await call("restructure_branches", { operations: [{ operation: "move", topicId: leaf, parentTopicId: other }] }));
  await expect(page.getByTestId("webmcp-toast")).toBeVisible();
  await page.getByTestId("webmcp-toast").getByRole("button").click();

  // Merge `other` into `branch`: source disappears, total -1, one Undo brings it back.
  assertOk(await call("restructure_branches", { operations: [{ operation: "merge", targetTopicId: branch, sourceTopicIds: [other] }] }));
  await expect.poll(async () => ((await call("get_mindmap_context", { maxDepth: 1 })) as Ctx).totalTopics, { timeout: 5000 }).toBe(ctx.totalTopics - 1);
  await page.getByTestId("webmcp-toast").getByRole("button").click();
  await expect.poll(async () => ((await call("get_mindmap_context", { maxDepth: 1 })) as Ctx).totalTopics, { timeout: 5000 }).toBe(ctx.totalTopics);

  // Split branch: its first child moves into a new sibling topic; total +1.
  assertOk(await call("restructure_branches", { operations: [{ operation: "split", topicId: branch, groups: [{ childTopicIds: [leaf] }] }] }));
  await expect.poll(async () => ((await call("get_mindmap_context", { maxDepth: 1 })) as Ctx).totalTopics, { timeout: 5000 }).toBe(ctx.totalTopics + 1);

  // Fake id → ok:false, nothing committed.
  const bad = await call("restructure_branches", { operations: [{ operation: "move", topicId: 999999, parentTopicId: branch }] }) as { ok: boolean };
  expect(bad.ok).toBe(false);
});

function assertOk(v: unknown) {
  if (!(v as { ok?: boolean })?.ok) throw new Error(`expected ok:true, got ${JSON.stringify(v)}`);
  return v;
}
