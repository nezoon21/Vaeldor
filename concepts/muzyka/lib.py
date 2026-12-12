import numpy as np,wave,glob,os
SR=44100
def load(p):
    w=wave.open(p); d=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
    pk=np.abs(d).max()+1e-9; i=np.argmax(np.abs(d)>pk*0.04); return d[max(0,i-200):]/pk
def f0(d,lo=28,hi=1600):
    i=np.argmax(np.abs(d)>0.3); seg=d[i+int(.08*SR):i+int(.58*SR)]; n=len(seg)
    S=np.fft.rfft(seg*np.hanning(n),n*2); ac=np.fft.irfft(S*np.conj(S))[:n]
    a,b=int(SR/hi),min(int(SR/lo),n-2); c=ac[a:b]
    peaks=[k for k in range(1,len(c)-1) if c[k]>=c[k-1] and c[k]>c[k+1]]
    best=max(c[k] for k in peaks); k=next(k for k in peaks if c[k]>0.85*best)
    y0,y1,y2=c[k-1],c[k],c[k+1]; k2=k+0.5*(y0-y2)/(y0-2*y1+y2)
    return SR/(a+k2)
def midi(f): return 69+12*np.log2(f/440)
