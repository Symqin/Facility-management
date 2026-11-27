// Logo Fakultas Sains dan Teknologi UIN Syarif Hidayatullah Jakarta.
// Emblem resmi UIN (public/logo-uin.png) + nama fakultas, mengikuti tata letak logo resmi FST.
export default function Brand({ size = 40, dark = false, sub = true }) {
  return (
    <div className="d-flex align-items-center gap-2">
      <img src="/logo-uin.png" alt="Logo UIN Syarif Hidayatullah Jakarta" width={size} height={size} className="brand-mark" />
      <div className={`brand-text ${dark ? 'text-white' : 'text-body-emphasis'}`}>
        <div className="brand-title">Fakultas</div>
        <div className="brand-title">Sains dan Teknologi</div>
        {sub && <div className="brand-sub mt-1">UIN Syarif Hidayatullah Jakarta</div>}
      </div>
    </div>
  );
}
