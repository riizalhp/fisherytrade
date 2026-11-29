import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: 'Login username/password dinonaktifkan. Masuk menggunakan akun Google admin yang terdaftar.',
    },
    { status: 410 }
  );
}
