/**
 * 同じ物体に複数の検出枠が付いたときに、1 件へまとめる処理。
 *
 * ■ なぜ必要か
 * Cloud Vision の OBJECT_LOCALIZATION は、1 つの物体に対して粒度の違うラベルを
 * それぞれ独立した枠として返すことがある。これは不具合ではなく仕様で、
 * こちらで後処理をしない限り解消しない。
 *
 * 実例（マグカップが 1 個だけ写った写真）:
 *   コップ 76.8% / マグカップ 66.0% / コップ 59.0%   ← 3 件とも同じマグカップの枠
 *
 * 一覧に同じ名前が並ぶと、ユーザーはどれを選べばよいか判断できない。
 * しかもどれを選んでも同じ資源が表示されるため、「なぜ 2 つあるのか」という不信だけが残る。
 *
 * ■ ラベル統合との関係
 * 上の例のうち「マグカップ」は core/labels/labelEnToObjectId.js で cup に統合済みなので、
 * この処理に届く時点では 3 件とも objectId が cup になっている。
 * ラベル側で粒度を揃えてから座標側で重なりを潰す、という 2 段構えになっている。
 * どちらか片方だけでは重複は消えない。
 *
 * ■ 判定ルール
 * 「同じ objectId」かつ「枠の重なり（IoU）がしきい値以上」なら同じ物体とみなし、
 * 信頼度が高いほうだけを残す。
 */

/**
 * 重複とみなす IoU のしきい値。
 *
 * 0.8 は意図的に厳しめ。狙いは「ほぼ完全に一致した枠」だけを潰すことで、
 * 本当にコップが 2 個並んで写っている画像で片方を誤って消す事故を避けたい。
 * 逆に言うと、枠が数ピクセルずれて IoU が 0.78 などになった重複は素通りする。
 * 効かないときは勘で下げず、後述のログで実測値を確認してから調整すること。
 */
export const DEDUPE_IOU_THRESHOLD = 0.8;

/**
 * ログに出す下限の IoU。
 * しきい値には届かなかった「惜しい重なり」を可視化しておくと、
 * 「重複が消えない」ときに実測値を見てからしきい値を決められる。
 */
export const DEDUPE_IOU_LOG_THRESHOLD = 0.5;

/**
 * bbox（[x, y, width, height]）を上下左右の座標に直す。
 * IoU の計算は辺の座標で考えたほうが素直なため。
 */
function toRect(bbox) {
  const [x, y, width, height] = bbox;
  return {
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    area: Math.max(0, width) * Math.max(0, height),
  };
}

function isValidBbox(bbox) {
  return Array.isArray(bbox) && bbox.length >= 4 && bbox.every((n) => Number.isFinite(n));
}

/**
 * 2 つの検出枠がどれくらい重なっているかを 0〜1 で返す（IoU: Intersection over Union）。
 *
 * 重なっている部分の面積 ÷ 2 つの枠を合わせた面積。
 * 完全に一致すれば 1、まったく重ならなければ 0。
 *
 * 注意: 片方の枠がもう片方に完全に含まれていても、面積差が大きいと値は低く出る。
 * 例えば面積比 1:3 で内包されている場合の IoU は 0.33 にしかならない。
 * Vision が「テーブル上全体」と「カップ」のような入れ子の枠を返すケースは
 * IoU では捉えられないので、必要になったら別途「包含率」での判定を足すこと。
 *
 * @param {[number,number,number,number]} bboxA
 * @param {[number,number,number,number]} bboxB
 * @returns {number} 0〜1。座標が不正な場合は 0（＝重複扱いしない）。
 */
export function calculateIoU(bboxA, bboxB) {
  if (!isValidBbox(bboxA) || !isValidBbox(bboxB)) return 0;

  const a = toRect(bboxA);
  const b = toRect(bboxB);

  // 重なり部分の幅と高さ。どちらかが 0 以下なら重なっていない。
  const overlapWidth = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const overlapHeight = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (overlapWidth <= 0 || overlapHeight <= 0) return 0;

  const intersection = overlapWidth * overlapHeight;
  // 和集合は「2 つの面積の合計」から「二重に数えた重なり」を引いたもの。
  const union = a.area + b.area - intersection;
  if (union <= 0) return 0;

  return intersection / union;
}

/**
 * 同じ物体とみなしてよい組み合わせかを判定する。
 *
 * objectId が null（辞書に無い未知のラベル）同士は、たまたま両方 null なだけで
 * 別の物体である可能性がある。安全側に倒して重複扱いしない。
 */
function isSameObjectType(a, b) {
  if (a.objectId == null || b.objectId == null) return false;
  return a.objectId === b.objectId;
}

/** ログ用の短い説明文。「cup(76.8%)」のような形にする。 */
function describe(obj) {
  const name = obj.objectId ?? obj.labelEn ?? "unknown";
  const score = Math.round((obj.score ?? 0) * 1000) / 10;
  return `${name}(${score}%)`;
}

/**
 * 重なった検出枠を 1 件にまとめる。
 *
 * ■ アルゴリズム（NMS: Non-Maximum Suppression の素朴な実装）
 * 1. 信頼度の高い順に走査する
 * 2. すでに採用した枠と「同じ objectId」かつ「IoU >= しきい値」なら捨てる
 * 3. そうでなければ採用する
 *
 * 「2 つずつ総当たりで比べて低いほうを消す」という書き方だと、
 * 3 件以上が重なったときに比較の順番で結果が変わりうる。
 * 高い順に走査して採用済みとだけ比べる形にすると、何件重なっていても
 * 必ず最高スコアの 1 件だけが残るので、上記の実例では 76.8% のコップだけが残る。
 *
 * 返り値は入力の並び順を保つ。renderResults / renderBoundingBoxes が
 * 配列の添字から枠の色を決めているため、順番を変えると色が入れ替わってしまう。
 *
 * @param {Array<{objectId:string|null,labelEn:string,score:number,bbox:number[]}>} objects
 * @param {{iouThreshold?: number}} [options]
 * @returns {Array} 重複を除いた検出結果（入力と同じ並び順）
 */
export function dedupeDetections(objects, options = {}) {
  const { iouThreshold = DEDUPE_IOU_THRESHOLD } = options;

  if (!objects || objects.length <= 1) return objects ?? [];

  // 元の並び順を復元できるように添字を持たせたまま、信頼度の降順に並べる。
  // sort は破壊的なので、呼び出し元の配列を壊さないよう map で新しい配列を作ってから並べる。
  const byScoreDesc = objects
    .map((obj, index) => ({ obj, index }))
    .sort((a, b) => (b.obj.score ?? 0) - (a.obj.score ?? 0));

  /** 採用した枠（信頼度の高い順に溜まっていく） */
  const kept = [];
  /** 採用した枠の「元の配列における添字」 */
  const keptIndices = new Set();

  for (const { obj, index } of byScoreDesc) {
    let duplicateOf = null;

    for (const keptObj of kept) {
      if (!isSameObjectType(keptObj, obj)) continue;

      const iou = calculateIoU(keptObj.bbox, obj.bbox);

      if (iou >= iouThreshold) {
        duplicateOf = { keptObj, iou };
        break;
      }

      // しきい値に届かなかった「惜しい重なり」を記録しておく。
      // 重複が消えないときに、実測の IoU を見てしきい値を判断するための手がかり。
      // console.debug は DevTools の既定では非表示なので、
      // ログレベルを Verbose にすると見える。
      if (iou >= DEDUPE_IOU_LOG_THRESHOLD) {
        console.debug(
          `[dedupe] しきい値未満のため残した: ${describe(obj)} vs ${describe(keptObj)} / IoU=${iou.toFixed(3)}（しきい値 ${iouThreshold}）`
        );
      }
    }

    if (duplicateOf) {
      console.debug(
        `[dedupe] 重複として除去: ${describe(obj)} / 残した枠: ${describe(duplicateOf.keptObj)} / IoU=${duplicateOf.iou.toFixed(3)}`
      );
      continue;
    }

    kept.push(obj);
    keptIndices.add(index);
  }

  return objects.filter((_, index) => keptIndices.has(index));
}
