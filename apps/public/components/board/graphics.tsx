// Графика флагманского лендинга — в языке бренда «Орбита»:
// тонкие линии, mono-капсы, латунь как редкий акцент.

const COMPETENCIES = [
  "Marketing",
  "Sales",
  "Finance",
  "Management",
  "HR",
  "Strategy",
  "Partnership",
  "Investment",
  "Operations",
  "Negotiations",
  "Scaling",
  "New Ventures",
];

// Матрица компетенций — «портфель опыта за одним столом».
export function CompetencyMatrix() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 border-t border-l border-line">
      {COMPETENCIES.map((c, i) => {
        const accent = i === 2 || i === 7 || i === 10; // редкие латунные акценты
        return (
          <div
            key={c}
            className="group relative border-b border-r border-line px-5 py-8 md:px-6 md:py-10 flex flex-col justify-between min-h-[132px]"
          >
            <span className="font-mono text-caption tracking-caption text-mute">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span
              className={`mt-8 font-mono text-caption tracking-caption uppercase ${
                accent ? "text-brass" : "text-paper"
              }`}
            >
              {c}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Смысловой цикл Совета — реальность → запрос → взгляды → решение → действие → результат.
const CYCLE = [
  "Реальность",
  "Запрос",
  "Разные точки зрения",
  "Решение",
  "Действие",
  "Результат",
  "Новая реальность",
];

export function DecisionCycle() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
      {CYCLE.map((step, i) => {
        const last = i === CYCLE.length - 1;
        return (
          <span key={step} className="inline-flex items-center gap-4">
            <span
              className={`font-mono text-caption tracking-caption uppercase ${
                last ? "text-brass" : "text-paper"
              }`}
            >
              {step}
            </span>
            {!last && <span className="text-line">→</span>}
          </span>
        );
      })}
    </div>
  );
}
