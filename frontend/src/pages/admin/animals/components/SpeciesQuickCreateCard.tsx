import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { createSpecies } from '../../../../services/animalService'
import type { SpeciesRecord } from '../../../../types/animal'

interface SpeciesQuickCreateCardProps {
  onCreated: (species: SpeciesRecord) => void
  onCancel: () => void
}

export default function SpeciesQuickCreateCard({
  onCreated,
  onCancel,
}: SpeciesQuickCreateCardProps) {
  const [commonName, setCommonName] = useState('')
  const [scientificName, setScientificName] = useState('')
  const [taxonGroup, setTaxonGroup] = useState<SpeciesRecord['taxonGroup']>('Reptile')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    if (!commonName.trim() || !scientificName.trim()) {
      setError('Both Common Name and Verified Scientific Name are required.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const res = await createSpecies({
        commonName: commonName.trim(),
        scientificName: scientificName.trim(),
        taxonGroup,
      })
      onCreated(res.species)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save new species.')
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#15803D]">Add New Verified Species</p>
          <p className="text-[11px] text-stone-600">
            Adds a new entry to the Species Database so its scientific name auto-populates safely.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close new species form"
          className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-stone-700 mb-1">
            Common Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={commonName}
            onChange={(e) => setCommonName(e.target.value)}
            placeholder="e.g., Emerald Tree Boa"
            className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-stone-700 mb-1">
            Verified Scientific Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={scientificName}
            onChange={(e) => setScientificName(e.target.value)}
            placeholder="e.g., Corallus caninus"
            className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs italic focus:outline-none focus:border-[#15803D]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-stone-700 mb-1">
            Taxon Group
          </label>
          <select
            value={taxonGroup}
            onChange={(e) => setTaxonGroup(e.target.value as SpeciesRecord['taxonGroup'])}
            className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
          >
            <option value="Reptile">Reptile</option>
            <option value="Avian">Avian</option>
            <option value="Mammal">Mammal</option>
            <option value="Amphibian">Amphibian</option>
          </select>
        </div>
      </div>

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-600 hover:bg-stone-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-60"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{submitting ? 'Saving...' : 'Save Species'}</span>
        </button>
      </div>
    </div>
  )
}
