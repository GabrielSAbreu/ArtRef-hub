import { cloneElement, isValidElement, useId } from 'react'

function Tooltip({ texto, children }) {
  const tooltipId = useId()
  const child = isValidElement(children)
    ? cloneElement(children, { 'aria-describedby': tooltipId })
    : children

  return (
    <span className="tooltip-wrap">
      {child}
      <span id={tooltipId} className="tooltip-content" role="tooltip">{texto}</span>
    </span>
  )
}

export default Tooltip