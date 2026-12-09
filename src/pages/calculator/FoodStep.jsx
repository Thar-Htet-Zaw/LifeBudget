import { NumberField, Row, Note, Subtotal } from '../../components/forms.jsx'
import { foodMonthly, num, MAX_DAYS } from '../../lib/calc.js'
import { formatBaht } from '../../lib/format.js'

const OPTIONS = [
  { value: 'eatOut', title: 'Eat out', desc: 'Buy most meals from restaurants, food courts or delivery.' },
  { value: 'cook', title: 'Cook at home', desc: 'Buy groceries and cook most of your meals.' },
  { value: 'mixed', title: 'Mixed', desc: 'Eat out on some days and cook on others.' },
]

export default function FoodStep({ data, set, errors }) {
  const monthly = foodMonthly(data)
  const m = data.mixed
  const usedDays = (num(m.eatOutDays) || 0) + (num(m.cookDays) || 0)

  return (
    <>
      <p className="field-label">How do you usually eat?</p>
      {errors.mode && <Note kind="error">{errors.mode}</Note>}
      <div className="option-list" role="radiogroup" aria-label="How do you usually eat?">
        {OPTIONS.map((o) => {
          const on = data.mode === o.value
          return (
            <div key={o.value} className={'option-card' + (on ? ' on' : '')}>
              <button type="button" role="radio" aria-checked={on} className="option-head" onClick={() => set('mode', o.value)}>
                <span className="radio" />
                <span><strong>{o.title}</strong><span className="muted small">{o.desc}</span></span>
              </button>
              {on && o.value === 'eatOut' && (
                <div className="option-body">
                  <Row>
                    <NumberField label="Meals per day" value={data.eatOut.meals} onChange={(v) => set('eatOut.meals', v)} integer error={errors['eatOut.meals']} />
                    <NumberField label="Average cost per meal (THB)" value={data.eatOut.cost} onChange={(v) => set('eatOut.cost', v)} suffix="THB" error={errors['eatOut.cost']} />
                    <NumberField label="Eat-out days per month" value={data.eatOut.days} onChange={(v) => set('eatOut.days', v)} suffix="days" hint={`Max ${MAX_DAYS}`} integer error={errors['eatOut.days']} />
                  </Row>
                  <Subtotal amount={`${formatBaht(monthly)} / month`} />
                </div>
              )}
              {on && o.value === 'cook' && (
                <div className="option-body">
                  <Row>
                    <NumberField label="Meals per day" value={data.cook.meals} onChange={(v) => set('cook.meals', v)} integer error={errors['cook.meals']} />
                    <NumberField label="Average grocery cost per week (THB)" value={data.cook.groceryPerWeek} onChange={(v) => set('cook.groceryPerWeek', v)} suffix="THB"
                      hint="One weekly shop is easier to estimate than daily" error={errors['cook.groceryPerWeek']} />
                  </Row>
                  <Subtotal amount={`${formatBaht(monthly)} / month`} />
                </div>
              )}
              {on && o.value === 'mixed' && (
                <div className="option-body">
                  <Row>
                    <NumberField label="Meals per day" value={m.meals} onChange={(v) => set('mixed.meals', v)} integer error={errors['mixed.meals']} />
                    <NumberField label="Eat-out cost per meal (THB)" value={m.cost} onChange={(v) => set('mixed.cost', v)} suffix="THB" error={errors['mixed.cost']} />
                  </Row>
                  <Row>
                    <NumberField label="Eat-out days per month" value={m.eatOutDays} onChange={(v) => set('mixed.eatOutDays', v)} suffix="days" integer error={errors['mixed.eatOutDays'] || (errors.days ? ' ' : null)} />
                    <NumberField label="Cook-at-home days per month" value={m.cookDays} onChange={(v) => set('mixed.cookDays', v)} suffix="days" integer error={errors['mixed.cookDays'] || (errors.days ? ' ' : null)} />
                    <NumberField label="Grocery cost per day (THB)" value={m.groceryPerDay} onChange={(v) => set('mixed.groceryPerDay', v)} suffix="THB" error={errors['mixed.groceryPerDay']} />
                  </Row>
                  <div className="days-counter">
                    <span className="muted">Days used</span>
                    <strong className={usedDays > MAX_DAYS ? 'bad' : 'good'}>{usedDays} / {MAX_DAYS} days</strong>
                  </div>
                  {errors.days && <Note kind="error">{errors.days}</Note>}
                  {!errors.days && <Subtotal amount={`${formatBaht(monthly)} / month`} />}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
