import TerrariumClient from "../../../components/TerrariumClient";

/**
 * Colony page. In the M1 prototype the simulation runs locally in the
 * browser; M2 replaces it with the authoritative synchronized world.
 */
export default async function ColonyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TerrariumClient colonyId={id} />;
}
