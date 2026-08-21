import { useState, useRef, useEffect, type ReactElement } from 'react'

// Types
interface TodoItem {
  id: string
  text: string
  done: boolean
}

interface DayTodos {
  [dateKey: string]: TodoItem[]
}

interface BudgetCategory {
  id: string
  label: string
  amount: string
  color: string
}

interface FinanceCategory {
  id: string
  label: string
  amount: number
  icon: string
  color: string
  sub: string
  type: 'asset' | 'liability'
}

// Helpers
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}
function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}
function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
function uid() {
  return Math.random().toString(36).slice(2)
}

// Budget Wheel
function BudgetWheel({
  total,
  categories,
}: {
  total: number
  categories: BudgetCategory[]
}) {
  const size = 220
  const cx = size / 2
  const cy = size / 2
  const R = 85
  const r = 52

  const allocated = categories.reduce((s, c) => s + (parseFloat(c.amount) || 0), 0)
  const remaining = Math.max(0, total - allocated)

  const segments: { label: string; value: number; color: string }[] = [
    ...categories
      .filter((c) => parseFloat(c.amount) > 0)
      .map((c) => ({ label: c.label, value: parseFloat(c.amount), color: c.color })),
    ...(remaining > 0 ? [{ label: 'Unallocated', value: remaining, color: '#e8deff' }] : []),
  ]

  if (total <= 0 || segments.length === 0) {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={R} fill="#e8deff" />
        <circle cx={cx} cy={cy} r={r} fill="white" />
        <text x={cx} y={cy - 8} textAnchor="middle" fontSize="13" fill="#7a6aaa" fontFamily="Nunito">
          No budget
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize="13" fill="#7a6aaa" fontFamily="Nunito">
          set yet
        </text>
      </svg>
    )
  }

  const totalVal = segments.reduce((s, seg) => s + seg.value, 0)
  let currentAngle = -90
  const paths: ReactElement[] = []

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const fraction = seg.value / totalVal
    const angle = fraction * 360
    const startRad = (currentAngle * Math.PI) / 180
    const endRad = ((currentAngle + angle) * Math.PI) / 180
    const x1 = cx + R * Math.cos(startRad)
    const y1 = cy + R * Math.sin(startRad)
    const x2 = cx + R * Math.cos(endRad)
    const y2 = cy + R * Math.sin(endRad)
    const largeArc = angle > 180 ? 1 : 0
    const d =
      segments.length === 1
        ? `M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R} Z`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${largeArc} 1 ${x2} ${y2} Z`
    paths.push(
      <path key={i} d={d} fill={seg.color} stroke="white" strokeWidth={2} />,
    )
    currentAngle += angle
  }

  const pct = total > 0 ? Math.round((allocated / total) * 100) : 0

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {paths}
      <circle cx={cx} cy={cy} r={r} fill="white" />
      <text
        x={cx}
        y={cy - 10}
        textAnchor="middle"
        fontSize="22"
        fontWeight="700"
        fill="#2d1f5e"
        fontFamily="Nunito"
      >
        {pct}%
      </text>
      <text x={cx} y={cy + 8} textAnchor="middle" fontSize="11" fill="#7a6aaa" fontFamily="Nunito">
        allocated
      </text>
      <text x={cx} y={cy + 23} textAnchor="middle" fontSize="10" fill="#9b7ae8" fontFamily="Nunito">
        ${allocated.toLocaleString()} / ${total.toLocaleString()}
      </text>
    </svg>
  )
}

// Finance Cards
const CARD_COLORS = ['#9b7ae8', '#5bb8e8', '#e87a9b', '#7ae8a0', '#e8c47a', '#e8a87a', '#c4b0f8', '#a8d0f0']

function FinanceCard({
  cat,
  onUpdate,
  onRemove,
}: {
  cat: FinanceCategory
  onUpdate: (updated: FinanceCategory) => void
  onRemove: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(cat)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => { setDraft(cat) }, [cat])

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setEditing(false)
        setDraft(cat)
      }
    }
    if (editing) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [editing, cat])

  function save() {
    onUpdate({ ...draft, amount: Number(draft.amount) || 0 })
    setEditing(false)
  }

  if (editing) {
    return (
      <div
        ref={ref}
        className="rounded-2xl p-3 border-2 bg-white shadow-lg flex flex-col gap-2"
        style={{ borderColor: draft.color }}
      >
        {/* Icon & Color row */}
        <div className="flex items-center gap-2">
          <input
            className="w-10 h-10 rounded-xl text-center text-lg bg-[#f8f5ff] border border-[#e8deff] outline-none focus:border-[#9b7ae8]"
            value={draft.icon}
            onChange={(e) => setDraft({ ...draft, icon: e.target.value })}
            maxLength={2}
          />
          <div className="flex gap-1 flex-wrap">
            {CARD_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setDraft({ ...draft, color: c })}
                className="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110"
                style={{ background: c, borderColor: draft.color === c ? '#2d1f5e' : 'transparent' }}
              />
            ))}
          </div>
        </div>

        {/* Label */}
        <input
          className="text-sm font-semibold border border-[#e8deff] rounded-lg px-2 py-1 bg-[#f8f5ff] text-[#2d1f5e] outline-none focus:border-[#9b7ae8]"
          value={draft.label}
          onChange={(e) => setDraft({ ...draft, label: e.target.value })}
          placeholder="Category name"
        />

        {/* Subtitle */}
        <input
          className="text-xs border border-[#e8deff] rounded-lg px-2 py-1 bg-[#f8f5ff] text-[#7a6aaa] outline-none focus:border-[#9b7ae8]"
          value={draft.sub}
          onChange={(e) => setDraft({ ...draft, sub: e.target.value })}
          placeholder="Description"
        />

        {/* Amount & type */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[#9b7ae8] text-xs font-bold">$</span>
            <input
              type="number"
              className="w-full pl-5 pr-2 py-1 text-sm font-bold border border-[#e8deff] rounded-lg bg-[#f8f5ff] text-[#2d1f5e] outline-none focus:border-[#9b7ae8]"
              value={draft.amount}
              onChange={(e) => setDraft({ ...draft, amount: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <button
            onClick={() => setDraft({ ...draft, type: draft.type === 'asset' ? 'liability' : 'asset' })}
            className="px-2 py-1 rounded-lg text-xs font-bold transition-colors"
            style={{
              background: draft.type === 'asset' ? '#7ae8a033' : '#e87a9b33',
              color: draft.type === 'asset' ? '#2a9a6a' : '#c05070',
              border: `1.5px solid ${draft.type === 'asset' ? '#7ae8a0' : '#e87a9b'}`,
            }}
          >
            {draft.type === 'asset' ? '+ Asset' : '− Liability'}
          </button>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={save}
            className="flex-1 py-1.5 rounded-xl bg-[#9b7ae8] text-white text-xs font-bold hover:bg-[#7c5bd0] transition-colors"
          >
            Save
          </button>
          <button
            onClick={() => { setEditing(false); setDraft(cat) }}
            className="px-3 py-1.5 rounded-xl bg-[#f0ebff] text-[#7a6aaa] text-xs font-bold hover:bg-[#e8deff] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onRemove}
            className="px-3 py-1.5 rounded-xl bg-[#ffe8ee] text-[#e87a9b] text-xs font-bold hover:bg-[#ffd0dc] transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className="group rounded-2xl p-4 flex items-center gap-3 transition-all hover:scale-[1.02] cursor-default relative"
      style={{ background: cat.color + '22', border: `1.5px solid ${cat.color}44` }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
        style={{ background: cat.color + '33' }}
      >
        {cat.icon}
      </div>
      <div className="min-w-0">
        <div className="font-semibold text-sm text-[#2d1f5e] truncate">{cat.label}</div>
        <div className="text-xs text-[#7a6aaa]">{cat.sub}</div>
      </div>
      <div className="ml-auto font-bold text-sm flex items-center gap-2">
        <span style={{ color: cat.color }}>${Number(cat.amount).toLocaleString()}</span>
        <button
          onClick={() => setEditing(true)}
          className="opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 rounded-lg flex items-center justify-center text-xs hover:bg-white/60"
          style={{ color: cat.color }}
          title="Edit"
        >
          <span className="text-[10px]">[Edit]</span>
        </button>
      </div>
    </div>
  )
}

// Day Cell
function DayCell({
  day,
  year,
  month,
  isToday,
  todos,
  onUpdate,
}: {
  day: number
  year: number
  month: number
  isToday: boolean
  todos: TodoItem[]
  onUpdate: (todos: TodoItem[]) => void
}) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  function addTodo() {
    const t = input.trim()
    if (!t) return
    onUpdate([...todos, { id: uid(), text: t, done: false }])
    setInput('')
  }

  function toggleTodo(id: string) {
    onUpdate(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }

  function removeTodo(id: string) {
    onUpdate(todos.filter((t) => t.id !== id))
  }

  const dotCount = Math.min(todos.length, 3)

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`
          w-full aspect-square flex flex-col items-center justify-start pt-1.5 rounded-xl text-sm font-semibold transition-all
          ${isToday
            ? 'bg-[#9b7ae8] text-white shadow-md shadow-purple-200'
            : 'hover:bg-[#e8deff] text-[#2d1f5e]'
          }
        `}
      >
        <span>{day}</span>
        {dotCount > 0 && (
          <div className="flex gap-0.5 mt-1">
            {Array.from({ length: dotCount }).map((_, i) => (
              <span
                key={i}
                className="w-1 h-1 rounded-full"
                style={{ background: isToday ? 'rgba(255,255,255,0.7)' : '#9b7ae8' }}
              />
            ))}
          </div>
        )}
      </button>

      {open && (
        <div
          className="absolute z-50 w-56 bg-white rounded-2xl shadow-xl border border-[#e8deff] p-3"
          style={{ top: '110%', left: '50%', transform: 'translateX(-50%)' }}
        >
          <div className="text-xs font-bold text-[#9b7ae8] mb-2 uppercase tracking-wide">
            {MONTH_NAMES[month].slice(0, 3)} {day}
          </div>
          <div className="space-y-1 max-h-36 overflow-y-auto mb-2">
            {todos.length === 0 && (
              <div className="text-xs text-[#7a6aaa] italic py-1">Nothing here yet.</div>
            )}
            {todos.map((t) => (
              <div key={t.id} className="flex items-center gap-2 group">
                <button
                  onClick={() => toggleTodo(t.id)}
                  className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 transition-all ${t.done ? 'bg-[#9b7ae8] border-[#9b7ae8]' : 'border-[#c4b0f8]'
                    }`}
                />
                <span
                  className={`text-xs flex-1 ${t.done ? 'line-through text-[#b0a0cc]' : 'text-[#2d1f5e]'}`}
                >
                  {t.text}
                </span>
                <button
                  onClick={() => removeTodo(t.id)}
                  className="text-[#d0c0ee] hover:text-[#e88a8a] text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              className="flex-1 text-xs border border-[#e8deff] rounded-lg px-2 py-1 outline-none focus:border-[#9b7ae8] bg-[#f8f5ff] text-[#2d1f5e] placeholder-[#c4b0f8]"
              placeholder="Add a task…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTodo()}
            />
            <button
              onClick={addTodo}
              className="px-2 py-1 bg-[#9b7ae8] text-white rounded-lg text-xs font-semibold hover:bg-[#7c5bd0] transition-colors"
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Calendar
function Calendar({ todos, onUpdateTodos }: { todos: DayTodos; onUpdateTodos: (d: DayTodos) => void }) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfWeek(year, month)
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, i) =>
    i < firstDay ? null : i - firstDay + 1,
  )

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-[#e8deff] p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-[#2d1f5e]" style={{ fontFamily: 'Fraunces, serif' }}>
          {MONTH_NAMES[month]} <span className="text-[#9b7ae8]">{year}</span>
        </h2>
        <div className="flex gap-1">
          <button
            onClick={prevMonth}
            className="w-8 h-8 rounded-xl bg-[#f5f0ff] hover:bg-[#e8deff] text-[#5b3fa6] font-bold text-sm transition-colors flex items-center justify-center"
          >
            ‹
          </button>
          <button
            onClick={nextMonth}
            className="w-8 h-8 rounded-xl bg-[#f5f0ff] hover:bg-[#e8deff] text-[#5b3fa6] font-bold text-sm transition-colors flex items-center justify-center"
          >
            ›
          </button>
        </div>
      </div>

      {/* Day names */}
      <div className="grid grid-cols-7 mb-1">
        {DAY_NAMES.map((d) => (
          <div key={d} className="text-center text-xs font-bold text-[#c4b0f8] py-1 uppercase tracking-wide">
            {d}
          </div>
        ))}
      </div>

      {/* Cells */}
      <div className="grid grid-cols-7 gap-0.5 flex-1">
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} />
          const key = dateKey(year, month, day)
          const isToday =
            day === now.getDate() && month === now.getMonth() && year === now.getFullYear()
          return (
            <DayCell
              key={key}
              day={day}
              year={year}
              month={month}
              isToday={isToday}
              todos={todos[key] || []}
              onUpdate={(updated) => onUpdateTodos({ ...todos, [key]: updated })}
            />
          )
        })}
      </div>
    </div>
  )
}

// Budget Planner
const BUDGET_COLORS = ['#9b7ae8', '#c4b0f8', '#f0a8d0', '#a8d0f0', '#b0e8c8', '#f0d0a8', '#e8a8a8', '#a8c4f0']

function BudgetPlanner() {
  const [totalPay, setTotalPay] = useState(() => {
    const saved = localStorage.getItem('budgetTotalPay')
    return saved !== null ? saved : ''
  })
  const [categories, setCategories] = useState<BudgetCategory[]>(() => {
    const saved = localStorage.getItem('budgetCategories')
    return saved ? JSON.parse(saved) : [
      { id: uid(), label: 'Bills', amount: '', color: BUDGET_COLORS[0] },
      { id: uid(), label: 'Debt', amount: '', color: BUDGET_COLORS[1] },
      { id: uid(), label: 'Savings', amount: '', color: BUDGET_COLORS[2] },
    ]
  })

  useEffect(() => {
    localStorage.setItem('budgetTotalPay', totalPay)
  }, [totalPay])

  useEffect(() => {
    localStorage.setItem('budgetCategories', JSON.stringify(categories))
  }, [categories])
  const [newLabel, setNewLabel] = useState('')

  const total = parseFloat(totalPay) || 0
  const allocated = categories.reduce((s, c) => s + (parseFloat(c.amount) || 0), 0)
  const remaining = Math.max(0, total - allocated)

  function addCategory() {
    const t = newLabel.trim()
    if (!t) return
    const colorIdx = categories.length % BUDGET_COLORS.length
    setCategories([...categories, { id: uid(), label: t, amount: '', color: BUDGET_COLORS[colorIdx] }])
    setNewLabel('')
  }

  function updateCategory(id: string, field: keyof BudgetCategory, val: string) {
    setCategories(categories.map((c) => (c.id === id ? { ...c, [field]: val } : c)))
  }

  function removeCategory(id: string) {
    setCategories(categories.filter((c) => c.id !== id))
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-[#e8deff] p-5 flex flex-col gap-4">
      <h2 className="text-xl font-bold text-[#2d1f5e]" style={{ fontFamily: 'Fraunces, serif' }}>
        Budget <span className="text-[#9b7ae8]">Planner</span>
      </h2>

      {/* Total pay input */}
      <div>
        <label className="text-xs font-bold text-[#7a6aaa] uppercase tracking-wide mb-1 block">
          Monthly Take-Home Pay
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9b7ae8] font-bold text-sm">$</span>
          <input
            type="number"
            className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-[#e8deff] bg-[#f8f5ff] text-[#2d1f5e] font-semibold text-sm outline-none focus:border-[#9b7ae8] transition-colors"
            placeholder="0.00"
            value={totalPay}
            onChange={(e) => setTotalPay(e.target.value)}
          />
        </div>
      </div>

      {/* Wheel */}
      <div className="flex justify-center">
        <BudgetWheel total={total} categories={categories} />
      </div>

      {/* Legend + Remaining */}
      {total > 0 && (
        <div className="text-center text-sm font-semibold" style={{ color: remaining === 0 ? '#22c55e' : '#9b7ae8' }}>
          {remaining > 0
            ? `$${remaining.toLocaleString()} remaining to allocate`
            : allocated > total
              ? `⚠ Over budget by $${(allocated - total).toLocaleString()}`
              : '✓ Fully allocated'}
        </div>
      )}

      {/* Categories */}
      <div className="space-y-2">
        {categories.map((cat) => (
          <div key={cat.id} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: cat.color }} />
            <input
              className="flex-1 text-xs border border-[#e8deff] rounded-lg px-2 py-1.5 bg-[#f8f5ff] text-[#2d1f5e] outline-none focus:border-[#9b7ae8] min-w-0"
              value={cat.label}
              onChange={(e) => updateCategory(cat.id, 'label', e.target.value)}
              placeholder="Category name"
            />
            <div className="relative w-24 flex-shrink-0">
              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[#9b7ae8] text-xs">$</span>
              <input
                type="number"
                className="w-full pl-5 pr-2 py-1.5 text-xs border border-[#e8deff] rounded-lg bg-[#f8f5ff] text-[#2d1f5e] outline-none focus:border-[#9b7ae8]"
                placeholder="0"
                value={cat.amount}
                onChange={(e) => updateCategory(cat.id, 'amount', e.target.value)}
              />
            </div>
            <button
              onClick={() => removeCategory(cat.id)}
              className="text-[#d0c0ee] hover:text-[#e88a8a] text-base leading-none transition-colors flex-shrink-0"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Add category */}
      <div className="flex gap-2">
        <input
          className="flex-1 text-xs border border-[#e8deff] rounded-xl px-3 py-2 bg-[#f8f5ff] text-[#2d1f5e] outline-none focus:border-[#9b7ae8] placeholder-[#c4b0f8]"
          placeholder="New category…"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addCategory()}
        />
        <button
          onClick={addCategory}
          className="px-3 py-2 bg-[#9b7ae8] text-white rounded-xl text-xs font-bold hover:bg-[#7c5bd0] transition-colors"
        >
          + Add
        </button>
      </div>
    </div>
  )
}

// App
const INITIAL_FINANCE_CATS: FinanceCategory[] = [
  { id: uid(), label: 'School Funds', amount: 1240, icon: '', color: '#9b7ae8', sub: 'Tuition & supplies', type: 'asset' },
  { id: uid(), label: 'Savings', amount: 3800, icon: '', color: '#5bb8e8', sub: 'Emergency + goals', type: 'asset' },
  { id: uid(), label: 'Credit Cards', amount: 620, icon: '', color: '#e87a9b', sub: 'Balance due', type: 'liability' },
  { id: uid(), label: 'Investments', amount: 2100, icon: '', color: '#7ae8a0', sub: 'Portfolio value', type: 'asset' },
  { id: uid(), label: 'Rent / Mortgage', amount: 1500, icon: '', color: '#e8c47a', sub: 'Monthly payment', type: 'liability' },
  { id: uid(), label: 'Utilities', amount: 185, icon: '', color: '#e8a87a', sub: 'Water, electric, gas', type: 'liability' },
]

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function App() {
  const [todos, setTodos] = useState<DayTodos>(() => {
    const saved = localStorage.getItem('todos')
    return saved ? JSON.parse(saved) : {}
  })
  const [financeCats, setFinanceCats] = useState<FinanceCategory[]>(() => {
    const saved = localStorage.getItem('financeCats')
    return saved ? JSON.parse(saved) : INITIAL_FINANCE_CATS
  })

  useEffect(() => {
    localStorage.setItem('todos', JSON.stringify(todos))
  }, [todos])

  useEffect(() => {
    localStorage.setItem('financeCats', JSON.stringify(financeCats))
  }, [financeCats])
  const now = new Date()
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dateStr = `${dayNames[now.getDay()]}, ${MONTH_NAMES[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`

  const totalAssets = financeCats.filter((c) => c.type === 'asset').reduce((s, c) => s + c.amount, 0)
  const totalLiabilities = financeCats.filter((c) => c.type === 'liability').reduce((s, c) => s + c.amount, 0)
  const netWorth = totalAssets - totalLiabilities

  function updateFinanceCat(updated: FinanceCategory) {
    setFinanceCats((cats) => cats.map((c) => (c.id === updated.id ? updated : c)))
  }

  function removeFinanceCat(id: string) {
    setFinanceCats((cats) => cats.filter((c) => c.id !== id))
  }

  function addFinanceCat() {
    const colorIdx = financeCats.length % CARD_COLORS.length
    setFinanceCats((cats) => [
      ...cats,
      {
        id: uid(),
        label: 'New Category',
        amount: 0,
        icon: '',
        color: CARD_COLORS[colorIdx],
        sub: 'Description',
        type: 'asset',
      },
    ])
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0ebff 0%, #faf0ff 50%, #edf0ff 100%)' }}>
      {/* Decorative blobs */}
      <div
        className="fixed top-[-80px] right-[-80px] w-80 h-80 rounded-full opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #9b7ae8, transparent 70%)' }}
      />
      <div
        className="fixed bottom-[-60px] left-[-60px] w-64 h-64 rounded-full opacity-15 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #c4b0f8, transparent 70%)' }}
      />

      <div className="relative z-10 max-w-[1400px] mx-auto px-4 py-6">
        {/* Header */}
        <header className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <p className="text-[#9b7ae8] text-sm font-semibold uppercase tracking-widest mb-1">
                {getGreeting()}
              </p>
              <h1
                className="text-4xl font-bold text-[#2d1f5e] leading-tight"
                style={{ fontFamily: 'Fraunces, serif' }}
              >
                Welcome back, <em className="not-italic text-[#9b7ae8]"></em>
              </h1>
            </div>
            <div className="text-right">
              <div className="text-[#2d1f5e] font-semibold text-sm">{dateStr}</div>
              <div className="text-[#7a6aaa] text-xs mt-0.5">Your personal planner</div>
            </div>
          </div>

          {/* Divider */}
          <div className="mt-4 h-px bg-gradient-to-r from-[#e8deff] via-[#9b7ae8]/30 to-transparent" />
        </header>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_300px] gap-4">
          {/* ── Left: Finance Categories ── */}
          <aside className="flex flex-col gap-3">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-[#2d1f5e]" style={{ fontFamily: 'Fraunces, serif' }}>
                My Categories
              </h2>
              <span className="text-xs text-[#7a6aaa] bg-[#f0ebff] rounded-full px-2 py-0.5 border border-[#e8deff]">
                {financeCats.length} accounts
              </span>
            </div>

            <div className="flex flex-col gap-3 overflow-y-auto max-h-[420px] pr-0.5">
              {financeCats.map((cat) => (
                <FinanceCard
                  key={cat.id}
                  cat={cat}
                  onUpdate={updateFinanceCat}
                  onRemove={() => removeFinanceCat(cat.id)}
                />
              ))}
            </div>

            <button
              onClick={addFinanceCat}
              className="flex items-center justify-center gap-1.5 py-2 rounded-2xl border-2 border-dashed border-[#c4b0f8] text-[#9b7ae8] text-xs font-bold hover:bg-[#f0ebff] transition-colors"
            >
              + Add Category
            </button>

            {/* Quick stats — live */}
            <div className="rounded-2xl p-4 border border-[#e8deff] bg-white">
              <div className="text-xs font-bold text-[#7a6aaa] uppercase tracking-wide mb-3">Overview</div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[#7a6aaa]">Total Assets</span>
                  <span className="font-bold text-[#5bb8e8]">${totalAssets.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#7a6aaa]">Total Owed</span>
                  <span className="font-bold text-[#e87a9b]">${totalLiabilities.toLocaleString()}</span>
                </div>
                <div className="h-px bg-[#f0ebff] my-1" />
                <div className="flex justify-between text-sm">
                  <span className="text-[#7a6aaa]">Net Worth</span>
                  <span className="font-bold" style={{ color: netWorth >= 0 ? '#9b7ae8' : '#e87a9b' }}>
                    {netWorth < 0 ? '-' : ''}${Math.abs(netWorth).toLocaleString()}
                  </span>
                </div>
              </div>
              {/* Mini bar breakdown */}
              {(totalAssets + totalLiabilities) > 0 && (
                <div className="mt-3">
                  <div className="h-2 rounded-full bg-[#f0ebff] overflow-hidden flex">
                    <div
                      className="h-full rounded-l-full transition-all duration-500"
                      style={{
                        width: `${(totalAssets / (totalAssets + totalLiabilities)) * 100}%`,
                        background: 'linear-gradient(90deg, #5bb8e8, #7ae8a0)',
                      }}
                    />
                    <div
                      className="h-full rounded-r-full transition-all duration-500"
                      style={{
                        width: `${(totalLiabilities / (totalAssets + totalLiabilities)) * 100}%`,
                        background: 'linear-gradient(90deg, #f0a8d0, #e87a9b)',
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-[#b0a0cc] mt-1">
                    <span>Assets</span>
                    <span>Liabilities</span>
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* ── Center: Calendar ── */}
          <main>
            <Calendar todos={todos} onUpdateTodos={setTodos} />
          </main>

          {/* ── Right: Budget Planner ── */}
          <aside>
            <BudgetPlanner />
          </aside>
        </div>
      </div>
    </div>
  )
}
