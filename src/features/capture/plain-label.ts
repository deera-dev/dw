const PLAIN_LABEL = /^[a-z][a-z-]*(?: [a-z][a-z-]*){0,3}$/
const NOT_PLAIN = new Set(
  `aku ambil anggaran balikin batal belum besok bonus budget bukan cashback dan dana danain
  dapat dapet denny dia dikasih gaji ganti gopay hampir hapus harga hutang ingatin ingatkan
  ingetin investasi jangan jual kalau kalo kamu kasih kembalian kirim kurang laku lebih lusa
  masing masuk minjem minus nabung nalangin nanti nitip ovo pemasukan per pinjam pinjaman pinjemin
  plus refund rencana saldo sama saya sekitar setor shopeepay sisa suami istri talangin
  tarik terima tf thr titip top topup total transfer trf tunai ubah utang wulan x`.split(
    /\s+/,
  ),
)

export function isPlainLabel(label: string): boolean {
  return PLAIN_LABEL.test(label) && !label.split(' ').some((word) => NOT_PLAIN.has(word))
}

const NAMES_SOMEBODY = /^(?:uang masuk$|uang dari |transfer ke )/

export const saysOnlyWho = (label: string) => NAMES_SOMEBODY.test(label)
