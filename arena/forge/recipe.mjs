// Cosmetic subset of forge-lab-v1 @ ad448e0b. Never merge untrusted fields into a hero.
export const slots = {
  head: ["Knight", "Barbarian"],
  armor: ["Knight", "Barbarian"],
  hat: ["—", "Knight_Helmet", "Barbarian_Hat"],
  cape: ["—", "Knight_Cape", "Barbarian_Cape"],
  weapon: ["1H_Axe", "1H_Sword", "2H_Sword"],
  shield: ["—", "Badge_Shield", "Round_Shield", "Barbarian_Round_Shield"],
  pet: ["cat", "owl"],
};
export const shapes = ["Eyes", "Face", "Body"];
export function generate(seed) {
  let state = 2166136261;
  for (const char of seed)
    state = Math.imul(state ^ char.codePointAt(0), 16777619);
  function pick(n) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  const r = {
    version: 1,
    rig: "party-1",
    seed,
  };
  for (const [key, list] of Object.entries(slots))
    r[key] = list[pick(key==="weapon"?2:list.length)]; // Preserve the v1 seed sequence.
  for (const key of shapes) r[key] = pick(101);
  return validate(r);
}
export function validate(r) {
  if (r?.version !== 1 || r.rig !== "party-1")
    throw Error("Нужен рецепт v1 · party-1");
  if (typeof r.seed !== "string" || !r.seed.trim() || r.seed.length > 128)
    throw Error("Seed от 1 до 128 символов");
  for (const [key, list] of Object.entries(slots))
    if (!list.includes(r[key])) throw Error("Недоступный модуль " + key);
  for (const key of shapes)
    if (!Number.isInteger(r[key]) || r[key] < 0 || r[key] > 100)
      throw Error("Недопустимый морф " + key);
  if(r.weapon==="2H_Sword"&&r.shield!=="—")throw Error("Two-handed grip requires a free left hand")
  const clean={version:1,rig:"party-1",seed:r.seed}
  for(const k of [...Object.keys(slots),...shapes])clean[k]=r[k]
  return clean;
}
export function active(name, r) {
  if (name.endsWith("_Head")) return name === r.head + "_Head";
  if (/_(ArmLeft|ArmRight|Body|LegLeft|LegRight)$/.test(name))
    return name.startsWith(r.armor + "_");
  return [r.hat, r.cape, r.weapon, r.shield].includes(name);
}
export function strikeClip(recipe){
  const {weapon}=validate(recipe)
  return weapon==="2H_Sword"?"2H_Melee_Attack_Chop":weapon==="1H_Axe"?"1H_Melee_Attack_Chop":"1H_Melee_Attack_Slice_Diagonal"
}
// Keep the author's skin, clips, socket hierarchy and binary data intact.
export function bake(buffer, r) {
  r=validate(r);
  const size = new DataView(buffer).getUint32(12, true);
  const j = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 20, size)),
  );
  if(j.skins?.length!==1||!["Knight_Head","Barbarian_Head","Knight_Body","Barbarian_Body"].every(name=>j.nodes.some(n=>n.name===name&&n.skin===0)))
    throw Error("Requires the reviewed party-1 source")
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue;
    if (!active(node.name, r)) {
      delete node.mesh;
      delete node.skin;
      continue;
    }
    const names = j.meshes[node.mesh].extras?.targetNames;
    if (names) node.weights = names.map((k,i) => shapes.includes(k)? r[k]/100 : node.weights?.[i]??0);
  }
  const json = new TextEncoder().encode(JSON.stringify(j)),
    len = Math.ceil(json.length / 4) * 4;
  const out = new Uint8Array(buffer.byteLength - size + len);
  out.set(new Uint8Array(buffer, 0, 20));
  out.fill(32, 20, 20 + len);
  out.set(json, 20);
  out.set(new Uint8Array(buffer, 20 + size), 20 + len);
  const view = new DataView(out.buffer);
  view.setUint32(8, out.length, true);
  view.setUint32(12, len, true);
  return out.buffer;
}
