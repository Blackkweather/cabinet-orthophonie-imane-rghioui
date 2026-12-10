export default function Brand({ light = false }: { light?: boolean }) {
  return <div className={`brand ${light ? "brand-light" : ""}`}><span className="brand-mark"><span></span><span></span><span></span></span><span><strong>imane</strong><em>orthophonie</em></span></div>;
}
