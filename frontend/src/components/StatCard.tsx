interface StatCardProps {
  label: string
  value: string | number
  tone?: 'blue' | 'green' | 'red' | 'slate'
}

const tones = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-rose-50 text-rose-700 ring-rose-200',
  slate: 'bg-slate-50 text-slate-700 ring-slate-200',
}

export default function StatCard({ label, value, tone = 'blue' }: StatCardProps) {
  return (
    <div className={`rounded-xl p-5 ring-1 ${tones[tone]}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  )
}
