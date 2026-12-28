// Phone photos are often 5 to 10 MB. This makes a small copy in the browser (about 200 KB)
// and returns it as text (data URL), because the server receives photos inside JSON.
export const readPhoto = async (file, maxSide = 1280) => {
  let picture
  try {
    picture = await createImageBitmap(file)
  } catch {
    throw new Error('This file could not be opened. Please choose a JPG or PNG photo.')
  }

  const scale = Math.min(1, maxSide / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)

  const context = canvas.getContext('2d')
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)

  return canvas.toDataURL('image/jpeg', 0.82)
}
