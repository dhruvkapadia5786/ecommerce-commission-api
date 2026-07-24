import type { Request, Response } from "express";
import * as authService from "../services/auth.service";
import type { LoginInput, RegisterInput } from "../schemas/auth.schema";

export async function register(request: Request, response: Response): Promise<void> { response.status(201).json({ success: true, data: await authService.register(request.body as RegisterInput) }); }
export async function login(request: Request, response: Response): Promise<void> { response.status(200).json({ success: true, data: await authService.login(request.body as LoginInput) }); }
