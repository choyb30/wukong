# Cuts the walking pieces and the fight loop from the Flow Music takes (kept in the project's music/flow folder):
# python3 -I tools/cut-flow-music.py FOLDER_WITH_TAKES
# Deep bass a phone can't play is trimmed, loud and quiet parts are pulled closer together, and every file lands at
# the same loudness, so the numbers in music.js mean the same for all of them. PAD must match `start` there.
import sys,os,subprocess
import numpy as np
SRC=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art','music');R=48000;PAD=.25
LOUD=-22.8                                   # LUFS, the loudness of the old forest track
BPM=134.0;FIRST=1.80;BARS=40                # fight take: speed, first beat, length of the loop
PIECES=[('walk-1','Peach Mountain Run',0,63.6,.1,3.2),('walk-2','Mountain Orchard',0,51,.1,3),('walk-3','Peach Mountain Run',63.12,115,.05,2.5),('walk-4','Mountain Orchard',50.52,115,.05,2.5)]   # name, take, from, to, fade in, fade out; each song is cut in two where its phrase ends
EVEN='highpass=f=70,bass=g=-4:f=110,acompressor=threshold=-20dB:ratio=2.5:attack=40:release=600:knee=6'
def read(take,ch):
 raw=subprocess.run(['ffmpeg','-v','error','-i',os.path.join(SRC,take+'.m4a'),'-af',EVEN,'-f','f32le','-ac',str(ch),'-ar',str(R),'-'],capture_output=True,check=True).stdout
 return np.frombuffer(raw,'<f4').reshape(-1,ch).copy()
def lufs(b):
 e=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ac',str(b.shape[1]),'-ar',str(R),'-i','-','-af','ebur128','-f','null','-'],input=b.astype('<f4').tobytes(),capture_output=True).stderr.decode()
 return float(e[e.rindex('I:')+2:].split()[0])
def write(b,name,rate):
 b=b*10**((LOUD-lufs(b))/20);print(name,'seconds',round(len(b)/R,3),'peak',round(float(abs(b).max()),2))
 subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(b.shape[1]),'-ar',str(R),'-i','-','-c:a','aac','-b:a',rate,'-movflags','+faststart',os.path.join(OUT,name+'.m4a')],input=b.astype('<f4').tobytes(),check=True)
for name,take,a,z,up,down in PIECES:
 b=read(take,2)[int(a*R):int(z*R)];u=int(up*R);d=int(down*R)
 b[:u]*=np.sin(np.linspace(0,np.pi/2,u))[:,None];b[-d:]*=np.cos(np.linspace(0,np.pi/2,d))[:,None]
 write(b,name,'96k')
# The fight loop: exactly BARS bars, its end mixed into its start over .12 s, PAD seconds repeated on both sides.
a=read('Monkey Warrior',1);s=int((FIRST-.03)*R);n=int(round(BARS*240/BPM*R));F=int(.12*R);t=np.linspace(0,np.pi/2,F)[:,None]
b=a[s:s+n].copy();b[:F]=b[:F]*np.sin(t)+a[s+n:s+n+F]*np.cos(t);p=int(PAD*R);print('fight loop seconds',n/R)
write(np.concatenate([b[-p:],b,b[:p]]),'fight','80k')
