import * as T from "three";
import { GLTFLoader } from "../vendor/loaders/GLTFLoader.js";
import { clone } from "../vendor/utils/SkeletonUtils.js";
import {
  generate,
  slots,
  shapes,
  budgets,
  validate,
  bake,
  active,
} from "./recipe.mjs";

const $ = (id) => document.getElementById(id),
  canvas = document.querySelector("canvas");
const say = (text) => (document.querySelector("output").textContent = text);
const guard = (fn) => async () => {
  try {
    await fn();
  } catch (error) {
    say(error.message);
  }
};
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(35, 1, 0.03, 100);
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
scene.add(new T.HemisphereLight(0xfff9ee, 0xbdd8ff, 2));
const light = new T.DirectionalLight(0xffead9, 2);
light.position.set(3, 5, 4);
scene.add(light);
const group = new T.Group();
scene.add(group);
const loader = new GLTFLoader();
function actor(model, root = model.scene) {
  const mixer = new T.AnimationMixer(root);
  group.add(root);
  let current;
  return {
    root,
    mixer,
    clips: model.animations.map((c) => c.name),
    play(name, once = false) {
      const clip = T.AnimationClip.findByName(model.animations, name);
      if (!clip) throw Error("Нет клипа " + name);
      const action = mixer.clipAction(clip);
      if (current === action && !once) return;
      current?.stop();
      current = action;
      action
        .reset()
        .setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity);
      action.clampWhenFinished = once;
      action.play();
      return clip.duration;
    },
  };
}
function storage(write) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("last-city-forge", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("recipes");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result,
        tx = db.transaction("recipes", write ? "readwrite" : "readonly"),
        store = tx.objectStore("recipes");
      const op = write ? store.put(write, "current") : store.get("current");
      tx.oncomplete = () => resolve(op.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}
let hero, enemy, pets, pet, raw, r, battle;
const names = [
  "Голова и волосы",
  "Доспехи",
  "Головной убор",
  "Плащ",
  "Оружие",
  "Щит",
  "Питомец",
  "Глаза",
  "Лицо",
  "Корпус",
];
const titles = {
  Knight: "Рыцарь",
  Barbarian: "Варвар",
  Knight_Helmet: "Шлем",
  Barbarian_Hat: "Медведь",
  Knight_Cape: "Рыцарский",
  Barbarian_Cape: "Варварский",
  "1H_Axe": "Топор",
  "1H_Sword": "Меч",
  Badge_Shield: "Герб",
  Round_Shield: "Круглый",
  Barbarian_Round_Shield: "Северный",
  cat: "Кот",
  owl: "Сова",
};
function options(el, items, value) {
  el.replaceChildren(...items.map((k) => new Option(titles[k] || k, k)));
  el.value = value;
}
function equip(root, recipe) {
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.visible = active(mesh.name, recipe);
    for (const [key, i] of Object.entries(mesh.morphTargetDictionary || {}))
      mesh.morphTargetInfluences[i] = recipe[key] / 100;
  });
}
function apply(recipe) {
  r = validate(recipe);
  $("seed").value = r.seed;
  for (const key of [...Object.keys(slots), ...shapes]) $(key).value = r[key];
  equip(hero.root, r);
  pet = pets[r.pet];
  for (const p of Object.values(pets)) p.root.visible = p === pet;
  options($("heroClip"), hero.clips, "Idle");
  options($("petClip"), pet.clips, "idle");
  hero.play("Idle");
  pet.play("idle");
  for (const key in budgets) r[key].forEach((v, i) => ($(key + i).value = v));
  totals();
  say("LAST CITY  /  " + r.seed);
}
function totals() {
  for (const key in budgets)
    $(key + "Total").textContent =
      (key === "hero" ? "Герой" : "Питомец") +
      " · " +
      r[key].reduce((a, b) => a + b) +
      " / " +
      budgets[key];
}
function controls() {
  for (const key of [...Object.keys(slots), ...shapes]) {
    const label = document.createElement("label");
    label.textContent = names.shift();
    const el = document.createElement(slots[key] ? "select" : "input");
    el.id = key;
    if (slots[key]) options(el, slots[key], r[key]);
    else el.type = "range";
    label.append(el);
    $(slots[key] ? "slots" : "shapes").append(label);
    el.oninput = () => {
      r[key] = slots[key] ? el.value : +el.value;
      if (key === "pet") {
        pet.root.visible = false;
        pet = pets[r.pet];
        pet.root.visible = true;
        options($("petClip"), pet.clips, "idle");
        pet.play("idle");
      } else equip(hero.root, r);
    };
  }
  for (const key in budgets) {
    const box = document.createElement("div");
    box.innerHTML = '<strong id="' + key + 'Total"></strong>';
    ["Сила", "Защита", "Скорость"].forEach((title, i) => {
      const label = document.createElement("label"),
        input = document.createElement("input");
      label.textContent = title;
      input.type = "number";
      input.min = 0;
      input.max = budgets[key];
      input.id = key + i;
      input.oninput = () => {
        const v = input.valueAsNumber;
        if (
          Number.isInteger(v) &&
          v >= 0 &&
          v <=
            budgets[key] -
              r[key].reduce((sum, n, j) => sum + (i === j ? 0 : n), 0)
        )
          r[key][i] = v;
        else if (input.value === "") r[key][i] = 0;
        else input.value = r[key][i];
        totals();
      };
      input.onblur = () => (input.value = r[key][i]);
      label.append(input);
      box.append(label);
    });
    $("points").append(box);
  }
  $("roll").onclick = guard(() => apply(generate($("seed").value)));
  $("randomHero").onclick = () =>
    apply(generate(crypto.getRandomValues(new Uint32Array(1))[0].toString(36)));
  for (const key of ["pet", "weapon"])
    $(key === "pet" ? "randomPet" : "randomWeapon").onclick = () => {
      $(key).selectedIndex = 1 - $(key).selectedIndex;
      $(key).oninput();
    };
  $("heroClip").onchange = (e) => hero.play(e.target.value);
  $("petClip").onchange = (e) => pet.play(e.target.value);
  $("turn").onclick = () => (group.rotation.y += Math.PI / 2);
  let last;
  canvas.onpointerdown = (e) => {
    last = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!battle && canvas.hasPointerCapture(e.pointerId)) {
      group.rotation.y += (e.clientX - last) / 90;
      last = e.clientX;
    }
  };
  $("save").onclick = guard(async () => {
    await storage(validate(r));
    say("Сохранено · " + r.seed);
  });
  $("download").onclick = guard(() =>
    download(JSON.stringify(validate(r)), "json"),
  );
  $("glb").onclick = guard(() => download(bake(raw, r), "glb"));
  $("upload").onclick = () => $("file").click();
  $("file").onchange = guard(async () => {
    const f = $("file").files[0];
    $("file").value = "";
    if (f) apply(JSON.parse(await f.text()));
  });
  $("fight").onclick = guard(start);
  $("back").onclick = () => {
    battle = null;
    enemy.root.visible = false;
    mode(false);
    apply(r);
  };
}
function download(data, ext) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = "last-city." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const keys = new Set();
function mode(on) {
  keys.clear();
  $("editor").hidden = on;
  $("commands").hidden = $("back").hidden = $("pad").hidden = !on;
  group.rotation.y = 0;
  hero.root.position.x = on ? -1.5 : -0.38;
  for (const p of Object.values(pets))
    p.root.position.set(on ? -2 : 1.02, 0, 0.32);
  for (const p of Object.values(pets)) p.root.rotation.y = on ? Math.PI / 2 : 0;
  hero.root.rotation.y = on ? Math.PI / 2 : 0;
  enemy.root.visible = on;
  enemy.root.rotation.y = -Math.PI / 2;
  enemy.root.position.x = 1.6;
}
function start() {
  validate(r);
  mode(true);
  const knight = r.armor === "Barbarian";
  const suit = knight ? "Knight" : "Barbarian";
  equip(enemy.root, {
    ...generate("enemy"),
    armor: suit,
    head: suit,
    hat: knight ? "Knight_Helmet" : "Barbarian_Hat",
    weapon: knight ? "1H_Sword" : "1H_Axe",
    shield: "—",
  });
  battle = {
    guard: 0,
    blockCD: 0,
    dodgeCD: 0,
    heavyCD: 0,
    hp: 100 + r.hero[1] * 2 + r.companion[1],
    foe: 160,
    cool: 0,
    lock: 0,
    enemyLock: 0,
    enemyCool: 1,
  };
  hero.play("Idle");
  pet.play("idle");
  enemy.play("Idle");
}
for (const id of ["left", "right", "run", "strike"]) {
  $(id).onpointerdown = (e) => {
    e.target.setPointerCapture(e.pointerId);
    keys.add(id);
    if (id === "strike") attack();
  };
  $(id).onlostpointercapture = () => keys.delete(id);
}
// Same command identifiers and key bindings as arena/classic-combat.js.
function classicCommand(id) {
  const b = battle;
  if (!b || b.end || b.lock > 0) return;
  if (id === "heavy" && b.heavyCD <= 0 && b.cool <= 0) {
    b.heavyCD = 6;
    attack(true);
  } else if (id === "block" && b.blockCD <= 0) {
    b.blockCD = 5;
    b.lock = 1;
    b.guard = 1;
    hero.play("Block", true);
  } else if (id === "dodge" && b.dodgeCD <= 0) {
    b.dodgeCD = 4;
    b.lock = 0.32;
    b.guard = 0.32;
    hero.root.position.x = Math.max(-2, hero.root.position.x - 0.55);
    pet.root.position.x = hero.root.position.x - 0.85;
    hero.play("Dodge_Backward", true);
  }
}
const commands = { KeyB: "block", KeyV: "dodge", KeyX: "heavy" };
for (const id of Object.values(commands))
  $(id).onclick = () => classicCommand(id);
const mapping = {
  a: "left",
  d: "right",
  ArrowLeft: "left",
  ArrowRight: "right",
  Shift: "run",
  " ": "strike",
};
window.onkeydown = (e) => {
  if (!e.repeat && commands[e.code]) classicCommand(commands[e.code]);
  if (battle && mapping[e.key]) {
    e.preventDefault();
    keys.add(mapping[e.key]);
    if (e.key === " ") attack();
  }
};
window.onkeyup = (e) => keys.delete(mapping[e.key]);
window.onblur = () => keys.clear();
function attack(heavy = false) {
  const b = battle;
  if (!b || b.end || b.lock > 0 || b.cool > 0) return;
  b.power = heavy ? 2 : 1;
  b.lock = hero.play(
    heavy ? "1H_Melee_Attack_Slice_Diagonal" : "1H_Melee_Attack_Chop",
    true,
  );
  pet.play("attack", true);
  b.cool = b.lock + 0.45 - r.companion[2] * 0.01;
  b.windup = b.lock * 0.43;
}
function tick(dt) {
  const b = battle,
    h = hero.root.position,
    e = enemy.root.position;
  if (b.end) {
    if ((b.end -= dt) <= 0) start();
    return;
  }
  for (const key of [
    "guard",
    "blockCD",
    "dodgeCD",
    "heavyCD",
    "cool",
    "lock",
    "enemyLock",
    "enemyCool",
  ])
    b[key] -= dt;
  if (b.lock <= 0) {
    const dir = Number(keys.has("right")) - Number(keys.has("left")),
      run = keys.has("run");
    h.x = T.MathUtils.clamp(
      h.x + dir * (run ? 2.2 : 1.1) * (1 + r.hero[2] / 150) * dt,
      -2,
      e.x - 1.3,
    );
    pet.root.position.x = h.x - 0.85;
    hero.play(dir ? (run ? "Running_A" : "Walking_A") : "Idle");
    pet.play(dir ? (run ? (r.pet === "owl" ? "fly" : "run") : "walk") : "idle");
    if (keys.has("strike")) attack();
  }
  if (b.windup > 0 && (b.windup -= dt) <= 0 && e.x - h.x < 1.75) {
    b.foe -= b.power * (12 + r.hero[0] * 0.4) + r.companion[0] * 0.6;
    b.enemyLock = enemy.play("Hit_A", true) * 0.55;
  }
  if (b.foe > 0 && b.enemyLock <= 0) {
    if (e.x - h.x > 1.4) {
      e.x -= dt * 0.78;
      enemy.play("Walking_A");
    } else if (b.enemyCool <= 0) {
      b.enemyLock = enemy.play("1H_Melee_Attack_Slice_Horizontal", true);
      b.enemyCool = 1.6;
      if (b.guard <= 0) b.hp -= 22;
      if (b.lock <= 0) {
        b.lock = hero.play("Hit_B", true) * 0.55;
        pet.play("hit", true);
      }
    } else enemy.play("Idle");
  }
  say("Вы " + Math.ceil(b.hp) + "   •   Соперник " + Math.ceil(b.foe));
  if (b.hp <= 0 || b.foe <= 0) {
    b.end = 3;
    const won = b.foe <= 0;
    (won ? enemy : hero).play("Death_A", true);
    (won ? hero : enemy).play("Cheer");
    pet.play(won ? "jump" : "death", true);
    say((won ? "Победа" : "Поражение") + " · Новый раунд через 3 с");
  }
}
let previous = 0;
function render(now) {
  const dt = Math.min(0.1, (now - previous) / 1000);
  previous = now;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (camera.aspect !== w / h || canvas.dataset.size !== w + "x" + h) {
    renderer.setSize(w, h, false);
    canvas.dataset.size = w + "x" + h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  if (battle) tick(dt);
  const distance = battle
    ? Math.max(5.6, 10.3 / camera.aspect)
    : Math.max(5.45, 5.65 / camera.aspect) / +$("zoom").value;
  camera.position.set(0, 1.2 + distance * 0.14, distance);
  camera.lookAt(0, 1.22, 0);
  for (const a of [hero, pet, enemy])
    if (a.root.visible) a.mixer.update(dt * (battle ? 1 : +$("speed").value));
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
async function init() {
  raw = await (await fetch("party.glb")).arrayBuffer();
  const [model, cat, owl] = await Promise.all([
    loader.parseAsync(raw, ""),
    ...slots.pet.map((id) =>
      loader.loadAsync("../classic/companions/" + id + ".glb"),
    ),
  ]);
  hero = actor(model);
  enemy = actor(model, clone(model.scene));
  pets = { cat: actor(cat), owl: actor(owl) };
  for (const p of Object.values(pets)) {
    p.play("idle");
    p.mixer.update(0.01);
    p.root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(p.root, true);
    p.root.scale.multiplyScalar(0.88 / (box.max.y - box.min.y));
  }
  r = generate("Last City");
  controls();
  apply(r);
  mode(false);
  $("editor").hidden = false;
  requestAnimationFrame(render);
  const saved = await storage();
  if (saved) apply(saved);
}
init().catch((e) => {
  say(e.message);
  console.error(e);
});
