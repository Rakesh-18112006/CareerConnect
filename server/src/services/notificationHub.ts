import { Response } from 'express';

// Connected SSE clients keyed by studentId
const clients = new Map<string, Set<Response>>();

export const NotificationHub = {
  addClient(studentId: string, res: Response): void {
    if (!clients.has(studentId)) {
      clients.set(studentId, new Set());
    }
    clients.get(studentId)!.add(res);
  },

  removeClient(studentId: string, res: Response): void {
    const set = clients.get(studentId);
    if (!set) return;
    set.delete(res);
    if (set.size === 0) {
      clients.delete(studentId);
    }
  },

  pushToStudent(studentId: string, payload: any): void {
    const set = clients.get(studentId);
    if (!set) return;
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const res of set) {
      try {
        res.write(data);
      } catch {
        // Ignore broken pipe
      }
    }
  },

  broadcast(payload: any): void {
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const set of clients.values()) {
      for (const res of set) {
        try {
          res.write(data);
        } catch {
          // Ignore broken pipe
        }
      }
    }
  },
};

