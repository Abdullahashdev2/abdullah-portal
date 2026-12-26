import subprocess, sys
# mean abs diff between consecutive frames, including the loop point (last -> first), at 480x270 gray
f = sys.argv[1]
raw = subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','scale=480:270,format=gray','-f','rawvideo','-'],capture_output=True).stdout
n = 480*270; fr = [raw[i:i+n] for i in range(0, len(raw), n)]
def d(a,b): return sum(abs(x-y) for x,y in zip(a[::7],b[::7]))/len(a[::7])
ds = [d(fr[i],fr[i+1]) for i in range(0,len(fr)-1,8)]
seam = d(fr[-1], fr[0])
print(f.split('/')[-1], 'frames', len(fr), 'typical %.2f max %.2f' % (sorted(ds)[len(ds)//2], max(ds)), 'SEAM %.2f' % seam, 'OK' if seam <= max(ds)*1.3+0.3 else 'JUMP')
