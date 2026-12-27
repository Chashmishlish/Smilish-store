'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

const makeKey = (value) => value
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')

const ProductOptionsBuilder = ({ value = [], onChange }) => {
  const [newLabel, setNewLabel] = useState('')

  const updateGroup = (index, updates) => {
    onChange(value.map((group, groupIndex) => groupIndex === index
      ? { ...group, ...updates }
      : group))
  }

  const addGroup = () => {
    const label = newLabel.trim()
    const key = makeKey(label)
    if (!label || !key || value.some((group) => group.key === key)) return
    onChange([...value, { key, label, values: [] }])
    setNewLabel('')
  }

  return (
    <div className="space-y-4 rounded border p-4">
      <div>
        <p className="font-medium">Product options</p>
        <p className="text-sm text-muted-foreground">Add option groups and enter their available values separated by commas.</p>
      </div>
      {value.map((group, index) => (
        <div key={group.key} className="grid gap-3 rounded border p-3 md:grid-cols-[1fr_2fr_auto]">
          <Input
            aria-label="Option name"
            value={group.label}
            onChange={(event) => updateGroup(index, { label: event.target.value })}
          />
          <Input
            aria-label={`${group.label} values`}
            value={group.values.join(', ')}
            placeholder="Enter values separated by commas"
            onChange={(event) => updateGroup(index, {
              values: event.target.value.split(',').map((item) => item.trim()).filter(Boolean),
            })}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange(value.filter((_, groupIndex) => groupIndex !== index))}
          >
            Remove
          </Button>
        </div>
      ))}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={newLabel}
          onChange={(event) => setNewLabel(event.target.value)}
          placeholder="Option name (e.g. Color, Fabric length, Package)"
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addGroup()
            }
          }}
        />
        <Button type="button" onClick={addGroup}>Add option</Button>
      </div>
    </div>
  )
}

export default ProductOptionsBuilder
