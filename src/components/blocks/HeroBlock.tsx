import React from "react";

export default function HeroBlock({ theme, headline, subheadline, ctaText, ctaLink, backgroundImage, backgroundVideo, poster }: any) {
  return (
    <section className="relative flex items-center justify-center min-h-[70vh] px-6 text-center overflow-hidden">
      {backgroundVideo ? (
        <video className="absolute inset-0 w-full h-full object-cover" src={backgroundVideo}
          poster={poster} autoPlay muted loop playsInline aria-hidden="true" />
      ) : backgroundImage ? (
        <img src={backgroundImage} alt="" width={2000} height={1200} fetchPriority="high" loading="eager"
          className="absolute inset-0 w-full h-full object-cover" aria-hidden="true" />
      ) : null}
      <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.45)" }} aria-hidden="true" />
      <div className="relative z-10 max-w-3xl">
        <h1 className="text-4xl md:text-6xl font-bold text-white [text-wrap:balance]"
          style={{ fontFamily: theme.typography.fontHeading }}>{headline}</h1>
        {subheadline && <p className="mt-4 text-lg md:text-xl text-white/90">{subheadline}</p>}
        {ctaText && (
          <a href={ctaLink ?? "#"}
            className="mt-8 inline-flex items-center justify-center min-h-11 min-w-11 px-8 rounded-xl font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-opacity hover:opacity-90"
            style={{ backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius }}>
            {ctaText}
          </a>
        )}
      </div>
    </section>
  );
}
