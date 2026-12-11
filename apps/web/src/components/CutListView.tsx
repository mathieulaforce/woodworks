import { boardFeet, buildCutList, formatLength, squareMetres, type Material, type Part } from '@woodworks/core'
import { useWorkspace } from '../lib/workspace'

export function CutListView({ parts, materials }: { parts: Part[]; materials: Material[] }) {
  const { unit } = useWorkspace()
  const list = buildCutList(parts, materials)
  if (list.groups.length === 0) return <p className="muted">Add parts to see what to cut and buy.</p>

  const amount = (area: number, volume: number) =>
    unit === 'in'
      ? `${boardFeet(volume).toFixed(1)} bd ft`
      : `${squareMetres(area).toFixed(2)} m²`

  return (
    <div className="cutlist">
      {list.groups.map((g) => (
        <div key={`${g.materialId}|${g.thickness}`} className="cutlist-group">
          <h3>
            {g.materialName}, {formatLength(g.thickness, unit)} thick
            <span className="muted">
              {' '}
              · {g.pieces} {g.pieces === 1 ? 'piece' : 'pieces'} · {amount(g.areaMm2, g.volumeMm3)}
            </span>
          </h3>
          <ul>
            {g.parts.map((p) => (
              <li key={p.id}>
                {p.quantity} × {p.name}: {formatLength(p.length, unit)} × {formatLength(p.width, unit)}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p>
        <strong>Total:</strong> {list.pieces} pieces, {amount(list.areaMm2, list.volumeMm3)} before waste. Add
        about 15–20% for offcuts and defects.
      </p>
    </div>
  )
}
