import { Router } from "express";
import * as controller from "../controllers/auth.controller";
import { asyncHandler } from "../middleware/async-handler";
import { validateBody } from "../middleware/validate";
import { loginSchema, registerSchema } from "../schemas/auth.schema";

export const authRouter = Router();
authRouter.post("/register", validateBody(registerSchema), asyncHandler(controller.register));
authRouter.post("/login", validateBody(loginSchema), asyncHandler(controller.login));
