// Placeholder from A1. B replaces this with a thin page that renders _components/.
export default async function Page({ params }: PageProps<"/c/[campaignId]">) {
  const { campaignId } = await params;
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Fan flow</h1>
      <p className="text-neutral-400">campaign: {campaignId}</p>
    </main>
  );
}
