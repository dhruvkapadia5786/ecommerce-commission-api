import type { Request, Response } from "express";
import { getPricingRates } from "../services/pricing.service";
export async function getRates(_request: Request, response: Response): Promise<void> { response.json({ success: true, data: await getPricingRates() }); }
