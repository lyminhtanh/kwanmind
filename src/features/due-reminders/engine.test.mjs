import assert from "node:assert/strict"; import { test } from "node:test";
import { summariseDue, dueBannerText, listDueTasks } from "./engine.ts";
test("overdue only unfinished past due; today separate; done excluded", () => {
  const c = summariseDue([
    {id:1,due:"2026-12-07",done:false},{id:2,due:"2026-12-09",done:false},
    {id:3,due:"2026-12-01",done:true},{id:4,due:"2026-12-20",done:false},
    {id:5,due:null,done:false},{id:6,due:"2026-12-08",done:null},{id:7,due:"bad",done:false}], "2026-12-09");
  assert.deepEqual(c,{overdue:1,today:1}); assert.equal(dueBannerText(c,"vi"),"1 việc quá hạn · 1 việc hôm nay");
  assert.equal(dueBannerText({overdue:0,today:0},"en"),null);
});

test("listDueTasks: overdue+today only, earliest first, done/future/bad excluded", () => {
  const listed = listDueTasks([
    {id:2,due:"2026-12-09",done:false,text:"Today task"},{id:1,due:"2026-12-07",done:false,text:"Late"},
    {id:3,due:"2026-12-01",done:true},{id:4,due:"2026-12-20",done:false},{id:5,due:null,done:false},{id:6,due:"bad",done:false}], "2026-12-09");
  assert.deepEqual(listed.map(x=>[x.id,x.status,x.text]), [[1,"overdue","Late"],[2,"today","Today task"]]);
  assert.deepEqual(listDueTasks([{id:1,due:"2026-12-20",done:false}], "2026-12-09"), []);
});
