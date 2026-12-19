"use client";

import { imageCredits } from "@/data/imageCredits";
import { PageHeader, pageClass } from "@/components/ui/primitives";
import { DemoTag } from "@/components/ui/trust";
import { tx } from "@/lib/i18n";

export function CreditsView() {
  return (
    <div className={pageClass}>
      <PageHeader
        title={tx("Credits")}
        actions={<DemoTag />}
      />
      <section className="max-w-3xl space-y-3 text-[14.5px] text-ink-2">
        <p>{tx("Map data and places © OpenStreetMap contributors (ODbL).")}</p>
        <p>{tx("Some landmarks and hotels from Wikidata (CC0).")}</p>
        <p>{tx("Ghaf tree photo by Lowai Alkawarit. Other photos from Wikimedia Commons:")}</p>
      </section>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white pb-1">
        <table className="w-full min-w-[640px] text-start text-[13px]">
          <thead className="bg-sand-50 text-[12.5px] font-semibold text-ink-3">
            <tr>
              <th className="px-4 py-2">{tx("Used as")}</th>
              <th className="px-4 py-2">{tx("Source file")}</th>
              <th className="px-4 py-2">{tx("Author")}</th>
              <th className="px-4 py-2">{tx("Licence")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {imageCredits.map((c) => (
              <tr key={c.key}>
                <td className="px-4 py-2 font-mono text-[12px]">{c.key}</td>
                <td className="px-4 py-2">
                  <a href={c.page} target="_blank" rel="noopener noreferrer" className="text-terra-600 hover:underline">
                    {tx(c.title)}
                  </a>
                  {c.note && <span className="block text-[11.5px] text-ink-3">{c.note}. {tx("The edited cut-out is shared under the same licence.")}</span>}
                </td>
                <td className="px-4 py-2">{c.artist}</td>
                <td className="px-4 py-2">{c.license}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="h-12" />
    </div>
  );
}
