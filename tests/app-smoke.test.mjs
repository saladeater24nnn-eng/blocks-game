import test from "node:test";
import assert from "node:assert/strict";

const listeners = {};
const elements = new Map();
const storage = new Map([["insectOlympics.v1", "{\"old\":\"save-preserved\"}"]]);

function fakeElement(id) {
  if (!elements.has(id)) {
    elements.set(id, {
      id,
      innerHTML:"",
      textContent:"",
      value:"",
      style:{},
      classList:{add(){},remove(){},toggle(){},contains(){return false;}},
      addEventListener(){},
      appendChild(){},
      remove(){},
      click(){}
    });
  }
  return elements.get(id);
}

globalThis.document = {
  getElementById: fakeElement,
  querySelectorAll: () => [],
  addEventListener(type, callback) { listeners[type] = callback; },
  createElement: () => fakeElement("created"),
  body:{appendChild(){}}
};
globalThis.window = {
  addEventListener(){},
  confirm:() => true,
  scrollTo(){}
};
globalThis.localStorage = {
  getItem(key){return storage.has(key) ? storage.get(key) : null;},
  setItem(key,value){storage.set(key,String(value));},
  removeItem(key){storage.delete(key);}
};

function click(selector, dataset) {
  const callback = listeners.click;
  assert.equal(typeof callback,"function","click listener is registered");
  callback({
    preventDefault(){},
    target:{
      closest(candidate){
        return candidate === selector ? {dataset} : null;
      }
    }
  });
}

test("main app boots, renders core screens and preserves the V1 save", async () => {
  await import("../scripts/app.js");
  const screen = fakeElement("screen");

  assert.match(screen.innerHTML,/Small athletes/);
  assert.match(screen.innerHTML,/THE WORLD OF MICRO-ATHLETICS/);
  const saved = JSON.parse(storage.get("insectOlympics.v2"));
  assert.equal(saved.schemaVersion,2);
  assert.equal(saved.legacyNotice,true);
  assert.equal(storage.get("insectOlympics.v1"),"{\"old\":\"save-preserved\"}");

  click("[data-nav]",{nav:"athletes"});
  assert.match(screen.innerHTML,/OFFICIAL ATHLETE REGISTER/);
  assert.equal((screen.innerHTML.match(/data-athlete=/g) || []).length,16);

  click("[data-athlete]",{athlete:"jett-hopper"});
  assert.match(screen.innerHTML,/Jett Hopper/);
  assert.equal((screen.innerHTML.match(/class="stat-row"/g) || []).length,15);

  click("[data-nav]",{nav:"career"});
  assert.match(screen.innerHTML,/Choose today&#39;s programme/);
  assert.equal((screen.innerHTML.match(/data-training=/g) || []).length,6);

  click("[data-nav]",{nav:"competitions"});
  assert.match(screen.innerHTML,/Quick meet builder/i);
  assert.equal((screen.innerHTML.match(/class="event-card(?: selected)?"/g) || []).length,6);

  click("[data-nav]",{nav:"clubs"});
  assert.equal((screen.innerHTML.match(/class="club-card"/g) || []).length,4);

  click("[data-nav]",{nav:"records"});
  assert.match(screen.innerHTML,/Records are made on the track/);

  click("[data-nav]",{nav:"rankings"});
  assert.match(screen.innerHTML,/Overall career ranking/);

  click("[data-nav]",{nav:"news"});
  assert.match(screen.innerHTML,/Sports news/);

  click("[data-nav]",{nav:"settings"});
  assert.match(screen.innerHTML,/Export career/);
  assert.match(screen.innerHTML,/Import career/);

  storage.set("insectOlympics.v2",JSON.stringify({schemaVersion:2,events:"corrupted",athleteCareer:{}}));
  await import("../scripts/app.js?corrupt-save-check");
  const recovered = JSON.parse(storage.get("insectOlympics.v2"));
  assert.equal(recovered.schemaVersion,2);
  assert.equal(Object.keys(recovered.athleteCareer).length,16);
  assert.deepEqual(recovered.events,[]);
  assert.equal(recovered.legacyNotice,true);
});
