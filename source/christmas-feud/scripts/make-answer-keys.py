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
 para('Correct: give the current team the answer points and another guess. Wrong: add one shared miss and switch teams. After five misses, reveal the remaining answers without scoring them.',42,80,528,notes)
 c.showPage()
 header(game['title'],'Teacher answer key - Final round')
 para('Both teams get 90 seconds and write one answer per question. Match each response to its points; no match earns 0. Both teams can score the same answer. Accept equivalent wording.',42,695,528,notes)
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

# Two team slips per page: print the selected game, then cut across the center.
sheets=root/'dist/assets/Christmas-Feud-Final-Answer-Sheets.pdf'
c=canvas.Canvas(str(sheets),pagesize=(W,H))
c.setTitle('Christmas Feud - Final-Round Team Answer Sheets - All Three Games')
c.setAuthor('Drew Wichman')
sheetq=ParagraphStyle('sheetq',parent=normal,fontSize=10.5,leading=12.5)
for game in games:
 for top in (766,370):
  c.setFillColor(colors.black);c.setFont('Helvetica-Bold',17);c.drawString(36,top,game['title'])
  c.setFont('Helvetica-Bold',10);c.drawRightString(576,top,'FINAL ROUND')
  c.setFont('Helvetica',10);c.drawString(36,top-23,'Team:');c.setStrokeColor(colors.black);c.setLineWidth(.5);c.line(67,top-25,400,top-25)
  para('90 seconds. Discuss quietly. One writer. One answer per question.',36,top-36,540,notes)
  y=top-59
  for i,q in enumerate(game['fast']):
   bottom=para(f'{i+1}. {q["prompt"]}',36,y,540,sheetq)
   c.setStrokeColor(colors.HexColor('#777777'));c.line(52,bottom-18,576,bottom-18)
   y=bottom-33
  assert y>top-350,(game['title'],y,top)
 c.setDash(3,3);c.setStrokeColor(colors.HexColor('#777777'));c.line(24,396,588,396);c.setDash()
 c.setFont('Helvetica',7);c.setFillColor(colors.HexColor('#666666'));c.drawString(36,12,'Original question sets © 2013 Not Just for Elementary. Print one page per game; cut into two team sheets.')
 c.showPage()
c.save()
sheet_reader=PdfReader(str(sheets));assert len(sheet_reader.pages)==3
for index,game in enumerate(games):
 text=normalized(sheet_reader.pages[index].extract_text())
 for q in game['fast']:assert text.count(normalized(q['prompt']))==2,q['prompt']
print(sheets)
print('Verified 3 pages with two identical five-question team sheets on each page.')
