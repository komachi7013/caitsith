import assert from "node:assert/strict";
import {recognition, visits, catWelcome} from "./reunion.js";
import {newLife} from "./life.js";
const life = newLife();
for (const cat of ["ムギ","スミ","ハチ"]) {
  assert.equal(recognition(life,cat),null);
  life.bonds[cat]=20;
  assert.equal(recognition(life,cat).gesture,"tilt");
  life.memories[cat+"/まばたき"]=true;
  assert.equal(recognition(life,cat).gesture,"blink");
  life.memories[cat+"/昼寝"]=true;
  assert.equal(recognition(newLife(life),cat).gesture,"purr");
}
assert.equal(catWelcome("blink",.85).blink,1);
assert.equal(catWelcome("blink",2.5),null);
const tracker=visits();
const check=(t,d)=>tracker.enter("ハチ",d,t,2.35);
assert.ok(check(0,2));
assert.ok(!check(15,2.8) && !check(16,2));
check(17,5);
assert.ok(!check(18,2));
check(19,5);
assert.ok(check(22,2));
check(23,5);
assert.ok(!check(26,2));
tracker.reset();
assert.ok(check(27,2));
