import { MenuOpener } from "@/src/components/menuOpener";
import { toMenuTarget } from "@/src/lib/menuTarget";

type PageProps = {
  searchParams: Promise<{ to?: string | string[] }>;
};

export default async function MenuPage({ searchParams }: PageProps) {
  const { to } = await searchParams;

  return <MenuOpener target={toMenuTarget(Array.isArray(to) ? to[0] : to)} />;
}
