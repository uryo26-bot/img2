/**
 * 種類 ID（objectId）の定義。
 * 将来の資源辞書のキーになる安定した識別子と、UI 向けの正規表示名を持つ。
 * selectionId（枠ごとの一時 ID）とは別物。
 *
 * 第1弾は visionLabelsJa.js に存在する Cloud Vision ラベルをすべてカバーする。
 */
export const objectTypes = {
  // 人・動物
  person: { labelJa: "人", labelEn: "Person" },
  dog: { labelJa: "犬", labelEn: "Dog" },
  cat: { labelJa: "猫", labelEn: "Cat" },

  // 電子機器・周辺機器
  smartphone: { labelJa: "スマートフォン", labelEn: "Smartphone" },
  tablet: { labelJa: "タブレット", labelEn: "Tablet" },
  laptop: { labelJa: "ノートパソコン", labelEn: "Laptop" },
  computer: { labelJa: "パソコン", labelEn: "Computer" },
  monitor: { labelJa: "モニター", labelEn: "Monitor" },
  television: { labelJa: "テレビ", labelEn: "Television" },
  keyboard: { labelJa: "キーボード", labelEn: "Keyboard" },
  mouse: { labelJa: "マウス", labelEn: "Mouse" },
  headphones: { labelJa: "ヘッドホン", labelEn: "Headphones" },
  earphones: { labelJa: "イヤホン", labelEn: "Earphones" },
  speaker: { labelJa: "スピーカー", labelEn: "Speaker" },
  camera: { labelJa: "カメラ", labelEn: "Camera" },
  remote: { labelJa: "リモコン", labelEn: "Remote" },
  watch: { labelJa: "腕時計", labelEn: "Watch" },
  clock: { labelJa: "時計", labelEn: "Clock" },
  cable: { labelJa: "ケーブル", labelEn: "Cable" },

  // 家電・水回り
  refrigerator: { labelJa: "冷蔵庫", labelEn: "Refrigerator" },
  microwave: { labelJa: "電子レンジ", labelEn: "Microwave" },
  oven: { labelJa: "オーブン", labelEn: "Oven" },
  toaster: { labelJa: "トースター", labelEn: "Toaster" },
  fan: { labelJa: "扇風機", labelEn: "Fan" },
  sink: { labelJa: "流し台", labelEn: "Sink" },
  toilet: { labelJa: "トイレ", labelEn: "Toilet" },
  lamp: { labelJa: "ランプ", labelEn: "Lamp" },
  light: { labelJa: "照明", labelEn: "Light" },

  // 家具
  desk: { labelJa: "机", labelEn: "Desk" },
  table: { labelJa: "テーブル", labelEn: "Table" },
  chair: { labelJa: "椅子", labelEn: "Chair" },
  couch: { labelJa: "ソファ", labelEn: "Couch" },
  bed: { labelJa: "ベッド", labelEn: "Bed" },

  // 日用品・文房具
  // cup はマグカップ・ティーカップも含む。材質での区別はユーザー選択に委ねる方針のため、
  // かつて存在した mug エントリは削除して cup に統合した（labelEnToObjectId.js のコメント参照）。
  cup: { labelJa: "コップ", labelEn: "Cup" },
  bottle: { labelJa: "ボトル", labelEn: "Bottle" },
  book: { labelJa: "本", labelEn: "Book" },
  pen: { labelJa: "ペン", labelEn: "Pen" },
  pencil: { labelJa: "鉛筆", labelEn: "Pencil" },
  scissors: { labelJa: "はさみ", labelEn: "Scissors" },
  backpack: { labelJa: "リュックサック", labelEn: "Backpack" },
  bag: { labelJa: "バッグ", labelEn: "Bag" },
  glasses: { labelJa: "メガネ", labelEn: "Glasses" },
  shoe: { labelJa: "靴", labelEn: "Shoe" },
  toy: { labelJa: "おもちゃ", labelEn: "Toy" },
  box: { labelJa: "箱", labelEn: "Box" },
  container: { labelJa: "容器", labelEn: "Container" },

  // 植物
  plant: { labelJa: "植物", labelEn: "Plant" },
  potted_plant: { labelJa: "鉢植え", labelEn: "Potted plant" },
  flower: { labelJa: "花", labelEn: "Flower" },

  // 乗り物
  car: { labelJa: "車", labelEn: "Car" },
  bicycle: { labelJa: "自転車", labelEn: "Bicycle" },
};

export const OBJECT_IDS = Object.keys(objectTypes);
