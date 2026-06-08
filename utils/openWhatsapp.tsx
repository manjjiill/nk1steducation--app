export function normalizeWhatsappUrl(url: string) {
  const trimmedUrl = url.trim();

  if (trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://")) {
    return trimmedUrl;
  }

  if (trimmedUrl.startsWith("chat.whatsapp.com")) {
    return `https://${trimmedUrl}`;
  }

  if (trimmedUrl.startsWith("wa.me")) {
    return `https://${trimmedUrl}`;
  }

  return trimmedUrl;
}
