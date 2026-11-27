// Membantu menyusun klausa WHERE dinamis dengan parameter PostgreSQL ($1, $2, ...).
// Tanda "?" pada potongan SQL akan diganti dengan nomor parameter yang sesuai.
//
//   const w = new WhereBuilder();
//   w.add('r.status = ?', 'menunggu');
//   w.add('(r.title ILIKE ? OR r.room ILIKE ?)', '%ac%');   // satu nilai dipakai dua kali
//   query(`SELECT ... ${w.sql()}`, w.params);
export class WhereBuilder {
  constructor() {
    this.parts = [];
    this.params = [];
  }

  add(sql, value) {
    this.params.push(value);
    this.parts.push(sql.replaceAll('?', `$${this.params.length}`));
    return this;
  }

  sql() {
    return this.parts.length ? `WHERE ${this.parts.join(' AND ')}` : '';
  }

  // Nomor placeholder berikutnya, untuk LIMIT/OFFSET
  next() {
    return `$${this.params.length + 1}`;
  }
}
