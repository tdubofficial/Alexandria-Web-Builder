import DynamicRenderer from "@/lib/DynamicRenderer";
import state from "@data/alexandria-state.json";

export function generateStaticParams() {
  return (state as any).pages.map((p: any) => ({
    slug: p.path === "/" ? [] : p.path.replace(/^\//, "").split("/"),
  }));
}

export default function Page({ params }: { params: { slug?: string[] } }) {
  const path = "/" + (params.slug?.join("/") ?? "");
  return <DynamicRenderer currentPath={path === "/" ? "/" : path} />;
}
