import React from 'react'

interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fill?: boolean
  priority?: boolean
  unoptimized?: boolean
}

export const Image: React.FC<ImageProps> = ({ fill, priority, unoptimized, className, style, ...props }) => {
  const fillStyles: React.CSSProperties = fill
    ? { position: 'absolute', height: '100%', width: '100%', inset: 0, objectFit: 'cover' }
    : {}

  return (
    <img
      className={className}
      style={{ ...fillStyles, ...style }}
      {...props}
    />
  )
}

export default Image
