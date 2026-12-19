// exceljs besar: dimuat hanya saat berkas Excel dibuat atau dibaca, bukan setiap kali halaman yang
// mengimpor modul pemakainya dibuka. Fungsi server jadi lebih cepat bangun (cold start).
export const bukuKerjaBaru = async () => new (await import("exceljs")).default.Workbook();
