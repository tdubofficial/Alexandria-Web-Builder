"use client";
import React, { useState } from "react";

export default function ContactFormBlock({ theme, formId = "contact", heading = "Get in touch" }: any) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    }).catch(() => null);
    setStatus(res?.ok ? "sent" : "error");
  }

  const field = "w-full min-h-11 px-4 rounded-lg border border-black/10 focus-visible:outline focus-visible:outline-2";
  return (
    <section className="max-w-xl mx-auto px-6 py-16">
      <h2 className="text-2xl font-bold" style={{ fontFamily: theme.typography.fontHeading }}>{heading}</h2>
      {status === "sent" ? (
        <p className="mt-6" role="status">Message sent. We’ll reply soon.</p>
      ) : (
        <form onSubmit={submit} className="mt-6 grid gap-4">
          <input type="hidden" name="form_id" value={formId} />
          {/* Honeypot: hidden from humans, filled by bots */}
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true"
            className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          <label className="grid gap-1">
            <span className="text-sm font-medium">Email</span>
            <input className={field} type="email" name="email" required autoComplete="email" />
          </label>
          <label className="grid gap-1">
            <span className="text-sm font-medium">Message</span>
            <textarea className={`${field} min-h-32 py-3`} name="message" required maxLength={4000} />
          </label>
          <button type="submit" disabled={status === "sending"}
            className="min-h-11 px-8 rounded-xl font-semibold text-white justify-self-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
            style={{ backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius }}>
            {status === "sending" ? "Sending…" : "Send message"}
          </button>
          {status === "error" && <p role="alert" className="text-sm">Couldn’t send. Check your connection and try again.</p>}
        </form>
      )}
    </section>
  );
}
