"""Illustrated, fully editable English deck; no terminal commands."""
from pathlib import Path
import sys, io, math
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'.tmp-slide-tools'))
import pymupdf as f
from pptx import Presentation
from pptx.util import Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from PIL import Image, ImageDraw
O=Path(__file__).resolve().parent
pdf=f.open(); ppt=Presentation();ppt.slide_width=Pt(960);ppt.slide_height=Pt(540)
CREAM='F7F5F0'; NAVY='19334A'; TEAL='187F80'; LIGHT='DCEDEA'; BLUE='E5ECF5'; CORAL='C76652'; PEACH='F5E4DB'; GRAY='60717B'; WHITE='FFFFFF'; GOLD='D4A34A'
notes=[]
def rgb(c):return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
def box(x,y,w,h,c):
    p.draw_rect(f.Rect(x,y,x+w,y+h),color=None,fill=rgb(c))
    s=sl.shapes.add_shape(MSO_SHAPE.RECTANGLE,Pt(x),Pt(y),Pt(w),Pt(h));s.fill.solid();s.fill.fore_color.rgb=RGBColor.from_string(c);s.line.fill.background()
def ellipse(x,y,w,h,c):
    p.draw_oval(f.Rect(x,y,x+w,y+h),color=None,fill=rgb(c))
    s=sl.shapes.add_shape(MSO_SHAPE.OVAL,Pt(x),Pt(y),Pt(w),Pt(h));s.fill.solid();s.fill.fore_color.rgb=RGBColor.from_string(c);s.line.fill.background()
def line(x,y,a,b,c=TEAL,width=2):
    p.draw_line((x,y),(a,b),color=rgb(c),width=width)
    s=sl.shapes.add_connector(MSO_CONNECTOR.STRAIGHT,Pt(x),Pt(y),Pt(a),Pt(b));s.line.color.rgb=RGBColor.from_string(c);s.line.width=Pt(width)
def arrow(x,y,a,b,c=TEAL):
    line(x,y,a,b,c,2)
    ang=math.atan2(b-y,a-x)
    for d in (-.5,.5):line(a,b,a-9*math.cos(ang+d),b-9*math.sin(ang+d),c,2)
def t(x,y,w,h,s,size=20,c=NAVY,bold=False):
    original_size=size
    while True:
        draw=p.new_shape()
        result=draw.insert_textbox(f.Rect(x,y,x+w,y+h),s,fontname='b' if bold else 'r',fontsize=size,color=rgb(c),lineheight=1.12)
        if result>=0:draw.commit();break
        size-=.5
        if size<original_size*.75:raise ValueError(f'Overflow {len(pdf)}: {s}')
    shape=sl.shapes.add_textbox(Pt(x),Pt(y),Pt(w),Pt(h));tf=shape.text_frame;tf.word_wrap=True;tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=0
    for i,txt in enumerate(s.split('\n')):
        q=tf.paragraphs[0] if i==0 else tf.add_paragraph();q.text=txt;q.font.name='Segoe UI';q.font.size=Pt(size);q.font.bold=bold;q.font.color.rgb=RGBColor.from_string(c);q.line_spacing=1.12;q.space_after=Pt(0)
def new(tag,title,subtitle='',note='',bg=CREAM):
    global p,sl
    p=pdf.new_page(width=960,height=540);sl=ppt.slides.add_slide(ppt.slide_layouts[6]);box(0,0,960,540,bg)
    p.insert_font(fontname='r',fontfile=r'C:\Windows\Fonts\segoeui.ttf');p.insert_font(fontname='b',fontfile=r'C:\Windows\Fonts\segoeuib.ttf')
    t(48,26,800,24,tag.upper(),11,TEAL,True)
    t(48,65,870,106,title,34,NAVY,True)
    if subtitle:t(48,177,860,62,subtitle,18,GRAY)
    line(48,506,912,506,'D6DEDD',.7);t(48,515,810,20,'STUDENTAI     /     SOFTWARE ENGINEERING     /     GROUP 8',9,GRAY);t(883,513,35,22,f'{len(pdf):02}',11,TEAL,True)
    notes.append((len(pdf),title,note));sl.notes_slide.notes_text_frame.text=note
def label(x,y,num,title,desc,w=250):
    t(x,y,w,42,num,29,TEAL,True);t(x,y+48,w,38,title,21,NAVY,True);t(x,y+94,w,100,desc,17,GRAY)
def person(x,y,s=1,c=TEAL):
    ellipse(x+12*s,y,22*s,22*s,c);ellipse(x,y+27*s,46*s,37*s,c)
    box(x,y+46*s,46*s,20*s,CREAM)
def people(x,y,n=10,c=TEAL,s=.8):
    for i in range(n):person(x+(i%5)*48*s,y+(i//5)*66*s,s,c)
def server(x,y,w=120,h=110,c=TEAL,slots=True):
    pad=w*.06
    box(x,y,w,h,NAVY);box(x+pad,y+pad,w-2*pad,h-2*pad,WHITE)
    for i in range(3):
        box(x+w*.14,y+h*(.17+i*.19),w*.72,h*.12,LIGHT if c==TEAL else PEACH)
        ellipse(x+w*.75,y+h*(.20+i*.19),w*.045,w*.045,c)
    if slots:
        ellipse(x+w*.14,y+h*.8,w*.075,w*.075,c);ellipse(x+w*.28,y+h*.8,w*.075,w*.075,c)
def laptop(x,y,w=285):
    h=w*.57;box(x,y,w,h,NAVY);box(x+9,y+9,w-18,h-18,WHITE)
    box(x+23,y+27,w*.3,10,LIGHT);box(x+23,y+48,w*.42,7,BLUE)
    for i,a in enumerate([.35,.65,.5,.83]):box(x+w*.58+i*w*.075,y+h*.77-h*a*.55,w*.045,h*a*.55,TEAL if i%2 else GOLD)
    for i in range(3):box(x+23,y+74+i*18,w*.35,8,BLUE)
    box(x-13,y+h,w+26,11,NAVY);box(x+w*.37,y+h,w*.26,5,GRAY)
def ticket(x,y,c=TEAL):
    box(x,y,32,43,WHITE);line(x+5,y+11,x+26,y+11,c);line(x+5,y+19,x+23,y+19,c);line(x+5,y+27,x+18,y+27,c)
def badge(x,y,s,c=TEAL,w=140):
    box(x,y,w,34,LIGHT if c==TEAL else PEACH);t(x+10,y+5,w-20,27,s,13,c,True)
def mini_pod(x,y,title='Pod',c=TEAL):
    ellipse(x,y,83,83,LIGHT if c==TEAL else PEACH);server(x+20,y+15,43,44,c,False);t(x+8,y+59,70,25,title,12,NAVY,True)

new('Chungbuk National University','StudentAI','', 'Today we connect the development of StudentAI with its operation: how it predicts grades, recovers from a missing instance, and responds to increased demand.')
t(48,166,480,130,'From a prediction model\nto a resilient service.',31,NAVY)
t(48,323,440,72,'Development & Operations\nHilal Mohammad · Mai Van Thanh',18,GRAY)
ellipse(590,165,300,300,LIGHT);laptop(574,240,290);person(812,160,1.1);badge(645,426,'PREDICT · OPERATE',w=207)
new('The presentation journey','Build it. Then keep it running.','Two connected questions guide this presentation.','First we explain what the application does and how it was built. Then we explore operational behavior under a missing Pod and a burst of requests.')
t(61,265,100,110,'01',74,TEAL,True);t(194,273,275,45,'Development',28,NAVY,True);t(194,328,265,95,'Data, model and\nstudent experience.',21,GRAY)
line(497,256,497,455,'D1DCDA');t(539,265,110,110,'02',74,CORAL,True);t(672,273,255,45,'Operations',28,NAVY,True);t(672,328,240,95,'Packaging, recovery\nand adaptive capacity.',21,GRAY)
new('01 / Development','Earlier insight for students','Many signals influence performance. StudentAI turns those inputs into a grade estimate.','The goal is earlier, more actionable insight. The estimate is a support tool and does not guarantee academic improvement.')
people(74,290,10,s=1);arrow(342,339,402,339);laptop(434,271,235);arrow(690,339,743,339)
t(770,284,160,58,'Insight',28,TEAL,True);t(770,349,145,102,'Predict.\nCompare.\nDiscuss.',21,GRAY)
new('Development / Data','649 records. 30 input features.','UCI Student Performance data; previous grades are excluded from the input contract.','The current input contract uses thirty features. Previous grades are not inputs. The current model returns G1, G2 and G3 estimates; the original reported evaluation focuses on G3.')
t(48,255,330,120,'649',88,TEAL,True);t(58,377,300,55,'student records',24,NAVY)
for i,(a,b) in enumerate([('Personal & family','Background and circumstances'),('Study & support','Habits and academic support'),('Lifestyle','Social and everyday factors')]):
    y=254+i*76;ellipse(440,y+4,12,12,TEAL);t(468,y-5,420,33,a,21,NAVY,True);t(468,y+29,420,34,b,16,GRAY)
new('Development / Prediction workflow','From data to a reusable prediction service','Training happens before the application serves predictions.','We preprocess the data, train and evaluate a Random Forest, and save its pipeline. Flask loads that model to serve requests without training again for every user.')
steps=[('01','Dataset'),('02','Prepare'),('03','Train'),('04','Save'),('05','Predict')]
line(110,302,846,302,'A6C6C0',3)
for i,(n,s) in enumerate(steps):
    x=68+i*180;ellipse(x,264,80,80,LIGHT);t(x+22,282,55,45,n,26,TEAL,True);t(x-8,366,167,40,s,22,NAVY,True)
t(48,442,850,36,'The saved model becomes part of the Prediction container image.',20,GRAY)
new('Development / Model','Many trees contribute to one estimate','Random Forest combines different learned patterns instead of relying on one decision tree.','Each tree contributes a prediction; the forest aggregates their outputs. This illustration simplifies the model to explain its mechanism.')
for x in (120,310,500):
    for a,b,c,d in [(x+40,265,x+10,310),(x+40,265,x+70,310),(x+10,310,x-5,350),(x+10,310,x+25,350),(x+70,310,x+55,350),(x+70,310,x+85,350)]:line(a,b,c,d)
    for a,b in [(x+40,265),(x+10,310),(x+70,310),(x-5,350),(x+25,350),(x+55,350),(x+85,350)]:ellipse(a-7,b-7,14,14,TEAL)
    arrow(x+40,370,682,418,'A5BCB7')
ellipse(677,364,132,108,LIGHT);t(691,390,112,70,'Combine\noutputs',19,NAVY,True);arrow(814,418,859,418);t(862,397,90,55,'Grade',18,TEAL,True)
new('Development / Reported evaluation','Useful signal, with room to improve','These are reported figures from the original presentation, not a new benchmark.','The mean absolute error is around two grade points. The reported R-squared is approximately 0.215, so model performance remains a limitation. Operational scaling does not improve prediction accuracy.')
for x,v,k,d in [(48,'2.02','MAE','Typical absolute error\nin grade points.'),(358,'2.77','RMSE','Larger errors receive\nmore weight.'),(668,'0.22','R²','Limited explained\nvariation.')]:
    t(x,254,265,100,v,64,TEAL,True);line(x,359,x+233,359,'B5CECA');t(x,378,240,37,k,24,NAVY,True);t(x,427,245,65,d,17,GRAY)
new('Development / Architecture','A web experience, backed by separate services','Current scope: prediction, what-if comparison and authentication.','The web service connects the browser to Flask Prediction and MongoDB authentication storage. Study Planner is no longer part of this project.')
laptop(63,284,175);arrow(261,330,334,330);server(355,276,125,120);t(348,413,165,45,'Web service',19,NAVY,True)
arrow(492,304,608,269);arrow(492,365,608,411)
server(628,236,95,100);t(750,241,175,39,'Prediction',22,TEAL,True);t(750,282,175,60,'Flask +\nRandom Forest',17,GRAY)
ellipse(637,381,80,27,TEAL);box(637,394,80,47,TEAL);ellipse(637,425,80,27,TEAL);t(750,394,175,38,'MongoDB',22,TEAL,True);t(750,435,175,35,'Authentication',17,GRAY)
new('Development / User experience','Enter. Predict. Compare.','The user explores how selected input changes affect the model’s estimate.','We demonstrate the real application separately. This illustration represents the workflow rather than a screenshot or measured result.')
laptop(75,272,350)
for i,(a,b) in enumerate([('Enter student information','Provide the required features.'),('Request a prediction','Review the estimated grades.'),('Explore a what-if change','Compare alternative inputs.')]):
    y=248+i*79;ellipse(503,y+4,31,31,LIGHT);t(512,y+7,24,27,str(i+1),16,TEAL,True);t(552,y,350,37,a,21,NAVY,True);t(552,y+38,350,32,b,16,GRAY)
new('Development / Next steps','Improve the model. Strengthen the service.','A working prototype is the beginning of the engineering process.','More data and better evaluation can improve the model. Explainability can help users interpret predictions. Stronger authentication and operational resilience improve the application around the model.')
label(48,264,'01','Accuracy','More data and\nbetter evaluation.')
label(358,264,'02','Understanding','Explainable predictions\nand clear limitations.')
label(668,264,'03','Reliability','Secure access and\nrobust operation.')
new('02 / Operations','What happens after the app works?','Two practical challenges: a missing instance and a sudden burst of requests.','We shift from development to operations. The two demonstrations focus on recovering Prediction and handling more requests than one instance can process at once.',LIGHT)
server(93,270,125,132);line(102,276,209,394,CORAL,5);line(210,276,102,394,CORAL,5);t(260,282,570,40,'Scenario 1 · Recover from a missing Pod',25,NAVY,True)
people(95,421,5,s=.54);t(260,411,570,45,'Scenario 2 · Handle a burst of demand',25,NAVY,True)
new('Operations / Docker','Package the application once','Docker bundles code and dependencies into an image that can run as containers.','Docker reduces differences between developer environments by packaging the application and its dependencies. Compatible host resources and hardware are still required.')
for i,s in enumerate(['Application code','Runtime & libraries','Saved model']):
    box(74,262+i*57,267,45,[BLUE,LIGHT,PEACH][i]);t(91,268+i*57,237,34,s,20,NAVY)
arrow(365,339,464,339);box(490,268,175,147,NAVY);t(515,304,140,80,'Docker\nimage',28,WHITE,True);arrow(681,339,738,339)
server(767,270,111,123);t(747,427,170,35,'Run consistently',18,TEAL,True)
new('Operations / Kubernetes','Manage the running instances','A Pod runs containers. A Deployment maintains the desired number of Pods.','Kubernetes reconciles desired state with actual state. It replaces missing managed Pods. Autoscaling needs a configured signal and policy; in this demo we use KEDA and HPA.')
ellipse(355,255,233,202,LIGHT);t(389,296,175,105,'Desired state\n3 instances',27,TEAL,True)
for x,y in [(95,270),(728,255),(728,389)]:mini_pod(x,y)
arrow(349,330,187,311);arrow(588,314,721,295);arrow(588,397,721,431)
t(52,446,250,35,'Observe and reconcile',18,GRAY)
new('Operations / Our deployment scope','Compose runs the app. Kubernetes runs the demo.','The operations experiment focuses on Prediction—not a full production migration.','Compose runs web, Prediction and MongoDB. The Kubernetes demo runs the gateway and Prediction Pods, with KEDA supporting HPA. Both environments run locally; the cluster has one node.')
box(48,252,378,216,BLUE);t(70,270,330,36,'Full application',24,NAVY,True)
laptop(74,333,125);server(244,331,70,78);t(70,430,332,30,'Web + Prediction + MongoDB',17,GRAY)
arrow(445,356,505,356)
box(525,252,387,216,LIGHT);t(548,270,340,36,'Kubernetes experiment',24,NAVY,True)
mini_pod(554,328,'Gateway');mini_pod(670,328,'Predict');mini_pod(786,328,'Predict')
t(548,430,340,30,'KEDA + HPA adjust Prediction replicas',15,GRAY)
new('Scenario 1 / Problem','The only Prediction Pod disappears','User impact: predictions may fail while no ready backend is available.','We simulate a missing instance by deleting a Pod. With no controller to restore a removed instance, manual recovery is needed. The Kubernetes comparison shows automatic replacement, not guaranteed uninterrupted service.')
person(100,275,1.5);t(70,390,170,35,'User request',20,NAVY,True);arrow(206,333,350,333)
server(385,267,140,133);line(391,272,519,394,CORAL,5);line(519,272,391,394,CORAL,5);t(351,424,232,34,'Instance disappears',20,CORAL,True)
arrow(550,333,686,333,CORAL);ellipse(725,274,94,94,PEACH);t(762,281,50,80,'!',52,CORAL,True);t(683,390,224,37,'No ready backend',21,CORAL,True)
new('Scenario 1 / Solution flow','Restore the desired state automatically','Keep one desired replica. A new Pod replaces the missing one.','During the demo we fix the desired replica count at one, remove the current Pod, and observe a new name become ready. The Deployment and ReplicaSet controller restore the desired state. A single replica can still have a brief outage.')
for x,n,desc,c in [(65,'1','Ready Pod',TEAL),(302,'0','Pod removed',CORAL),(539,'→','Controller detects gap',TEAL),(776,'1','New Pod ready',TEAL)]:
    ellipse(x,270,110,110,LIGHT if c==TEAL else PEACH);t(x+29,284,86,83,n,52,c,True);t(x-24,406,203,56,desc,18,NAVY,True)
for x in (185,422,659):arrow(x,326,x+94,326)
new('Scenario 1 / Demonstration','Watch the replacement, not just the status','Success means a different Pod becomes Ready without manually creating it.','Show one ready Prediction Pod, remove it, and observe a new Pod appear. Explain the new name and readiness transition. This demonstrates recovery from Pod deletion, not from a failed physical machine.')
label(48,262,'BEFORE','One ready Pod','A single Prediction instance\nis available.')
label(358,262,'TRIGGER','Remove that Pod','Simulate a missing\napplication instance.')
label(668,262,'AFTER','A new Pod is Ready','Kubernetes restores\nthe configured count.')
new('Scenario 2 / Experiment','Ten requests arrive. One instance is not enough.','We deliberately reduce capacity so the behavior is easy to observe.','Ten virtual requests are sent close together with the same payload. They are not exactly simultaneous. Each instance has two simulated processing slots and a ten-second artificial delay. These are demonstration settings, not measured real capacity.')
people(75,278,10,s=1.1);arrow(362,347,421,347);server(456,276,128,136)
t(627,254,270,60,'2 concurrent slots',27,TEAL,True);t(627,329,270,60,'10-second delay',27,CORAL,True);t(627,409,270,60,'Demo settings,\nnot production limits.',18,GRAY)
new('Scenario 2 / Case 1 · Direct Docker','Busy requests are rejected','PROBLEM: there is no waiting layer and no automatic capacity increase.','The requests go directly to one Docker Prediction container. If both slots are occupied, a new request receives 429. Some requests succeed with 200. Exact counts depend on arrival timing; do not promise a fixed two-versus-eight split.')
people(55,284,10,s=.8);arrow(265,343,352,343);server(385,274,138,133);t(351,430,233,35,'1 Prediction container',20,NAVY,True)
arrow(539,309,685,279);arrow(539,369,685,410,CORAL)
badge(705,254,'200 · Accepted',w=190);t(708,298,190,50,'Free slot → prediction',17,GRAY)
badge(705,386,'429 · Busy',CORAL,w=190);t(708,430,190,50,'No free slot → rejected',17,GRAY)
new('Scenario 2 / Case 2 · Local gateway + Docker','Wait and retry—but capacity stays fixed','SOLUTION: the gateway holds requests and retries explicit capacity rejections.','The gateway improves completion for this small burst by waiting and retrying DEMO_BUSY responses. It does not add prediction capacity. Ten requests may need approximately five ten-second rounds plus overhead, provided the gateway deadline is not exceeded.')
people(52,282,10,s=.64);arrow(222,327,284,327)
box(308,264,220,123,LIGHT);t(332,276,185,37,'Gateway',25,TEAL,True)
for i in range(4):ticket(333+i*43,328)
arrow(548,326,668,326);server(705,267,132,123)
t(686,412,220,55,'1 Prediction container\nStill only two slots',17,NAVY,True)
line(770,398,770,480);line(770,480,420,480);arrow(420,480,420,397)
t(444,443,236,31,'Busy → wait → retry',18,TEAL,True)
new('Scenario 2 / Case 3 · Gateway + Kubernetes','Add workers when unfinished work grows','SOLUTION: gateway waiting + metric-based scaling of Prediction Pods.','The gateway forwards traffic through the Prediction Service to ready Pods. Separately, KEDA supplies pending-request metrics to HPA, which adjusts the Deployment. Five Pods illustrate the target if ten requests remain unfinished at sampling time; creation is not instant.')
people(48,285,10,s=.50);arrow(179,318,220,318)
ellipse(235,266,126,112,LIGHT);t(251,298,112,42,'Gateway',21,TEAL,True);arrow(370,318,413,318)
ellipse(427,266,126,112,BLUE);t(447,298,106,42,'Service',21,NAVY,True)
line(560,318,580,318,'A9C2BE');line(580,230,580,438,'A9C2BE')
line(580,230,801,230,'A9C2BE');line(580,438,856,438,'A9C2BE')
for i,(x,y) in enumerate([(650,242),(760,242),(595,344),(705,344),(815,344)]):
    if i<2:arrow(x+41,230,x+41,y-2,'A9C2BE')
    else:arrow(x+41,438,x+41,y+85,'A9C2BE')
    mini_pod(x,y,'Pod '+str(i+1))
box(48,454,864,35,LIGHT);t(64,459,833,28,'CONTROL: unfinished requests → KEDA → HPA → desired Prediction replicas',15,TEAL,True)
line(299,378,299,449,'90B4AD');t(641,210,270,20,'Illustration: five Pods × two slots',11,GRAY)
new('Scenario 2 / Scaling logic','Count unfinished requests—not open browsers','A useful target: one Prediction Pod per two unfinished requests.','If ten requests remain pending when measured, ten divided by two suggests five Pods. Actual behavior depends on sampling, completed requests, startup and available resources. Our configuration permits one to ten Pods and applies a scale-down stabilization window.')
t(62,270,520,105,'10 ÷ 2 = 5',68,TEAL,True);t(67,384,490,65,'unfinished work  /  target per Pod\n→ illustrative desired Pod count',19,GRAY)
line(596,256,596,465,'BDD0CA');t(635,264,268,38,'What happens in practice',21,NAVY,True)
t(635,321,266,146,'1–10 Pods configured.\nSampling takes time.\nNew Pods must become ready.\nScale down after lower demand.',18,GRAY)
new('Scenario 2 / Read the evidence','Three paths. Three user experiences.','Run the same request payload and compare actual outcomes.','The gateway benefit is shown by comparing direct requests with the gateway. The additional autoscaling benefit is shown by comparing the gateway with fixed capacity against the gateway with scalable capacity. Measure results rather than assuming exact times.')
for y,n,a,b,c in [(255,'01','Direct Prediction','Some requests fail immediately with 429.',CORAL),(331,'02','Gateway + one instance','Requests can complete, but later ones wait.',TEAL),(407,'03','Gateway + autoscaling','More ready workers can reduce waiting.',TEAL)]:
    ellipse(48,y,48,48,PEACH if c==CORAL else LIGHT);t(59,y+8,41,35,n,21,c,True);t(118,y+6,325,40,a,22,NAVY,True);t(467,y+11,427,56,b,18,GRAY);line(118,y+61,905,y+61,'DBE2DE',.8)
new('Operations / Takeaways','Reliability is more than getting a result','Each layer solves a different part of the operational problem.','Docker makes the runtime repeatable. Kubernetes restores missing managed Pods. The gateway lets busy requests wait, and KEDA with HPA can add capacity. This local, single-node setup is a teaching demonstration rather than a highly available production system.')
label(48,257,'PACKAGE','Docker','Repeatable runtime\nand dependencies.')
label(358,257,'RECOVER','Kubernetes','Restore missing\nmanaged Pods.')
label(668,257,'ADAPT','Gateway + scaling','Wait through busy periods\nand add processing capacity.')
new('StudentAI / Group 8','Thank you.\nQuestions?','', 'We can return to the student application, Pod recovery or the three request paths to discuss the behavior in detail.',LIGHT)
t(48,247,465,90,'From building predictions\nto operating a service.',27,NAVY)
t(48,390,440,67,'Hilal Mohammad · Mai Van Thanh\nChungbuk National University',17,GRAY)
laptop(587,266,267);ellipse(790,179,77,77,WHITE);t(813,181,56,71,'?',44,TEAL,True)
new('Appendix / Scope & references','What the demonstration establishes','Keep the interpretation aligned with the actual implementation.','The gateway uses in-memory waiting, a one-hundred-request limit and a sixty-second deadline. Pod replacement is not zero downtime. A single-node demo does not demonstrate recovery from loss of the host. The source links support the tool concepts.')
t(48,244,863,133,'• Recovery: a missing managed Pod is replaced; a brief outage remains possible.\n• Capacity: two slots and ten seconds are artificial demonstration settings.\n• Gateway: in-memory waiting; 100 pending requests and a 60-second deadline.\n• Infrastructure: one local node, finite resources, no production HA claim.',17,GRAY)
t(48,392,865,94,'Docker: docs.docker.com/learn/content/what-is-a-container/\nKubernetes: kubernetes.io/docs/concepts/workloads/controllers/deployment/\nKEDA: keda.sh/docs/2.21/scalers/metrics-api/',13,TEAL)

pdf.save(O/'StudentAI-Development-Operations.pdf',garbage=4,deflate=True)
ppt.save(O/'StudentAI-Development-Operations.pptx')
with (O/'Presenter-Script.txt').open('w',encoding='utf-8') as out:
    for n,title,note in notes:out.write(f'SLIDE {n:02} — {title}\n{note}\n\n')
sheet=Image.new('RGB',(1152,240*math.ceil(len(pdf)/3)),'#E1E6E2');d=ImageDraw.Draw(sheet)
for i,pg in enumerate(pdf):
    im=Image.open(io.BytesIO(pg.get_pixmap(matrix=f.Matrix(.4,.4)).tobytes('png')));x=i%3*384;y=i//3*240;sheet.paste(im,(x,y));d.text((x+8,y+221),str(i+1),fill='#19334A')
sheet.save(O/'slide-overview.jpg')
for i in (0,18,19,20):pdf[i].get_pixmap(matrix=f.Matrix(1.25,1.25)).save(O/f'redesigned-preview-{i+1}.png')
all_text='\n'.join(pg.get_text() for pg in pdf)
for forbidden in ['kubectl','docker run','powershell','test-prediction-load','port-forward']:
    assert forbidden not in all_text.lower(),forbidden
assert len(pdf)==len(ppt.slides)
print(f'Created and checked {len(pdf)} illustrated slides; no terminal commands; all shapes and text editable.')

