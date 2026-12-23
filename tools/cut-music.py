# Turns a recording into a loop with no gap: python3 -I tools/cut-music.py IN.mp3 OUT.m4a START END FADE GAIN_DB
# The end is mixed into the start over FADE seconds. PAD seconds are repeated on both sides, because m4a adds
# a little silence; music.js loops between the pads (START there must match PAD).
import sys,subprocess
import numpy as np
src,out=sys.argv[1:3];start,end,fade,gain=map(float,sys.argv[3:7]);R=48000;PAD=.25
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-f','f32le','-ac','2','-ar',str(R),'-'],capture_output=True,check=True).stdout
a=np.frombuffer(raw,'<f4').reshape(-1,2)[int(start*R):int(end*R)]*10**(gain/20);F=int(fade*R);n=len(a)-F
t=(np.linspace(0,np.pi/2,F))[:,None];b=a[:n].copy();b[:F]=a[:F]*np.sin(t)+a[n:]*np.cos(t)
p=int(PAD*R);b=np.concatenate([b[-p:],b,b[:p]]);print('loop seconds',n/R,'peak',round(float(abs(b).max()),3))
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(R),'-i','-','-c:a','aac','-b:a','128k','-movflags','+faststart',out],input=b.astype('<f4').tobytes(),check=True)
