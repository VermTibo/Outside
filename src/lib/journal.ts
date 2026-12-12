import { Directory, File, Paths } from 'expo-file-system';
import { pageSize, type JournalEntry } from './journal-types';

function folder(owner: string) {
  return new Directory(Paths.document, 'outside-sky-' + encodeURIComponent(owner));
}

export async function savePhoto(owner: string, entry: JournalEntry) {
  const dir = folder(owner);
  await dir.create({ idempotent: true, intermediates: true });
  const image = new File(dir, entry.time + '.jpg');
  const metadata = new File(dir, entry.time + '.json');
  if (metadata.exists && image.exists) return;
  try {
    await new File(entry.uri).copy(image);
    // Relative filenames survive iOS container path changes.
    await metadata.write(JSON.stringify({ ...entry, uri: undefined }));
  } catch (error) {
    if (image.exists) await image.delete();
    if (metadata.exists) await metadata.delete();
    throw error;
  }
}

export async function readPhotos(owner: string, before: number): Promise<JournalEntry[]> {
  const dir = folder(owner);
  if (!dir.exists) return [];
  const files = dir.list().filter((file): file is File => file instanceof File && /^\d+\.json$/.test(file.name))
    .filter(file => Number(file.name.slice(0, -5)) < before).sort((a, b) => b.name.localeCompare(a.name));
  return Promise.all(files.slice(0, pageSize).map(async file => {
    const time = Number(file.name.slice(0, -5));
    const data = JSON.parse(await file.text());
    return { ...data, time, uri: new File(dir, time + '.jpg').uri };
  }));
}

export async function deletePhoto(owner: string, time: number) {
  for (const extension of ['.jpg', '.json']) {
    const file = new File(folder(owner), time + extension);
    if (file.exists) await file.delete();
  }
}
