"""Simple matched-frame ROI metrics. Does not substitute for art judgement."""
import numpy as np
from PIL import Image
def region(path,box):
    x,y,x1,y1=box
    return np.asarray(Image.open(path).convert('RGB'),dtype=np.float32)[y:y1,x:x1]
def summarize(rgb):
    l=rgb@np.array([.2126,.7152,.0722])
    dx=np.diff(l,axis=1);dy=np.diff(l,axis=0)
    if l.size<16:raise ValueError('ROI too small')
    # Local two-axis edge magnitude: detects actual sharpness, not just color.
    return {'meanLuma':float(l.mean()),'lumaStd':float(l.std()),'meanAbsGradient':float((np.abs(dx).mean()+np.abs(dy).mean())/2),'meanChroma':float((rgb.max(axis=2)-rgb.min(axis=2)).mean())}
def compare(a,b,box):
    x,y=region(a,box),region(b,box)
    if x.shape!=y.shape:raise ValueError('unmatched capture dimensions')
    m,n=summarize(x),summarize(y)
    return {'baseline':m,'candidate':n,'gradientRatio':n['meanAbsGradient']/max(.001,m['meanAbsGradient']),'lumaDelta':n['meanLuma']-m['meanLuma'],'rgbMeanAbsDelta':float(np.abs(x-y).mean())}
