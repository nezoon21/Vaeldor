import sys; sys.path.insert(0,'.')
from PIL import Image
import numpy as np
import sitting as S, tav_preview as TP
def im(f): return Image.fromarray(f)
HF, D1, D2 = S.frames_for(None), S.frames_for('drunk1'), S.frames_for('drunk2')
dy = int(sys.argv[2]) if len(sys.argv) > 2 else 2
extra = [
 (im(D1[('right','hold')][0]), 76-12, 140+dy-40, 140+dy),
 (im(D2[('left','drink')][3]), 225-12, 126+dy-40, 126+dy),
 (im(HF[('left','sit')][0]), 117-12, 140+dy-40, 140+dy),
 (im(HF[('right','drink')][3]), 184-12, 126+dy-40, 126+dy),
 (im(D1[('down','hold')][0]), 222-12, 170+5-40, 175),
 (im(D2[('down','sit')][0]), 242-12, 170+5-40, 175),
]
print(TP.render(extra, crop=(40,90,280,200), scale=5, out=sys.argv[1], dim=0.0))
