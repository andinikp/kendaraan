"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, CarFront, LayoutDashboard, Menu, Settings2, X } from "lucide-react";
import { useState } from "react";

const navigation = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/deteksi", label: "Deteksi Realtime", icon: Camera },
  { href: "/riwayat", label: "Riwayat Deteksi", icon: CarFront },
  { href: "/pengaturan", label: "Pengaturan Kamera", icon: Settings2 }
];

export function AppShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navContent = (
    <nav className="space-y-1" aria-label="Navigasi utama">
      {navigation.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setIsMenuOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
              active ? "bg-brand-600 text-white shadow-lg shadow-brand-600/20" : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white/95 px-5 py-7 lg:block">
        <Brand />
        <div className="mt-10">{navContent}</div>
        <p className="mt-12 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">
          Gunakan URL stream dari IP Webcam atau DroidCam pada jaringan yang sama.
        </p>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/90 px-4 py-4 backdrop-blur lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-white lg:hidden"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Buka menu"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight text-slate-900">{title}</h1>
              <p className="hidden text-sm text-slate-500 sm:block">{subtitle}</p>
            </div>
            <div className="ml-auto hidden items-center gap-2 rounded-full border border-brand-100 bg-white px-3 py-2 text-xs font-semibold text-brand-700 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Sistem siap
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>

      {isMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <button className="absolute inset-0 bg-slate-950/30" onClick={() => setIsMenuOpen(false)} aria-label="Tutup menu" />
          <aside className="relative h-full w-80 max-w-[85vw] bg-white px-5 py-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => setIsMenuOpen(false)} aria-label="Tutup menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-10">{navContent}</div>
          </aside>
        </div>
      )}
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25">
        <CarFront className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-extrabold text-slate-900">Deteksi Kendaraan</span>
        <span className="block text-xs font-medium text-brand-600">Realtime</span>
      </span>
    </Link>
  );
}
