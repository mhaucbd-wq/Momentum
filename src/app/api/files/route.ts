import { desc } from "drizzle-orm";
import { db } from "@/db";
import { files } from "@/db/schema";

export const dynamic = "force-dynamic";
const MAX_FILE_SIZE = 8 * 1024 * 1024;

export async function GET() {
  try {
    const rows = await db
      .select({ id: files.id, name: files.name, mimeType: files.mimeType, size: files.size, createdAt: files.createdAt })
      .from(files)
      .orderBy(desc(files.createdAt));
    return Response.json(rows);
  } catch {
    return Response.json({ error: "Could not load files." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "Choose a file to upload." }, { status: 400 });
    if (file.size > MAX_FILE_SIZE) return Response.json({ error: "Please choose a file smaller than 8 MB." }, { status: 413 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const [row] = await db
      .insert(files)
      .values({ name: file.name.slice(0, 240), mimeType: file.type || "application/octet-stream", size: file.size, data: buffer.toString("base64") })
      .returning({ id: files.id, name: files.name, mimeType: files.mimeType, size: files.size, createdAt: files.createdAt });
    return Response.json(row, { status: 201 });
  } catch (error) {
    console.error("File upload failed", error);
    return Response.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
