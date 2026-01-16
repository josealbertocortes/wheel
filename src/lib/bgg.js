const API_BASE = "/api/bgg/xmlapi2";

function parseXml(xml) {
  return new DOMParser().parseFromString(xml, "text/xml");
}

export async function bggFindFirstIdByName(name) {
  const url =
    `${API_BASE}/search?type=boardgame,boardgameexpansion&query=` +
    encodeURIComponent(name);

  const res = await fetch(url);
  const xml = await res.text();
  const doc = parseXml(xml);

  const item = doc.querySelector("items > item");
  if (!item) return null;

  return item.getAttribute("id");
}

export async function bggGetImagesById(id) {
  const url = `${API_BASE}/thing?id=` + encodeURIComponent(id);

  const res = await fetch(url);
  const xml = await res.text();
  const doc = parseXml(xml);

  const imageUrl = doc.querySelector("items > item > image")?.textContent?.trim() ?? "";
  const thumbnailUrl =
    doc.querySelector("items > item > thumbnail")?.textContent?.trim() ?? "";

  return { imageUrl, thumbnailUrl };
}

export async function bggAutofillImages(games, { delayMs = 900 } = {}) {
  const out = [...games];

  for (let i = 0; i < out.length; i++) {
    const g = out[i];
    if (g.imageUrl) continue;

    try {
      const id = await bggFindFirstIdByName(g.name);
      if (!id) continue;

      const { imageUrl, thumbnailUrl } = await bggGetImagesById(id);
      if (!imageUrl && !thumbnailUrl) continue;

      out[i] = { ...g, imageUrl, thumbnailUrl };
    } catch {
      // seguimos
    }

    await new Promise((r) => setTimeout(r, delayMs));
  }

  return out;
}
