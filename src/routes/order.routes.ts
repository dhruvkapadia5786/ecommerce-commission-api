import { Role } from "@prisma/client";
import { Router } from "express";
import * as controller from "../controllers/order.controller";
import { asyncHandler } from "../middleware/async-handler";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { createOrderSchema, updateOrderStatusSchema } from "../schemas/order.schema";

export const orderRouter = Router();
orderRouter.use(authenticate);
orderRouter.post("/", authorize(Role.AGENT), validateBody(createOrderSchema), asyncHandler(controller.create));
orderRouter.get("/my", authorize(Role.AGENT), asyncHandler(controller.listMine));
orderRouter.get("/:id", authorize(Role.AGENT), asyncHandler(controller.getMine));
orderRouter.patch("/:id/status", authorize(Role.ADMIN), validateBody(updateOrderStatusSchema), asyncHandler(controller.updateStatus));
