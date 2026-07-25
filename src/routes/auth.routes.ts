import { Router } from "express";
import * as controller from "../controllers/auth.controller";
import { asyncHandler } from "../middleware/async-handler";
import { rateLimit } from "../middleware/rate-limit";
import { validateBody } from "../middleware/validate";
import { loginSchema, registerSchema } from "../schemas/auth.schema";

export const authRouter = Router();
authRouter.post("/register", validateBody(registerSchema), asyncHandler(controller.register));
authRouter.post("/login", rateLimit(5, 60_000), validateBody(loginSchema), asyncHandler(controller.login));
