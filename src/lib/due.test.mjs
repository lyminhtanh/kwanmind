import assert from "node:assert/strict"; import { test } from "node:test";
import {setDue, setDone} from "./mindmap.ts";
import {parseMindmapDetailed} from "./parse.ts";
import { serializeMindmap } from "./serialize.ts";
import { dueStatus, compareDue, isValidDueDate, addDueDays, nextSaturdayISO, dueQuickPicks } from "./due.ts";
const file = (due) => ({ langs:["vi"], root:{ t:{vi:"Gốc"}, d:{vi:"đ"}, c:[{t:{vi:"Việc A"}, d:{vi:"đ"}, due}] } });
test("due valid calendar only", () => {
  assert.equal(isValidDueDate("2026-02-29"), false); assert.equal(isValidDueDate("2024-02-29"), true);
  assert.equal(isValidDueDate("09/12/2026"), false);
});
test("parse keeps valid due, drops invalid reported; roundtrip via serialize", () => {
  const ok = parseMindmapDetailed(file("2026-12-10")); const n = ok.state.nodes.find(x=>x.text.vi==="Việc A");
  assert.equal(n.due,"2026-12-10"); assert.deepEqual(ok.skippedDueDates,[]);
  const bad = parseMindmapDetailed(file("2026-13-40")); assert.equal(bad.state.nodes.find(x=>x.text.vi==="Việc A").due,null);
  assert.equal(bad.skippedDueDates.length,1);
});
test("status: done clears overdue, today distinct, null checkbox never overdue", () => {
  const st=(done,due)=>dueStatus({done,due},"2026-12-09");
  assert.equal(st(false,"2026-12-08"),"overdue"); assert.equal(st(true,"2026-12-08"),"done");
  assert.equal(st(false,"2026-12-09"),"today"); assert.equal(st(false,"2026-12-10"),"upcoming");
  assert.equal(st(null,"2026-12-01"),"milestone"); assert.equal(st(null,"2026-12-10"),"milestone"); assert.equal(st(null,null),"none"); assert.equal(st(false,null),"none");
});
test("setDue validates, serialize due", () => {
  let s = parseMindmapDetailed(file(undefined)).state; const id = s.nodes.find(x=>x.text.vi==="Việc A").id;
  s = setDone(s,id,false); s = setDue(s,id,"2026-12-11"); assert.equal(s.nodes.find(x=>x.id===id).due,"2026-12-11");
  assert.equal(setDue(s,id,"junk").nodes.find(x=>x.id===id).due,"2026-12-11");
  const out = serializeMindmap(s,"vi").file; assert.equal(out.root.c[0].due,"2026-12-11");
  s = setDue(s,id,null); assert.equal(serializeMindmap(s,"vi").file.root.c[0].due, undefined);
});

test("ADR0096: due on plain topic survives serialize as neutral milestone", () => {
  const ok = parseMindmapDetailed(file("2026-12-10")); const n = ok.state.nodes.find(x=>x.text.vi==="Việc A");
  assert.equal(n.done, null); assert.equal(n.due, "2026-12-10");
  assert.equal(serializeMindmap(ok.state, "vi").file.root.c[0].due, "2026-12-10");
  assert.equal(dueStatus(n,"2026-12-09"),"milestone");
});
test("ADR0096 compareDue: Việc overdue/today/upcoming, then milestones by date, then none; past milestone not first", () => {
  const T=(done,due)=>({done,due});
  const arr=[T(null,null),T(null,"2026-12-01"),T(false,"2026-12-20"),T(null,"2026-12-05"),T(false,"2026-12-01"),T(false,"2026-12-11"),T(false,"2026-12-10")].sort((a,b)=>compareDue(a,b,"2026-12-10"));
  assert.deepEqual(arr.map(x=>`${x.done}/${x.due}`),["false/2026-12-01","false/2026-12-10","false/2026-12-11","false/2026-12-20","null/2026-12-01","null/2026-12-05","null/null"]);
});

test("ADR0052 quick picks: month/year edges, Saturday rule", () => {
  assert.equal(addDueDays("2026-12-31",7),"2027-01-07");
  assert.equal(addDueDays("2026-12-31",1),"2027-01-01");
  assert.equal(nextSaturdayISO("2026-12-12"),"2026-12-12"); // Sat
  assert.equal(nextSaturdayISO("2026-12-13"),"2026-12-19"); // Sun -> +6
  assert.equal(nextSaturdayISO("2026-12-09"),"2026-12-12"); // Wed
  assert.deepEqual(dueQuickPicks("2026-12-31").map(x=>x.value),["2026-12-31","2027-01-01","2027-01-07","2027-01-02"]);
  assert.deepEqual(dueQuickPicks("2026-12-12").map(x=>x.key),["today","tomorrow","plus7"]); // Saturday: weekend pick hidden, duplicates today
});
import { setRecurrence } from "./mindmap.ts";
import { nextDueDate, sanitizeRecurrence } from "./due.ts";
test("ADR0095 nextDue: daily/weekly/monthly clamp, late from today", () => {
  assert.equal(nextDueDate("2026-12-10","daily","2026-12-10"),"2026-12-11");
  assert.equal(nextDueDate("2026-12-10","weekly","2026-12-10"),"2026-12-17");
  assert.equal(nextDueDate("2026-01-31","monthly","2026-01-31"),"2026-02-28");
  assert.equal(nextDueDate("2024-01-31","monthly","2024-01-31"),"2024-02-29");
  assert.equal(nextDueDate("2026-12-01","weekly","2026-12-10"),"2026-12-17");
  assert.equal(sanitizeRecurrence("yearly"),null); assert.equal(sanitizeRecurrence("daily"),"daily");
});
test("ADR0095 tick recurring rolls due + unticks in one setDone", () => {
  let s = parseMindmapDetailed(file("2026-12-10")).state; const id = s.nodes.find(x=>x.text.vi==="Việc A").id;
  s = setDone(s,id,false); s = setDue(s,id,"2026-12-10"); s = setRecurrence(s,id,"weekly");
  const rolled = setDone(s,id,true,"2026-12-10"); const n = rolled.nodes.find(x=>x.id===id);
  assert.equal(n.done,false); assert.equal(n.due,"2026-12-17"); assert.equal(n.rpt,"weekly");
  const late = setDone(s,id,true,"2026-12-20"); assert.equal(late.nodes.find(x=>x.id===id).due,"2026-12-27");
  const untick = setDone(rolled,id,false); // no rollback
  assert.equal(untick.nodes.find(x=>x.id===id).due,"2026-12-17");
  // untick of non-recurring tick still sets done true normally
  let s2 = setDue(s,id,null); assert.equal(s2.nodes.find(x=>x.id===id).rpt,null);
  assert.equal(setDone(s2,id,true).nodes.find(x=>x.id===id).done,true);
  // serialize rpt only with due+task; parse drops bad rpt reported
  const out = serializeMindmap(s,"vi").file; assert.equal(out.root.c[0].rpt,"weekly");
  const bad = parseMindmapDetailed({langs:["vi"],root:{t:{vi:"G"},d:{vi:"đ"},c:[{t:{vi:"V"},d:{vi:"đ"},due:"2026-12-10",rpt:"yearly"}]}});
  assert.equal(bad.state.nodes.find(x=>x.text.vi==="V").rpt,null); assert.equal(bad.skippedRecurrences.length,1);
  // rpt requires due
  const nodue = setDone(parseMindmapDetailed(file(undefined)).state,id,false);
  assert.equal(setRecurrence(nodue,id,"daily").nodes.find(x=>x.id===id).rpt ?? null,null);
});
