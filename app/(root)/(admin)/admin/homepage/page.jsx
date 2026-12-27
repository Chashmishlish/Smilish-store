'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import ButtonLoading from '@/components/Application/ButtonLoading'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import MediaModel from '@/components/Application/Admin/MediaModel'
import { showToast } from '@/lib/showToast'
import { ADMIN_DASHBOARD, ADMIN_HOMEPAGE } from '@/routes/AdminPanelRoutes'
import { isVideoMediaUrl } from '@/lib/media'

const initialSettings = {
  eyebrow: 'The new season is here',
  headline: 'Find your kind of everyday.',
  description: 'Thoughtful fits, feel-good essentials, and the little details that make an outfit yours.',
  buttonLabel: 'Explore the collection',
  buttonHref: '/shop',
}

export default function HomepageAdmin() {
  const [settings, setSettings] = useState(initialSettings)
  const [selectedMedia, setSelectedMedia] = useState([])
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    axios.get('/api/homepage')
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Homepage settings could not be loaded.')
        const saved = data.data.settings
        if (!active || !saved) return
        setSettings({
          eyebrow: saved.eyebrow,
          headline: saved.headline,
          description: saved.description,
          buttonLabel: saved.buttonLabel,
          buttonHref: saved.buttonHref,
        })
        if (saved.heroMedia?._id && saved.heroMedia?.secure_url) {
          setSelectedMedia([{ _id: saved.heroMedia._id, url: saved.heroMedia.secure_url }])
        }
      })
      .catch((error) => {
        if (active) showToast('error', error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const updateField = (event) => {
    setSettings((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const saveSettings = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const { data } = await axios.put('/api/homepage', {
        ...settings,
        heroMedia: selectedMedia[0]?._id || null,
      })
      if (!data.success) throw new Error(data.message || 'Homepage settings could not be saved.')
      showToast('success', data.message)
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: '', label: 'Homepage' },
      ]} />
      <Card className="gap-0 rounded py-0 shadow-sm">
        <CardHeader className="border-b px-4 pt-4 [.border-b]:pb-3">
          <h1 className="text-xl font-semibold">Homepage hero</h1>
          <p className="text-sm text-muted-foreground">Change the image and copy shown in the storefront hero.</p>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {loading ? <p role="status">Loading homepage settings…</p> : (
            <form onSubmit={saveSettings} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
              <div className="space-y-5">
                {[
                  ['eyebrow', 'Eyebrow', 60],
                  ['headline', 'Headline', 100],
                  ['description', 'Description', 240],
                  ['buttonLabel', 'Button label', 40],
                  ['buttonHref', 'Button destination (internal path)', 200],
                ].map(([name, label, maxLength]) => (
                  <div key={name} className="space-y-2">
                    <Label htmlFor={name}>{label}</Label>
                    <Input
                      id={name}
                      name={name}
                      value={settings[name]}
                      onChange={updateField}
                      maxLength={maxLength}
                      required
                    />
                  </div>
                ))}
                <ButtonLoading type="submit" loading={saving} text="Save homepage" />
              </div>

              <div className="space-y-3">
                <Label>Hero image</Label>
                {selectedMedia[0]?.url && !isVideoMediaUrl(selectedMedia[0].url) ? (
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl border">
                    <Image src={selectedMedia[0].url} alt="Selected homepage hero" fill unoptimized className="object-cover" />
                  </div>
                ) : selectedMedia[0]?.url ? (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed bg-muted p-5 text-center text-sm text-destructive">
                    This video cannot be used as a hero image. Choose an image or use the default.
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed bg-muted text-sm text-muted-foreground">
                    Using the default storefront image
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => setMediaDialogOpen(true)}>Choose from media</Button>
                  {selectedMedia.length > 0 && (
                    <Button type="button" variant="outline" onClick={() => setSelectedMedia([])}>Use default image</Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Upload new artwork in Media first, then select it here.</p>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
      <MediaModel
        open={mediaDialogOpen}
        setOpen={setMediaDialogOpen}
        selectedMedia={selectedMedia}
        setSelectedMedia={setSelectedMedia}
        isMultiple={false}
        imageOnly
      />
    </div>
  )
}
