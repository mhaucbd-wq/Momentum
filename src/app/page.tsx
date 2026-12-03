import MomentumApp from "@/components/momentum-app";
import { getWorkspaceData } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getWorkspaceData();
  return <MomentumApp initialData={data} />;
}
