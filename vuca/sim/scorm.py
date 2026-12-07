#!/usr/bin/env python3
"""Package the live simulation as a SCORM 1.2 zip for an LMS.

Run after vuca/sim/build.py. Writes vuca/sim/dist/vuca-sim-scorm12.zip (and a
copy in docs/vuca/downloads/ so the site serves it) with
index.html, assets/ and imsmanifest.xml. The page finds the LMS API itself
(SCORM 2004 API_1484_11 first, then SCORM 1.2 API) and reports:
  status   passed when the outcome is not a quality hold and the score is 70+
  score    raw 0 to 100 (min 0, max 100)
  interactions  one per response: stabilize, explore, simplify, test, non-negotiables (0 to 20)
  session time, then commit and finish.
Run: python3 vuca/sim/scorm.py
"""
import os, shutil, zipfile
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'dist', 'vuca-sim-scorm12.zip')
TITLE = 'VUCA for Team Leaders: Second shift, line 3 (live simulation)'
IDENT = 'entegris-vuca-sim-line3'
MASTERY = 70

def files():
    out = ['index.html']
    for root, _, names in os.walk(os.path.join(HERE, 'assets')):
        for n in sorted(names):
            out.append(os.path.relpath(os.path.join(root, n), HERE).replace(os.sep, '/'))
    return out

def manifest(fs):
    file_tags = '\n'.join(f'      <file href="{escape(f)}"/>' for f in fs)
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="{IDENT}" version="1.0"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.imsglobal.org/xsd/imsmd_rootv1p2p1 imsmd_rootv1p2p1.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="org1">
    <organization identifier="org1">
      <title>{escape(TITLE)}</title>
      <item identifier="item1" identifierref="res1" isvisible="true">
        <title>{escape(TITLE)}</title>
        <adlcp:masteryscore>{MASTERY}</adlcp:masteryscore>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res1" type="webcontent" adlcp:scormtype="sco" href="index.html">
{file_tags}
    </resource>
  </resources>
</manifest>
'''

def build():
    fs = files()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('imsmanifest.xml', manifest(fs))
        for f in fs:
            z.write(os.path.join(HERE, f), f)
    print(f'scorm: {os.path.relpath(OUT, os.path.dirname(os.path.dirname(HERE)))} ({os.path.getsize(OUT) // 1024} KB, {len(fs)} files)')
    pub = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'docs', 'vuca', 'downloads')
    os.makedirs(pub, exist_ok=True)
    shutil.copy2(OUT, pub)
    print('scorm: copied to docs/vuca/downloads/ for download from the site')

if __name__ == '__main__':
    build()
