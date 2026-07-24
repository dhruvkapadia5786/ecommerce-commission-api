import type { Role } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        agentId: string;
        role: Role;
      };
    }
  }
}

export {};
