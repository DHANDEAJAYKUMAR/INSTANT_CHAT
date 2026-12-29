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

// Puts a photo in the clipboard. Browsers accept only PNG there, so first draw the photo on a canvas.
export const copyPhoto = (link) => navigator.clipboard.write([new ClipboardItem({ 'image/png': readAsPng(link) })])

const readAsPng = async (link) => {
  // The photo is on another website (Cloudinary). "reload" asks for it again, with permission to use it on a canvas.
  const answer = await fetch(link, { cache: 'reload' })
  const picture = await createImageBitmap(await answer.blob())

  const canvas = document.createElement('canvas')
  canvas.width = picture.width
  canvas.height = picture.height
  canvas.getContext('2d').drawImage(picture, 0, 0)

  return new Promise((done) => canvas.toBlob(done, 'image/png'))
}
