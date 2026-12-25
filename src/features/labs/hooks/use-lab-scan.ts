import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';

import { ocrAvailable, recognizeText, type OcrLine } from '../../../../modules/label-ocr';
import type { Box, Photo } from '@/features/nutrition/types/scan';
import { cropPhoto, discardPhotos, normalizePhoto, rotatePhoto } from '@/features/nutrition/utils/scan/photo-files';

const FULL: Box = { x: 0, y: 0, width: 1, height: 1 };

export type LabScanStep = 'tips' | 'adjust' | 'reading' | 'done';

/** Joins OCR pieces that share a printed line, top to bottom, each line left to right. */
function linesToText(lines: OcrLine[]): string {
  const sorted = lines.filter((l) => l.text.trim() !== '').sort((a, b) => a.y + a.height / 2 - (b.y + b.height / 2));
  const groups: OcrLine[][] = [];
  for (const l of sorted) {
    const last = groups[groups.length - 1];
    const lastCenter = last ? last.reduce((s, x) => s + x.y + x.height / 2, 0) / last.length : 0;
    const lastHeight = last ? last.reduce((s, x) => s + x.height, 0) / last.length : 0;
    const fits = last !== undefined && Math.abs(lastCenter - (l.y + l.height / 2)) < Math.min(lastHeight, l.height) * 0.5;
    if (!fits) {
      groups.push([l]);
      continue;
    }
    last.push(l);
  }
  return groups
    .map((g) =>
      [...g]
        .sort((a, b) => a.x - b.x)
        .map((l) => l.text.trim())
        .join(' '),
    )
    .join('\n');
}

/** Scan a printed lab report: capture, adjust, read on the device, then hand the text to the import review. Photos live only in the app cache. */
export function useLabScan(onText: (text: string) => void) {
  const [step, setStep] = useState<LabScanStep>('tips');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [crop, setCrop] = useState<Box>(FULL);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const files = useRef<string[]>([]);

  const track = (p: Photo) => {
    files.current.push(p.uri);
    return p;
  };

  const discard = () => {
    discardPhotos(files.current);
    files.current = [];
  };
  useEffect(() => discard, []);

  const take = async (from: 'camera' | 'gallery') => {
    setError(null);
    if (!ocrAvailable) {
      setError('Reading photos needs the newest app build. Paste the report text instead for now.');
      return;
    }
    if (from === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setError('Camera access is off for Vital Baselines. Turn it on in the phone’s Settings, or choose a photo from the gallery.');
        return;
      }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, allowsEditing: false };
    const res = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const asset = res.canceled ? undefined : res.assets[0];
    if (!asset) return;
    files.current.push(asset.uri);
    setBusy(true);
    try {
      const p = track(await normalizePhoto(asset.uri, asset.width, asset.height));
      setPhoto(p);
      setCrop(FULL);
      setStep('adjust');
    } catch {
      setError('That photo could not be opened. Try another one.');
    } finally {
      setBusy(false);
    }
  };

  const rotate = async (degrees: 90 | -90) => {
    if (!photo || busy) return;
    setBusy(true);
    try {
      setPhoto(track(await rotatePhoto(photo, degrees)));
      setCrop(FULL);
    } finally {
      setBusy(false);
    }
  };

  const readArea = async (box: Box = crop) => {
    if (!photo) return;
    setError(null);
    setStep('reading');
    try {
      const area = track(await cropPhoto(photo, box));
      const result = await recognizeText(area.uri);
      setText(linesToText(result.lines));
      setStep('done');
    } catch {
      setError('The text on this photo could not be read. Try cropping closer, or retake it.');
      setStep('adjust');
    }
  };

  const retake = () => {
    discard();
    setPhoto(null);
    setText('');
    setCrop(FULL);
    setStep('tips');
  };

  /** One step back inside the flow. Returns false when already at the start. */
  const back = (): boolean => {
    if (step === 'done') {
      setStep('adjust');
      return true;
    }
    if (step === 'adjust') {
      retake();
      return true;
    }
    return false;
  };

  const useText = () => {
    const t = text.trim();
    discard();
    onText(t);
  };

  return { step, photo, crop, setCrop, text, setText, error, busy, take, rotate, readArea, readAll: () => readArea(FULL), retake, back, discard, useText };
}
