# データモデル

## 1. この文書の目的

この文書は、GitHub Issue #1「Product・Part・Resourceのデータ属性を設計する」で決定したMVPのデータモデルと運用ルールを定義する。

現在実装されているデータ構造と、これから実装するMVPモデルを区別する。以下のMVPモデルは設計上の確定事項であり、現行コードに実装済みであることを意味しない。

## 2. プロジェクトの前提と範囲

MVPでは、スマートフォンという`Object`カテゴリを、調査対象として選定した代表製品1機種に対応付ける。その代表製品を調査の基準として一般的な主要部品と各部品の資源・材料を整理し、出典や確認状況とともに表示する。

以下はMVPの対象外とする。

- 完全なBOM（部品表）の再現
- すべてのスマートフォンの機種差の網羅
- 資源の採掘から製造・流通までの完全なサプライチェーンツリー
- 重量・含有率などを用いた定量比較
- 複数製品の比較・横断検索

開発者はハードウェアや化学の専門家ではない。独自の技術的推測を事実として扱わず、信頼できる情報源に基づいて情報を整理する。

## 3. 現在実装されているデータ構造

現行コードでは、JavaScriptオブジェクトで物体カテゴリ（`objectId`）と資源（`resourceId`）を直接対応付けている。

```text
objectId → objectToResources の対応エントリ → resourceId → resourceTypes の資源マスタ
```

対応エントリの`amount`は、物体全体についての定性的な量区分（`major` / `minor` / `trace`）であり、実測重量・含有率ではない。新しいモデルのPartやPartResourceにおける量として流用しない。

現行実装の詳細は、[objectToResources.js](../src/core/resources/objectToResources.js)、[resourceTypes.js](../src/core/resources/resourceTypes.js)、[resourceResolver.js](../src/core/resources/resourceResolver.js)を参照する。Product、Part、PartResourceおよび出典情報は現行コードには実装されていない。

既存IDの意味は次の通りであり、新モデルでも区別を維持する。

- `objectId`はスマートフォンなどの物体カテゴリを識別し、特定の製品機種を識別しない。
- `selectionId`は分析中の検出枠・一覧項目を識別する一時IDであり、ProductやPartのIDではない。
- `resourceId`は現行の資源マスターを参照するIDであり、将来のResourceのIDとして整合性を保つ。

現行Resolverの表示状態`mapped`、`pending`、`out_of_scope`、`unknown`は、現行の物体カテゴリ・資源対応に対する状態である。新モデルの`Part.resourceStatus`とは意味が異なり、同じ状態として流用しない。

## 4. データ間の関係

```text
Object 1 ── * Product
                └── 1 ── * Part
                              └── 1 ── * PartResource ── 1 Resource

Source
  ├── Part.citations
  └── PartResource.citations
```

### ObjectとProduct

- 構造上は1対多とし、`Product.objectId`で`Object`と関連付ける。
- `Product.isRepresentative`で代表製品を識別する。
- MVPでは、1つの`Object`につき`isRepresentative: true`のProductを1つだけ運用する。
- 将来、同じObjectに複数Productを登録できる構造を許容する。

### ProductとPart

- 1対多とする。各`Part.productId`は所属するProductを参照する。
- `Part`は製品固有のデータで、製品固有のIDを持つ。
- 将来の製品間比較に備え、共通分類を示す`partType`を持つ。
- MVPでは独立した`ProductPart`エンティティを作らない。選定理由や出典など、ProductとPartの関係に関する情報はPartに保持する。

### PartとResource

- `Part`から`PartResource`へ1対多とする。
- `PartResource`には、具体的に特定できたResourceのみを登録する。`partId`と`resourceId`は必須で、`null`にしない。
- 未特定の資源・材料はResourceとして登録せず、Partの`resourceStatus`と`resourceNote`で表現する。
- `PartResource`には独自の`status`を設けない。

## 5. 属性仕様

### Product（代表製品）

| 属性 | 型 | 内容 |
|---|---|---|
| `id` | string | 製品固有の不変ID |
| `objectId` | string | 対応するObjectのID |
| `name` | string | 製品名 |
| `isRepresentative` | boolean | 代表製品かどうか。MVPでは`true`の製品を表示する |
| `summary` | string | 製品の概要 |
| `selectionReason` | string | 代表製品として選定した理由 |

この属性一覧にはメーカー名や型番の独立属性を定義していない。一方、プロダクト概要では製品識別情報としてメーカー・型番等を記録する方針があるため、これらをどの属性に記録するかは代表製品選定時に確認する。ここでは`name`や`summary`に含めることを前提としない。

### Part（主要部品）

| 属性 | 型 | 内容 |
|---|---|---|
| `id` | string | 製品固有の部品ID |
| `productId` | string | 所属するProductのID |
| `name` | string | 出典の表記に準拠した部品名 |
| `partType` | string | 部品の共通分類。スネークケース |
| `role` | string | 部品の機能・役割 |
| `selectionGates` | string[] | 主要部品の選定に該当した観点 |
| `selectionReason` | string | 主要部品として選定した理由 |
| `citations` | Citation[] | 部品の存在と基本仕様を裏付ける根拠 |
| `resourceStatus` | string | 資源・材料の調査状況 |
| `resourceNote` | string | 部品全体の資源・材料調査に関する未確認事項や補足 |
| `resources` | PartResource[] | 関連するPartResourceの配列。RDBでは`partId`で結合する |

`selectionGates`で使用する値は次の通り。

| 値 | 判断内容 |
|---|---|
| `functional_necessity` | 製品の基本機能を成立させるうえで重要か |
| `physical_cost_importance` | 製品の物理的構成やコストにおいて重要か |
| `supply_chain_characteristic` | 特定の資源・材料や調達・製造工程との関係に特徴があるか |

数値による機械的な採用基準や部品数の上限は設けない。各Partに該当する選定観点と選定理由を記録する。メーカー公式資料や分解レポートの見出しを基本的な調査単位とし、見出しが実際の部品でない場合や、部品を分割・統合する場合は、その判断理由を記録する。

Partとして登録する時点で、その部品の存在は確認済みであることを前提とし、独立した存在確認ステータスは設けない。

### PartResource（部品と特定済み資源の関係）

| 属性 | 型 | 内容 |
|---|---|---|
| `partId` | string | 所属するPartのID。必須の親参照 |
| `resourceId` | string | 対応するResourceのID。必須 |
| `citations` | Citation[] | 当該部品と資源・材料の関係を裏付ける根拠 |
| `note` | string | 特定した資源・材料と部品との関係に関する補足説明 |

### Resource（資源・材料マスター）

| 属性 | 型 | 内容 |
|---|---|---|
| `id` | string | 資源・材料固有ID |
| `name` | string | 名称 |
| `category` | string | 分類。分類体系はIssue #2で決定する |
| `description` | string | 説明 |

### Source（出典マスター）

| 属性 | 型 | 内容 |
|---|---|---|
| `id` | string | 出典固有ID |
| `title` | string | 資料名 |
| `publisher` | string | 発行元・提供元 |
| `sourceType` | string | 資料の種類 |
| `url` | string | 資料URL |

`sourceType`の値は`manufacturer_official`、`teardown_report`、`technical_documentation`、`other`とする。これは資料の種類であり、資料の信頼性を保証する値ではない。

### Citation（埋め込み参照）

Citationは独立したマスターデータではなく、出典と根拠の対応を記録する埋め込みオブジェクトとする。1つの主張に複数のCitationを関連付けられる。

| 属性 | 型 | 内容 |
|---|---|---|
| `sourceId` | string | 参照するSourceのID |
| `detailNote` | string | ページ・節・手順などの該当箇所と、その出典が裏付ける内容 |

## 6. 資源・材料の調査状況と整合性

`Part.resourceStatus`は次の3値とし、`resources`配列の件数と整合させる。

| `resourceStatus` | `resources` | 意味 | UI表示例 |
|---|---:|---|---|
| `unsearched` | 0件 | まだ調査していない | 未調査 |
| `evidence_not_found` | 0件 | 調査したが、公開情報から資源・材料を特定できなかった | 公開情報から確認できず |
| `verified` | 1件以上 | 信頼できる出典から1つ以上の資源・材料を確認した | 資源・材料を確認済み |

- `evidence_not_found`は、資源・材料が存在しないという意味ではない。
- `verified`は、すべての資源・材料を網羅したことを意味しない。
- 一覧の網羅性を示すboolean属性は設けない。アプリ全体で「完全なBOMではない」ことを明記し、個々の未確認事項は`resourceNote`で補足する。
- 作業の進捗はGitHub Issues等で管理し、公開向けの調査状況と分離する。

### `resourceNote`と`PartResource.note`

| 属性 | 記録する内容 | 例 |
|---|---|---|
| `Part.resourceNote` | 部品全体の資源・材料調査に関する未確認事項や補足 | 一部の材料（電解液等）は公開情報から確認できていない |
| `PartResource.note` | 特定した資源・材料と部品との関係に関する補足 | メーカーが当該部品への再生材使用を公表している |

メーカー公式資料であっても、すべての技術的主張を自動的に裏付けるわけではない。各Citationの`detailNote`に、該当箇所と具体的に裏付けられる主張を記録する。

## 7. 部品の選定と定量情報

主要部品は`functional_necessity`、`physical_cost_importance`、`supply_chain_characteristic`の選定ゲートで検討し、該当するゲートと理由を記録する。数値による一律の採用基準や部品数上限は設けない。

MVPでは重量や含有率による定量比較を行わず、定性的な関連性を記録する。メーカー公表のリサイクル材割合などは、必要に応じて出典とともに`PartResource.note`へ補足する。

## 8. ID・保存形式・Issue分担

IDは英語のスラッグ形式またはスネークケースを基本とし、既存のObject IDとResource IDとの整合性を保つ。例として、Object `smartphone`、Product `iphone-17`、Part `iphone-17-battery`、Resource `lithium`がある。これらの製品・部品IDは形式例であり、代表製品の選定を確定するものではない。

MVPの保存形式は静的JSONまたはTypeScriptオブジェクトを暫定候補とする。具体的なDB（MySQL等）のテーブル設計、保存形式と現行データの移行方法はIssue #8で決定する。

関連Issueの分担は次の通り。

- **Issue #2**：ResourceとMaterialの分類方針
- **Issue #3・#4**：代表製品の候補調査と選定
- **Issue #5〜#7**：情報源、調査範囲、記録方法の詳細運用。着手時に整理・統合を判断する
- **Issue #8**：保存形式、DB（MySQL）、移行方針

## 9. MVPの完成範囲

1. 1つのスマートフォンカテゴリを代表製品1機種に対応させる。
2. 代表製品の主要部品と選定理由を表示する。
3. 各部品に関連する資源・材料と出典を表示する。
4. `resourceStatus`と`resourceNote`を表示し、完全なBOMではないことを利用者に明示する。

代表製品の具体的な機種、ResourceとMaterialの分類、保存・移行方式は、それぞれ担当する別Issueで決定する。
