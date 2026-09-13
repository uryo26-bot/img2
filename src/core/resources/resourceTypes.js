/**
 * ============================================================
 * 資源マスタ（resourceTypes）
 * ============================================================
 *
 * 【このファイルは何か】
 * 物体に含まれる「資源（材質）」の定義集です。
 * 左側のキー（例: lithium）が resourceId で、アプリ内部で資源を指すための名札です。
 * resourceId は画面には一切出ません。表示は必ず labelJa（例:「リチウム」）を使います。
 *
 * 【resourceId の命名規約】
 * snake_case（例: iron_steel）で統一します。理由は2つあります。
 *   1. JavaScript のオブジェクトキーとしてクォートなしで書けるため、全行が縦に揃う。
 *      （kebab-case の "iron-steel" はハイフンが変数名に使えないためクォートが必須になる）
 *   2. コード側の識別子は camelCase（resolveResources など）なので、
 *      アンダースコアが「ここはコードではなくデータ」という視覚的な目印になる。
 *
 * 【設計思想1：資源マスタは「材質」だけを持ち、「形態」は持たない】
 * 合成繊維・フォーム・板・粉といった "形" は物体側の性質であって資源の性質ではありません。
 * 例えばペットボトルの樹脂と椅子の張り地（ポリエステル）は、化学的には同じ PET です。
 * そのため「合成繊維」「ウレタンフォーム」のような形態名は作らず、
 * pet_resin / polyurethane という材質名に統合しています。
 *
 * 【設計思想2：供給リスクは「資源側」に持つ（対応表には持たせない）】
 * ここが本プロジェクトで最も重要な設計判断です。
 * 当初は対応表に role（primary / critical / trace）という1つの列を置く案でしたが、
 * これは「量が多いか」と「供給リスクが高いか」という別々の軸を1列に潰していたため、
 * 判断がブレる・陳腐化する・両方に該当する資源を表現できない、という欠陥がありました。
 *
 * そこで2軸に分解しました。
 *   - 量（amount）      → objectToResources.js に置く（物体ごとに違うため）
 *   - 供給リスク（supplyRisk）→ このファイルに置く（物体に依存しないため）
 *
 * リチウムの供給リスクは、スマホに入っていても車に入っていても同じです。
 * つまり物体ごとに判断する必要が最初からなかった、というのが分解の根拠です。
 * この結果、対応表を書くときは「量が多いか少ないか」だけを考えればよくなり、
 * リスク評価が変わったときもこのファイルの1行を直せば全物体に反映されます。
 *
 * 【設計思想3：樹脂は「種類」まで下ろす】
 * 「プラスチック」という粒度にしなかったのは、好みではなく下流のデータ都合です。
 * HS コード（輸出入統計）も樹脂の価格市況も、ポリマーの種類単位でしか存在しません。
 *   例: HS 3901 = ポリエチレン / 3902 = ポリプロピレン / 3904 = 塩化ビニル樹脂
 * 「プラスチック」という括りの統計や市況価格は存在しないため、
 * その粒度でマスタを作ると将来の輸出入・価格DBを繋ぐ相手がいなくなります。
 *
 * なお plastic というエントリは残していますが、これは「樹脂の親カテゴリ」ではなく
 * 「樹脂だが種類を特定できない」という明示的な意味です。混同しないでください。
 * 種類が分かるものは必ず具体的な樹脂 ID を使います。
 *
 * 【今は空欄にしているフィールド】
 * supplyRisk / riskSource / codes は欄だけ用意して null にしています。
 * 先に欄を作っておけば、後から値を埋めてもデータ構造の変更が発生しません。
 *   - supplyRisk: "high" | "medium" | "low" を想定。主観で決めず、
 *                 EU の Critical Raw Materials や経産省の重要鉱物リストなど
 *                 公的リストに載っているかを基準にする方針。
 *   - riskSource: 上記の根拠にしたリスト名（"eu_crm_2023" など）。
 *   - codes:      輸出入DB・価格DBと結合するための外部コード。
 *                 hs は輸出入統計の分類番号、lme はロンドン金属取引所の銘柄記号。
 *
 * 【この resourceId が将来どこで使われるか】
 * resourceId は「並列DBの共通結合キー」として設計されています。
 *   objectToResources.js  … 物体 → 資源
 *   tradeByResource.js    … 資源 → 輸出入データ（将来）
 *   priceByResource.js    … 資源 → 価格情報（将来）
 * 資源を文字列（"アルミニウム"）ではなく ID（aluminum）にしたのは、
 * 表記揺れを機械的に防ぎ、これらのファイルを互いに独立して開発できるようにするためです。
 */

/**
 * 資源の大分類。
 * 価格データの取得先は資源の種類ごとに違う（金属は金属取引所、樹脂は石化市況など）ため、
 * 将来データソースを切り替える分岐に使えるようにしています。
 * 樹脂を種類レベルまで下ろしても、この category で「樹脂全体」の集計ができるので、
 * 階層構造（親子関係のフィールド）を持ち込む必要はありません。
 */
export const resourceCategories = {
  metal: { labelJa: "金属" },
  mineral: { labelJa: "鉱物・無機材料" },
  polymer: { labelJa: "樹脂・ゴム" },
  organic: { labelJa: "天然有機素材" },
};

/**
 * supplyRisk の日本語表示名。
 * 値そのものはまだ資源マスタ側が null なので画面には出ませんが、
 * ラベルを先に用意しておくと、埋めた瞬間に UI 側の分岐を増やさずに済みます。
 */
export const supplyRiskLabelsJa = {
  high: "高",
  medium: "中",
  low: "低",
};

export const resourceTypes = {
  // ==========================================================
  // 金属系（18）
  // ==========================================================

  aluminum: {
    labelJa: "アルミニウム",
    labelEn: "Aluminium",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 「鉄鋼」は炭素鋼などの一般的な鋼材を指します。
  // ステンレス鋼も鉄鋼の一種ですが、輸出入統計でも市況でも別枠で扱われるため
  // 別 ID として併存させています（同じ部位に両方書かない運用にします）。
  iron_steel: {
    labelJa: "鉄鋼",
    labelEn: "Iron and steel",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // ニッケルとクロムを加えた合金。錆びにくいので刃物や水回りに使われます。
  // 価格はニッケル market に強く連動するという点で一般鋼と性質が違います。
  stainless_steel: {
    labelJa: "ステンレス鋼",
    labelEn: "Stainless steel",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  copper: {
    labelJa: "銅",
    labelEn: "Copper",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // リチウムイオン電池の正極材に使われます。
  // 重量比で見ると電池セルの数％程度しかありませんが、産出地が偏っており
  // 供給リスクの議論では主役になります。この「量は少ないが重要」を
  // amount と supplyRisk の2軸に分けて表現するのが本設計の狙いです。
  lithium: {
    labelJa: "リチウム",
    labelEn: "Lithium",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // リチウムイオン電池の正極材（コバルト酸リチウムなど）の主要成分。
  // 産出がコンゴ民主共和国に集中しており、供給リスクの代表例です。
  cobalt: {
    labelJa: "コバルト",
    labelEn: "Cobalt",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  nickel: {
    labelJa: "ニッケル",
    labelEn: "Nickel",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // はんだの主成分。後述の 3TG（紛争鉱物）の一つです。
  tin: {
    labelJa: "スズ",
    labelEn: "Tin",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  zinc: {
    labelJa: "亜鉛",
    labelEn: "Zinc",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // アルカリ乾電池の正極材（二酸化マンガン）。リモコンなど乾電池で動く機器に入ります。
  //
  // マンガンは鉄鋼の添加元素としても大量に使われますが、そちらは iron_steel に含めて
  // 個別には書きません。合金の成分を一つずつ書き出すと、ほとんどの金属製品で
  // 資源が10件以上に膨れ上がり、表が読めなくなるためです。
  // 合金は「鉄鋼」「ステンレス鋼」という単位で1つの資源として扱います。
  manganese: {
    labelJa: "マンガン",
    labelEn: "Manganese",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 基板の接点めっきに使われます。3TG の一つ。
  gold: {
    labelJa: "金",
    labelEn: "Gold",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  silver: {
    labelJa: "銀",
    labelEn: "Silver",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  lead: {
    labelJa: "鉛",
    labelEn: "Lead",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // ネオジムなど17元素の総称。スピーカーやモーターの強力な磁石
  // （ネオジム磁石）に使われます。
  // 補足: ネオジム磁石は Nd2Fe14B という組成で、重量の約7割が鉄です。
  // そのため磁石を含む製品には rare_earth と iron_steel が同時に出てきます。
  rare_earth: {
    labelJa: "レアアース",
    labelEn: "Rare earth elements",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // タッチパネルや液晶の「透明なのに電気を通す膜」（ITO = 酸化インジウムスズ）
  // に使われます。ディスプレイを持つ製品に特有の資源です。
  indium: {
    labelJa: "インジウム",
    labelEn: "Indium",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 白金・パラジウム・ロジウムなどの総称。自動車の排ガス浄化触媒が代表用途です。
  platinum_group: {
    labelJa: "白金族金属",
    labelEn: "Platinum group metals",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 小型で大容量のコンデンサに使われ、スマートフォンの基板に多数入っています。
  // 3TG の一つ。
  tantalum: {
    labelJa: "タンタル",
    labelEn: "Tantalum",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 非常に重い金属で、スマートフォンの振動モーターの重りなどに使われます。
  // 3TG の一つ。
  //
  // 【3TG について】
  // tin（スズ）/ tantalum（タンタル）/ tungsten（タングステン）/ gold（金）の
  // 4資源は「紛争鉱物」と呼ばれ、調達経路の報告義務が制度化されています。
  // そのため公開データが豊富で、供給リスクを扱う本プロダクトと相性が良い資源群です。
  tungsten: {
    labelJa: "タングステン",
    labelEn: "Tungsten",
    category: "metal",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // ==========================================================
  // 鉱物・無機系（5）
  // ==========================================================

  glass: {
    labelJa: "ガラス",
    labelEn: "Glass",
    category: "mineral",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 半導体チップの基材。ケイ砂を精製して作ります。
  silicon: {
    labelJa: "シリコン",
    labelEn: "Silicon",
    category: "mineral",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  ceramic: {
    labelJa: "セラミック",
    labelEn: "Ceramic",
    category: "mineral",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // リチウムイオン電池の負極材。鉛筆の芯と同じ炭素材料です。
  graphite: {
    labelJa: "黒鉛",
    labelEn: "Graphite",
    category: "mineral",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 岩塩・海水から得られる塩。塩化ビニル樹脂（PVC）の塩素の原料です。
  // 「樹脂なのに石油ではなく塩が原料」という点が重要なので独立した資源にしています。
  // 詳しくは下の pvc_resin のコメントを参照してください。
  //
  // 【この資源は組成には現れません】
  // 塩はコップやボトルの「中に入っている材質」ではなく、PVC を作るための原料です。
  // つまり組成（何でできているか）ではなく経路（どこから来たか）側の資源であり、
  // 経路は img2 の対象外なので、objectToResources.js には一度も登場しません。
  // 未使用のまま残りますが、これは書き忘れではなく構造上そうなるという意味です。
  // 外側（経路）を実装する段階で、pvc_resin の上流として使います。
  salt: {
    labelJa: "塩（岩塩・海水塩）",
    labelEn: "Salt",
    category: "mineral",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // ==========================================================
  // 高分子系（12）
  // ==========================================================
  //
  // 【樹脂の原料について（初学者向けの補足）】
  // 樹脂の原料には大きく2つのルートがあります。
  //
  //   ナフサ（原油を精製したときに出る留分）を高温分解
  //     → エチレンだけでなくプロピレン・ブタジエン・芳香族が同時に得られる
  //     → 日本・アジア・欧州で主流
  //
  //   エタン（天然ガスに含まれる成分）を高温分解
  //     → ほぼエチレンだけ。プロピレンや芳香族はほとんど出ない
  //     → 米国（シェールガス）・中東で主流
  //
  // 重要なのは、どちらから作っても樹脂の性質は変わらないが、
  // 「そもそも作れる樹脂の種類が変わる」という点です。
  //   - ポリエチレン … エチレンだけで作れる → どちらのルートでも作れる
  //   - ポリプロピレン … プロピレンが必要 → 実質ナフサ側
  //   - PET … 芳香族が必要 → 原油側から離れられない
  //
  // つまり「樹脂はどれも石油由来」という理解は、ポリエチレンについては
  // すでに崩れています（米国産は天然ガス由来）。この違いは実際の貿易フローと
  // 価格競争力を動かしているので、将来の輸出入・価格DBで意味を持ちます。

  // レジ袋・容器・電線被覆など最も生産量の多い樹脂。
  // エチレンだけで作れるため、原油ルートと天然ガスルートの両方から作れます。
  polyethylene: {
    labelJa: "ポリエチレン",
    labelEn: "Polyethylene",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 家電の筐体・自動車内装・食品容器など。
  // プロピレンが必要なため、ナフサ分解（原油側）に依存します。
  polypropylene: {
    labelJa: "ポリプロピレン",
    labelEn: "Polypropylene",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 食品容器・家電の内装・梱包の発泡スチロールなど。
  // 発泡スチロールも硬いケースも同じポリスチレンです。形態ではなく材質で持つ方針なので
  // （設計思想1）、「発泡スチロール」という資源は作らずここに統合しています。
  // 原料のスチレンはナフサ側に依存します。ABS樹脂の3成分のうちの1つでもあります。
  polystyrene: {
    labelJa: "ポリスチレン",
    labelEn: "Polystyrene",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // ペットボトルの樹脂。
  // 【重要】衣類の「ポリエステル繊維」は化学的にこれと同じ物質です。
  // 資源マスタは形態（繊維・ボトル）を区別せず材質だけを持つ方針なので、
  // 椅子の張り地も同じ pet_resin で表します。
  // 原料に芳香族（パラキシレン）が必要なため、原油ルートに依存します。
  //
  // ID を pet ではなく pet_resin にしているのは、objectId に dog / cat がある中で
  // pet という名前が「愛玩動物」と紛らわしくなるのを避けるためです。
  pet_resin: {
    labelJa: "PET（ポリエステル）",
    labelEn: "PET / Polyester",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 電線の被覆・配管・建材など。
  // 【重要】この樹脂だけは他と原料構成が大きく違います。
  // 分子の重量の約57%が塩素で、その塩素は石油ではなく塩を電気分解して作ります。
  // つまり PVC は「石油＋塩＋大量の電力」の複合物であり、半分以上が石油由来ではありません。
  // 価格もエチレン市況だけでなく、塩素・苛性ソーダの市況と電力価格に連動します。
  // 他の樹脂と同一視すると価格情報の説明が成り立たなくなるため、独立させています。
  pvc_resin: {
    labelJa: "塩化ビニル樹脂（PVC）",
    labelEn: "PVC",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 家電・PC周辺機器の筐体で最も一般的な樹脂。硬くて塗装しやすいのが特徴です。
  // 原料はアクリロニトリル・ブタジエン・スチレンの3種で、いずれもナフサ側に依存します。
  abs_resin: {
    labelJa: "ABS樹脂",
    labelEn: "ABS resin",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 透明で衝撃に強い樹脂。ディスプレイのカバーやヘルメットなどに使われます。
  polycarbonate: {
    labelJa: "ポリカーボネート",
    labelEn: "Polycarbonate",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 液晶テレビ・モニターのバックライト導光板（光を面全体に広げる透明な板）の標準材料です。
  // 透明樹脂という点はポリカーボネートと似ていますが、輸出入統計では別分類
  // （HS 3906 = アクリル重合体）なので、樹脂は種類まで下ろす方針に従って独立させています。
  //
  // 【注意】「アクリル繊維」はこれとは別の物質（ポリアクリロニトリル）です。
  // セーターなどの繊維をこの ID で表さないでください。
  pmma_resin: {
    labelJa: "アクリル樹脂（PMMA）",
    labelEn: "PMMA / Acrylic resin",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // いわゆるナイロンです。歯車・結束バンド・面ファスナー・リュックや靴の生地など、
  // 摩耗や引っ張りに強いことが求められる部位に使われます。
  //
  // ID を nylon ではなく polyamide にしているのは、輸出入統計の分類が
  // HS 3908「ポリアミド」だからです。pet_resin と同じ理由で、
  // 将来つなぐ相手（貿易統計）の呼び方に合わせています。
  polyamide: {
    labelJa: "ナイロン（ポリアミド）",
    labelEn: "Polyamide / Nylon",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // クッション材（ウレタンフォーム）や合成皮革の素材。
  // 製造過程で塩素を使う（イソシアネートの合成）ため、これも純粋な石油由来ではありません。
  // 「ウレタンフォーム」という形態名にせず材質名にしているのは上記の設計思想1のとおりです。
  polyurethane: {
    labelJa: "ポリウレタン",
    labelEn: "Polyurethane",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 天然ゴムと合成ゴムを初版では区別していません。
  // タイヤなど用途によっては区別する価値がありますが、
  // 今回の対応表20件では脚のすべり止めや小部品が主なので初版は統合しています。
  rubber: {
    labelJa: "ゴム",
    labelEn: "Rubber",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 【注意】これは「プラスチックの親カテゴリ」ではありません。
  // 「樹脂であることは分かるが、種類を特定できない」という意味の資源です。
  // 種類が分かるものには必ず具体的な樹脂 ID を使ってください。
  // この ID が対応表に多く出てくる場合、それは調査不足のサインです。
  plastic: {
    labelJa: "樹脂（種類不明）",
    labelEn: "Plastic (unspecified)",
    category: "polymer",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // ==========================================================
  // 天然有機素材（4）
  // ==========================================================

  wood: {
    labelJa: "木材",
    labelEn: "Wood",
    category: "organic",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  paper: {
    labelJa: "紙",
    labelEn: "Paper",
    category: "organic",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  cotton: {
    labelJa: "綿",
    labelEn: "Cotton",
    category: "organic",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },

  // 天然皮革のみを指します。「合成皮革」は多くの場合ポリウレタンなので
  // polyurethane を使ってください（材質で分ける方針のため）。
  leather: {
    labelJa: "革",
    labelEn: "Leather",
    category: "organic",
    supplyRisk: null,
    riskSource: null,
    codes: { hs: null, lme: null },
  },
};

/** 登録済みの resourceId 一覧。objectTypes.js の OBJECT_IDS と同じ役割です。 */
export const RESOURCE_IDS = Object.keys(resourceTypes);
