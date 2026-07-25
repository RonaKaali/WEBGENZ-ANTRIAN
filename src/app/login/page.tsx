'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { signIn, signUp } from '@/lib/actions/auth';
import { QrCode, Users, Clock, BarChart3, ShieldCheck, Store } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);

    const result = isSignUp
      ? await signUp(formData)
      : await signIn(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    if (result?.success) {
      if (isSignUp) {
        setError(null);
        setIsSignUp(false);
        setLoading(false);
      } else {
        // Redirect to dashboard
        router.push('/dashboard');
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary-dark to-[#0a2e32] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-accent mb-4 shadow-lg">
            <span className="text-2xl font-bold text-white">WA</span>
          </div>
          <h1 className="text-3xl font-heading font-bold text-white">WEBGENZ ANTRIAN</h1>
          <p className="text-white/60 mt-1">Built By Gen Z, For Everyone</p>
        </div>

        <Card className="animate-scale-in border-0 shadow-2xl">
          <CardHeader>
            <CardTitle>{isSignUp ? 'Buat Akun' : 'Masuk'}</CardTitle>
            <CardDescription>
              {isSignUp
                ? 'Daftar untuk mulai mengelola antrian'
                : 'Masuk ke dashboard admin'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={handleSubmit} className="space-y-4">
              {isSignUp && (
                <Input
                  id="name"
                  name="name"
                  label="Nama Lengkap"
                  placeholder="Masukkan nama Anda"
                  required
                />
              )}
              <Input
                id="email"
                name="email"
                type="email"
                label="Email"
                placeholder="nama@email.com"
                required
              />
              <Input
                id="password"
                name="password"
                type="password"
                label="Password"
                placeholder="Minimal 6 karakter"
                required
                minLength={6}
              />

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={loading}
              >
                {loading ? 'Memproses...' : isSignUp ? 'Daftar' : 'Masuk'}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm text-muted-foreground">
              {isSignUp ? (
                <>
                  Sudah punya akun?{' '}
                  <button
                    onClick={() => { setIsSignUp(false); setError(null); }}
                    className="text-accent hover:underline font-medium"
                  >
                    Masuk
                  </button>
                </>
              ) : (
                <>
                  Belum punya akun?{' '}
                  <button
                    onClick={() => { setIsSignUp(true); setError(null); }}
                    className="text-accent hover:underline font-medium"
                  >
                    Daftar
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Features mini showcase */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { icon: QrCode, label: 'QR Antrian' },
            { icon: Users, label: 'Multi Outlet' },
            { icon: Clock, label: 'Real-time' },
            { icon: BarChart3, label: 'Laporan' },
            { icon: ShieldCheck, label: 'Aman' },
            { icon: Store, label: 'White Label' },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/80"
            >
              <item.icon className="h-3.5 w-3.5 shrink-0 text-accent" />
              {item.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
