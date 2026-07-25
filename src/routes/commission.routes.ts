import { Role } from "@prisma/client";
import { Router } from "express";
import * as controller from "../controllers/commission.controller";
import { asyncHandler } from "../middleware/async-handler";
import { authenticate, authorize } from "../middleware/auth";

export const commissionRouter = Router();
commissionRouter.use(authenticate);
commissionRouter.get("/my", authorize(Role.AGENT), asyncHandler(controller.listMine));
commissionRouter.get("/summary", authorize(Role.AGENT), asyncHandler(controller.summary));
commissionRouter.get("/agent/:id", authorize(Role.ADMIN), asyncHandler(controller.listForAgent));
