'use client'

import { useState } from 'react'
import axios from 'axios'
import { Eye, EyeOff, KeyRound, LockKeyhole } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import ButtonLoading from '@/components/Application/ButtonLoading'
import { showToast } from '@/lib/showToast'

export default function ChangePasswordForm() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (newPassword.length < 8) return showToast('error', 'Use at least 8 characters for your new password.')
    if (newPassword !== confirmPassword) return showToast('error', 'The passwords do not match.')

    setSaving(true)
    try {
      const { data } = await axios.post('/api/profile/change-password', { newPassword, confirmPassword })
      if (!data.success) throw new Error(data.message || 'Password could not be changed.')
      setNewPassword('')
      setConfirmPassword('')
      showToast('success', data.message || 'Your password has been changed.')
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message || 'Password could not be changed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-2xl border border-[#eee7e3] bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#f8eeeb] text-[#a75e70]"><LockKeyhole size={18} /></span>
        <div>
          <h2 className="font-semibold text-[#292323]">Change password</h2>
          <p className="text-xs text-[#8a7e79]">Set a new password for your account while signed in.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="newPassword">New password</Label>
            <div className="relative">
              <Input id="newPassword" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={64} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required className="h-11 rounded-xl border-[#e8dfdb] pr-11" />
              <Button type="button" variant="ghost" size="icon" aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'} onClick={() => setShowPasswords((value) => !value)} className="absolute right-1 top-1 size-9 text-[#827773]">
                {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmNewPassword">Confirm new password</Label>
            <Input id="confirmNewPassword" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={64} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required className="h-11 rounded-xl border-[#e8dfdb]" />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#887b76]">Use at least 8 characters. No current password or OTP needed.</p>
          <ButtonLoading type="submit" loading={saving} disabled={!newPassword || !confirmPassword} text={<><KeyRound size={15} /> Update password</>} className="rounded-full bg-[#a75e70] px-6 text-white hover:bg-[#914d60]" />
        </div>
      </form>
    </section>
  )
}
