export const isVideoMediaUrl = (url = '') =>
  /\/video\/upload\//i.test(url) || /\.(mp4|mov|webm|m3u8)(?:[?#]|$)/i.test(url)
