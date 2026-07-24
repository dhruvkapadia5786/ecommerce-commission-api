import type { Request, Response } from "express";
import * as orderService from "../services/order.service";
import type { CreateOrderInput, UpdateOrderStatusInput } from "../schemas/order.schema";

function requireAgentId(request: Request): string { if (request.auth === undefined) throw new Error("Auth middleware was not applied"); return request.auth.agentId; }
function idParam(request: Request): string { const value = request.params.id; if (typeof value !== "string") throw new Error("Invalid id parameter"); return value; }
export async function create(request: Request, response: Response): Promise<void> { response.status(201).json({ success: true, data: await orderService.createOrder(requireAgentId(request), request.body as CreateOrderInput) }); }
export async function listMine(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await orderService.listMyOrders(requireAgentId(request)) }); }
export async function getMine(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await orderService.getMyOrder(idParam(request), requireAgentId(request)) }); }
export async function updateStatus(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await orderService.updateOrderStatus(idParam(request), (request.body as UpdateOrderStatusInput).status) }); }
