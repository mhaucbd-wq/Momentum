import { getWorkspaceData } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getWorkspaceData());
  } catch (error) {
    console.error("Workspace load failed", error);
    return Response.json({ error: "Could not load your workspace." }, { status: 500 });
  }
}
