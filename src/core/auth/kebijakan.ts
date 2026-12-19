// Kebijakan keamanan masuk (docs/ARSITEKTUR.md 3.1). Satu tempat untuk diubah.
export const KEBIJAKAN = {
  /** Logout otomatis setelah tidak aktif (PRD F1.1). */
  idleMenit: 30,
  /** Umur maksimal satu sesi, aktif atau tidak. */
  sesiMaksJam: 12,
  /** Salah kata sandi berturut-turut sebelum akun dikunci. */
  maksGagalAkun: 5,
  /** Lama penguncian akun. */
  kunciMenit: 15,
  /** Batas percobaan gagal dari satu IP dalam jendela waktu. */
  maksGagalIp: 20,
  jendelaIpMenit: 15,
  /** aktif_terakhir sesi diperbarui paling sering sekali per selang ini. */
  perbaruiAktifDetik: 60,
  /** Panjang minimal kata sandi baru. */
  sandiMinimal: 10,
} as const;
