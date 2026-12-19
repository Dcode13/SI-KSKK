// Kelas galat akses. Terpisah dari saat-ini.ts supaya bisa dipakai service dan tes
// tanpa ikut memuat next/headers dan next/navigation.
export class AksesDitolak extends Error {
  constructor(pesan = "Anda tidak berhak melakukan tindakan ini.") {
    super(pesan);
    this.name = "AksesDitolak";
  }
}
