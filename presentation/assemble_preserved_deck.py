"""Preserve every original slide's text and layout, recolor PDF operators only."""
from pathlib import Path
import sys,re,io,copy,math
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'.tmp-slide-tools'))
import pymupdf as f
from pptx import Presentation
from pptx.util import Pt
from pptx.enum.shapes import MSO_SHAPE_TYPE
from PIL import Image,ImageDraw
O=Path(__file__).resolve().parent
original=f.open(r'C:\Users\acer\Downloads\StudentAI.pdf')
before=[p.get_text() for p in original]
palette={
 (1,1,1):'19334A', (0,0,0):'19334A',
 (.0275,.1373,.098):'F7F5F0',(.0588,.2314,.1804):'F7F5F0',
 (.9686,.9804,.9569):'E5ECF5',(.8902,.9333,.9059):'60717B',
 (.7725,.8902,.3529):'187F80',(.3686,.4784,.0706):'187F80',
 (.6588,.7686,.7176):'60717B',(.1843,.4039,.3333):'DCEDEA',
 (.2784,.451,.4):'DCEDEA',(.1176,.3098,.251):'E5ECF5',
 (.9647,.7255,.2314):'C76652',(.3843,.7647,.9412):'187F80'}
pattern=re.compile(rb'([-.0-9]+)\s+([-.0-9]+)\s+([-.0-9]+)\s+(rg|RG)\b')
def replace(m):
    key=tuple(round(float(m[i]),4) for i in (1,2,3));color=palette.get(key)
    if not color:return m[0]
    return (' '.join(f'{int(color[i:i+2],16)/255:.5f}' for i in (0,2,4))+' ').encode()+m[4]
for x in range(1,original.xref_length()):
    if not original.xref_is_stream(x):continue
    obj=original.xref_object(x)
    if '/Subtype /Image' in obj or '/Length1 ' in obj:continue
    data=original.xref_stream(x)
    if pattern.search(data):original.update_stream(x,pattern.sub(replace,data))
assert before==[p.get_text() for p in original], 'Original text must remain identical.'
original.save(O/'StudentAI-Original-Recolored.pdf',garbage=4,deflate=True)
ops=f.open(O/'StudentAI-Development-Operations.pdf');ops_ppt=Presentation(O/'StudentAI-Development-Operations.pptx')
intro=f.open(O/'Docker-Kubernetes-Introduction.pdf');intro_ppt=Presentation(O/'Docker-Kubernetes-Introduction.pptx')
out=f.open();deck=Presentation();deck.slide_width=Pt(960);deck.slide_height=Pt(540)
def original_slide(i):
    out.insert_pdf(original,from_page=i,to_page=i)
    sl=deck.slides.add_slide(deck.slide_layouts[6]);pix=original[i].get_pixmap(matrix=f.Matrix(2,2))
    sl.shapes.add_picture(io.BytesIO(pix.tobytes('png')),0,0,width=Pt(960),height=Pt(540))
    sl.notes_slide.notes_text_frame.text='Original StudentAI slide: text and layout preserved exactly; only the color palette has changed.'
def edited_slide(doc,prs,i):
    out.insert_pdf(doc,from_page=i,to_page=i)
    sl=deck.slides.add_slide(deck.slide_layouts[6]);source=prs.slides[i]
    for sh in source.shapes:
        if sh.shape_type==MSO_SHAPE_TYPE.PICTURE:
            sl.shapes.add_picture(io.BytesIO(sh.image.blob),sh.left,sh.top,width=sh.width,height=sh.height)
        else:sl.shapes._spTree.insert_element_before(copy.deepcopy(sh.element),'p:extLst')
    if source.has_notes_slide:sl.notes_slide.notes_text_frame.text=source.notes_slide.notes_text_frame.text
for i in range(11):original_slide(i)
for i in range(10,len(ops)):
    if i==24:continue # Original closing slide will be retained at the end.
    edited_slide(ops,ops_ppt,i)
    if i==10:edited_slide(intro,intro_ppt,0)
original_slide(11)
out.save(O/'StudentAI-Final.pdf',garbage=4,deflate=True);deck.save(O/'StudentAI-Final.pptx')
assert len(out)==len(deck.slides)
for i in range(11):assert out[i].get_text()==before[i]
assert out[-1].get_text()==before[11]
sheet=Image.new('RGB',(1152,240*math.ceil(len(out)/3)),'#E1E6E2');draw=ImageDraw.Draw(sheet)
for i,p in enumerate(out):
    im=Image.open(io.BytesIO(p.get_pixmap(matrix=f.Matrix(.4,.4)).tobytes('png')));x=i%3*384;y=i//3*240;sheet.paste(im,(x,y));draw.text((x+8,y+222),str(i+1),fill='#19334A')
sheet.save(O/'StudentAI-Final-Overview.jpg')
out[1].get_pixmap(matrix=f.Matrix(1.3,1.3)).save(O/'preserved-development-preview.png')
print(f'{len(out)} slides. All 12 original slides retained with identical extracted text; final original closing slide follows Operations.')
