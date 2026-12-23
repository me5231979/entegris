"""face.py: per-frame face track of a video with MediaPipe FaceLandmarker.
track(path) -> list of per-frame dicts or None: {box:(x0,y0,x1,y1) rel, mouth: inner-lip opening / face height, cx, cy}"""
import cv2, numpy as np, mediapipe as mp
from mediapipe.tasks import python as mpy
from mediapipe.tasks.python import vision
M='/tmp/claude-0/s/718621499400/scratchpad/arif/model/face_landmarker.task'
def landmarker(n=3):
    return vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=mpy.BaseOptions(model_asset_path=M),num_faces=n,min_face_detection_confidence=0.4))
def faces(lm, frame_bgr):
    img=mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(frame_bgr,cv2.COLOR_BGR2RGB))
    r=lm.detect(img); out=[]
    for f in r.face_landmarks:
        xs=[p.x for p in f]; ys=[p.y for p in f]
        h=max(ys)-min(ys)
        out.append({'box':(min(xs),min(ys),max(xs),max(ys)),'h':h,'cx':(min(xs)+max(xs))/2,'cy':(min(ys)+max(ys))/2,
                    'mouth':abs(f[14].y-f[13].y)/max(h,1e-6),'lips':(f[13].x,(f[13].y+f[14].y)/2)})
    return out
def track(path, every=1):
    lm=landmarker(); cap=cv2.VideoCapture(path); fps=cap.get(cv2.CAP_PROP_FPS); out=[]; i=0
    while True:
        ok,fr=cap.read()
        if not ok: break
        if i%every==0:
            fs=faces(lm,fr); big=max(fs,key=lambda f:f['h']) if fs else None
            out.append(big)
        i+=1
    return fps,out
