import { notFound } from 'next/navigation';

// Path yang tidak dikenal di bawah /id atau /en memakai halaman 404 berbahasa sesuai locale.
export default function CatchAll() {
  notFound();
}
