'use client'
import React, { useState, useRef, useEffect } from 'react'
import Swal from 'sweetalert2'
import Terms from './Terms'

type FormField = {
  id: string
  name: string
  type: string
  min?: number
  max?: number
}

type CanapeWrappedFormProps = {
  packageName: string
  packagePrice: number
  selectedIds: string[]
  extraTraditional: number
  extraPremium: number
  additionalCanapes: { name: string; category: 'Traditional' | 'Premium'; quantity: number }[]
  guestCount: number
  selectedCanapeNames: string
  baseTotal: number
  additionalTotal: number
  totalWithAdditional: number
  onSuccess: () => void
  formId?: string
}

const termsConsentText = 'I have read and I consent'

const formFields: FormField[] = [
  { id: 'name', name: 'name', type: 'text' },
  { id: 'email', name: 'email', type: 'email' },
  { id: 'phone', name: 'phone', type: 'tel' },
  { id: 'date', name: 'date', type: 'date' },
  { id: 'time', name: 'time', type: 'time' },
  { id: 'address', name: 'address', type: 'text' }
]

const CanapeWrappedForm: React.FC<CanapeWrappedFormProps> = ({
  packageName,
  packagePrice,
  selectedIds,
  extraTraditional,
  extraPremium,
  additionalCanapes,
  guestCount,
  selectedCanapeNames,
  baseTotal,
  additionalTotal,
  totalWithAdditional,
  onSuccess,
  formId
}) => {
  const formRef = useRef<HTMLFormElement | null>(null)
  const [messagePrefill, setMessagePrefill] = useState('')
  const additionalCanapeChoices = [
    extraTraditional > 0
      ? `Traditional: ${additionalCanapes.filter((canape) => canape.category === 'Traditional').map((canape) => `${canape.name} x${canape.quantity}`).join(', ')}`
      : '',
    extraPremium > 0
      ? `Premium: ${additionalCanapes.filter((canape) => canape.category === 'Premium').map((canape) => `${canape.name} x${canape.quantity}`).join(', ')}`
      : ''
  ].filter(Boolean).join('; ')

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!formRef.current) return

    const fd = new FormData(formRef.current)
    const formData: any = {
      name: fd.get('name')?.toString() || '',
      date: fd.get('date')?.toString() || '',
      email: fd.get('email')?.toString() || '',
      message: fd.get('message')?.toString() || messagePrefill || '',
      phone: fd.get('phone')?.toString() || '',
      time: fd.get('time')?.toString() || '',
      address: fd.get('address')?.toString() || '',
      package: `${packageName} - $${packagePrice} per guest`,
      canapesSelected: selectedCanapeNames,
      guestCount: String(guestCount),
      additionalTraditional: `${extraTraditional} x $5.00 = $${(extraTraditional * 5).toFixed(2)} per guest`,
      additionalPremium: `${extraPremium} x $7.50 = $${(extraPremium * 7.5).toFixed(2)} per guest`,
      additionalCanapeChoices,
      baseTotal: `$${baseTotal.toFixed(2)} AUD`,
      additionalTotal: `$${additionalTotal.toFixed(2)} AUD`,
      finalTotal: `$${totalWithAdditional.toFixed(2)} AUD`,
      terms: fd.get('terms') === 'on' || fd.get('terms') === 'true' || Boolean(fd.get('terms'))
    }

    // Validate required fields for canapé form
    if (!formData.name || formData.name.length === 0 || formData.name.length > 120) {
      Swal.fire({ icon: 'error', title: 'Invalid', text: 'Please enter a valid name.' })
      return
    }
    if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) || formData.email.length > 254) {
      Swal.fire({ icon: 'error', title: 'Invalid', text: 'Please enter a valid email.' })
      return
    }
    if (!formData.phone || formData.phone.length < 6 || formData.phone.length > 40) {
      Swal.fire({ icon: 'error', title: 'Invalid', text: 'Please enter a valid phone number.' })
      return
    }
    if (!formData.date) {
      Swal.fire({ icon: 'error', title: 'Invalid', text: 'Please select an event date.' })
      return
    }
    if (!formData.address || formData.address.length === 0 || formData.address.length > 300) {
      Swal.fire({ icon: 'error', title: 'Invalid', text: 'Please enter a valid address.' })
      return
    }
    if (!formData.terms) {
      Swal.fire({ icon: 'error', title: 'Invalid', text: 'Please accept the terms and conditions.' })
      return
    }
    if (
      (extraTraditional > 0 && !additionalCanapes.some((canape) => canape.category === 'Traditional')) ||
      (extraPremium > 0 && !additionalCanapes.some((canape) => canape.category === 'Premium'))
    ) {
      Swal.fire({ icon: 'error', title: 'Invalid', text: 'Please select the additional canapés you would like.' })
      return
    }
    const selectedTraditionalCount = additionalCanapes
      .filter((canape) => canape.category === 'Traditional')
      .reduce((total, canape) => total + canape.quantity, 0)
    const selectedPremiumCount = additionalCanapes
      .filter((canape) => canape.category === 'Premium')
      .reduce((total, canape) => total + canape.quantity, 0)
    if (selectedTraditionalCount > extraTraditional || selectedPremiumCount > extraPremium) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid',
        text: 'You cannot select more additional canapés than the quantity specified.'
      })
      return
    }
    if (selectedTraditionalCount !== extraTraditional || selectedPremiumCount !== extraPremium) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid',
        text: 'Please assign each additional canapé to a menu choice.'
      })
      return
    }

    const webkey = (process.env.NEXT_PUBLIC_WEB3FORMS_KEY || process.env.NEXT_PUBLIC_WEB || '') as string

    if (!webkey) {
      Swal.fire({
        icon: 'error',
        title: 'Form not configured',
        text: 'Missing Web3Forms access key. Add NEXT_PUBLIC_WEB3FORMS_KEY or NEXT_PUBLIC_WEB in the environment.'
      })
      return
    }

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        mode: 'cors',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: webkey,
          subject: `Canapé catering enquiry - ${packageName}`,
          from_name: formData.name,
          ...formData,
          terms: formData.terms ? termsConsentText : ''
        })
      })

      const result = await response.json()
      if (result.success) {
        formRef.current.reset()
        setMessagePrefill('')
        Swal.fire({ title: 'Good job!', text: 'Your canapé enquiry has been sent successfully!', icon: 'success' })
        onSuccess()
      } else {
        Swal.fire({ icon: 'error', title: 'Oops...', text: 'Something went wrong!' })
        console.error(result.error)
      }
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Network error', text: 'Could not send your message.' })
      console.error(err)
    }
  }

  return (
    <>
      <section id={formId} className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-3xl">Request a canapé quote</h2>
          <p className="mt-2 text-stone-700">Share a few details and our team will be in touch to help make your event special.</p>
          <form ref={formRef} onSubmit={onSubmit} autoComplete="off" className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {formFields.map((f, key) => (
              <label key={key} className="grid gap-1 text-sm">
                <span className="text-stone-700 font-medium capitalize">{f.id}</span>
                <input
                  type={f.type}
                  id={f.id}
                  placeholder={f.id}
                  name={f.name}
                  min={f.min}
                  max={f.max}
                  required
                  autoComplete="off"
                  className="rounded-xl border border-stone-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </label>
            ))}
            <label className="sm:col-span-2 grid gap-1 text-sm">
              <span className="text-stone-700 font-medium">Message or dietary requirements</span>
              <textarea
                name="message"
                rows={6}
                value={messagePrefill}
                onChange={(e) => setMessagePrefill(e.target.value)}
                className="rounded-xl border border-stone-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>

            <div className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <h3 className="font-semibold text-emerald-900 mb-3">Your selection</h3>
              <div className="text-sm text-emerald-800 space-y-1">
                <p><strong>Package:</strong> {packageName} - ${packagePrice} per guest</p>
                <p><strong>Canapés:</strong> {selectedCanapeNames}</p>
                <p><strong>Guests:</strong> {guestCount}</p>
                {extraTraditional > 0 && (
                  <p><strong>Extra Traditional:</strong> {extraTraditional} x $5.00 = ${(extraTraditional * 5).toFixed(2)} per guest</p>
                )}
                {extraPremium > 0 && (
                  <p><strong>Extra Premium:</strong> {extraPremium} x $7.50 = ${(extraPremium * 7.5).toFixed(2)} per guest</p>
                )}
                {additionalCanapeChoices && (
                  <p><strong>Additional canapé choices:</strong> {additionalCanapeChoices}</p>
                )}
                <div className="pt-2 border-t border-emerald-200 mt-2">
                  <p><strong>Base Total:</strong> ${baseTotal.toFixed(2)} AUD</p>
                  {additionalTotal > 0 && <p><strong>Additional Options:</strong> ${additionalTotal.toFixed(2)} AUD</p>}
                  <p className="text-emerald-900 font-bold"><strong>Final Total:</strong> ${totalWithAdditional.toFixed(2)} AUD</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl flex gap-4 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
              <label htmlFor="terms">I have read and I consent</label>
              <input id="terms" name="terms" type="checkbox" value={termsConsentText} required />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="w-full sm:w-auto rounded-2xl bg-emerald-800 px-6 py-3 text-white shadow hover:shadow-lg">Send canapé enquiry</button>
            </div>
          </form>
        </div>
        <Terms />
      </section>
    </>
  )
}

export default CanapeWrappedForm
