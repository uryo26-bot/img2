/**
 * Vision 等の英語ラベル（正規化後）→ 種類 ID（objectId）の 1 対 1 辞書。
 * キーは normalizeLabel 後の小文字文字列。値は objectTypes のキー。
 * visionLabelsJa.js に存在するラベルはすべてここに対応させる。
 */
export const labelEnToObjectId = {
  // person
  person: "person",

  // keyboard
  keyboard: "keyboard",
  "computer keyboard": "keyboard",

  // mouse
  mouse: "mouse",
  "computer mouse": "mouse",

  // laptop
  laptop: "laptop",

  // smartphone
  "mobile phone": "smartphone",
  phone: "smartphone",
  smartphone: "smartphone",
  "cell phone": "smartphone",

  // monitor
  monitor: "monitor",
  "computer monitor": "monitor",

  // television
  television: "television",
  tv: "television",

  // fan
  fan: "fan",
  "electric fan": "fan",

  // furniture
  desk: "desk",
  table: "table",
  chair: "chair",

  // drinkware
  // マグカップ系のラベルはすべて cup に寄せている。
  // 理由: このプロダクトは物体から資源（材質）を辞書引きするが、
  // コップかマグカップかは材質を決める手がかりにならない。
  // 同じマグカップでもガラス・陶器・ステンレスがあり、材質は画像からは判別できない。
  // 種類を細かく分けても資源の確定に近づかず、
  // 「マグカップと判定されたから陶器」という根拠のない断定を生むだけになる。
  // 材質はユーザーに選んでもらう前提とし、物体の粒度は資源辞書が区別できる単位に合わせる。
  //
  // 副次的な効果として、1 つのマグカップに Cup と Mug の枠が別々に付く重複が
  // 「同じ objectId の重複」に変わり、lib/detection/dedupeDetections.js で 1 件にまとめられる。
  cup: "cup",
  mug: "cup",
  "coffee cup": "cup",
  teacup: "cup",
  // Beaker も同じ理由で cup に寄せる。シェイカーなど円筒容器に付き、
  // Cup と重なって返ることがある。objectId が無いと重複除去の対象にならない。
  beaker: "cup",
  bottle: "bottle",

  // stationery / misc
  book: "book",
  pen: "pen",
  pencil: "pencil",
  scissors: "scissors",

  // timepieces（watch と clock は分ける）
  clock: "clock",
  watch: "watch",

  // remote
  remote: "remote",
  "remote control": "remote",

  // audio
  headphone: "headphones",
  headphones: "headphones",
  earphone: "earphones",
  earphones: "earphones",
  speaker: "speaker",

  // bags
  backpack: "backpack",
  bag: "bag",
  handbag: "bag",

  // plants
  plant: "plant",
  "potted plant": "potted_plant",
  flower: "flower",

  // vehicles / animals
  car: "car",
  bicycle: "bicycle",
  dog: "dog",
  cat: "cat",

  // appliances
  refrigerator: "refrigerator",
  microwave: "microwave",
  oven: "oven",
  toaster: "toaster",
  sink: "sink",
  toilet: "toilet",

  // seating / bed
  couch: "couch",
  sofa: "couch",
  bed: "bed",

  // lighting
  lamp: "lamp",
  light: "light",

  // other electronics / accessories
  camera: "camera",
  glasses: "glasses",
  tablet: "tablet",
  computer: "computer",
  "personal computer": "computer",
  pc: "computer",

  // footwear / toys / containers / cables
  shoe: "shoe",
  shoes: "shoe",
  toy: "toy",
  box: "box",
  container: "container",
  cable: "cable",
  wire: "cable",
};
