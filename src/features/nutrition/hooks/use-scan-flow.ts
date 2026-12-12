import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';

import { ocrAvailable, recognizeText } from '../../../../modules/label-ocr';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Box, Photo, ScanRow, ScanStep } from '@/features/nutrition/types/scan';
import { buildAliasIndex } from '@/features/nutrition/utils/parse/aliases';
import { parseText } from '@/features/nutrition/utils/parse/parse-text';
import { groupRows, scanWarnings } from '@/features/nutrition/utils/scan/group-lines';
import { cropPhoto, discardPhotos, normalizePhoto, rotatePhoto } from '@/features/nutrition/utils/scan/photo-files';

const FULL: Box = { x: 0, y: 0, width: 1, height: 1 };

/** The whole Scan label flow: capture, adjust, read on the device, review. Photos live only in the app cache. */
export function useScanFlow(profileID: string) {
  const [step, setStep] = useState<ScanStep>('tips');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [crop, setCrop] = useState<Box>(FULL);
  const [read, setRead] = useState<Photo | null>(null);
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const files = useRef<string[]>([]);
  const [index] = useState(() => {
    const st = useNutritionStore.getState();
    return buildAliasIndex(
      st.customMicros.filter((c) => c.profileID === profileID),
      st.pasteAliases?.[profileID] ?? {},
    );
  });

  const track = (p: Photo) => {
    files.current.push(p.uri);
    return p;
  };

  const discard = () => {
    discardPhotos(files.current);
    files.current = [];
  };
  useEffect(() => discard, []);

  const text = rows.map((r) => r.text).join('\n');
  const parsed = parseText(text, index);
  const warnings = step === 'review' ? scanWarnings(rows, parsed) : [];

  const take = async (from: 'camera' | 'gallery') => {
    setError(null);
    if (!ocrAvailable) {
      setError('Reading photos needs the newest app build. Paste the label text instead for now.');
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
      setRead(area);
      setRows(groupRows(result.lines));
      setHighlight(null);
      setStep('review');
    } catch {
      setError('The text on this photo could not be read. Try cropping closer, or retake it.');
      setStep('adjust');
    }
  };

  const editRow = (id: string, value: string) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, text: value } : r)));

  const retake = () => {
    discard();
    setPhoto(null);
    setRead(null);
    setRows([]);
    setCrop(FULL);
    setStep('tips');
  };

  /** One step back inside the flow. Returns false when already at the start. */
  const back = (): boolean => {
    if (step === 'review') {
      setStep('adjust');
      return true;
    }
    if (step === 'adjust') {
      retake();
      return true;
    }
    return false;
  };

  return { step, photo, crop, setCrop, read, rows, text, parsed, warnings, error, busy, highlight, setHighlight, take, rotate, readArea, readAll: () => readArea(FULL), editRow, retake, back, discard };
}
