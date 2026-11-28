import { DurableObject } from "cloudflare:workers";

export class MyDurableObject extends DurableObject<Env> {
  async initialize(): Promise<void> {
    await this.ctx.storage.put("createdAt", Date.now());
  }
}

