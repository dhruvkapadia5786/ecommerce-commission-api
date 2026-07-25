import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { authRouter } from "./routes/auth.routes";
import { commissionRouter } from "./routes/commission.routes";
import { orderRouter } from "./routes/order.routes";
import { pricingRouter } from "./routes/pricing.routes";
import { productRouter } from "./routes/product.routes";

export const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.get("/health", (_request, response) => response.status(200).json({ success: true, data: { status: "ok" } }));
app.use("/auth", authRouter);
app.use("/products", productRouter);
app.use("/pricing", pricingRouter);
app.use("/orders", orderRouter);
app.use("/commissions", commissionRouter);
app.use(notFoundHandler);
app.use(errorHandler);
