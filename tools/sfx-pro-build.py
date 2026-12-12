#!/usr/bin/env python3
"""🔊 يبني الأصوات الاحترافية من «Oculus Audio Pack 01» (CC BY 4.0، فريق صوت Oculus/Meta).

الاستخدام:
  GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/facebookincubator/meta-open-sound /path/meta-open-sound
  python3 tools/sfx-pro-build.py /path/meta-open-sound/corpora/oculus-audio-pack/ogg

- الأجواء (LOOP): تتقص لطول مناسب، وآخرها يذوب بأولها (ثانية وحدة) عشان اللفّة ما يطلع فيها «طق»،
  وتنضغط OGG ~64kbps ستيريو.
- الضربات القصيرة: مونو (إلا الموسيقى ستيريو)، وصوتها يتعدّل لمستوى واحد تقريباً.
الشرط: نذكر المصدر (CREDITS.txt بجنب الملفات + صفحة البوابة)."""
import os, subprocess, sys, tempfile
import numpy as np

SRC = sys.argv[1] if len(sys.argv) > 1 else 'oculus-audio-pack/ogg'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'apps/ninja-worlds/sfx/pro')
PORTAL = os.path.join(ROOT, 'assets/sfx')
SR = 44100

# (اسمنا، الملف الأصلي، مدة اللفّة بالثواني أو None، ستيريو؟)
LOOPS = [
    ('amb_rain', 'RAINVege_ForestRain_LOOP_01', 36, True),
    ('amb_cityrain', 'RAIN_CityRain_LOOP_01', 36, True),
    ('amb_city', 'AMBUrbn_CityAmerican_LOOP_01', 40, True),
    ('amb_waves', 'WATRWave_OceanWaves_LOOP_01', 36, True),
    ('amb_lap', 'WATRLap_WaterLapping_LOOP_01', 30, True),
    ('amb_under', 'AMBUndwtr_Underwater_LOOP_01', 30, True),
    ('amb_night', 'AMBForst_Night_LOOP_01', 36, True),
    ('amb_birds', 'WINDVege_LightWindTreesBirds_LOOP_01', 40, False),
    ('amb_drone', 'DSGNDron_DroneCreepy_OS_01', 30, True),
    ('car_lo', 'VEHCar_CarEngineSlow_LOOP_01', None, False),
    ('car_hi', 'VEHCar_CarEngineHigh_LOOP_01', None, False),
]
SHOTS = [
    ('oc_win0', 'MUSCStngr_VictoryOrchestral_OS_01', True), ('oc_win1', 'MUSCStngr_VictoryOrchestral_OS_02', True), ('oc_win2', 'MUSCStngr_VictoryOrchestral_OS_03', True),
    ('oc_lvl0', 'MUSCStngr_LevelUpOrchestral_OS_01', True), ('oc_lvl1', 'MUSCStngr_LevelUpOrchestral_OS_02', True),
    ('oc_loss0', 'MUSCStngr_LossOrchestral_OS_01', True), ('oc_loss1', 'MUSCStngr_LossOrchestral_OS_02', True),
    ('oc_snare', 'MUSCStngr_MarchingSnare_OS_01', True),
    ('oc_whoosh0', 'WHSH_WhooshMedium_OS_01', False), ('oc_whoosh1', 'WHSH_WhooshMedium_OS_02', False), ('oc_whoosh2', 'WHSH_WhooshMedium_OS_03', False),
    ('oc_swoosh0', 'SWSH_Swoosh_OS_01', False), ('oc_swoosh1', 'SWSH_Swoosh_OS_02', False), ('oc_swoosh2', 'SWSH_Swoosh_OS_03', False),
    ('oc_impact0', 'DSGNImpt_ImpactCreepyReverb_OS_01', False), ('oc_impact1', 'DSGNImpt_ImpactCreepyReverb_OS_03', False),
    ('oc_bellup', 'UIMisc_BelltreeUp_OS_01', False),
    ('oc_powerup0', 'UIMisc_Powerup_OS_01', False), ('oc_powerup1', 'UIMisc_Powerup_OS_02', False),
]
PORTAL_FILES = [  # البوابة: المقدمة والأزرار
    ('boot_hit', 'DSGNImpt_ImpactCreepyReverb_OS_03', False), ('boot_sting', 'MUSCStngr_LevelUpOrchestral_OS_02', True),
    ('boot_bells', 'UIMisc_BelltreeUp_OS_01', False), ('whoosh', 'WHSH_WhooshMedium_OS_03', False),
    ('launch_sting', 'MUSCStngr_LevelUpOrchestral_OS_01', True), ('ui_ok', 'UIClick_MagicalConfirm_OS_01', False),
    ('ui_back', 'UIClick_MagicalBack_OS_01', False), ('ui_badge', 'UIMisc_Powerup_OS_02', False),
]


def load(name, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, name + '.ogg'), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, ch).copy()


def save(x, path, q):
    with tempfile.NamedTemporaryFile(suffix='.f32') as t:
        t.write(np.clip(x, -1, 1).astype(np.float32).tobytes()); t.flush()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', t.name, '-c:a', 'libvorbis', '-q:a', str(q), path], check=True)


def soft(x, knee=0.6):
    """محدّد ناعم: اللي تحت الركبة ما يتغيّر، واللي فوقها ينضغط بـtanh لين ١ (قطرات المطر الحادة ما تمنع رفع الصوت)"""
    a = np.abs(x); over = a > knee
    y = x.copy(); y[over] = np.sign(x[over]) * (knee + (1 - knee) * np.tanh((a[over] - knee) / (1 - knee)))
    return y * 0.95


def level(x, rms_db, limit=False):
    for _ in range(4 if limit else 1):  # مع المحدّد: نكرر لين نوصل المستوى المطلوب
        rms = np.sqrt(np.mean(x ** 2)) or 1e-9
        g = 10 ** (rms_db / 20) / rms
        if limit: x = soft(x * g); continue
        peak = np.max(np.abs(x)) * g
        if peak > 0.89: g *= 0.89 / peak  # بدون تشويه
        x = x * g
    return x


def loop(x, secs, xf=1.0):
    n = len(x) if secs is None else min(len(x), int((secs + xf) * SR))
    x = x[:n]; F = int(min(xf, n / SR / 4) * SR)
    k = np.linspace(0, 1, F)[:, None]
    body = x[:n - F].copy()
    body[:F] = body[:F] * np.sqrt(k) + x[n - F:] * np.sqrt(1 - k)  # الذيل يذوب بالبداية (قوة ثابتة)
    return body


def main():
    os.makedirs(GAME, exist_ok=True); os.makedirs(PORTAL, exist_ok=True)
    for nm, src, secs, st in LOOPS:
        x = loop(load(src, 2 if st else 1), secs, 0.25 if nm.startswith('car') else 1.0)
        save(level(x, -20, limit=True), os.path.join(GAME, nm + '.ogg'), 0 if st else 1)
    for nm, src, st in SHOTS:
        save(level(load(src, 2 if st else 1), -17), os.path.join(GAME, nm + '.ogg'), 2)
    for nm, src, st in PORTAL_FILES:
        save(level(load(src, 2 if st else 1), -17), os.path.join(PORTAL, nm + '.ogg'), 2)
    credit = ('Sound effects in this folder: "Oculus Audio Pack 01" by Oculus VR, LLC\n'
              '(https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0\n'
              '(https://creativecommons.org/licenses/by/4.0/). Trimmed, loop-crossfaded, level-matched and re-encoded to OGG.\n')
    for d in (GAME, PORTAL):
        open(os.path.join(d, 'CREDITS.txt'), 'w').write(credit)
    tot = sum(os.path.getsize(os.path.join(d, f)) for d in (GAME, PORTAL) for f in os.listdir(d))
    print('✅ %d ملف · %.1f ميغا' % (len(LOOPS) + len(SHOTS) + len(PORTAL_FILES), tot / 1e6))


if __name__ == '__main__':
    main()
