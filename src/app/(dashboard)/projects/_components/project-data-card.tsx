/** Card, filter row and table shell shared by the Fit Score and Version History tabs */
export function DataCard({ title, description, totalLabel, total, children }: { title: string; description: string; totalLabel: string; total: string; children: React.ReactNode }) {
  return (
    <section className="mx-3 mt-6 rounded-[12px] border border-[#E2E8F0] bg-white sm:mx-4 lg:mx-6">
      <header className="flex flex-col gap-3 border-b border-[#CBD5E1] p-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold leading-6 text-[#0F172A]">{title}</h2>
          <p className="mt-2.5 text-base leading-5 text-[#475569]">{description}</p>
        </div>
        <p className="shrink-0 text-base leading-5 text-[#475569]">{totalLabel}<b className="mt-2.5 block text-xl font-semibold leading-6 text-[#0F172A]">{total}</b></p>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function FilterTabs<T extends string>({ options, value, onChange, label }: { options: ReadonlyArray<{ value: T; label: string }>; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full gap-2 overflow-x-auto rounded-[4px] border border-[#CBD5E1] p-1">
      {options.map((option) => (
        <button type="button" key={option.value} aria-pressed={value === option.value} onClick={() => onChange(option.value)} className={`h-[27px] shrink-0 whitespace-nowrap rounded-[3px] px-3 text-[13px] font-medium transition ${value === option.value ? "bg-[#2563EB] text-white" : "text-[#475569] hover:text-[#2563EB]"}`}>{option.label}</button>
      ))}
    </div>
  );
}

export type Column = { label: string; className?: string };

export function DataTable({ columns, empty, children }: { columns: Column[]; empty: string | null; children: React.ReactNode }) {
  return (
    <div className="mt-10 overflow-x-auto rounded-[10px] border border-[#CBD5E1]">
      <table className="w-full min-w-[1000px] border-collapse text-[13px] text-[#1E293B]">
        <thead className="bg-[#E2E8F0]"><tr className="h-[51px]">{columns.map((column) => <th key={column.label} className={`px-[22px] font-medium ${column.className ?? "text-center"}`}>{column.label}</th>)}</tr></thead>
        <tbody>{empty ? <tr><td colSpan={columns.length} className="px-5 py-12 text-center text-sm text-[#475569]">{empty}</td></tr> : children}</tbody>
      </table>
    </div>
  );
}

const TONES = {
  blue: "bg-[#EFF6FF] text-[#2563EB]",
  green: "bg-[#F0FDF4] text-[#16A34A]",
  amber: "bg-[#FFFBEB] text-[#D97706]",
  red: "bg-[#FEF2F2] text-[#DC2626]",
  slate: "bg-[#F1F5F9] text-[#475569]",
  cyan: "bg-[#ECFEFF] text-[#0E7490]",
};
export type Tone = keyof typeof TONES;

export function Pill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-[4px] px-2 py-0.5 font-medium ${TONES[tone]}`}>{children}</span>;
}
