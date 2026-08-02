import React from "react";

export default function FeatureGridBlock({ theme, features = [] }: any) {
  return (
    <section className="max-w-5xl mx-auto px-6 py-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {features.map((f: any, i: number) => (
        <article key={i} className="p-6 rounded-2xl"
          style={{ backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius }}>
          <h2 className="font-semibold text-lg" style={{ fontFamily: theme.typography.fontHeading }}>{f.title}</h2>
          <p className="mt-2" style={{ color: theme.colors.textSecondary }}>{f.description}</p>
        </article>
      ))}
    </section>
  );
}
