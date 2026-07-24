import type { Request, Response } from "express";
import * as commissionService from "../services/commission.service";

function requireAgentId(request: Request): string { if (request.auth === undefined) throw new Error("Auth middleware was not applied"); return request.auth.agentId; }
function idParam(request: Request): string { const value = request.params.id; if (typeof value !== "string") throw new Error("Invalid id parameter"); return value; }
export async function listMine(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await commissionService.listCommissions(requireAgentId(request)) }); }
export async function summary(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await commissionService.getCommissionSummary(requireAgentId(request)) }); }
export async function listForAgent(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await commissionService.listCommissions(idParam(request)) }); }
