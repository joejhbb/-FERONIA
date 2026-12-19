import { useRef, useState } from 'react'
import { Building2, Image as ImageIcon, MapPin, Plus, Trash2, X } from 'lucide-react'
import type {
  CreateFacilityPayload,
  EnrichedFacility,
  FacilityStatus,
} from '../../../../types/facility'

const DEFAULT_FACILITY_IMAGE = '/images/facilities/facility_main_residence_1797225873393.jpg'
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_DESCRIPTION_LENGTH = 150

interface FacilityFormModalProps {
  mode: 'create' | 'edit'
  facility?: EnrichedFacility | null
  onClose: () => void
  onSubmit: (payload: CreateFacilityPayload) => Promise<void>
}

export default function FacilityFormModal({
  mode,
  facility,
  onClose,
  onSubmit,
}: FacilityFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(facility?.name ?? '')
  const [address, setAddress] = useState(facility?.address ?? '')
  const [shortDescription, setShortDescription] = useState(
    facility?.shortDescription ?? '',
  )
  const [status, setStatus] = useState<FacilityStatus>(facility?.status ?? 'Active')
  const [uploadedPreview, setUploadedPreview] = useState<string>(
    mode === 'edit' ? (facility?.image ?? '') : '',
  )
  const [isDragging, setIsDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleImageFile = (file: File | undefined | null) => {
    if (!file) return
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setError('Please upload a JPG or PNG image file.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Facility image must be 5 MB or smaller.')
      return
    }

    setError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPreview(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Facility Name is required.')
      return
    }
    if (!address.trim()) {
      setError('Address / Location is required.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const trimmedDesc = shortDescription.trim()
      const trimmedAddress = address.trim()
      await onSubmit({
        name: name.trim(),
        address: trimmedAddress,
        shortDescription: trimmedDesc || trimmedAddress,
        status,
        image: uploadedPreview.trim() || DEFAULT_FACILITY_IMAGE,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save facility.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="facility-modal-title"
        className="relative z-10 w-full sm:max-w-[660px] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#F3F4F6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <h2
              id="facility-modal-title"
              className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-[#111827] truncate"
            >
              {mode === 'create' ? 'Add Facility' : 'Edit Facility'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close facility form"
            className="p-1.5 rounded-full text-[#374151] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={(e) => void handleSubmit(e)} className="px-6 py-5 overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#DC2626]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
            {/* Left Fields Column */}
            <div className="sm:col-span-7 space-y-4">
              <div>
                <label
                  htmlFor="facility-name-input"
                  className="block text-[13.5px] font-bold text-[#111827] mb-1.5"
                >
                  Facility Name <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="facility-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Main Facility"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[14px] text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#DCFCE7] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="facility-address-input"
                  className="block text-[13.5px] font-bold text-[#111827] mb-1.5"
                >
                  Address / Location <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="facility-address-input"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter address or location"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[14px] text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#DCFCE7] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="facility-description-input"
                  className="block text-[13.5px] font-bold text-[#111827] mb-1.5"
                >
                  Description{' '}
                  <span className="font-normal text-[#4B5563]">(Optional)</span>
                </label>
                <textarea
                  id="facility-description-input"
                  rows={3}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="e.g., owner’s residence, display and intake sanctuary, etc."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[14px] text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#DCFCE7] transition-colors min-h-[92px] resize-y"
                />
                <p className="text-[11.5px] font-medium text-[#6B7280] text-right mt-1 tabular-nums">
                  {shortDescription.length} / {MAX_DESCRIPTION_LENGTH}
                </p>
              </div>

              {mode === 'edit' && (
                <div>
                  <label
                    htmlFor="facility-status-select"
                    className="block text-[13.5px] font-bold text-[#111827] mb-1.5"
                  >
                    Operational Status
                  </label>
                  <select
                    id="facility-status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FacilityStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:outline-none focus:border-[#15803D]"
                  >
                    <option value="Active">Active</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              )}
            </div>

            {/* Right Image Upload Column */}
            <div className="sm:col-span-5 flex flex-col">
              <label className="block text-[13.5px] font-bold text-[#111827] mb-1.5">
                Facility Image{' '}
                <span className="font-normal text-[#4B5563]">(Optional)</span>
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  handleImageFile(e.target.files?.[0])
                  e.target.value = ''
                }}
                className="hidden"
              />

              {uploadedPreview ? (
                <div className="relative flex-1 min-h-[210px] rounded-2xl border-2 border-dashed border-[#86EFAC] bg-[#F4FBF6] overflow-hidden flex flex-col">
                  <img
                    src={uploadedPreview}
                    alt="Facility preview"
                    className="w-full h-44 sm:flex-1 object-cover"
                  />
                  <div className="px-3 py-2 bg-white/95 border-t border-[#DCFCE7] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-bold text-[#15803D] hover:text-[#166534]"
                    >
                      Change Image
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadedPreview('')}
                      aria-label="Remove facility image"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDragging(false)
                    handleImageFile(e.dataTransfer.files?.[0])
                  }}
                  className={`flex-1 min-h-[210px] rounded-2xl border-2 border-dashed transition-colors flex flex-col items-center justify-center text-center p-5 cursor-pointer ${
                    isDragging
                      ? 'border-[#15803D] bg-[#ECFDF3]'
                      : 'border-[#BBF7D0] bg-[#F4FBF6] hover:bg-[#ECFDF3] hover:border-[#86EFAC]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl text-[#16A34A] flex items-center justify-center mb-1.5">
                    <ImageIcon className="w-9 h-9 stroke-[1.75]" />
                  </div>
                  <span className="text-[15px] font-extrabold text-[#15803D] leading-snug">
                    Upload Image
                  </span>
                  <span className="text-[12px] font-medium text-[#166534]/80 mt-1">
                    JPG, PNG (Max 5 MB)
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-5 mt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-[14px] font-bold text-[#111827] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-[14px] font-bold shadow-xs transition-colors disabled:opacity-60"
            >
              {mode === 'create' && <Plus className="w-4 h-4 stroke-[2.5]" />}
              <span>
                {submitting
                  ? 'Saving...'
                  : mode === 'create'
                    ? 'Add Facility'
                    : 'Save Changes'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
