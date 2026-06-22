/*
 * lucide-react 0.468.0 pada registry tertentu tidak menyertakan berkas .d.ts
 * meskipun package.json merujuknya. Deklarasi ini menjaga pemeriksaan tipe
 * aplikasi sampai paket tersebut diperbarui.
 */
declare module "lucide-react" {
  import type * as React from "react";

  export type LucideIcon = React.ComponentType<React.SVGProps<SVGSVGElement>>;

  export const Bike: LucideIcon;
  export const BusFront: LucideIcon;
  export const Camera: LucideIcon;
  export const Car: LucideIcon;
  export const CarFront: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const CircleAlert: LucideIcon;
  export const Download: LucideIcon;
  export const FileVideo: LucideIcon;
  export const LayoutDashboard: LucideIcon;
  export const LoaderCircle: LucideIcon;
  export const Menu: LucideIcon;
  export const Play: LucideIcon;
  export const Radio: LucideIcon;
  export const RefreshCw: LucideIcon;
  export const Save: LucideIcon;
  export const Search: LucideIcon;
  export const Settings2: LucideIcon;
  export const Square: LucideIcon;
  export const Trash2: LucideIcon;
  export const Truck: LucideIcon;
  export const Upload: LucideIcon;
  export const Wifi: LucideIcon;
  export const WifiOff: LucideIcon;
  export const X: LucideIcon;
}
