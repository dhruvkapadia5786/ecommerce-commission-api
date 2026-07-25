import { Role } from "@prisma/client";
import { Router } from "express";
import * as controller from "../controllers/product.controller";
import { asyncHandler } from "../middleware/async-handler";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { createProductSchema, updateProductSchema } from "../schemas/product.schema";

export const productRouter = Router();
productRouter.get("/", asyncHandler(controller.list));
productRouter.get("/:id", asyncHandler(controller.getById));
productRouter.post("/", authenticate, authorize(Role.ADMIN), validateBody(createProductSchema), asyncHandler(controller.create));
productRouter.put("/:id", authenticate, authorize(Role.ADMIN), validateBody(updateProductSchema), asyncHandler(controller.update));
productRouter.delete("/:id", authenticate, authorize(Role.ADMIN), asyncHandler(controller.remove));
