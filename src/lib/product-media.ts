import s24 from '@/assets/galaxy-s24.asset.json';
import a55 from '@/assets/galaxy-a55.asset.json';
import redmi from '@/assets/redmi-note13.asset.json';
import iphone from '@/assets/iphone15.asset.json';
import poco from '@/assets/poco-x6.asset.json';

export function productImage(p: { name: string; image_url: string | null }): string | null {
  if (p.image_url) return p.image_url;
  if (p.name.includes('S24')) return s24.url;
  if (p.name.includes('A55')) return a55.url;
  if (p.name.includes('Note 13')) return redmi.url;
  if (p.name.includes('iPhone')) return iphone.url;
  if (p.name.includes('Poco')) return poco.url;
  return null;
}
