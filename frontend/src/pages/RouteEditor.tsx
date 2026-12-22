import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useRef, useState, type FormEvent } from 'react'
import { api, ApiError, errorMessage, type Route } from '../api'
import { Field } from '../components/Field'
import { ArrowDownIcon, ArrowUpIcon, GripIcon, LockIcon, PlusIcon, XIcon } from '../components/Icons'
import { ErrorBanner, Spinner } from '../components/States'
import { useI18n } from '../i18n/context'

interface CityRow {
  key: string
  id: number | null
  name: string
  packageCount: number
}

let nextKey = 0
const newKey = () => `new-${++nextKey}`

/** Create or edit a route: its name and its cities in driving order. */
export function RouteEditor({ route, onSaved, onCancel }: { route?: Route; onSaved: (saved: Route) => void; onCancel: () => void }) {
  const { t } = useI18n()
  const [name, setName] = useState(route?.name ?? '')
  const [cities, setCities] = useState<CityRow[]>(
    route?.cities.map((c) => ({ key: `id-${c.id}`, id: c.id, name: c.name, packageCount: c.packageCount })) ?? [],
  )
  const [newCity, setNewCity] = useState('')
  const [lockedNotice, setLockedNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const addInput = useRef<HTMLInputElement>(null)
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {}

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function addCities() {
    // Several cities can be pasted at once: "Sibiu, Deva, Arad".
    const names = newCity
      .split(/[,;\n]+/)
      .map((n) => n.trim())
      .filter(Boolean)
    if (names.length === 0) return
    setCities((list) => [...list, ...names.map((n) => ({ key: newKey(), id: null, name: n, packageCount: 0 }))])
    setNewCity('')
    addInput.current?.focus()
  }

  function move(index: number, by: number) {
    setCities((list) => {
      const target = index + by
      if (target < 0 || target >= list.length) return list
      return arrayMove(list, index, target)
    })
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setCities((list) => {
      const from = list.findIndex((c) => c.key === active.id)
      const to = list.findIndex((c) => c.key === over.id)
      return arrayMove(list, from, to)
    })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    // A city still typed in the "add" box counts too.
    const pending = newCity
      .split(/[,;\n]+/)
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => ({ key: newKey(), id: null, name: n, packageCount: 0 }))
    const all = [...cities, ...pending]
    if (pending.length) {
      setCities(all)
      setNewCity('')
    }
    setSaving(true)
    setError(null)
    const input = { name, cities: all.map((c) => ({ id: c.id, name: c.name })) }
    try {
      onSaved(route ? await api.updateRoute(route.id, input) : await api.createRoute(input))
    } catch (err) {
      setError(err)
      setSaving(false)
    }
  }

  const err = (code?: string) => (code ? t(`errors.${code}`, error instanceof ApiError ? error.params : undefined) : undefined)

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {error !== null && !(error instanceof ApiError && error.code === 'validation') && (
        <ErrorBanner>{t(errorMessage(error).key, errorMessage(error).params)}</ErrorBanner>
      )}

      <Field label={t('routes.name')} error={err(fieldErrors.name)}>
        {(props) => (
          <input
            {...props}
            data-autofocus={!route ? true : undefined}
            type="text"
            autoComplete="off"
            className="input text-lg font-semibold"
            placeholder={t('routes.namePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>

      <fieldset>
        <legend className="label">{t('routes.citiesLabel')}</legend>
        <p className="-mt-1 mb-3 text-sm text-neutral-500">{t('routes.citiesHint')}</p>
        {fieldErrors.cities && <p className="mb-3 text-sm font-medium text-red-700" role="alert">{err(fieldErrors.cities)}</p>}

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={cities.map((c) => c.key)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-2">
              {cities.map((city, index) => (
                <SortableCity
                  key={city.key}
                  city={city}
                  index={index}
                  last={index === cities.length - 1}
                  onRename={(value) => setCities((list) => list.map((c) => (c.key === city.key ? { ...c, name: value } : c)))}
                  onMove={(by) => move(index, by)}
                  onRemove={() => {
                    if (city.packageCount > 0) {
                      setLockedNotice(city.key)
                      return
                    }
                    setCities((list) => list.filter((c) => c.key !== city.key))
                  }}
                  lockedNoticeShown={lockedNotice === city.key}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>

        <div className="mt-3 flex gap-2">
          <label htmlFor="add-city" className="sr-only">
            {t('routes.addCity')}
          </label>
          <input
            id="add-city"
            ref={addInput}
            type="text"
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="enter"
            className="input"
            placeholder={t('routes.addCityPlaceholder')}
            value={newCity}
            onChange={(e) => setNewCity(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addCities()
              }
            }}
          />
          <button type="button" className="btn-dark shrink-0 px-4" onClick={addCities} disabled={!newCity.trim()}>
            <PlusIcon strokeWidth={2.5} />
            <span className="max-[400px]:sr-only">{t('routes.addCity')}</span>
          </button>
        </div>
        <p className="mt-1.5 text-sm text-neutral-500">{t('routes.addCityHint')}</p>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 border-t border-neutral-200 pt-5 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost" onClick={onCancel}>
          {t('common.cancel')}
        </button>
        <button type="submit" className="btn-primary sm:min-w-44" disabled={saving}>
          {saving ? (
            <>
              <Spinner /> {t('common.saving')}
            </>
          ) : (
            t('routes.save')
          )}
        </button>
      </div>
    </form>
  )
}

function SortableCity({
  city,
  index,
  last,
  onRename,
  onMove,
  onRemove,
  lockedNoticeShown,
}: {
  city: CityRow
  index: number
  last: boolean
  onRename: (name: string) => void
  onMove: (by: number) => void
  onRemove: () => void
  lockedNoticeShown: boolean
}) {
  const { t } = useI18n()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: city.key })
  const label = city.name || `#${index + 1}`
  const locked = city.packageCount > 0

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`rounded-xl bg-white ring-1 ring-neutral-200 ${isDragging ? 'relative z-10 shadow-xl ring-2 ring-brand' : ''}`}
    >
      <div className="flex items-center gap-1 p-1">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('routes.dragHandle', { city: label })}
          className="btn-icon size-11 cursor-grab touch-none text-neutral-400 active:cursor-grabbing"
        >
          <GripIcon />
        </button>
        <span className="hidden w-6 shrink-0 text-center text-sm font-semibold text-neutral-400 tabular-nums sm:inline" aria-hidden="true">
          {index + 1}
        </span>
        <input
          type="text"
          aria-label={`${t('routes.citiesLabel')} ${index + 1}`}
          className="min-h-11 w-full min-w-0 flex-1 rounded-lg border-0 bg-transparent px-2 font-medium hover:bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-brand focus:outline-none"
          value={city.name}
          onChange={(e) => onRename(e.target.value)}
        />
        <button type="button" className="btn-icon size-11" onClick={() => onMove(-1)} disabled={index === 0} aria-label={t('routes.moveUp', { city: label })}>
          <ArrowUpIcon />
        </button>
        <button type="button" className="btn-icon size-11" onClick={() => onMove(1)} disabled={last} aria-label={t('routes.moveDown', { city: label })}>
          <ArrowDownIcon />
        </button>
        <button
          type="button"
          className={`btn-icon size-11 ${locked ? 'text-neutral-400' : 'hover:bg-red-50 hover:text-red-700'}`}
          onClick={onRemove}
          aria-label={locked ? t('routes.cityLocked', { count: city.packageCount }) : t('routes.removeCity', { city: label })}
          aria-expanded={locked ? lockedNoticeShown : undefined}
        >
          {locked ? <LockIcon size={18} /> : <XIcon />}
        </button>
      </div>
      {locked && lockedNoticeShown && (
        <p className="px-4 pb-3 text-sm text-neutral-600 animate-fade-in" role="status">
          <strong className="text-ink">{city.name}</strong> · {t('routes.cityLocked', { count: city.packageCount })}
        </p>
      )}
    </li>
  )
}
