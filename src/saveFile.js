// Software mein seedha download; Claude preview page mein "downloads" permission se
export async function saveBlob(blob, filename) {
  try {
    const d = await window.claude?.use?.('downloads')
    if (d) { await d.save({ filename, data: blob }); return }
  } catch (e) { if (e?.code === 'declined') return }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}
