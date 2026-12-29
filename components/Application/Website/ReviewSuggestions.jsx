'use client'

const suggestions = [
  'I really liked this item.',
  'The quality feels great.',
  'The fit is comfortable.',
  'I love the style and design.',
  'Happy with this purchase.',
]

export default function ReviewSuggestions({ value = '', onSelect }) {
  return (
    <div className="mt-2">
      <p className="mb-2 text-xs font-medium text-[#827773]">Quick suggestions — tap to use</p>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            aria-pressed={value === suggestion}
            onClick={() => onSelect(suggestion)}
            className={`rounded-full border px-3 py-1.5 text-xs transition ${value === suggestion ? 'border-[#a75e70] bg-[#f8eeeb] text-[#925767]' : 'border-[#e8d9d4] bg-white text-[#655b57] hover:border-[#c9949d] hover:bg-[#fff8f6]'}`}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  )
}
