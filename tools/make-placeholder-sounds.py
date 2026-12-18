"""Writes short placeholder sounds into content/sounds (M5 replaces them with real ones)."""
import json, math, os, random, struct, sys, wave

RATE = 22050
out = sys.argv[1]
random.seed(7)

def write(name, samples, meta):
    path = os.path.join(out, f'{name}.wav')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, s)) * 30000)) for s in samples))
    with open(os.path.join(out, f'{name}.json'), 'w') as f:
        json.dump({'file': f'{name}.wav', **meta}, f, indent=2)
        f.write('\n')

def tone(freqs, secs, decay=3.0, vol=0.5):
    n = int(RATE * secs)
    return [vol * math.exp(-decay * i / RATE) * sum(math.sin(2 * math.pi * f * i / RATE) for f in freqs) / len(freqs) for i in range(n)]

def noise(secs, vol=0.4, swell=False):
    n = int(RATE * secs); s = []; last = 0.0
    for i in range(n):
        last = 0.97 * last + 0.03 * random.uniform(-1, 1)
        env = math.sin(math.pi * i / n) if swell else 1.0
        s.append(vol * 6 * last * env)
    return s

fx = {'positional': False}
write('bell_toll', tone([220, 440, 554], 3.0, 1.0), fx)
write('bell_clunk', tone([90, 130], 0.5, 10.0), {'positional': True, 'range': 40})
write('wake_chime', tone([523, 659, 784], 1.5, 2.0), fx)
write('memory_chime', tone([880, 1318], 1.0, 3.0, 0.4), fx)
write('warning_chime', tone([392, 370], 1.5, 2.0), fx)
write('flood_roar', noise(4.0, 0.6, True), fx)
write('water_rise', noise(3.0, 0.3, True), {'positional': False, 'channel': 'ambient'})
write('mended_sting', tone([392, 494, 587, 784], 2.0, 1.5), fx)
write('splash', [a + b for a, b in zip(noise(0.8, 0.7, True), tone([180], 0.8, 6.0, 0.3))], {'positional': True, 'range': 20})
