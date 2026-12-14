import { createFileRoute } from "@tanstack/react-router";
import { buildMeta, buildLinks, SITE_URL } from "@/lib/seo";

export const Route = createFileRoute("/size-guide")({
  component: SizeGuide,
  head: () => ({
    meta: buildMeta({
      title: "Size Guide — STUDIO DENY",
      description: "Exact measurements in cm for every Studio Deny piece. Our cuts run oversized — find your perfect fit before you drop.",
      url: `${SITE_URL}/size-guide`,
    }),
    links: buildLinks(`${SITE_URL}/size-guide`),
  }),
});

const TOPS = [
  { size: "S", chest: 108, length: 70, shoulder: 52 },
  { size: "M", chest: 114, length: 72, shoulder: 55 },
  { size: "L", chest: 120, length: 74, shoulder: 58 },
  { size: "XL", chest: 126, length: 76, shoulder: 61 },
  { size: "XXL", chest: 132, length: 78, shoulder: 64 },
];
const BOTTOMS = [
  { size: "28", waist: 71, hip: 96, inseam: 76 },
  { size: "30", waist: 76, hip: 101, inseam: 77 },
  { size: "32", waist: 81, hip: 106, inseam: 78 },
  { size: "34", waist: 86, hip: 111, inseam: 79 },
  { size: "36", waist: 91, hip: 116, inseam: 80 },
];

function Table({ title, rows, cols }: { title: string; rows: Record<string, string | number>[]; cols: string[] }) {
  return (
    <div className="space-y-3">
      <h2 className="font-sans text-xs font-semibold tracking-[0.18em] uppercase text-zinc-950">{title}</h2>
      <div className="rounded-2xl bg-white/75 backdrop-blur-xl border border-black/8 shadow-[0_4px_24px_rgba(0,0,0,0.03)] overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-black/[0.025] border-b border-black/8 text-zinc-500">
            <tr>
              {cols.map((c) => (
                <th key={c} className="text-left px-4 py-3.5 font-medium tracking-[0.16em] uppercase text-[10px]">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/6 text-zinc-800">
            {rows.map((r, i) => (
              <tr key={i} className="hover:bg-black/[0.02] transition-colors">
                {cols.map((c, idx) => (
                  <td key={c} className={`px-4 py-3.5 ${idx === 0 ? "font-semibold text-zinc-950" : "text-zinc-600"}`}>
                    {r[c]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SizeGuide() {
  return (
    <section className="px-4 sm:px-8 lg:px-14 pt-6 md:pt-10 pb-20 max-w-4xl mx-auto space-y-8">
      <div>
        <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1.5">
          Fit &amp; Measurements
        </div>
        <h1 className="type-h2 text-left">Size Guide</h1>
        <p className="text-zinc-600 text-sm mt-2.5 max-w-xl leading-relaxed">
          All measurements in centimeters. Our cuts run oversized — when in doubt, take your usual size for a relaxed fit, or size down for a true-to-body cut.
        </p>
      </div>
      <Table title="Tops" rows={TOPS} cols={["size", "chest", "length", "shoulder"]} />
      <Table title="Bottoms" rows={BOTTOMS} cols={["size", "waist", "hip", "inseam"]} />
      <div className="rounded-2xl bg-white/70 backdrop-blur-xl border border-black/8 p-5 text-sm text-zinc-600 shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
        <span className="text-zinc-950 font-medium">Still unsure?</span> DM us on Instagram @studiodeny or hit the WhatsApp button — we'll size you in under a minute.
      </div>
    </section>
  );
}
