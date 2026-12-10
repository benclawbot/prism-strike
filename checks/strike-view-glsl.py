"""Compile and link the site shaders in Mesa EGL/GLES 3 without a browser."""
from ctypes import *
from pathlib import Path
import re,sys
egl=CDLL("libEGL.so.1"); gl=CDLL("libGLESv2.so.2")
def api(lib,name,result,args):
 f=getattr(lib,name);f.restype=result;f.argtypes=args;return f
I=c_int; P=c_void_p; U=c_uint; S=c_char_p
d=api(egl,'eglGetPlatformDisplay',P,[U,P,P])(0x31DD,None,None)
a,b=I(),I()
assert api(egl,'eglInitialize',U,[P,POINTER(I),POINTER(I)])(d,byref(a),byref(b))
assert api(egl,'eglBindAPI',U,[U])(0x30A0)
c=P(); n=I(); cfg=(I*5)(0x3040,0x0040,0x3033,1,0x3038)
assert api(egl,'eglChooseConfig',U,[P,POINTER(I),POINTER(P),I,POINTER(I)])(d,cfg,byref(c),1,byref(n)) and n.value
ctx=api(egl,'eglCreateContext',P,[P,P,P,POINTER(I)])(d,c,None,(I*3)(0x3098,3,0x3038))
assert ctx and api(egl,'eglMakeCurrent',U,[P,P,P,P])(d,None,None,ctx)
src=(Path(__file__).parent.parent/'dist'/'strike-view.mjs').read_text()
shaders=dict(re.findall(r'const (\w+)=`([\s\S]*?)`;',src))
base='#version 300 es\nprecision highp float;\n'
vp='#define varying out\nin vec3 position;in vec3 normal;in vec2 uv;uniform mat4 modelMatrix,projectionMatrix,viewMatrix;\n'
fp='#define varying in\n#define texture2D texture\nout vec4 frag;\n#define gl_FragColor frag\nuniform vec3 cameraPosition;\nvec4 linearToOutputTexel(vec4 v){return v;}\n'
def compile(kind,source):
 sh=api(gl,'glCreateShader',U,[U])(kind); txt=S(source.encode())
 api(gl,'glShaderSource',None,[U,I,POINTER(S),P])(sh,1,byref(txt),None)
 api(gl,'glCompileShader',None,[U])(sh); ok=I()
 api(gl,'glGetShaderiv',None,[U,U,POINTER(I)])(sh,0x8B81,byref(ok))
 if not ok.value:
  log=create_string_buffer(8192);api(gl,'glGetShaderInfoLog',None,[U,I,P,P])(sh,len(log),None,log)
  raise RuntimeError(log.value.decode())
 return sh
v=compile(0x8B31,base+vp+shaders['seaVert'])
for name in ['seaFrag']:
 body=shaders[name].replace('#include <colorspace_fragment>','gl_FragColor = linearToOutputTexel(gl_FragColor);')
 f=compile(0x8B30,base+fp+body)
 p=api(gl,'glCreateProgram',U,[])()
 for sh in [v,f]:api(gl,'glAttachShader',None,[U,U])(p,sh)
 api(gl,'glLinkProgram',None,[U])(p);ok=I()
 api(gl,'glGetProgramiv',None,[U,U,POINTER(I)])(p,0x8B82,byref(ok))
 if not ok.value:
  log=create_string_buffer(8192);api(gl,'glGetProgramInfoLog',None,[U,I,P,P])(p,len(log),None,log)
  raise RuntimeError(log.value.decode())
 print(name,'compiled and linked')
