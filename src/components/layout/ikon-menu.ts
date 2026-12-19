import { Activity, AlertTriangle, Award, BookOpen, Building2, ClipboardList, FileSearch, FolderOpen, Home, ListChecks, Megaphone, MessageSquareText, Send, Settings, Trophy, UsersRound, type LucideIcon } from "lucide-react";

/** Ikon tiap menu menurut alamatnya; dipakai menu samping dan kartu Beranda. */
export const IKON_MENU: Partial<Record<string, LucideIcon>> = {
  "/beranda": Home,
  "/rencana-aksi": ClipboardList,
  "/dokumen": FolderOpen,
  "/nilai": Award,
  "/rekap-nilai": Trophy,
  "/pemeriksaan": FileSearch,
  "/catatan": MessageSquareText,
  "/rekomendasi": Send,
  "/arahan": Megaphone,
  "/pantauan": Activity,
  "/masalah": AlertTriangle,
  "/pengguna": UsersRound,
  "/opd": Building2,
  "/master": Settings,
  "/master/katalog": BookOpen,
  "/rencana-opd": ListChecks,
};
