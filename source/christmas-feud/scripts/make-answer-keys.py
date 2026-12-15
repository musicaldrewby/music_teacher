"""Generate the two print packs directly from the same questions the site plays."""
import json
import subprocess
from pathlib import Path
from xml.sax.saxutils import escape

from pypdf import PdfReader
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph

root = Path(__file__).resolve().parents[1]
games, polls = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {BUILTIN_PACKS,POLLS} from './dist/games.js'; console.log(JSON.stringify([BUILTIN_PACKS,POLLS]))"
], cwd=root, text=True))
output = root/'dist/assets/Christmas-Feud-All-Answer-Keys.pdf'
sheets = root/'dist/assets/Christmas-Feud-Final-Answer-Sheets.pdf'
W, H = 612, 792
ink, green, red, gray, rule = map(colors.HexColor, ['#171b1a','#184435','#802627','#454d4a','#bcc9c3'])
credit = 'Original questions © 2013 Not Just for Elementary. Original scores preserved.'


def document(path, title):
    pdf = canvas.Canvas(str(path), pagesize=(W,H), invariant=1)
    pdf.setTitle('Christmas Feud | '+title)
    pdf.setAuthor('Drew Wichman')
    return pdf


def label(s, x, y, size=9, color=ink, bold=False, right=False):
    c.setFillColor(color)
    c.setFont('Helvetica-Bold' if bold else 'Helvetica', size)
    (c.drawRightString if right else c.drawString)(x, y, s)


def line(x, y, end, color=rule, weight=.5):
    c.setStrokeColor(color)
    c.setLineWidth(weight)
    c.line(x, y, end, y)


def para(s, x, y, width, size, lead, bold=False, color=ink):
    style = ParagraphStyle('text', fontName='Helvetica-Bold' if bold else 'Helvetica',
                           fontSize=size, leading=lead, textColor=color)
    p = Paragraph(escape(s.replace('\u2011','-')),style)
    _, h = p.wrap(width, 1000)
    p.drawOn(c, x, y-h)
    return y-h


def source(q, x, y, width):
    ref = polls[q['poll']]
    note = ref['name']+'  /  '+q['measure']
    size = min(8.5, width/c.stringWidth(note,'Helvetica',1))
    assert size >= 7, (note, size)
    label(note,x,y,size,green)
    end = x+c.stringWidth(note,'Helvetica',size)
    line(x,y-1.6,end,green,.3)
    c.linkURL(ref['url'],(x,y-3,end,y+9),relative=0,thickness=0)


def answer_label(a):
    if 'percent' in a:
        return a['text'] + (' / '+a['aliases'] if a.get('aliases') else '')
    return a.get('aliases') or a['text']


def block(q, heading, x, y, width, compact=False):
    survey = 'poll' in q
    edge = x+width
    label(heading,x,y,9,red,True)
    if survey:
        label('POLL',edge-43,y,8,gray,True,True)
    label('PTS',edge,y,8,green,True,True)
    y = para(q['prompt'],x,y-6,width,10.8 if compact else 12.3,13 if compact else 15,True)
    y -= 5
    line(x,y,edge)
    for pos, a in enumerate(q['answers'],1):
        size = 10 if compact else 11.2
        lead = 12 if compact else 14
        label(str(pos)+'.',x+1,y-12,8,gray)
        bottom = para(answer_label(a),x+17,y-3,width-(98 if survey else 50),size,lead)
        if survey:
            label(f"{a['percent']:g}%",edge-43,y-12,9,gray,False,True)
        label(str(a['points']),edge,y-12,size,green,True,True)
        y = bottom-(2 if compact else 3)
    if survey:
        source(q,x,y-11,width)
        y -= 14
    return y-(20 if compact else 24)


c = document(output, 'Teacher keys for all six games')
for number, game in enumerate(games,1):
    survey = 'poll' in game['rounds'][0]
    for final in (False,True):
        page = 2*number-1+int(final)
        section = 'Written final' if final else 'Main rounds'
        c.bookmarkPage(f'game{page}')
        c.addOutlineEntry(f"{number}. {game['title']} · {section}",f'game{page}')
        label(f'CHRISTMAS FEUD    /    TEACHER KEY    /    GAME {number}',38,754,9,green,True)
        label(section.upper(),574,754,9,red,True,True)
        label(game['title'],38,725,23,ink,True)
        line(38,714,574,green,1.1)
        tip = ('Read the five questions aloud before starting the 90 seconds. Each team writes one answer per question. Accept equivalent wording. Both teams can score the same answer. Give 0 for no match.' if final else
               'A correct guess earns the points and another turn. On a miss, press X and switch teams. The fifth shared miss opens all remaining answers without awarding points.')
        para(tip,38,704,536,9.8,12,False,gray)
        if final:
            bottoms = []
            for col, numbers in enumerate(((0,1,2),(3,4))):
                y = 658
                for i in numbers:
                    y = block(game['fast'][i],f'QUESTION {i+1}',38+col*280,y,256,True)
                bottoms.append(y+20)
        else:
            y = 658
            for i,q in enumerate(game['rounds']):
                y = block(q,f'ROUND {i+1}',38,y,536)
            bottoms = [y+24]
        assert min(bottoms)>=(82 if survey else 53), (game['title'],section,bottoms)
        if survey:
            line(38,73,574)
            para('Poll shows published U.S. results for selected answers. These classroom prompts adapt the polls. Some allowed several choices. Each question divides 100 game points in proportion to the results, rounded to preserve ranks and ties. Select an underlined source to open it.',38,67,536,8.65,10.2,False,gray)
        else:
            label(credit,38,31,8,gray)
        label(f'{page} / {2*len(games)}',574,26,8,gray,False,True)
        c.showPage()
c.save()

c = document(sheets, 'Final round · Team answer sheets')
for number, game in enumerate(games,1):
    c.bookmarkPage(f'sheet{number}')
    c.addOutlineEntry(f"{number}. {game['title']}",f'sheet{number}')
    for top in (757,361):
        label(game['title'],36,top,18,green,True)
        label(f'GAME {number}    /    FINAL ROUND',576,top+1,9,red,True,True)
        label('Team',36,top-24,10,ink,True)
        line(68,top-26,396,ink)
        label('Wait for the timer. Then choose one writer and write one answer per question.',36,top-44,10,gray)
        y = top-61
        for i,q in enumerate(game['fast'],1):
            label(str(i)+'.',36,y-10,10.5,green,True)
            bottom = para(q['prompt'],54,y,522,11,13)
            line(54,bottom-26,576,gray)
            y = bottom-41
        assert y+15>top-343,(game['title'],y,top)
    c.setDash(3,3)
    line(24,396,588,gray)
    c.setDash()
    if 'poll' not in game['rounds'][0]:
        label('Original questions © 2013 Not Just for Elementary.',36,14,7,gray)
    c.showPage()
c.save()


def norm(s):
    return ' '.join(s.split())


keys = PdfReader(str(output))
slips = PdfReader(str(sheets))
assert len(keys.pages)==2*len(games) and len(slips.pages)==len(games)
questions = answers = links = 0
for index, game in enumerate(games):
    team_text = norm(slips.pages[index].extract_text())
    assert team_text.count(game['title'])==2
    for offset,section in enumerate(('rounds','fast')):
        page = keys.pages[index*2+offset]
        text = norm(page.extract_text())
        assert game['title'] in text
        urls = [a.get_object()['/A']['/URI'] for a in page.get('/Annots',[])]
        assert urls == [polls[q['poll']]['url'] for q in game[section] if 'poll' in q]
        links += len(urls)
        for q in game[section]:
            questions += 1
            assert norm(q['prompt']) in text,q['prompt']
            if offset:
                assert team_text.count(norm(q['prompt']))==2,q['prompt']
            for a in q['answers']:
                answers += 1
                assert norm(answer_label(a)) in text,answer_label(a)
                assert str(a['points']) in text
                if 'percent' in a:
                    assert f"{a['percent']:g}%" in text
print(f'Verified {len(keys.pages)} key pages, {questions} questions, {answers} answers and {links} linked survey notes.')
print(f'Verified two five-question team slips on each of {len(slips.pages)} student pages.')
