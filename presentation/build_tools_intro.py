"""Standalone tool-introduction slide using reusable deck drawing helpers."""
from pathlib import Path
engine=Path(__file__).with_name('redesign_slides.py').read_text(encoding='utf-8-sig')
exec(engine.split("new('Chungbuk National University'")[0])
new('Operations / The tools','Docker & Kubernetes','',
    'Docker packages our application and its dependencies into images and runs them as containers. Kubernetes manages running instances: it restores missing Pods and, with KEDA and HPA configured, adjusts Prediction capacity to demand. Docker packages the service; Kubernetes coordinates its operation. Icon artwork: Simple Icons, https://github.com/simple-icons/simple-icons (docker.svg and kubernetes.svg).')
t(48,127,864,45,'Two complementary tools for running StudentAI.',20,GRAY)
line(480,198,480,454,'D6DEDD',1)
for name,color,x in [('docker','2496ED',157),('kubernetes','326CE5',637)]:
    svg=(O/'assets'/f'{name}.svg').read_text(encoding='utf-8').replace('<svg ',f'<svg fill="#{color}" ',1)
    doc=f.open(stream=svg.encode(),filetype='svg');v=f.open('pdf',doc.convert_to_pdf())
    p.show_pdf_page(f.Rect(x,182,x+166,348),v,0)
    pix=v[0].get_pixmap(matrix=f.Matrix(24,24),alpha=True)
    sl.shapes.add_picture(io.BytesIO(pix.tobytes('png')),Pt(x),Pt(182),width=Pt(166),height=Pt(166))
t(167,353,260,48,'Docker',30,NAVY,True)
t(624,353,290,48,'Kubernetes',30,NAVY,True)
t(96,410,340,37,'Package & run containers',21,TEAL,True)
t(562,410,360,37,'Manage, recover & scale',21,TEAL,True)
t(96,451,340,36,'A consistent application environment.',16,GRAY)
t(562,451,360,36,'Coordinate running application instances.',16,GRAY)
pdf.save(O/'Docker-Kubernetes-Introduction.pdf',garbage=4,deflate=True)
ppt.save(O/'Docker-Kubernetes-Introduction.pptx')
p.get_pixmap(matrix=f.Matrix(2,2)).save(O/'Docker-Kubernetes-Introduction.png')
assert len(pdf)==len(ppt.slides)==1
print('Created one-slide PPTX, PDF and PNG.')
