import { resolveObjectCategory } from "../labels/objectIdResolver.js";
import { objectTypes } from "../labels/objectTypes.js";
import {
  AMOUNT_LEVELS,
  amountLabelsJa,
  objectToResources,
} from "./objectToResources.js";
import {
  resourceCategories,
  resourceTypes,
  listSources,
} from "./resourceTypes.js";

/**
 * ============================================================
 * 資源の解決ロジック（resourceResolver）
 * ============================================================
 *
 * 【このファイルの役割】
 * 辞書データ（resourceTypes.js / objectToResources.js）を読んで、
 * 画面が使いやすい形に組み立てて返す「窓口」です。
 *
 * 既存の core/labels/objectIdResolver.js と同じ役割分担にしています。
 * つまり「辞書データを持つファイル」と「それを参照するロジック」を分ける、
 * というこのプロジェクトの既存の規律をそのまま踏襲しています。
 *
 * 【重要な約束事】
 * UI（src/ui/）や制御（src/app/）から辞書ファイルを直接 import しないでください。
 * 必ずこのリゾルバ経由でアクセスします。
 *
 * この約束を守っておくと、将来データ構造を変えても UI を書き換えずに済みます。
 * 特に想定しているのは「物体 → 部品 → 資源」という中間層の追加です。
 * 例えばノートPCを「リチウムイオン電池 + プリント基板 + 筐体」に分解し、
 * 部品ごとに資源を持たせる構造に移行しても、resolveResources() が
 * 同じ形の配列を返し続ければ UI 側の変更は不要です。
 * 現在は中間層を持たない単純な作りですが、移行路を閉じないための設計です。
 */

/**
 * amount を「量の多い順」に並べるための順位を返す。
 * AMOUNT_LEVELS の配列順（major → minor → trace）がそのまま順位になります。
 * 未知の値は末尾に回します。
 */
function amountRank(amount) {
  const index = AMOUNT_LEVELS.indexOf(amount);
  return index === -1 ? AMOUNT_LEVELS.length : index;
}

/**
 * 物体に含まれる資源の一覧を返す。
 *
 * 【戻り値が null と空配列で意味が違います】
 *   null … その物体の対応表を「まだ書いていない」（未対応）
 *   []   … 対応表はあるが資源が1件も無い（現状そのようなデータは無い）
 *
 * この区別は意図的なものです。同一視してしまうと、将来
 * 「素材が確定しないので資源を書けない物体」を追加したときに、
 * 未着手なのか調査済みで書けないのかが判別できなくなります。
 * 呼び出し側は null を「準備中」として扱ってください。
 *
 * 【返す配列の形】
 * 対応表の { resourceId, amount } に、資源マスタの表示名・分類・リスト掲載を
 * 合成して返します。UI が2つの辞書を意識しなくて済むようにするためです。
 *
 * 並び順は量の多い順（major → minor → trace）です。
 * 同じ amount の中では、対応表に書いた順序がそのまま保たれます
 * （JavaScript の sort は安定ソートのため）。
 *
 * @param {string|null|undefined} objectId
 * @returns {Array<{
 *   resourceId: string,
 *   amount: string,
 *   amountLabelJa: string,
 *   labelJa: string,
 *   labelEn: string|null,
 *   category: string|null,
 *   categoryLabelJa: string|null,
 *   listed: boolean,
 *   riskSource: string|null,
 *   riskSourceLabelJa: string|null,
 * }>|null}
 */
export function resolveResources(objectId) {
  if (!objectId) return null;

  const entries = objectToResources[objectId];
  if (!entries) return null;

  return entries
    .map((entry) => {
      const master = resourceTypes[entry.resourceId];
      const category = master?.category ?? null;

      return {
        resourceId: entry.resourceId,
        amount: entry.amount,
        amountLabelJa: amountLabelsJa[entry.amount] ?? entry.amount,
        // 資源マスタに未登録の resourceId が来た場合は ID をそのまま表示名にします。
        // 既存の objectIdResolver.js の resolveDisplayLabel と同じフォールバック方針です。
        // なお、この状態は本来起きてはいけないので validateResourceData() が検出します。
        labelJa: master?.labelJa ?? entry.resourceId,
        labelEn: master?.labelEn ?? null,
        category,
        categoryLabelJa: category ? (resourceCategories[category]?.labelJa ?? null) : null,
        listed: master?.listed === true,
        riskSource: master?.riskSource ?? null,
        riskSourceLabelJa: master?.riskSource
          ? (listSources[master.riskSource]?.labelJa ?? null)
          : null,
      };
    })
    .sort((a, b) => amountRank(a.amount) - amountRank(b.amount));
}

/**
 * 物体の対応表が登録されているかどうか。
 * UI で「資源情報は準備中です」という表示に切り替える分岐に使います。
 */
export function hasResourceMapping(objectId) {
  if (!objectId) return false;
  return Boolean(objectToResources[objectId]);
}

/**
 * 資源パネル用の表示状態を、1回の呼び出しで返す。
 *
 * 【なぜこの関数が必要か】
 * UI が「対応表があるか」「カテゴリは対象外か」を自分で組み立てると、
 * 3状態の意味が画面側に漏れてしまいます。将来 BOM（物体→部品→資源）を
 * 挟んでも、この関数が同じ形を返し続ければ UI は無変更で済みます。
 *
 * 【status の4値】
 *   mapped        … 対応表あり。resources に一覧が入る
 *   pending       … 工業資源の対象だが、まだ対応表を書いていない（準備中）
 *   out_of_scope  … 人・動物・植物など、工業資源の対象外
 *   unknown       … objectId が無い、またはカテゴリが解決できない
 *
 * 対応表が無いこと（null）と、対象外であること（resourceMappable: false）は
 * 別の状態です。同一視すると「未着手」と「書かないと決めた」が区別できません。
 *
 * @param {string|null|undefined} objectId
 * @returns {{
 *   status: "mapped"|"pending"|"out_of_scope"|"unknown",
 *   category: { categoryId: string, labelJa: string, resourceMappable: boolean }|null,
 *   resources: Array<object>|null,
 * }}
 */
export function resolveResourceView(objectId) {
  const category = resolveObjectCategory(objectId);

  if (!objectId || !category) {
    return { status: "unknown", category: null, resources: null };
  }

  // 対象外は対応表の有無より先に判定する。
  // living / plant_life に誤って行を書いてしまっても、画面は対象外のままにする。
  if (category.resourceMappable === false) {
    return { status: "out_of_scope", category, resources: null };
  }

  const resources = resolveResources(objectId);
  if (resources === null) {
    return { status: "pending", category, resources: null };
  }

  return { status: "mapped", category, resources };
}

/**
 * resourceId から日本語表示名を返す。未登録なら null。
 * core/labels/objectIdResolver.js の resolveObjectLabelJa と同じ形にしています。
 */
export function resolveResourceLabelJa(resourceId) {
  if (!resourceId) return null;
  return resourceTypes[resourceId]?.labelJa ?? null;
}

/**
 * 辞書データの整合性を検証し、問題点のメッセージ配列を返す。
 *
 * 【なぜ必要か】
 * この設計の最大の利点は「資源を文字列ではなく ID で参照するので表記揺れが起きない」
 * ことですが、その利点は ID の綴り間違いを検出できて初めて成立します。
 * 例えば対応表に "aluminium"（正しくは aluminum）と書いてしまっても、
 * JavaScript は何も文句を言わず undefined を返すだけなので、
 * 表示が静かに壊れます。それを防ぐのがこの関数です。
 *
 * 【副作用を持たせていない理由】
 * この関数は自動実行せず、console にも何も出力しません。
 * アプリの起動時に勝手に走ると、本番のパフォーマンスと動作に影響するためです。
 * 辞書を編集した後に、ブラウザの開発者コンソールから手で呼んで確認してください。
 *
 *   import { validateResourceData } from "./src/core/resources/resourceResolver.js";
 *   console.log(validateResourceData());
 *
 * 空配列が返れば問題なしです。
 *
 * @returns {string[]} 問題点の説明。問題が無ければ空配列。
 */
export function validateResourceData() {
  const problems = [];

  for (const [objectId, entries] of Object.entries(objectToResources)) {
    // 対応表のキーが objectTypes.js に存在するか
    if (!objectTypes[objectId]) {
      problems.push(
        `objectToResources: objectId "${objectId}" は objectTypes.js に存在しません`,
      );
    }

    if (!Array.isArray(entries)) {
      problems.push(`objectToResources: "${objectId}" の値が配列ではありません`);
      continue;
    }

    const seen = new Set();

    for (const entry of entries) {
      // 参照先の資源が資源マスタに存在するか（綴り間違いの検出）
      if (!resourceTypes[entry.resourceId]) {
        problems.push(
          `objectToResources: "${objectId}" が参照する resourceId "${entry.resourceId}" は resourceTypes.js に存在しません`,
        );
      }

      // amount が定義済みの3値のどれかであるか
      if (!AMOUNT_LEVELS.includes(entry.amount)) {
        problems.push(
          `objectToResources: "${objectId}" の "${entry.resourceId}" の amount "${entry.amount}" は不正です（${AMOUNT_LEVELS.join(" / ")} のいずれか）`,
        );
      }

      // 同じ資源を二重に書いていないか
      if (seen.has(entry.resourceId)) {
        problems.push(
          `objectToResources: "${objectId}" に resourceId "${entry.resourceId}" が重複しています`,
        );
      }
      seen.add(entry.resourceId);
    }
  }

  // 資源マスタ側の分類と、供給リスクの対が定義どおりか
  for (const [resourceId, resource] of Object.entries(resourceTypes)) {
    if (!resourceCategories[resource.category]) {
      problems.push(
        `resourceTypes: "${resourceId}" の category "${resource.category}" は resourceCategories に存在しません`,
      );
    }

    const listed = resource.listed;
    const source = resource.riskSource ?? null;

    if (typeof listed !== "boolean") {
      problems.push(
        `resourceTypes: "${resourceId}" の listed は true か false です`,
      );
      continue;
    }

    if (listed && !listSources[source]) {
      problems.push(
        `resourceTypes: "${resourceId}" は listed が true なので、riskSource は listSources の ID が必要です`,
      );
    }

    if (!listed && source !== null) {
      problems.push(
        `resourceTypes: "${resourceId}" は listed が false なので、riskSource は null です`,
      );
    }
  }

  return problems;
}
