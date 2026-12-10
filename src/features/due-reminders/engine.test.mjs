import assert from "node:assert/strict"; import { test } from "node:test";
import { summariseDue, dueBannerText, dueRowLabel, listDueTasks } from "./engine.ts";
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

test("dueRowLabel: icon+text with day count and absolute date in parens, never bare YYYY-MM-DD", () => {
  const vi = { today: "Hôm nay", overdue1: "Quá hạn 1 ngày", overdue: "Quá hạn {n} ngày" };
  const en = { today: "Today", overdue1: "Overdue by 1 day", overdue: "Overdue by {n} days" };
  const today = "2026-12-09";
  assert.equal(dueRowLabel({id:1,due:"2026-12-08",done:false,status:"overdue"}, today, vi), "⚠ Quá hạn 1 ngày (2026-12-08)");
  assert.equal(dueRowLabel({id:1,due:"2026-12-07",done:false,status:"overdue"}, today, vi), "⚠ Quá hạn 2 ngày (2026-12-07)");
  assert.equal(dueRowLabel({id:2,due:"2026-12-09",done:false,status:"today"}, today, vi), "Hôm nay (2026-12-09)");
  assert.equal(dueRowLabel({id:1,due:"2026-12-07",done:false,status:"overdue"}, today, en), "⚠ Overdue by 2 days (2026-12-07)");
  assert.equal(dueRowLabel({id:2,due:"2026-12-09",done:false,status:"today"}, today, en), "Today (2026-12-09)");
});
