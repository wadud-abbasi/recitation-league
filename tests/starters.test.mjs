import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {blank, decode, encode, starterDefaults} from "../codec.js";
import {starterKeys} from "../starters.js";
import {view, play, validate} from "../rules.js";

const data = JSON.parse(readFileSync(new URL("../data.json", import.meta.url)));
const keys = Object.values(data.catalog.species);
const id = name => keys.indexOf(name);
const options = overrides => starterKeys(data, {...starterDefaults, ...overrides});
const open = {maxBaseTotal:1023, legendary:true, mythical:true};

test("the expanded roster respects the course filters", () => {
  const defaults = options({});
  assert.equal(defaults.length, 318);
  for (const key of ["litten", "rowlet", "grookey", "scorbunny", "chespin", "froakie", "fennekin"]) {
    assert(defaults.includes(key), key);
  }
  assert.equal(options(open).length, 511);
  assert(!options({maxBaseTotal:319}).includes("litten"));
  assert(options({maxBaseTotal:320, allowedTypes:["Fire"]}).includes("litten"));
  assert(!options({allowedTypes:["Water"]}).includes("litten"));
  assert(!options(open).includes("incineroar"));
  assert(options({...open, basicOnly:false, allowedTypes:["Dark"]}).includes("incineroar"));
  assert(!options({...open, legendary:false}).includes("mewtwo"));
  assert(!options({...open, mythical:false}).includes("mew"));
});

test("old blank codes and confirmed replies retain their original bytes", () => {
  // Synthetic codes made before expanding the roster. The last one is Fire only.
  const old = "CFByYWN0aWNl_wcAAAgA~tester";
  const current = "CFByYWN0aWNl_wcAAAgAgRk~tester";
  const fire = "CFByYWN0aWNl_wcAAAgA8RVA~tester";
  const reply = "CFByYWN0aWNlYIcBhwFIEQADCi00AGA~tester";
  for (const code of [old,current,fire]) {
    assert.equal(encode(decode(code,data)),code);
    assert.equal(encode(validate(code,reply,data)),reply);
  }
  const original = starterKeys(data,decode(old,data).starterRules);
  assert.equal(original.length,357);
  assert.deepEqual(original,Object.keys(data.starters));
  assert.throws(()=>view(decode(old,data),data,id("litten")));
  assert.throws(()=>view(decode(fire,data),data,id("rowlet")));
  const result = play(decode(fire,data),data,id("litten"),[]);
  assert.equal(validate(fire,result,data).species,id("litten"));
  const trained = decode(result,data);
  trained.xp_total = data.curves[data.species.litten.growth][34];
  const evolutions = view(trained,data).steps.filter(s=>s.kind==="evolve");
  assert.deepEqual(evolutions.map(s=>[s.at,keys[s.v]]),[[17,"torracat"],[34,"incineroar"]]);
});

test("every offered form can train and replay a full course", () => {
  const rules = {...open, basicOnly:false, allowedTypes:[]};
  const source = blank("sample","Practice",data,rules);
  source.xp_total = 200000;
  const offered = starterKeys(data,rules);
  assert.equal(offered.length,986);
  for (const key of offered) {
    const plan = view(source,data,id(key));
    const answers = plan.steps.filter(s=>s.kind!=="evolve").map(()=>0);
    const reply = play(source,data,id(key),answers);
    const result = validate(encode(source),reply,data);
    assert.equal(result.species,plan.finalSpecies,key);
    assert.equal(encode(result),reply,key);
  }
});
