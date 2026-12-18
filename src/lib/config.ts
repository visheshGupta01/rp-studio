import { z } from "zod";

const publicConfigSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default("http://localhost:7000"),
});

const parsed = publicConfigSchema.safeParse(import.meta.env);

if (!parsed.success) {
  console.error("Invalid public frontend configuration:", parsed.error.flatten().fieldErrors);
}

export const config = {
  apiBaseUrl: parsed.success ? parsed.data.VITE_API_BASE_URL : "http://localhost:7000",
};