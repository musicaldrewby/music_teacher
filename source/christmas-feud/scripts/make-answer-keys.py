import json
import subprocess
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.lib.enums import TA_LEFT
from xml.sax.saxutils import escape
from pypdf import PdfReader
root=Path(__file__).resolve().parents[1]
games=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {ORIGINAL_PACKS} from './dist/data.js';console.log(JSON.stringify(ORIGINAL_PACKS));"],cwd=root,text=True))
output=root/'dist/assets/Christmas-Feud-All-Answer-Keys.pdf'
W,H=612,792
c=canvas.Canvas(str(output),pagesize=(W,H))
c.setTitle('Christmas Feud - Complete Answer Keys for All Three Games')
c.setAuthor('Drew Wichman')
page=0
normal=ParagraphStyle('body',fontName='Helvetica',fontSize=11,leading=14,textColor=colors.HexColor('#161616'))
question=ParagraphStyle('question',fontName='Helvetica-Bold',fontSize=12,leading=15,textColor=colors.black)
fastq=ParagraphStyle('fastq',parent=question,fontSize=10.5,leading=13.5)
fastans=ParagraphStyle('fastans',parent=normal,fontSize=10,leading=13)
notes=ParagraphStyle('notes',parent=normal,fontSize=9,leading=12,textColor=colors.HexColor('#555555'))
def safe(t):return escape(t.replace('–','-').replace('—','-').replace('\u2011','-'))
def para(t,x,y,width,style):
 p=Paragraph(safe(t),style);_,hh=p.wrap(width,1000);p.drawOn(c,x,y-hh);return y-hh

def header(title,section):
 global page
 page+=1;c.setFillColor(colors.black);c.setFont('Helvetica-Bold',22);c.drawString(42,748,title)
 c.setFont('Helvetica',11);c.setFillColor(colors.HexColor('#444444'));c.drawString(42,728,section)
 c.setStrokeColor(colors.HexColor('#9b9b9b'));c.setLineWidth(.6);c.line(42,714,570,714)
 c.setFont('Helvetica',8);c.setFillColor(colors.HexColor('#555555'))
 c.drawString(42,31,'Original question sets © 2013 Not Just for Elementary. Original point values preserved.')
 c.drawRightString(570,31,f'{page} / 6')

def block(q,label,x,y,width,compact=False):
 style=fastq if compact else question;ansstyle=fastans if compact else normal
 c.setFont('Helvetica-Bold',9);c.setFillColor(colors.HexColor('#555555'));c.drawString(x,y,label.upper());y-=12
 y=para(q['prompt'],x,y,width,style)-9
 c.setFont('Helvetica-Bold',8.5);c.setFillColor(colors.HexColor('#666666'));c.drawRightString(x+width,y,'POINTS');y-=6
 c.setStrokeColor(colors.HexColor('#d0d0d0'));c.setLineWidth(.35);c.line(x,y,x+width,y);y-=6
 for i,a in enumerate(q['answers']):
  text=a.get('aliases') or a['text']
  p=Paragraph(safe(text),ansstyle);_,hh=p.wrap(width-57,1000)
  hh=max(hh,14 if compact else 16)
  c.setFillColor(colors.HexColor('#737373'));c.setFont('Helvetica',8.5);c.drawString(x+2,y-11,str(i+1)+'.')
  p.drawOn(c,x+21,y-hh)
  c.setFillColor(colors.black);c.setFont('Helvetica-Bold',10 if compact else 11);c.drawRightString(x+width-3,y-11,str(a['points']))
  y-=hh+(3 if compact else 4)
 return y-18

for game in games:
 header(game['title'],'Teacher answer key - Main rounds')
 y=692
 for i,q in enumerate(game['rounds']):y=block(q,f'Round {i+1}',42,y,528)
 assert y>60,(game['title'],y)
 para('Reveal the answer and its points together. Equivalent wording may be accepted by the host.',42,80,528,notes)
 c.showPage()
 header(game['title'],'Teacher answer key - Fast Money')
 para('Both teams answer the same five questions. Select one response per question; no match earns 0.',42,695,528,notes)
 y0=659
 left=y0
 for i in range(3):left=block(game['fast'][i],f'Question {i+1}',42,left,250,True)
 right=y0
 for i in range(3,5):right=block(game['fast'][i],f'Question {i+1}',320,right,250,True)
 assert min(left,right)>54,(game['title'],left,right)
 c.showPage()
c.save()
r=PdfReader(str(output));assert len(r.pages)==6
def normalized(value):return ' '.join(value.split())
for index,game in enumerate(games):
 for section,offset in [('rounds',0),('fast',1)]:
  text=normalized(r.pages[index*2+offset].extract_text())
  assert game['title'] in text
  for q in game[section]:
   assert normalized(q['prompt']) in text,q['prompt']
   for a in q['answers']:
    assert normalized(a.get('aliases') or a['text']) in text,a['text']
    assert str(a['points']) in text
print(output)
print('Verified 6 pages, 24 questions,',sum(len(q['answers']) for g in games for q in g['rounds']+g['fast']),'answer entries.')
