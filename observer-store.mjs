import { DurableObject, env } from "cloudflare:workers";

// One object per game and Eastern calendar day. The shared rank handler
// retries concurrent results when a different player wins a write race.
export class DailyBoard extends DurableObject {
  async read() {
    return (await this.ctx.storage.get("board")) ?? null;
  }
  async save(data, expected) {
    return this.ctx.storage.transaction(async (txn) => {
      const previous = await txn.get("board");
      if ((previous?.etag ?? null) !== expected) return { modified: false };
      await txn.put("board", { data, etag: crypto.randomUUID() });
      return { modified: true };
    });
  }
}

export function getStore({ name }) {
  const board = (key) => env.BOARDS.getByName(name + "/" + key);
  return {
    getWithMetadata: (key) => board(key).read(),
    setJSON(key, data, condition) {
      if (!condition.onlyIfNew && !condition.onlyIfMatch)
        throw Error("Missing version");
      return board(key).save(
        data,
        condition.onlyIfNew ? null : condition.onlyIfMatch,
      );
    },
  };
}
