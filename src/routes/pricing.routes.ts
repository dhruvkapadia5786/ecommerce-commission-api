import { Router } from "express";
import { asyncHandler } from "../middleware/async-handler";
import { getRates } from "../controllers/pricing.controller";
export const pricingRouter = Router();
pricingRouter.get("/rates", asyncHandler(getRates));
