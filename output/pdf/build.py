from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
docs={
"policy":("Support & privacy","How Pilot answers questions and how to ask a person for help.",[
("Can I ask without an account?","Visitors can ask general questions on a published support portal without signing in. For private account requests, use verified support."),
("Where do answers come from?","Pilot searches the public policies selected by the business. When AI generation is enabled, the provider may receive your question and relevant policy passages. Check the cited page before relying on an answer."),
("What information is stored?","SupportPilot stores workspace memberships, documents, questions, answers and tickets. Refreshing the guest chat clears the screen but does not delete stored messages."),
("Who can read my ticket?","The business handling a ticket can review the question and related conversation. Keep your emailed tracking link private. Contact the business directly about its records.")]),
"rules":("Rules for using Pilot","A practical guide for visitors, workspace owners and support staff.",[
("Keep private details out of public chat","Do not share passwords, API keys, card numbers or sensitive records in public chat. Use verified support for account questions."),
("Publish only authorized material","Only upload documents you have permission to use. Remove personal information and internal instructions before publishing. Visitors may see quoted passages from any selected public document."),
("Respect workspace boundaries","Use your own account and only access workspaces you are authorized to use. Do not share invitations or private tracking links, impersonate another user or attempt to bypass usage limits."),
("Keep published answers current","Check citations and ask the business to review exceptions. After replacing a public PDF, select and publish the new version. Unpublish the assistant if the information is no longer suitable for visitors.")]),
"pricing":("Plans & pricing","Current workspace limits and checkout availability.",[
("Free plan","The Free plan allows 100 questions per workspace per month. A Free workspace can hold up to 5 documents."),
("Pro plan","The Pro plan allows 5,000 questions per workspace per month. A Pro workspace can hold up to 100 documents. The Pro price is pending approval."),
("How are questions counted?","Guest and member questions share the workspace allowance. An accepted request counts even if the AI provider fails. Retrying the same request ID in the same conversation does not count twice. The monthly allowance resets at the start of each UTC calendar month."),
("Can I pay online?","Live checkout is unavailable in this release. Ask SupportPilot for confirmed prices and billing terms. A sandbox checkout is for testing only.")])}
for key,(title,subtitle,items) in docs.items():
 p=Path(__file__).parent/f"SupportPilot-{key}.pdf"
 c=Canvas(str(p),pagesize=(595,842))
 c.setTitle("SupportPilot | "+title)
 blue="#144CEB"; ink="#10172C"; gray="#40516C"
 def line(x,y,t,size=12,color=ink,bold=False):
  c.setFillColor(HexColor(color));c.setFont("Helvetica-Bold" if bold else "Helvetica",size);c.drawString(x,y,t)
 c.setFillColor(HexColor(blue));c.roundRect(44,768,32,32,8,fill=1,stroke=0)
 line(54,777,"P",18,"#FFFFFF",True);line(85,777,"SupportPilot",18,ink,True)
 line(422,780,"DRAFT   /   REVIEW   01",10,blue,True)
 line(44,697,title,36,ink,True);line(44,667,subtitle,13,gray)
 for i,(h,body) in enumerate(items):
  y=607-130*i
  c.setStrokeColor(HexColor("#D5DEF2"));c.line(44,y+27,550,y+27)
  line(44,y,f"0{i+1}",12,blue,True);line(85,y,h,16,ink,True)
  lines=simpleSplit(body,"Helvetica",12,463)
  assert len(lines)<=5
  for j,t in enumerate(lines):line(85,y-24-17*j,t,12,gray)
 c.setFillColor(HexColor("#EEF4FF"));c.roundRect(44,50,507,48,9,fill=1,stroke=0)
 line(61,70,"Review draft for local testing. Pending approval before publication.",11,blue,True)
 c.save()
