/**
 * 将来の Image → Object → Source → News パイプライン用の共通データ形式。
 * 現時点では objects のみ利用する。
 */
export function createPipelineData(objects = []) {
  return {
    objects,
    sources: [],
    news: [],
  };
}
