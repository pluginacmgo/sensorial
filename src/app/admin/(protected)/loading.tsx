export default function AdminLoading() {
  return <div aria-label="Carregando painel" aria-busy="true" className="animate-pulse">
    <div className="mb-8 space-y-3"><div className="h-3 w-28 rounded bg-[#e7e0f1]"/><div className="h-11 w-64 rounded-xl bg-[#e7e0f1]"/><div className="h-4 w-80 max-w-full rounded bg-[#e7e0f1]"/></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map(item => <div key={item} className="h-36 rounded-[22px] border border-[#ebe5f3] bg-[#fffdf8]"/>)}</div>
    <div className="mt-8 h-72 rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8]"/>
  </div>;
}
