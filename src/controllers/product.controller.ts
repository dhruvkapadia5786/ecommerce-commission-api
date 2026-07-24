import type { Request, Response } from "express";
import * as productService from "../services/product.service";
import type { CreateProductInput, UpdateProductInput } from "../schemas/product.schema";

function idParam(request: Request): string { const value = request.params.id; if (typeof value !== "string") throw new Error("Invalid id parameter"); return value; }
export async function list(request: Request, response: Response): Promise<void> { const category = typeof request.query.category === "string" ? request.query.category : undefined; response.json({ success: true, data: await productService.listProducts(category) }); }
export async function getById(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await productService.getProduct(idParam(request)) }); }
export async function create(request: Request, response: Response): Promise<void> { response.status(201).json({ success: true, data: await productService.createProduct(request.body as CreateProductInput) }); }
export async function update(request: Request, response: Response): Promise<void> { response.json({ success: true, data: await productService.updateProduct(idParam(request), request.body as UpdateProductInput) }); }
export async function remove(request: Request, response: Response): Promise<void> { await productService.deleteProduct(idParam(request)); response.status(204).send(); }
