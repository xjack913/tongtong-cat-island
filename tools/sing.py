"""Offline score. Run from the directory containing Kokoro ONNX, config and voices."""
import numpy as np, onnxruntime as ort, parselmouth as pm, json, subprocess, imageio_ffmpeg, pathlib
from parselmouth.praat import call
from scipy import signal
from functools import lru_cache

rate=24000
dest=pathlib.Path(__file__).resolve().parents[1]/'choir'
session=ort.InferenceSession('model_quantized.onnx',providers=['CPUExecutionProvider'])
vocab=json.load(open('config.json',encoding='utf8'))['vocab']
def hz(note): return 440*2**((note-69)/12)
@lru_cache(None)
def sample(voice,ipa):
    ids=[vocab[c] for c in ipa+'.']
    style=np.fromfile(voice+'.bin',dtype='f').reshape(-1,256)[len(ids)]
    a=session.run(None,dict(input_ids=np.array([[0,*ids,0]],np.int64),style=style[None],speed=np.array([.85 if voice.startswith('zf_') else 1.04],'f')))[0].flatten()
    active=np.where(abs(a)>max(abs(a))*.028)[0]
    a=a[max(0,active[0]-600):active[-1]+500].astype(float)
    return a

def sing(voice,ipa,note,dur,i):
    a=sample(voice,ipa)
    s=pm.Sound(a,rate)
    m=call(s,'To Manipulation',.005,95,500)
    p=call(m,'Extract pitch tier')
    call(p,'Remove points between',0,s.duration)
    # Lock the vowel to the score. Ease into the note with a small scoop and vibrato.
    for t in np.arange(0,s.duration,.01):
        f=t/s.duration
        rise=-.7*np.exp(-f*16)-.32*f**8
        wiggle=.13*np.sin(32*dur*f+i)*min(1,3*f)
        call(p,'Add point',t,hz(note+rise+wiggle))
    call([p,m],'Replace pitch tier')
    d=call(m,'Extract duration tier')
    ratio=dur/s.duration
    for f,g in [(0,.88),(.18,.88),(.27,(ratio-.88*.4)/.60),(.8,(ratio-.88*.4)/.60),(.91,.88),(1,.88)]:
        call(d,'Add point',f*s.duration,max(.21,g))
    call([d,m],'Replace duration tier')
    a=call(m,'Get resynthesis (overlap-add)').values[0,:int(rate*dur)]
    return np.tanh(a*.17/(np.mean(a*a)**.5+1e-5))
def time(dur):return np.arange(int(rate*dur))/rate
def pluck(note,dur,bright=1):
    t=time(dur)
    x=2*np.pi*t*hz(note)
    return (np.sin(x)+.38*np.sin(x*2.001)*np.exp(-4*t)+bright*.24*np.sin(x*3.99)*np.exp(-6*t))*np.exp(-3*t)
beat=.60
lines=[[60,60,62,60,65,64],[60,60,62,60,67,65],[60,60,72,69,65,64,62],[70,70,69,65,67,65]]
for en in [False, True]:
    song=time(19.8)*0
    def add(a,at,gain):
        j=int(at*rate)
        t=time(len(a)/rate+1)[:len(a)]
        a=a*np.minimum(1,t*170)*np.minimum(1,t[::-1]*30)
        song[j:j+len(a)]+=gain*a[:len(song)-j]
    for j,root in enumerate([53,60,53,60,60,53,53,58,60,53]):
        chord={53:[57,60,65],60:[55,58,64],58:[53,62,65]}[root]
        at=(j*3-1)*beat
        if j==0:at=0
        add(pluck(root-12,1.5),at,.115)
        for k in [1,2]:
            for l,n in enumerate(chord):
                add(pluck(n+12,1),at+beat*k+.018*l,.034)
        for k in range(3):
            t=time(.13)
            a=np.random.default_rng(j*3+k).normal(size=len(t))
            add(np.diff(a)*np.exp(-40*t[1:]),at+beat*k,.009)
    for j,n in enumerate([65,69,72,77,76,72,67,65]):
        add(pluck(n+12,.95),j*.42,.065)
    for j,line in enumerate(lines):
        words=('hˈæ pˈiː bˈɜɹθ dˈA '+('dˈɪɹ kˈɪ tˈiː' if j==2 else 'tˈuː jˈuː') if en else
               'ꭧu↘ ni↓ ʂə→ŋ ɻɨ↘ kʰwai↘ lɤ↘'+(' mjau→' if j==2 else '')).split()
        starts=[0,.61,1,2,3,4,5]
        voices=['af_heart','af_bella'] if en else ['zf_xiaobei','zf_xiaoxiao']
        for i,n in enumerate(line):
            at=(6+6*j+starts[i])*beat
            dur=(starts[i+1]-starts[i] if i<len(line)-1 else 6-starts[i]) * beat
            add(pluck(n+12,.8),at,.046)
            for k,(detune,gain) in enumerate([(0,.56),(.10,.245),(-.11,.16)]):
                add(sing(voices[k%2],words[i],n+detune,dur*(.97 if words[i]=="ni↓" else 1.048),k+j),at+k*.015,gain)
            # The other side of the choir comes in on a lower harmony.
            if j and i>=2:
                harmony = [[0]*6,[0,0,59,57,64,60],[0,0,69,65,60,60,58],[0,0,65,60,64,60]]
                add(sing(voices[1],words[i],harmony[j][i],dur,4),at+.04,.21)
        if j in [0,1,3]:
            add(sing('zf_xiaoxiao','mjau→',72-j,.45,2),(j+1)*3.6+3.19,.22)
    for j,n in enumerate([65,69,72,77]):
        add(pluck(n+12,1.12),18+j*.145,.09)
    for k in [.046,.083,.139,.211]:
        song[round(rate*k):]+=song[:-round(rate*k)]*.099
    song=signal.sosfilt(signal.butter(2,100,fs=rate,btype='high',output='sos'),song)
    song=np.tanh(song*1.72)*.95
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-b:a','96k',str(dest/('en.mp3' if en else 'zh.mp3'))],input=song.astype('f').tobytes(),check=True)
