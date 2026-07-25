import { Button } from '@/components/ui/button';
import { QrCode, Smartphone, Clock, BarChart3, Store, ChevronRight, Shield, Download, Zap } from 'lucide-react';
import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* NAVBAR */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-primary/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-heading text-sm font-bold text-white">
              WA
            </div>
            <span className="font-heading text-lg font-bold text-white">
              WEBGENZ <span className="text-accent">ANTRIAN</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost" className="text-white/80 hover:text-white hover:bg-white/10">
                Masuk
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="accent" size="sm" className="hidden sm:flex">
                Coba Gratis
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-[#08262a] pt-24 pb-20 sm:pt-32 sm:pb-28">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/70">
              <Zap className="h-4 w-4 text-accent" />
              Built By Gen Z, For Everyone
            </div>
            <h1 className="animate-fade-in font-heading text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
              Kelola Antrian Digital
              <span className="block text-accent">Tanpa Ribet</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl animate-slide-up text-lg text-white/60 sm:text-xl">
              Solusi antrian digital modern untuk klinik, barbershop, bank kecil, 
              dan foodcourt. Multi-outlet, realtime, dan mudah digunakan.
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <Link href="/login">
                <Button variant="accent" size="xl" className="w-full sm:w-auto shadow-xl shadow-accent/25">
                  Mulai Gratis
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="xl" className="w-full sm:w-auto border-white/20 bg-white/5 text-white hover:bg-white/10">
                  Lihat Demo
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">
              Kenapa WEBGENZ ANTRIAN?
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Semua yang Anda butuhkan untuk mengelola antrian dengan profesional
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: QrCode,
                title: 'Ambil Antrian via QR',
                desc: 'Pelanggan scan QR Code di outlet untuk langsung masuk antrian. Tidak perlu aplikasi tambahan.',
              },
              {
                icon: Smartphone,
                title: 'Antrian Online',
                desc: 'Pelanggan bisa ambil nomor antrian dari HP tanpa harus datang fisik ke lokasi.',
              },
              {
                icon: Clock,
                title: 'Real-time Update',
                desc: 'Semua perubahan antrian terlihat langsung di semua layar — tanpa perlu refresh manual.',
              },
              {
                icon: Store,
                title: 'Multi-Outlet',
                desc: 'Kelola beberapa outlet dalam satu akun. Setiap outlet punya antrian sendiri yang terisolasi.',
              },
              {
                icon: BarChart3,
                title: 'Laporan & Statistik',
                desc: 'Grafik pengunjung harian, rata-rata waktu tunggu, jam sibuk — untuk pengambilan keputusan.',
              },
              {
                icon: Shield,
                title: 'White Label',
                desc: 'Custom logo dan warna tema per outlet. Cocok untuk reseller dan franchise.',
              },
            ].map((feature, i) => (
              <div
                key={feature.title}
                className="group animate-fade-in rounded-xl border border-border bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="font-heading text-lg font-semibold text-foreground">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-primary/5 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">
              Cara Kerja
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              3 langkah mudah untuk mulai menggunakan WEBGENZ ANTRIAN
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Daftar & Setup',
                desc: 'Buat akun, tambahkan outlet, dan atur layanan yang tersedia.',
                color: 'text-primary',
                bg: 'bg-primary/10',
              },
              {
                step: '02',
                title: 'Cetak QR Code',
                desc: 'Download QR Code untuk setiap outlet dan tempel di tempat strategis.',
                color: 'text-accent',
                bg: 'bg-accent/10',
              },
              {
                step: '03',
                title: 'Kelola Antrian',
                desc: 'Pantau dan kelola antrian real-time dari dashboard atau layar TV.',
                color: 'text-emerald-600',
                bg: 'bg-emerald-50',
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl ${item.bg} ${item.color}`}>
                  <span className="font-heading text-3xl font-bold">{item.step}</span>
                </div>
                <h3 className="font-heading text-xl font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-[#08262a] py-20 sm:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(245,158,11,0.1),transparent_50%)]" />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-heading text-3xl font-bold text-white sm:text-4xl">
            Siap Mengelola Antrian dengan Lebih Baik?
          </h2>
          <p className="mt-4 text-lg text-white/60">
            Gratis untuk dicoba. Tidak perlu kartu kredit. Siap dalam 5 menit.
          </p>
          <div className="mt-10">
            <Link href="/login">
              <Button variant="accent" size="xl" className="shadow-xl shadow-accent/25">
                Mulai Gratis Sekarang
                <Download className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-heading text-xs font-bold text-white">
                WA
              </div>
              <span className="font-heading text-sm font-bold text-foreground">
                WEBGENZ ANTRIAN
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Built By Gen Z, For Everyone © 2026
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
