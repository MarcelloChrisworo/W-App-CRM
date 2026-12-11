import { Response } from 'express';

type ChannelKey = string;

class SseHub {
  private clients = new Map<ChannelKey, Set<Response>>();

  subscribe(channel: ChannelKey, res: Response): () => void {
    if (!this.clients.has(channel)) {
      this.clients.set(channel, new Set());
    }
    this.clients.get(channel)!.add(res);

    return () => {
      const set = this.clients.get(channel);
      if (!set) return;
      set.delete(res);
      if (set.size === 0) {
        this.clients.delete(channel);
      }
    };
  }

  publish(channel: ChannelKey, event: string, data: unknown): void {
    const set = this.clients.get(channel);
    if (!set || set.size === 0) return;

    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of set) {
      res.write(payload);
    }
  }
}

export const sseHub = new SseHub();
