from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'.tmp-slide-tools'))
from pptx import Presentation
from pptx.util import Pt
from pptx.dml.color import RGBColor
from lxml import etree
from zipfile import ZipFile

out=Path(__file__).resolve().parent
source=Path(r'C:\Users\acer\Downloads\StudentAI-Final.pptx')
prs=Presentation(source)
original_development=[etree.tostring(s._element) for s in list(prs.slides)[:11]]
original_closing=etree.tostring(prs.slides[-1]._element)
keep=list(range(11))+[12,15,17,19,20,21,22,24]+[27]
for i in reversed(range(len(prs.slides))):
    if i not in keep:
        sid=prs.slides._sldIdLst[i];prs.part.drop_rel(sid.rId);prs.slides._sldIdLst.remove(sid)

def replace(sl,old,new):
    match=[s for s in sl.shapes if s.has_text_frame and s.text==old]
    assert len(match)==1,old
    frame=match[0].text_frame
    p=frame.paragraphs[0]
    if p.runs:
        p.runs[0].text=new
        for r in list(p.runs)[1:]:p._p.remove(r._r)
    else:p.text=new
    for extra in list(frame.paragraphs)[1:]:frame._txBody.remove(extra._p)

def footer(sl,value):
    for s in sl.shapes:
        if s.has_text_frame and s.left>Pt(870) and s.top>Pt(500) and s.text.strip().isdigit():
            s.text_frame.paragraphs[0].runs[0].text=value

def caption(sl,txt):
    sh=sl.shapes.add_textbox(Pt(48),Pt(470),Pt(864),Pt(29));tf=sh.text_frame
    tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=0
    p=tf.paragraphs[0];p.text=txt;p.font.name='Segoe UI';p.font.size=Pt(14);p.font.color.rgb=RGBColor.from_string('60717B')

scripts=[
('Docker & Kubernetes', 'Docker packages and runs our application. Kubernetes manages the running instances, replaces missing Pods and supports configured autoscaling.'),
('Application to StudentAI', 'Compose runs the full application: web, Prediction and MongoDB. Our local Kubernetes demo focuses on the gateway and Prediction, with KEDA and HPA for scaling.'),
('Scenario 1: automatic recovery', 'If the only Prediction Pod disappears, users may temporarily lose access to predictions. Kubernetes maintains one desired replica, so it creates a replacement. During the demo, watch a different Pod name become Ready without manually creating it.'),
('Scenario 2: controlled request burst', 'We send ten virtual requests close together. Each Prediction instance is deliberately limited to two concurrent requests and a ten-second delay. These are demonstration settings, not real production capacity.'),
('Case 1: direct Prediction', 'Requests go directly to one Docker container. When both slots are occupied, additional requests receive 429. The exact number of successes depends on arrival timing.'),
('Case 2: gateway with fixed capacity', 'The gateway waits and retries explicit busy responses. More requests can finish, but later requests wait because there is still only one Prediction instance.'),
('Case 3: gateway with Kubernetes', 'The gateway reports unfinished work. KEDA supplies that metric to HPA, which adjusts Prediction replicas. Ten unfinished requests suggest five Pods at two per Pod, but sampling and startup take time. The configured range is one to ten Pods.'),
('Compare the outcomes', 'Direct requests can be rejected. The gateway lets busy requests wait. Autoscaling can reduce that waiting by adding ready workers. Compare actual completion times and Pod counts; do not expect an exact result every run.')]

for n,(title,note) in enumerate(scripts):
    sl=prs.slides[11+n];footer(sl,f'{12+n:02}');sl.notes_slide.notes_text_frame.text=note

recovery=prs.slides[13]
replace(recovery,'SCENARIO 1 / SOLUTION FLOW','SCENARIO 1 / PROBLEM → SOLUTION')
replace(recovery,'Keep one desired replica. A new Pod replaces the missing one.',
        'Problem: no ready Pod means failed predictions. Solution: restore the desired replica count.')
caption(recovery,'Demo: remove the current Pod → observe a new Pod become Ready. A brief outage remains possible.')
auto=prs.slides[17]
replace(auto,'Illustration: five Pods × two slots','Illustration: 10 unfinished requests ÷ 2 = 5 Pods')
# Keep the label readable in its existing bounds.
for sh in auto.shapes:
    if sh.has_text_frame and sh.text.startswith('Illustration: 10 unfinished'):
        sh.width=Pt(300)
        for r in sh.text_frame.paragraphs[0].runs:r.font.size=Pt(10)
replace(auto,'SOLUTION: gateway waiting + metric-based scaling of Prediction Pods.',
        'SOLUTION: gateway waiting + scaling to 1–10 Pods. New Pods take time to become ready.')

file=out/'StudentAI-Operations-8-Slides.pptx';prs.save(file)
check=Presentation(file)
assert len(check.slides)==20
assert [etree.tostring(s._element) for s in list(check.slides)[:11]]==original_development
assert etree.tostring(check.slides[-1]._element)==original_closing
with ZipFile(file) as z:assert z.testzip() is None
with (out/'Operations-8-Slides-Script.txt').open('w',encoding='utf-8') as f:
    for i,(title,note) in enumerate(scripts,12):f.write(f'SLIDE {i} — {title}\n{note}\n\n')
print('Validated: 20 total slides = 11 original development + 8 Operations + original closing.')
print('Original development and closing slide XML preserved exactly.')
