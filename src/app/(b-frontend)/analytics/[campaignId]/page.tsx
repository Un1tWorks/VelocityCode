// Placeholder from A1. B replaces this with a thin page that renders _components/.
export default async function Page({ params }: PageProps<"/analytics/[campaignId]">) {
  const { campaignId } = await params;
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Analytics</h1>
      <p className="text-neutral-400">campaign: {campaignId}</p>
    </main>
  );
}
