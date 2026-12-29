'use client'

import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import { Camera, Check, MapPin, UserRound } from 'lucide-react'
import UserPanelLayout from '@/components/Application/Website/UserPanelLayout'
import useFetch from '@/hooks/useFetch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import ButtonLoading from '@/components/Application/ButtonLoading'
import { showToast } from '@/lib/showToast'
import { useDispatch } from 'react-redux'
import { login } from '@/store/reducer/authReducer'
import userIcon from '@/public/assests/images/user.png'
import ChangePasswordForm from '@/components/Application/Website/ChangePasswordForm'

const initialDetails = {
  name: '',
  phone: '',
  address: '',
  firstName: '',
  lastName: '',
  altPhone: '',
  checkoutAddress: '',
  apartment: '',
  street: '',
  country: 'Pakistan',
  state: '',
  city: '',
  pincode: '',
  landmark: '',
}

const Profile = () => {
  const dispatch = useDispatch()
  const { data: userResponse, loading: profileLoading, refetch } = useFetch('/api/profile/get')
  const [details, setDetails] = useState(initialDetails)
  const [email, setEmail] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!userResponse?.success) return
    const user = userResponse.data
    const saved = user.checkoutDetails || {}
    const nameParts = String(user.name || '').trim().split(/\s+/)
    setDetails({
      name: user.name || '',
      phone: user.phone || saved.phone || '',
      address: user.address || saved.address || '',
      firstName: saved.firstName || nameParts[0] || '',
      lastName: saved.lastName || nameParts.slice(1).join(' '),
      altPhone: saved.altPhone || '',
      checkoutAddress: saved.address || user.address || '',
      apartment: saved.apartment || '',
      street: saved.street || '',
      country: saved.country || 'Pakistan',
      state: saved.state || '',
      city: saved.city || '',
      pincode: saved.pincode || '',
      landmark: saved.landmark || '',
    })
    setEmail(user.email || '')
    setAvatarUrl(user.avatar?.url || '')
  }, [userResponse])

  useEffect(() => {
    if (!avatarFile) return
    const objectUrl = URL.createObjectURL(avatarFile)
    setAvatarUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [avatarFile])

  const updateField = (event) => {
    setDetails((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const formData = new FormData()
      if (avatarFile) formData.set('file', avatarFile)
      formData.set('name', details.name.trim())
      formData.set('phone', details.phone.trim())
      formData.set('address', details.checkoutAddress.trim() || details.address.trim())
      formData.set('gender', userResponse?.data?.gender || '')
      formData.set('checkoutFirstName', details.firstName.trim())
      formData.set('checkoutLastName', details.lastName.trim())
      formData.set('checkoutPhone', details.phone.trim())
      formData.set('checkoutAltPhone', details.altPhone.trim())
      formData.set('checkoutAddress', details.checkoutAddress.trim() || details.address.trim())
      formData.set('checkoutApartment', details.apartment.trim())
      formData.set('checkoutStreet', details.street.trim())
      formData.set('checkoutCountry', details.country.trim())
      formData.set('checkoutState', details.state.trim())
      formData.set('checkoutCity', details.city.trim())
      formData.set('checkoutPincode', details.pincode.trim())
      formData.set('checkoutLandmark', details.landmark.trim())

      const { data } = await axios.put('/api/profile/update', formData)
      if (!data.success) throw new Error(data.message || 'Profile could not be saved.')
      dispatch(login(data.data))
      showToast('success', data.message || 'Profile and delivery details saved.')
      setAvatarFile(null)
      refetch()
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message || 'Profile could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const field = (name, label, placeholder = label, type = 'text', required = false) => (
    <div className="space-y-2" key={name}>
      <Label htmlFor={name} className="text-sm font-medium text-[#514743]">{label}</Label>
      <Input id={name} name={name} type={type} value={details[name]} onChange={updateField} placeholder={placeholder} required={required} className="h-11 rounded-xl border-[#e8dfdb] bg-white focus-visible:ring-[#a75e70]" />
    </div>
  )

  if (profileLoading && !userResponse) {
    return <UserPanelLayout><div className="py-20 text-center text-sm text-muted-foreground">Loading profile…</div></UserPanelLayout>
  }

  return (
    <UserPanelLayout>
      <div className="space-y-7">
        <header className="flex flex-wrap items-center gap-4 border-b border-[#eee7e3] pb-6">
          <button type="button" onClick={() => fileInputRef.current?.click()} className="group relative size-20 shrink-0 overflow-hidden rounded-full border-4 border-white bg-[#f2e8e4] shadow-md" aria-label="Change profile photo">
            <Image src={avatarUrl || userIcon} alt="Profile photo" fill unoptimized className="object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition group-hover:opacity-100"><Camera size={21} /></span>
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(event) => setAvatarFile(event.target.files?.[0] || null)} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75e70]">Your account</p>
            <h1 className="mt-1 truncate font-serif text-2xl font-semibold text-[#292323] sm:text-3xl">Profile &amp; delivery details</h1>
            <p className="mt-1 text-sm text-[#827773]">Keep your contact and shipping information ready for checkout.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf6ef] px-3 py-1.5 text-xs font-medium text-[#477451]"><Check size={14} /> Saved to your account</span>
        </header>

        <form onSubmit={saveProfile} className="space-y-6">
          <section className="rounded-2xl border border-[#eee7e3] bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#f8eeeb] text-[#a75e70]"><UserRound size={19} /></span>
              <div><h2 className="font-semibold text-[#292323]">Personal information</h2><p className="text-xs text-[#8a7e79]">Your account contact details</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('name', 'Full name', 'Enter your full name', 'text', true)}
              <div className="space-y-2"><Label htmlFor="email" className="text-sm font-medium text-[#514743]">Email</Label><Input id="email" value={email} readOnly className="h-11 rounded-xl border-[#e8dfdb] bg-[#faf8f6] text-[#817777]" /></div>
              {field('phone', 'Phone number', '03xx xxx xxxx', 'tel', true)}
              {field('address', 'Address (used if delivery address is empty)', 'Street and house address')}
            </div>
          </section>

          <section className="rounded-2xl border border-[#eee7e3] bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#f8eeeb] text-[#a75e70]"><MapPin size={19} /></span>
              <div><h2 className="font-semibold text-[#292323]">Default delivery details</h2><p className="text-xs text-[#8a7e79]">These fields will be filled in at checkout. You can still change them for each order.</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('firstName', 'First name', 'First name', 'text', true)}
              {field('lastName', 'Last name', 'Last name', 'text', true)}
              {field('altPhone', 'Alternate phone', 'Optional phone number', 'tel')}
              {field('country', 'Country', 'Country')}
              {field('state', 'State / province', 'State or province')}
              {field('city', 'City', 'City')}
              {field('pincode', 'Postal code', 'Postal code')}
              {field('apartment', 'Apartment / unit', 'Apartment or unit')}
              {field('street', 'Street', 'Street')}
              {field('landmark', 'Landmark', 'Nearby landmark')}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="checkoutAddress" className="text-sm font-medium text-[#514743]">Delivery address</Label>
                <Textarea id="checkoutAddress" name="checkoutAddress" value={details.checkoutAddress} onChange={updateField} placeholder="House, building, street, and area" rows={3} required className="rounded-xl border-[#e8dfdb] bg-white focus-visible:ring-[#a75e70]" />
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#887b76]">You can edit these details any time or change them while placing an order.</p>
            <ButtonLoading type="submit" loading={saving} text="Save profile" className="min-w-40 rounded-full bg-[#a75e70] px-7 text-white hover:bg-[#914d60]" />
          </div>
        </form>
        <ChangePasswordForm />
      </div>
    </UserPanelLayout>
  )
}

export default Profile
