import React from 'react';

/** Menyisipkan JSON-LD. Karakter '<' di-escape agar data dari database tidak bisa menutup tag script. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
