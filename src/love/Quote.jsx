import { forwardRef } from 'react'

// Local DOM type stays readable at every viewport size and needs no remote font loader.
const Quote = forwardRef(function Quote(_, ref) {
  return (
    <div ref={ref} className="closing-quote">
      <span>Love has no language,</span>
      <span>yet every language knows how to express it.</span>
    </div>
  )
})

export default Quote
