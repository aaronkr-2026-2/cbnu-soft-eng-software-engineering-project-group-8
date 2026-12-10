"""Build revised PDF and PPTX; original PDF is never modified."""
from pathlib import Path
import sys, math, io
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / '.tmp-slide-tools'))
import pymupdf as fitz
from pptx import Presentation
from pptx.util import Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from PIL import Image, ImageOps, ImageDraw

OUT = Path(__file__).resolve().parent
src = fitz.open(r'C:\Users\acer\Downloads\StudentAI.pdf')
pdf = fitz.open()
prs = Presentation(); prs.slide_width=Pt(960); prs.slide_height=Pt(540)
BG='103D32'; PANEL='F4F8F2'; WHITE='F4F8F2'; INK='143B32'; GREEN='CEE744'; MUTED='C2D8CF'; RED='FFB1A4'; BLUE='A8DCF0'
notes=[]; slide=None; page=None
def rgb(c): return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
def rect(x,y,w,h,c):
    page.draw_rect(fitz.Rect(x,y,x+w,y+h),color=None,fill=rgb(c))
    s=slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,Pt(x),Pt(y),Pt(w),Pt(h));s.fill.solid();s.fill.fore_color.rgb=RGBColor.from_string(c);s.line.fill.background()
def text(x,y,w,h,t,size=20,c=WHITE,bold=False):
    font='bold' if bold else 'regular'
    result=page.insert_textbox(fitz.Rect(x,y,x+w,y+h),t,fontname=font,fontsize=size,color=rgb(c),lineheight=1.15)
    if result<0: raise ValueError(f'Overflow slide {len(pdf)}: {t[:80]} ({result})')
    sh=slide.shapes.add_textbox(Pt(x),Pt(y),Pt(w),Pt(h));tf=sh.text_frame;tf.word_wrap=True
    tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=0
    for i,line in enumerate(t.split('\n')):
        p=tf.paragraphs[0] if i==0 else tf.add_paragraph();p.text=line;p.font.name='Arial';p.font.size=Pt(size);p.font.bold=bold;p.font.color.rgb=RGBColor.from_string(c);p.space_after=Pt(0);p.line_spacing=1.15
def arrow(x,y,w=35,c=GREEN):
    # Simple, editable arrow with identical PDF geometry.
    rect(x,y+8,w-9,4,c)
    p=page.new_shape();p.draw_polyline([(x+w-10,y),(x+w,y+10),(x+w-10,y+20)]);p.finish(color=rgb(c),fill=rgb(c),closePath=True);p.commit()
    s=slide.shapes.add_shape(MSO_SHAPE.CHEVRON,Pt(x+w-12),Pt(y),Pt(12),Pt(20));s.fill.solid();s.fill.fore_color.rgb=RGBColor.from_string(c);s.line.fill.background()
def line(x,y,x2,y2,c=GREEN):
    page.draw_line((x,y),(x2,y2),color=rgb(c),width=2)
    from pptx.enum.shapes import MSO_CONNECTOR
    sh=slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT,Pt(x),Pt(y),Pt(x2),Pt(y2));sh.line.color.rgb=RGBColor.from_string(c);sh.line.width=Pt(2)
def card(x,y,w,h,title,body='',accent=GREEN):
    rect(x,y,w,h,PANEL);rect(x,y,5,h,accent);text(x+16,y+15,w-32,48,title,20,INK,True)
    if body:
        offset=57 if h<=125 else 68
        text(x+16,y+offset,w-32,h-offset-8,body,15 if h<=125 else 17,INK)
def node(x,y,w,title,body='',accent=GREEN,h=110):card(x,y,w,h,title,body,accent)
def new(kicker,title,sub='',note=''):
    global slide,page
    page=pdf.new_page(width=960,height=540);slide=prs.slides.add_slide(prs.slide_layouts[6])
    page.insert_font(fontname='regular',fontfile=r'C:\Windows\Fonts\arial.ttf');page.insert_font(fontname='bold',fontfile=r'C:\Windows\Fonts\arialbd.ttf')
    rect(0,0,960,540,BG);text(36,25,880,25,kicker.upper(),12,GREEN,True);text(36,66,888,96,title,34,WHITE,True)
    if sub:text(36,166,888,60,sub,18,MUTED)
    text(36,512,820,20,'StudentAI  /  Group 8  /  Development & Operations',10,MUTED);text(900,510,45,22,f'{len(pdf):02}',12,GREEN)
    slide.notes_slide.notes_text_frame.text=note;notes.append((len(pdf),title,note))
def original(i):
    global page,slide
    pdf.insert_pdf(src,from_page=i,to_page=i);page=pdf[-1];slide=prs.slides.add_slide(prs.slide_layouts[6])
    pix=src[i].get_pixmap(matrix=fitz.Matrix(2,2));slide.shapes.add_picture(io.BytesIO(pix.tobytes('png')),0,0,width=Pt(960),height=Pt(540))
    # Cover old page number and identify the development section.
    page.insert_font(fontname='regular',fontfile=r'C:\Windows\Fonts\arial.ttf');page.insert_font(fontname='bold',fontfile=r'C:\Windows\Fonts\arialbd.ttf')
    # Retain original artwork and source footer, including its original numbering.
    note='Development content retained from the supplied StudentAI PDF. Model evaluation figures are reported figures from that deck, not a new benchmark.'
    slide.notes_slide.notes_text_frame.text=note;notes.append((len(pdf),'Development: original slide '+str(i+1),note))

new('Software Engineering · Chungbuk National University','StudentAI\nFrom development to operations','AI-Based Student Performance Prediction System', 'Today we present both how StudentAI was built and how we keep its prediction service available under failure and increased demand.')
card(36,270,432,180,'01  DEVELOPMENT','Data, prediction model, architecture\nand user workflow.')
card(492,270,432,180,'02  OPERATIONS','Docker, Kubernetes and two\nlive operational scenarios.')
new('Part 01','Development','Turning student information into predictions and what-if comparisons.','First, we explain the application, the data and the model. We then demonstrate the student-facing workflow.')
card(36,270,280,175,'INPUT','30 student features')
card(340,270,280,175,'MODEL','Random Forest regression')
card(644,270,280,175,'OUTPUT','Grade estimates and comparison')
original(1)
new('Development · System concept','Predict, compare and deliver','The current application focuses on grade prediction and what-if analysis.','Study Planner has been removed. The current scope is prediction, comparison and the web application with authentication.')
for x,t,b in [(36,'PREDICT','Estimate G1, G2 and G3\nfrom 30 input features.'),(340,'COMPARE','Change selected inputs\nand compare estimates.'),(644,'DELIVER','Connect the web interface,\nauthentication and API.')]:card(x,270,280,180,t,b)
original(3);original(4);original(5);original(6)
new('Development · Current architecture','Separate services, one user experience','The web service connects the browser to authentication and prediction.','The browser uses the web service. MongoDB stores authentication data; Flask loads the trained Random Forest model. The operational demos focus only on Prediction and its demo gateway.')
node(36,255,180,'Browser','React UI');arrow(222,297)
node(264,255,225,'Web service','Node.js + authentication');arrow(496,297)
node(540,255,180,'Prediction','Flask + model');arrow(727,297)
node(772,255,152,'Result','Grade estimates')
card(264,394,456,88,'MongoDB  ·  Authentication storage','')
line(375,365,375,394)
original(8);original(9)
new('Development · Limits and next steps','A useful prototype with clear limits','Predictions support discussion; they do not guarantee academic outcomes.','The reported model score still leaves substantial room for improvement. Next steps include better evaluation, explainability and stronger authentication. Operations improves service behavior, not model accuracy.')
card(36,250,432,220,'CURRENT LIMITS','Reported R² is approximately 0.215.\nEstimates can differ from real grades.\nAuthentication needs hardening.')
card(492,250,432,220,'NEXT STEPS','Broader data and model evaluation.\nExplainable predictions.\nStronger security and reliability.')
new('Part 02','Operations','How can StudentAI recover from failure and respond to more requests?','We now move from building the application to operating it. We use Docker for a consistent runtime and Kubernetes to manage prediction instances.')
card(36,265,432,190,'SCENARIO 1','One Prediction Pod disappears.\nCan the system restore it?')
card(492,265,432,190,'SCENARIO 2','Ten prediction requests arrive.\nReject, wait or add capacity?')
new('Operations · Tools','Docker packages. Kubernetes coordinates.','A container is a running application instance. A Pod is Kubernetes’ unit for running containers.','Docker packages our application and dependencies. Kubernetes manages the running Pods, restores the desired number of instances and supports scaling when a scaling policy is configured.')
card(36,252,432,226,'DOCKER','Build an image with code and libraries.\nRun isolated containers.\nCompose starts related services together.')
card(492,252,432,226,'KUBERNETES','Run images inside Pods.\nReplace missing managed Pods.\nUse KEDA + HPA to adjust replicas.')
new('Operations · Application to StudentAI','Two deployment paths in this project','The full application runs with Compose; the Kubernetes demo focuses on Prediction.','We do not claim to have moved the whole application into Kubernetes. Compose runs web, Prediction and MongoDB. Kubernetes runs the demo gateway and Prediction, plus KEDA for metrics-based scaling.')
card(36,245,432,235,'DOCKER COMPOSE','Browser → web :3000\nWeb → Prediction\nWeb → MongoDB\n\nConsistent startup for teammates.')
card(492,245,432,235,'KUBERNETES DEMO','Load script → gateway → Prediction Pods\nGateway metrics → KEDA → HPA\n\nSelf-healing and adaptive capacity.\nSingle local node in Docker Desktop.')
new('Scenario 1 · Problem → solution','What if the only Prediction Pod disappears?','User impact: a prediction may fail while no ready instance is available.','We simulate a missing instance by deleting a Pod. Without a controller that recreates the instance, someone must restore it. A Deployment maintains its desired replica count and creates a replacement automatically. One replica can still mean a short interruption.')
text(36,238,880,30,'PROBLEM  /  No controller restoring a removed instance',17,RED,True)
node(36,283,240,'User request','Wants a prediction',h=100);arrow(287,322)
node(336,283,260,'Instance removed','No ready backend',RED,h=100);arrow(609,322,c=RED)
node(660,283,264,'Request fails','Manual recovery needed',RED,h=100)
text(36,420,880,64,'SOLUTION  /  Declare one desired replica. Kubernetes restores the missing Pod automatically.',22,GREEN,True)
new('Scenario 1 · Recovery flow','Kubernetes restores the desired state','Demo setup: Prediction Deployment with one replica; autoscaling temporarily removed.','Watch the Pod list, delete the current Prediction Pod, and observe a different Pod name become ready. The controller replaces the Pod; it does not repair the deleted Pod. This is not a demonstration of node failure recovery or zero downtime.')
for x,t,b,a in [(36,'01  Running','1 ready Pod',GREEN),(264,'02  Delete','Pod disappears',RED),(492,'03  Reconcile','Desired 1, actual 0',BLUE),(720,'04  Replace','New Pod becomes ready',GREEN)]:node(x,275,204,t,b,a,h=125)
for x in (246,474,702):arrow(x,321,15)
text(36,438,888,48,'SUCCESS: a new Pod reaches 1/1 Ready without manually creating a replacement.',20,GREEN,True)
new('Scenario 1 · Live demonstration','Watch → remove → recover','Observe a new Pod name and the transition to 1/1 Ready.','Before presenting, remove the ScaledObject and wait until its HPA disappears. Then fix the replica count at one. In a second terminal, watch Pods. Delete only the Pod you just listed. A new Pod should be created automatically. Restore autoscaling later for case 3.')
text(44,240,875,235,'kubectl delete -f k8s/prediction-scaledobject.yaml --ignore-not-found\nkubectl get hpa\nkubectl scale deployment prediction --replicas=1\nkubectl rollout status deployment/prediction\nkubectl get pods -l app=prediction -w\n\n# In another terminal, replace <pod-name> with the listed Pod:\nkubectl delete pod <pod-name>',16,WHITE)
new('Scenario 2 · Controlled load experiment','Ten requests. Two processing slots per instance.','Question: what changes when demand exceeds a single instance’s capacity?','These are ten virtual requests, not ten people browsing the website. We deliberately configure two concurrent requests per instance and a ten-second delay to make the behavior visible. This is a teaching setup, not a measured production capacity.')
for x,t,b in [(36,'10 REQUESTS','Same JSON payload.\nStarted close together.'),(340,'2 SLOTS','Simulated concurrent\ncapacity per instance.'),(644,'10 SECONDS','Artificial delay for each\naccepted prediction.')]:card(x,250,280,174,t,b)
text(36,449,888,42,'Compare the same workload across three paths. Record status codes and completion times.',19,GREEN,True)
new('Scenario 2 · Case 1 · localhost:5002','Direct Prediction: excess requests are rejected','PROBLEM: one Docker container has only two simulated processing slots.','The load script calls Prediction directly. Requests arriving while both slots are occupied receive 429. With a near-simultaneous burst, we expect about two successes and eight capacity rejections. Arrival timing can change the exact count.')
node(36,255,215,'10 requests','Load script');arrow(260,297)
node(309,255,282,'1 Docker container','Prediction · 2 slots');arrow(605,297)
card(654,245,270,100,'200  ·  Accepted','',GREEN);card(654,361,270,100,'429  ·  Busy','',RED)
line(625,309,625,410,RED);arrow(625,400,24,RED)
text(36,409,560,70,'SOLUTION TO TEST NEXT:\nKeep busy requests waiting through a gateway.',20,GREEN,True)
new('Scenario 2 · Case 2 · localhost:5003','Gateway: wait instead of failing immediately','SOLUTION: the gateway waits and retries explicit capacity rejections.','The local Node gateway forwards requests to the same single Docker Prediction container. On an explicit DEMO_BUSY response it waits and retries. This improves completion under a small burst but does not add processing capacity. Ten requests need about five rounds, roughly fifty seconds plus overhead.')
node(36,263,178,'10 requests','Load script');arrow(221,306)
node(264,263,267,'Local gateway','Wait + retry DEMO_BUSY');arrow(540,306)
node(584,263,340,'1 Docker Prediction','Still only 2 processing slots')
text(264,394,650,35,'Busy response → wait about 1 second → retry',19,BLUE,True)
line(720,375,720,385,BLUE);line(720,385,400,385,BLUE);line(400,385,400,375,BLUE)
text(36,447,888,44,'REMAINING PROBLEM: requests may succeed, but later requests wait much longer.',20,RED,True)
new('Scenario 2 · Case 3 · localhost:5004','Gateway + Kubernetes: add processing capacity','SOLUTION: keep waiting requests and scale Prediction using unfinished-request metrics.','The gateway runs inside Kubernetes. User traffic goes through the Prediction Service to ready Pods. Separately, KEDA exposes the gateway pending metric to HPA. HPA adjusts the Prediction Deployment. The five Pods shown are an illustrative target when ten requests remain unfinished, not an instant or guaranteed result.')
node(36,239,155,'Requests','Port 5004',h=108);arrow(197,282,24)
node(229,239,190,'Gateway','Wait + retry',h=108);arrow(427,282,24)
node(460,239,190,'Service','Routes to ready Pods',h=108);arrow(658,282,24)
for i in range(5):
    rect(696+(i%3)*77,231+(i//3)*65,68,52,PANEL);text(703+(i%3)*77,246+(i//3)*65,60,30,'Pod '+str(i+1),13,INK,True)
text(696,368,230,40,'Illustration: 5 × 2 slots',15,GREEN)
rect(36,409,888,70,'245448');text(53,423,853,45,'CONTROL FLOW: gateway /metrics → KEDA → HPA → Prediction replicas',19,WHITE,True)
line(324,347,324,409,BLUE)
new('Scenario 2 · Scaling logic','Scale from unfinished work, not page views','The measured value is pending requests: work not yet completed by the gateway.','If ten requests are still pending at the measurement time, a target of two per Pod suggests five Pods. The controller is bounded by our configured minimum and maximum and by available resources. Sampling, Pod startup and completed requests affect the actual replica count. It scales down after sustained lower demand.')
card(36,252,432,205,'ILLUSTRATIVE TARGET','10 unfinished requests ÷ 2 per Pod\n= 5 desired Pods\n\nStarting at 1 → up to 4 more needed.')
card(492,252,432,205,'ACTUAL DEMO LIMITS','Minimum 1 · Maximum 10 Pods.\nSampling and startup take time.\nScale-down stabilization: 60 seconds.\nCPU and memory remain finite.')
text(36,473,888,25,'A short burst may finish before the system reaches five Pods.',17,RED)
new('Scenario 2 · Live demonstration','Run the same load script against each path','Keep the payload and ten virtual requests unchanged. Change only the destination.','For case 1 start the Docker demo container. For case 2 start the local gateway and keep it open. For case 3 restore the ScaledObject, keep port-forward open and watch HPA and Pods. Wait for pending to reach zero and replicas to return to one before another comparison.')
text(40,235,890,240,'# Case 1: Docker Prediction\n.\\scripts\\test-prediction-load.ps1 -Url http://localhost:5002/api/prediction/predict -Users 10\n\n# Case 2: local gateway → Docker Prediction\n.\\scripts\\test-prediction-load.ps1 -Url http://localhost:5003/api/prediction/predict -Users 10\n\n# Case 3: gateway + Kubernetes + KEDA\n.\\scripts\\test-prediction-load.ps1 -Url http://localhost:5004/api/prediction/predict -Users 10',14,WHITE)
new('Scenario 2 · What to observe','Separate queueing benefits from scaling benefits','Use the live result table and Pod count as evidence; do not promise exact timings.','Case 1 shows immediate capacity rejections. Case 2 demonstrates the gateway benefit: it waits and retries. Only the comparison between cases 2 and 3 isolates the added capacity benefit of autoscaling. Report actual completion times and the largest observed ready-Pod count.')
for x,t,b,a in [(36,'01  DIRECT','Some requests: 429.\nAccepted requests: 200.\nOne fixed instance.',RED),(340,'02  GATEWAY','More work can complete.\nRequests finish in rounds.\nStill one fixed instance.',BLUE),(644,'03  AUTOSCALING','More ready Pods can work.\nPotentially shorter waiting.\nCapacity falls after load.',GREEN)]:card(x,252,280,210,t,b,a)
new('Operations · Conclusions','Package consistently. Recover automatically.\nAdapt capacity to demand.','Each tool solves a different operational problem.','Docker gives us a repeatable application runtime. Kubernetes replaces missing managed Pods. The gateway absorbs short bursts by waiting; KEDA and HPA can add Prediction capacity. Our single-node demo is not a highly available production deployment, and the in-memory gateway still has its own limits.')
card(36,260,280,190,'DOCKER','Consistent application\nand dependency packaging.')
card(340,260,280,190,'SELF-HEALING','Restore the desired\nnumber of Prediction Pods.')
card(644,260,280,190,'AUTOSCALING','Use measured demand\nto adjust processing capacity.')
new('StudentAI · Group 8','Thank you\nQuestions?','Hilal Mohammad · Mai Van Thanh\nChungbuk National University','We can now return to either the application demo, Pod recovery or the three load-test cases for questions.')
text(36,340,888,70,'From a working prediction model\nto a service we can run, observe and recover.',26,GREEN,True)
new('Appendix · Demo preparation','Prepare the paths before presenting','These commands assume the demo images and Kubernetes manifests already exist.','Keep each server or watcher in its own terminal. A running Kubernetes cluster does not affect a request sent directly to Docker on port 5002. Before case 3, restore autoscaling after the self-healing demonstration.')
text(40,232,890,260,'# Case 1: start the preconfigured 10-second Docker demo\ndocker start prediction-capacity-demo\n# Case 2: leave this terminal running\nnode backend/gateway/server.mjs\n# Case 3: restore scaling, then leave port-forward running\nkubectl apply -f k8s/prediction-scaledobject.yaml\nkubectl port-forward service/prediction-gateway 5004:5003\n# Separate terminals for observation\nkubectl get pods -l app=prediction -w\nkubectl get hpa -w',15,WHITE)
new('Appendix · Scope and references','What this demonstration does—and does not—prove','Project configuration is the source of the demo-specific limits.','The gateway has an in-memory limit of one hundred pending requests and a sixty-second deadline. This is not a durable queue. With a single node, a machine failure is outside the demonstrated recovery scope. Exact times are measured results, not guarantees.')
text(36,232,888,126,'• Pod deletion recovery is not zero downtime or recovery from a failed machine.\n• The gateway has a 100-request limit and a 60-second deadline.\n• Two slots and the 10-second delay are deliberate simulation settings.\n• Original development evaluation figures were retained, not re-measured.',17,WHITE)
text(36,380,888,110,'References\ndocs.docker.com/learn/content/what-is-a-container/\nkubernetes.io/docs/concepts/workloads/controllers/deployment/\nkeda.sh/docs/2.21/scalers/metrics-api/',14,MUTED)

pdf.save(OUT/'StudentAI-Development-Operations.pdf',garbage=4,deflate=True)
prs.save(OUT/'StudentAI-Development-Operations.pptx')
with (OUT/'Presenter-Script.txt').open('w',encoding='utf-8') as f:
    for num,title,note in notes:f.write(f'SLIDE {num:02} — {title}\n{note}\n\n')
thumbs=[]
for i,p in enumerate(pdf):
    pix=p.get_pixmap(matrix=fitz.Matrix(.4,.4));im=Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB');thumbs.append(im)
sheet=Image.new('RGB',(384*3,240*math.ceil(len(thumbs)/3)), '#DDE5DF');draw=ImageDraw.Draw(sheet)
for i,im in enumerate(thumbs):
    x=(i%3)*384;y=(i//3)*240;sheet.paste(im,(x,y));draw.text((x+6,y+219),str(i+1),fill='black')
sheet.save(OUT/'slide-overview.jpg')
print(f'Created {len(pdf)} slides. PDF and PPTX saved in {OUT}')
