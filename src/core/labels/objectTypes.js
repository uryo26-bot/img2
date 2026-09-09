/**
 * 種類 ID（objectId）の定義。
 * 将来の資源辞書のキーになる安定した識別子と、UI 向けの正規表示名を持つ。
 * selectionId（枠ごとの一時 ID）とは別物。
 *
 * 第1弾は visionLabelsJa.js に存在する Cloud Vision ラベルをすべてカバーする。
 *
 * 【category について】
 * 各物体が属する大分類です。定義は objectCategories.js にあります。
 * もともとこのファイルにコメントで書かれていた区切り（// 電子機器・周辺機器 など）を、
 * プログラムから使えるようにデータ化したものなので、分類の内容は変わっていません。
 *
 * 用途は「未対応物体のフォールバック文言」「UI のグルーピング表示」
 * 「対応表を書く作業の順序付け」の3つに限定しています。
 * 資源のデフォルト継承には使いません（理由は objectCategories.js の冒頭コメント参照）。
 * 資源は必ず objectToResources.js に物体ごとに明示的に書きます。
 */
export const objectTypes = {
  // 人・動物
  person: { labelJa: "人", labelEn: "Person", category: "living" },
  dog: { labelJa: "犬", labelEn: "Dog", category: "living" },
  cat: { labelJa: "猫", labelEn: "Cat", category: "living" },

  // 電子機器・周辺機器
  smartphone: { labelJa: "スマートフォン", labelEn: "Smartphone", category: "electronics" },
  tablet: { labelJa: "タブレット", labelEn: "Tablet", category: "electronics" },
  laptop: { labelJa: "ノートパソコン", labelEn: "Laptop", category: "electronics" },
  computer: { labelJa: "パソコン", labelEn: "Computer", category: "electronics" },
  monitor: { labelJa: "モニター", labelEn: "Monitor", category: "electronics" },
  television: { labelJa: "テレビ", labelEn: "Television", category: "electronics" },
  keyboard: { labelJa: "キーボード", labelEn: "Keyboard", category: "electronics" },
  mouse: { labelJa: "マウス", labelEn: "Mouse", category: "electronics" },
  headphones: { labelJa: "ヘッドホン", labelEn: "Headphones", category: "electronics" },
  earphones: { labelJa: "イヤホン", labelEn: "Earphones", category: "electronics" },
  speaker: { labelJa: "スピーカー", labelEn: "Speaker", category: "electronics" },
  camera: { labelJa: "カメラ", labelEn: "Camera", category: "electronics" },
  remote: { labelJa: "リモコン", labelEn: "Remote", category: "electronics" },
  watch: { labelJa: "腕時計", labelEn: "Watch", category: "electronics" },
  clock: { labelJa: "時計", labelEn: "Clock", category: "electronics" },
  cable: { labelJa: "ケーブル", labelEn: "Cable", category: "electronics" },

  // 家電・水回り
  refrigerator: { labelJa: "冷蔵庫", labelEn: "Refrigerator", category: "appliance" },
  microwave: { labelJa: "電子レンジ", labelEn: "Microwave", category: "appliance" },
  oven: { labelJa: "オーブン", labelEn: "Oven", category: "appliance" },
  toaster: { labelJa: "トースター", labelEn: "Toaster", category: "appliance" },
  fan: { labelJa: "扇風機", labelEn: "Fan", category: "appliance" },
  sink: { labelJa: "流し台", labelEn: "Sink", category: "appliance" },
  toilet: { labelJa: "トイレ", labelEn: "Toilet", category: "appliance" },
  lamp: { labelJa: "ランプ", labelEn: "Lamp", category: "appliance" },
  light: { labelJa: "照明", labelEn: "Light", category: "appliance" },

  // 家具
  desk: { labelJa: "机", labelEn: "Desk", category: "furniture" },
  table: { labelJa: "テーブル", labelEn: "Table", category: "furniture" },
  chair: { labelJa: "椅子", labelEn: "Chair", category: "furniture" },
  couch: { labelJa: "ソファ", labelEn: "Couch", category: "furniture" },
  bed: { labelJa: "ベッド", labelEn: "Bed", category: "furniture" },

  // 日用品・文房具
  // cup はマグカップ・ティーカップも含む。材質での区別はユーザー選択に委ねる方針のため、
  // かつて存在した mug エントリは削除して cup に統合した（labelEnToObjectId.js のコメント参照）。
  cup: { labelJa: "コップ", labelEn: "Cup", category: "daily_goods" },
  bottle: { labelJa: "ボトル", labelEn: "Bottle", category: "daily_goods" },
  book: { labelJa: "本", labelEn: "Book", category: "daily_goods" },
  pen: { labelJa: "ペン", labelEn: "Pen", category: "daily_goods" },
  pencil: { labelJa: "鉛筆", labelEn: "Pencil", category: "daily_goods" },
  scissors: { labelJa: "はさみ", labelEn: "Scissors", category: "daily_goods" },
  backpack: { labelJa: "リュックサック", labelEn: "Backpack", category: "daily_goods" },
  bag: { labelJa: "バッグ", labelEn: "Bag", category: "daily_goods" },
  glasses: { labelJa: "メガネ", labelEn: "Glasses", category: "daily_goods" },
  shoe: { labelJa: "靴", labelEn: "Shoe", category: "daily_goods" },
  toy: { labelJa: "おもちゃ", labelEn: "Toy", category: "daily_goods" },
  box: { labelJa: "箱", labelEn: "Box", category: "daily_goods" },
  container: { labelJa: "容器", labelEn: "Container", category: "daily_goods" },

  // 植物
  plant: { labelJa: "植物", labelEn: "Plant", category: "plant_life" },
  potted_plant: { labelJa: "鉢植え", labelEn: "Potted plant", category: "plant_life" },
  flower: { labelJa: "花", labelEn: "Flower", category: "plant_life" },

  // 乗り物
  car: { labelJa: "車", labelEn: "Car", category: "vehicle" },
  bicycle: { labelJa: "自転車", labelEn: "Bicycle", category: "vehicle" },
};

export const OBJECT_IDS = Object.keys(objectTypes);
