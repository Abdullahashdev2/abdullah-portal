# Lip shapes from speech (`apps/shared/lips`)

`lips.js` gives mouth shapes from any voice (`VoiceLips`) or from written Arabic (`TextLips`). All work happens on the device; no sound is sent anywhere.

- `lips-worklet.js`: 16 kHz, mel features, pitch, a tiny network (about 3,300 numbers in `net.js`) and a speech gate. Steady noise (wind, engine, sea, music) keeps the mouth closed.
- Classes: silence, a, i, u, m/b, s/z, sh, f, other consonants.

## Train again

Needs Python with `piper-tts onnx onnxruntime scikit-learn numpy`, and these Piper voices in `$LIPS_DIR/tts/` (all trained on public domain recordings, LibriVox and LJ Speech): `en_US` kristin, john, norman, ljspeech, bryce. The Arabic voice `ar_JO-kareem` is used only for its text-to-phoneme step and for testing. None of its sound is used for training or shipped.

```bash
export LIPS_DIR=/path/to/work
python -I corpus.py kristin john norman ljspeech bryce
node feat.mjs
python -I train.py 48
node pack.mjs
```

Result on an Arabic voice it never heard: open 96% of the speech time, 0–12% on noise alone, delay about 80 ms.
